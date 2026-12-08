/**
 * Map packages on the DEVICE DISK (served by the local GeoCorp server).
 *
 * Browser storage is capped by the browser (often ~10 GB per site until
 * persistence is granted), whatever the disk size. When the app runs from its
 * own server — the `npm run dev` / `preview` process that prints the
 * "Network:" addresses — map packs can instead live in `data/maps/` on that
 * machine's disk: the only limit is free disk space, and every device on the
 * network sees the same packs.
 *
 *   GET    /api/storage            disk total/free + map store usage
 *   GET    /api/maps               list of packs (metadata)
 *   PUT    /api/maps/:id/file      upload (streamed to disk, atomic rename)
 *   PUT    /api/maps/:id           save metadata (JSON) — makes the pack visible
 *   GET    /api/maps/:id/file      the archive, with HTTP Range support
 *   DELETE /api/maps/:id           remove pack + metadata
 *
 * Uploads stream straight to a `.part` file and are renamed only when the
 * byte count matches Content-Length, so an interrupted upload never leaves a
 * half-written pack behind. Every change is broadcast on /api/events.
 */
import fs from 'node:fs'
import path from 'node:path'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { broadcast } from './live-events'

const ID_RE = /^[A-Za-z0-9_-]{1,80}$/
const META_MAX = 256 * 1024

const mapsDir = (root: string) => path.join(root, 'data', 'maps')
const filePath = (root: string, id: string) => path.join(mapsDir(root), `${id}.pack`)
const metaPath = (root: string, id: string) => path.join(mapsDir(root), `${id}.json`)

const json = (res: ServerResponse, status: number, body: unknown) => {
  const payload = JSON.stringify(body)
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  res.end(payload)
}

/** Disk capacity of the volume holding the map store. */
export function diskInfo(root: string): { total: number; free: number } | null {
  try {
    fs.mkdirSync(mapsDir(root), { recursive: true })
    const st = fs.statfsSync(mapsDir(root))
    return { total: Number(st.blocks) * Number(st.bsize), free: Number(st.bavail) * Number(st.bsize) }
  } catch {
    return null
  }
}

export function listMaps(root: string): Record<string, unknown>[] {
  let names: string[] = []
  try { names = fs.readdirSync(mapsDir(root)) } catch { return [] }
  const out: Record<string, unknown>[] = []
  for (const name of names) {
    if (!name.endsWith('.json')) continue
    const id = name.slice(0, -5)
    try {
      const meta = JSON.parse(fs.readFileSync(path.join(mapsDir(root), name), 'utf8')) as Record<string, unknown>
      const size = fs.statSync(filePath(root, id)).size
      out.push({ ...meta, id, size })
    } catch {
      /* metadata without its pack (or unreadable) — not listed */
    }
  }
  return out.sort((a, b) => String(b.createdAt ?? '').localeCompare(String(a.createdAt ?? '')))
}

const readJsonBody = (req: IncomingMessage): Promise<unknown> =>
  new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    let size = 0
    req.on('data', (c: Buffer) => {
      size += c.length
      if (size > META_MAX) { reject(new Error('metadata too large')); req.destroy(); return }
      chunks.push(c)
    })
    req.on('end', () => {
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')) } catch { reject(new Error('metadata is not valid JSON')) }
    })
    req.on('error', reject)
  })

function upload(root: string, id: string, req: IncomingMessage, res: ServerResponse) {
  const expected = Number(req.headers['content-length'] ?? NaN)
  const disk = diskInfo(root)
  if (Number.isFinite(expected) && disk && expected > disk.free - 256 * 1024 * 1024) {
    json(res, 507, { ok: false, error: `Not enough free disk space: the file needs ${fmt(expected)}, ${fmt(Math.max(0, disk.free))} is free.` })
    req.resume()
    return
  }
  fs.mkdirSync(mapsDir(root), { recursive: true })
  const part = `${filePath(root, id)}.part`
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
  out.on('error', (e: NodeJS.ErrnoException) => fail(e.code === 'ENOSPC' ? 507 : 500, e.code === 'ENOSPC' ? 'The disk is full — the map was not saved.' : `Could not write the map file (${e.code ?? e.message})`))
  out.on('finish', () => {
    if (failed) return
    if (Number.isFinite(expected) && received !== expected) {
      fail(400, `upload incomplete (${received} of ${expected} bytes)`)
      return
    }
    fs.rename(part, filePath(root, id), (err) => {
      if (err) { fail(500, `Could not finalise the map file (${err.message})`); return }
      json(res, 200, { ok: true, id, size: received })
    })
  })
  req.pipe(out)
}

function serveFile(root: string, id: string, req: IncomingMessage, res: ServerResponse) {
  const file = filePath(root, id)
  let size: number
  try { size = fs.statSync(file).size } catch { json(res, 404, { ok: false, error: 'map not found' }); return }
  res.setHeader('accept-ranges', 'bytes')
  res.setHeader('content-type', 'application/octet-stream')
  res.setHeader('cache-control', 'private, max-age=0, must-revalidate')
  const range = /^bytes=(\d*)-(\d*)$/.exec(String(req.headers.range ?? ''))
  if (range) {
    let start = range[1] === '' ? NaN : Number(range[1])
    let end = range[2] === '' ? size - 1 : Number(range[2])
    if (Number.isNaN(start)) { start = Math.max(0, size - end); end = size - 1 } /* suffix range */
    end = Math.min(end, size - 1)
    if (!(start >= 0 && start <= end)) {
      res.statusCode = 416
      res.setHeader('content-range', `bytes */${size}`)
      res.end()
      return
    }
    res.statusCode = 206
    res.setHeader('content-range', `bytes ${start}-${end}/${size}`)
    res.setHeader('content-length', String(end - start + 1))
    if (req.method === 'HEAD') { res.end(); return }
    fs.createReadStream(file, { start, end }).on('error', () => res.destroy()).pipe(res)
    return
  }
  res.statusCode = 200
  res.setHeader('content-length', String(size))
  if (req.method === 'HEAD') { res.end(); return }
  fs.createReadStream(file).on('error', () => res.destroy()).pipe(res)
}

const fmt = (n: number) => (n >= 1024 ** 3 ? `${(n / 1024 ** 3).toFixed(1)} GB` : `${Math.round(n / 1024 ** 2)} MB`)

export function mapStoreMiddleware(root: string) {
  return (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const urlPath = (req.url ?? '').split('?')[0]
    if (urlPath === '/api/storage' && req.method === 'GET') {
      const maps = listMaps(root)
      json(res, 200, {
        ok: true,
        disk: diskInfo(root),
        maps: { count: maps.length, bytes: maps.reduce((s, m) => s + Number(m.size ?? 0), 0) },
      })
      return
    }
    if (urlPath === '/api/maps' && req.method === 'GET') {
      json(res, 200, { ok: true, maps: listMaps(root) })
      return
    }
    const m = /^\/api\/maps\/([^/]+)(\/file)?$/.exec(urlPath)
    if (!m) return next()
    const id = decodeURIComponent(m[1])
    if (!ID_RE.test(id)) { json(res, 400, { ok: false, error: 'invalid map id' }); return }
    const isFile = Boolean(m[2])
    if (isFile && (req.method === 'GET' || req.method === 'HEAD')) { serveFile(root, id, req, res); return }
    if (isFile && req.method === 'PUT') { upload(root, id, req, res); return }
    if (!isFile && req.method === 'PUT') {
      void readJsonBody(req).then((meta) => {
        if (!fs.existsSync(filePath(root, id))) throw new Error('upload the map file first')
        const clean = { ...(meta as Record<string, unknown>), id }
        const tmp = `${metaPath(root, id)}.tmp`
        fs.writeFileSync(tmp, JSON.stringify(clean, null, 1))
        fs.renameSync(tmp, metaPath(root, id))
        json(res, 200, { ok: true, map: { ...clean, size: fs.statSync(filePath(root, id)).size } })
        broadcast({ type: 'maps', id })
      }).catch((e: Error) => json(res, 400, { ok: false, error: e.message }))
      return
    }
    if (!isFile && req.method === 'DELETE') {
      fs.rmSync(metaPath(root, id), { force: true })
      fs.rmSync(filePath(root, id), { force: true })
      fs.rmSync(`${filePath(root, id)}.part`, { force: true })
      json(res, 200, { ok: true })
      broadcast({ type: 'maps', id })
      return
    }
    json(res, 405, { ok: false, error: 'method not allowed' })
  }
}
