/**
 * Photos, logos and documents — stored once on the GeoCorp server's disk.
 *
 * Before: every image or document was embedded in its company record as a
 * base64 data URL. Records grew by megabytes, every save and every sync
 * re-sent them, backups ballooned and the browser's storage filled up.
 *
 * Now a file is uploaded once and stored under its SHA-256
 * (`data/files/ab/abcdef…`), so the same photo attached twice is stored once,
 * and the record keeps only the short URL `/api/files/<sha256>`.
 *
 *   PUT  /api/files            raw bytes (header x-file-type) → { id, url, size }
 *   GET  /api/files/:sha256    the file (immutable — cached forever)
 *   HEAD /api/files/:sha256    exists?
 */
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { sessionAccount } from './account-store'

export const MAX_FILE_BYTES = 200 * 1024 * 1024
const SHA_RE = /^[a-f0-9]{64}$/

export const filesDir = (root: string) => path.join(root, 'data', 'files')
export const filePath = (root: string, sha: string) => path.join(filesDir(root), sha.slice(0, 2), sha)
const typePath = (root: string, sha: string) => `${filePath(root, sha)}.type`

const json = (res: ServerResponse, status: number, body: unknown) => {
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  res.end(JSON.stringify(body))
}

/** Every stored file id (for verification / orphan clean-up). */
export function listFileIds(root: string): string[] {
  const out: string[] = []
  let dirs: string[] = []
  try { dirs = fs.readdirSync(filesDir(root)) } catch { return out }
  for (const d of dirs) {
    let names: string[] = []
    try { names = fs.readdirSync(path.join(filesDir(root), d)) } catch { continue }
    for (const n of names) if (SHA_RE.test(n)) out.push(n)
  }
  return out
}

export const fileExists = (root: string, sha: string) => SHA_RE.test(sha) && fs.existsSync(filePath(root, sha))

/** Age of a stored file in ms (Infinity when unknown) — fresh uploads may not be referenced yet. */
export function fileAgeMs(root: string, sha: string): number {
  try { return Date.now() - fs.statSync(filePath(root, sha)).mtimeMs } catch { return Number.POSITIVE_INFINITY }
}

export function removeFile(root: string, sha: string): void {
  if (!SHA_RE.test(sha)) return
  try { fs.unlinkSync(filePath(root, sha)) } catch { /* already gone */ }
  try { fs.unlinkSync(typePath(root, sha)) } catch { /* no sidecar */ }
}

export function fileStoreMiddleware(root: string) {
  return (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const urlPath = (req.url ?? '').split('?')[0]
    if (urlPath !== '/api/files' && !urlPath.startsWith('/api/files/')) return next()

    if (urlPath === '/api/files' && (req.method === 'PUT' || req.method === 'POST')) {
      /* Uploading needs a signed-in member. Reading stays open: <img> tags
         cannot send headers, and the id is an unguessable SHA-256. */
      if (!sessionAccount(root, req)) { json(res, 401, { ok: false, error: 'session' }); req.resume(); return }
      const type = String(req.headers['x-file-type'] ?? req.headers['content-type'] ?? 'application/octet-stream').slice(0, 120)
      const tmpDir = path.join(filesDir(root), 'tmp')
      fs.mkdirSync(tmpDir, { recursive: true })
      const tmp = path.join(tmpDir, `${Date.now()}-${Math.random().toString(36).slice(2)}`)
      const out = fs.createWriteStream(tmp)
      const hash = crypto.createHash('sha256')
      let size = 0
      let aborted = false
      req.on('data', (chunk: Buffer) => {
        size += chunk.length
        if (size > MAX_FILE_BYTES && !aborted) {
          aborted = true
          out.destroy()
          try { fs.unlinkSync(tmp) } catch { /* ignore */ }
          json(res, 413, { ok: false, error: 'file too large' })
          req.destroy()
          return
        }
        hash.update(chunk)
        out.write(chunk)
      })
      req.on('end', () => {
        if (aborted) return
        out.end(() => {
          const sha = hash.digest('hex')
          const dest = filePath(root, sha)
          try {
            fs.mkdirSync(path.dirname(dest), { recursive: true })
            if (fs.existsSync(dest)) fs.unlinkSync(tmp) /* already stored — de-duplicated */
            else fs.renameSync(tmp, dest)
            fs.writeFileSync(typePath(root, sha), type)
            json(res, 200, { ok: true, id: sha, url: `/api/files/${sha}`, size, type })
          } catch (e) {
            try { fs.unlinkSync(tmp) } catch { /* ignore */ }
            const err = e as NodeJS.ErrnoException
            json(res, err.code === 'ENOSPC' ? 507 : 500, { ok: false, error: err.code === 'ENOSPC' ? 'The server disk is full' : err.message })
          }
        })
      })
      req.on('error', () => { try { out.destroy(); fs.unlinkSync(tmp) } catch { /* ignore */ } })
      return
    }

    const m = /^\/api\/files\/([a-f0-9]{64})$/.exec(urlPath)
    if (m && (req.method === 'GET' || req.method === 'HEAD')) {
      const file = filePath(root, m[1])
      let stat: fs.Stats
      try { stat = fs.statSync(file) } catch { json(res, 404, { ok: false, error: 'not found' }); return }
      let type = 'application/octet-stream'
      try { type = fs.readFileSync(typePath(root, m[1]), 'utf8') || type } catch { /* default */ }
      res.statusCode = 200
      res.setHeader('content-type', type)
      res.setHeader('content-length', stat.size)
      /* Content-addressed: the bytes behind this URL can never change. */
      res.setHeader('cache-control', 'public, max-age=31536000, immutable')
      if (req.method === 'HEAD') { res.end(); return }
      fs.createReadStream(file).pipe(res)
      return
    }
    json(res, 405, { ok: false, error: 'method not allowed' })
  }
}
