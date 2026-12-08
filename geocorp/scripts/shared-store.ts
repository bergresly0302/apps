/**
 * Shared map layers on the DEVICE DISK (served by the local GeoCorp server).
 *
 * Vector overlays (GeoJSON / KML / GPX / Shapefile) and custom basemaps used
 * to live only in the browser that imported them: another device on the
 * network never saw them, and clearing that browser lost them. They are now
 * kept in `data/shared/<collection>/` on the machine running the server, so
 * every device connected to the same "Network:" address sees the same layers
 * and a page reload (or a different browser) never loses one.
 *
 *   GET    /api/shared/:col              list (metadata only — no geometry)
 *   PUT    /api/shared/:col/:id/data     upload the full record (streamed, atomic)
 *   PUT    /api/shared/:col/:id          save metadata — makes the layer visible
 *   PATCH  /api/shared/:col/:id          change name / colour (metadata only)
 *   GET    /api/shared/:col/:id/data     the full record (JSON text)
 *   DELETE /api/shared/:col/:id          remove it
 *
 * Collections: `overlays`, `basemaps`. Every change is broadcast on
 * /api/events as `{type:'shared', collection, id}` so open pages refresh live.
 */
import fs from 'node:fs'
import path from 'node:path'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { broadcast } from './live-events'

export const SHARED_COLLECTIONS = ['overlays', 'basemaps'] as const
const ID_RE = /^[A-Za-z0-9_-]{1,80}$/
const META_MAX = 256 * 1024

const dir = (root: string, col: string) => path.join(root, 'data', 'shared', col)
const dataPath = (root: string, col: string, id: string) => path.join(dir(root, col), `${id}.data.json`)
const metaPath = (root: string, col: string, id: string) => path.join(dir(root, col), `${id}.meta.json`)

const json = (res: ServerResponse, status: number, body: unknown) => {
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  res.end(JSON.stringify(body))
}

export function listShared(root: string, col: string): Record<string, unknown>[] {
  let names: string[] = []
  try { names = fs.readdirSync(dir(root, col)) } catch { return [] }
  const out: Record<string, unknown>[] = []
  for (const name of names) {
    if (!name.endsWith('.meta.json')) continue
    const id = name.slice(0, -'.meta.json'.length)
    try {
      if (!fs.existsSync(dataPath(root, col, id))) continue
      const meta = JSON.parse(fs.readFileSync(path.join(dir(root, col), name), 'utf8')) as Record<string, unknown>
      out.push({ ...meta, id })
    } catch { /* unreadable metadata — skipped, never fatal */ }
  }
  return out.sort((a, b) => String(a.createdAt ?? '').localeCompare(String(b.createdAt ?? '')))
}

const readJson = (req: IncomingMessage): Promise<Record<string, unknown>> =>
  new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    let size = 0
    req.on('data', (c: Buffer) => {
      size += c.length
      if (size > META_MAX) { reject(new Error('metadata too large')); req.destroy(); return }
      chunks.push(c)
    })
    req.on('end', () => {
      try {
        const v = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}') as unknown
        if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error('x')
        resolve(v as Record<string, unknown>)
      } catch { reject(new Error('metadata is not valid JSON')) }
    })
    req.on('error', reject)
  })

const writeAtomic = (file: string, text: string) => {
  const tmp = `${file}.tmp`
  fs.writeFileSync(tmp, text)
  fs.renameSync(tmp, file)
}

function uploadData(root: string, col: string, id: string, req: IncomingMessage, res: ServerResponse) {
  fs.mkdirSync(dir(root, col), { recursive: true })
  const target = dataPath(root, col, id)
  const part = `${target}.part`
  const expected = Number(req.headers['content-length'] ?? NaN)
  const out = fs.createWriteStream(part)
  let received = 0
  let failed = false
  const fail = (status: number, error: string) => {
    if (failed) return
    failed = true
    out.destroy()
    fs.rm(part, { force: true }, () => {})
    if (!res.headersSent) json(res, status, { ok: false, error })
  }
  req.on('data', (c: Buffer) => { received += c.length })
  req.on('aborted', () => fail(400, 'upload interrupted'))
  req.on('error', () => fail(400, 'upload interrupted'))
  out.on('error', (e: NodeJS.ErrnoException) => fail(e.code === 'ENOSPC' ? 507 : 500, e.code === 'ENOSPC' ? 'The disk is full — the layer was not saved.' : `Could not write the layer (${e.code ?? e.message})`))
  out.on('finish', () => {
    if (failed) return
    if (Number.isFinite(expected) && received !== expected) { fail(400, `upload incomplete (${received} of ${expected} bytes)`); return }
    fs.rename(part, target, (err) => {
      if (err) { fail(500, `Could not finalise the layer (${err.message})`); return }
      json(res, 200, { ok: true, id, size: received })
    })
  })
  req.pipe(out)
}

export function sharedStoreMiddleware(root: string) {
  return (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const urlPath = (req.url ?? '').split('?')[0]
    const m = /^\/api\/shared\/([a-z]+)(?:\/([^/]+)(\/data)?)?$/.exec(urlPath)
    if (!m) return next()
    const col = m[1]
    if (!(SHARED_COLLECTIONS as readonly string[]).includes(col)) { json(res, 404, { ok: false, error: 'unknown collection' }); return }
    if (!m[2]) {
      if (req.method === 'GET') { json(res, 200, { ok: true, items: listShared(root, col) }); return }
      json(res, 405, { ok: false, error: 'method not allowed' })
      return
    }
    const id = decodeURIComponent(m[2])
    if (!ID_RE.test(id)) { json(res, 400, { ok: false, error: 'invalid id' }); return }
    const isData = Boolean(m[3])
    if (isData && req.method === 'PUT') { uploadData(root, col, id, req, res); return }
    if (isData && req.method === 'GET') {
      const file = dataPath(root, col, id)
      let size = 0
      try { size = fs.statSync(file).size } catch { json(res, 404, { ok: false, error: 'not found' }); return }
      res.statusCode = 200
      res.setHeader('content-type', 'application/json; charset=utf-8')
      res.setHeader('content-length', String(size))
      res.setHeader('cache-control', 'no-store')
      fs.createReadStream(file).on('error', () => res.destroy()).pipe(res)
      return
    }
    if (!isData && (req.method === 'PUT' || req.method === 'PATCH')) {
      void readJson(req).then((body) => {
        if (!fs.existsSync(dataPath(root, col, id))) throw new Error('upload the layer data first')
        let current: Record<string, unknown> = {}
        if (req.method === 'PATCH') {
          try { current = JSON.parse(fs.readFileSync(metaPath(root, col, id), 'utf8')) as Record<string, unknown> } catch { throw new Error('not found') }
        }
        /* geometry never lives in the metadata file */
        const { text: _t, ...rest } = body
        const meta = { ...current, ...rest, id, updatedAt: new Date().toISOString() }
        writeAtomic(metaPath(root, col, id), JSON.stringify(meta))
        json(res, 200, { ok: true, item: meta })
        broadcast({ type: 'shared', collection: col, id })
      }).catch((e: Error) => json(res, e.message === 'not found' ? 404 : 400, { ok: false, error: e.message }))
      return
    }
    if (!isData && req.method === 'DELETE') {
      fs.rmSync(metaPath(root, col, id), { force: true })
      fs.rmSync(dataPath(root, col, id), { force: true })
      fs.rmSync(`${dataPath(root, col, id)}.part`, { force: true })
      json(res, 200, { ok: true })
      broadcast({ type: 'shared', collection: col, id })
      return
    }
    json(res, 405, { ok: false, error: 'method not allowed' })
  }
}

/**
 * Identity of this server's data folder: `GET /api/instance` → `{ id }`.
 *
 * The id is created together with `data/` and changes only when the data
 * folder is new (fresh clone, deleted or replaced `data/`). Browsers remember
 * the id they last worked with; when it changes, the data cached in that
 * browser belongs to a different installation and is discarded instead of
 * being pushed back into the new one ("old data from the previous session").
 */
export function readInstance(root: string): { id: string; createdAt: string } {
  const file = path.join(root, 'data', 'instance.json')
  try {
    const v = JSON.parse(fs.readFileSync(file, 'utf8')) as { id?: unknown; createdAt?: unknown }
    if (typeof v.id === 'string' && v.id) return { id: v.id, createdAt: String(v.createdAt ?? '') }
  } catch { /* created below */ }
  const inst = { id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`, createdAt: new Date().toISOString() }
  fs.mkdirSync(path.dirname(file), { recursive: true })
  writeAtomic(file, JSON.stringify(inst))
  return inst
}

export function instanceMiddleware(root: string) {
  return (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    if ((req.url ?? '').split('?')[0] !== '/api/instance') return next()
    if (req.method !== 'GET') { json(res, 405, { ok: false, error: 'method not allowed' }); return }
    try {
      json(res, 200, { ok: true, ...readInstance(root) })
    } catch (e) {
      json(res, 500, { ok: false, error: (e as Error).message })
    }
  }
}
