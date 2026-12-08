/**
 * Photos, logos and documents on the GeoCorp server (`/api/files`).
 *
 * A file is uploaded once, stored under its SHA-256 and referenced by the
 * short URL `/api/files/<sha256>` — records no longer carry megabytes of
 * base64, so saving and syncing stay fast and the browser cache stays small.
 *
 *  - New pictures are uploaded as soon as they are picked. Offline (or
 *    without a server) they are kept inside the record as before, and moved
 *    to the server automatically later (`offloadInline`), exactly like the
 *    photos stored by older versions.
 *  - Every uploaded or viewed file is also kept in this browser's file cache,
 *    so pictures still show without a connection.
 *  - The same picture attached twice is stored once (content-addressed).
 */
import { sessionHeaders } from './auth'

export const FILE_CACHE = 'geocorp-files-v1'
const FILE_URL_RE = /^\/api\/files\/[a-f0-9]{64}$/
/** Inline data worth moving (small SVG placeholders stay inline). */
const INLINE_MIN = 1024

export const isServerFile = (src: unknown): src is string => typeof src === 'string' && FILE_URL_RE.test(src)
export const isInlineFile = (value: unknown): value is string =>
  typeof value === 'string' && value.startsWith('data:') && value.length >= INLINE_MIN && value.includes(';base64,')

/** Decode a base64 data URL into a Blob (null when it is not one). */
export function dataUrlToBlob(src: string): Blob | null {
  const comma = src.indexOf(',')
  if (!src.startsWith('data:') || comma < 0) return null
  const meta = src.slice(5, comma)
  const type = meta.split(';')[0] || 'application/octet-stream'
  try {
    const binary = atob(src.slice(comma + 1))
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
    return new Blob([bytes], { type })
  } catch {
    return null
  }
}

/** Keep a copy in this browser so the picture shows offline too. */
async function cacheCopy(url: string, blob: Blob): Promise<void> {
  try {
    if (typeof caches === 'undefined') return
    const cache = await caches.open(FILE_CACHE)
    await cache.put(url, new Response(blob, { headers: { 'content-type': blob.type || 'application/octet-stream', 'content-length': String(blob.size) } }))
  } catch { /* private mode / quota — the server copy is enough online */ }
}

export type UploadResult = { url: string } | { error: 'offline' | 'session' | 'full' | 'too-large' | 'failed' }

/** Upload bytes to the server file store. Never throws. */
export async function uploadFile(blob: Blob): Promise<UploadResult> {
  let res: Response
  try {
    res = await fetch('/api/files', {
      method: 'PUT',
      headers: { 'x-file-type': blob.type || 'application/octet-stream', 'content-type': 'application/octet-stream', ...sessionHeaders() },
      body: blob,
    })
  } catch {
    return { error: 'offline' }
  }
  if (!(res.headers.get('content-type') ?? '').includes('json')) return { error: 'offline' } /* static hosting */
  const body = (await res.json().catch(() => ({}))) as { ok?: boolean; url?: string }
  if (res.status === 401) return { error: 'session' }
  if (res.status === 413) return { error: 'too-large' }
  if (res.status === 507) return { error: 'full' }
  if (!res.ok || !body.ok || !isServerFile(body.url)) return { error: 'failed' }
  void cacheCopy(body.url, blob)
  return { url: body.url }
}

/* Same data uploaded twice in one session → one request. */
const uploaded = new Map<string, Promise<string | null>>()

/** Upload an inline (data URL) file; resolves to its server URL or null (kept inline). */
export function uploadInline(src: string): Promise<string | null> {
  const known = uploaded.get(src)
  if (known) return known
  const job = (async () => {
    const blob = dataUrlToBlob(src)
    if (!blob) return null
    const r = await uploadFile(blob)
    return 'url' in r ? r.url : null
  })()
  uploaded.set(src, job)
  void job.then((url) => { if (!url) uploaded.delete(src) }) /* retry later */
  return job
}

/** Every inline file inside a value (record, field value, list…). */
export function collectInline(value: unknown, out: Set<string> = new Set(), depth = 0): Set<string> {
  if (depth > 8 || value == null) return out
  if (typeof value === 'string') { if (isInlineFile(value)) out.add(value); return out }
  if (Array.isArray(value)) { for (const v of value) collectInline(v, out, depth + 1); return out }
  if (typeof value === 'object') for (const v of Object.values(value as Record<string, unknown>)) collectInline(v, out, depth + 1)
  return out
}

/** A copy of `value` with inline files replaced by their server URLs (same object when nothing changed). */
export function replaceInline<T>(value: T, map: Map<string, string>, depth = 0): T {
  if (depth > 8 || value == null || !map.size) return value
  if (typeof value === 'string') return (map.get(value) ?? value) as T
  if (Array.isArray(value)) {
    let changed = false
    const next = value.map((v) => { const r = replaceInline(v, map, depth + 1); if (r !== v) changed = true; return r })
    return (changed ? next : value) as T
  }
  if (typeof value === 'object') {
    let changed = false
    const next: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      const r = replaceInline(v, map, depth + 1)
      if (r !== v) changed = true
      next[k] = r
    }
    return (changed ? next : value) as T
  }
  return value
}

/**
 * Upload every inline file found in `values`. Returns data URL → server URL
 * for the ones that made it (the rest stay inline and are retried later).
 */
export async function offloadInline(values: unknown[], limit = 40): Promise<Map<string, string>> {
  const inline = new Set<string>()
  for (const v of values) collectInline(v, inline)
  const map = new Map<string, string>()
  let n = 0
  for (const src of inline) {
    if (n++ >= limit) break
    const url = await uploadInline(src)
    if (!url) break /* offline / not signed in — stop and retry later */
    map.set(src, url)
  }
  return map
}
