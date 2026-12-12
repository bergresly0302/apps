/**
 * Client for the shared layer store (`/api/shared/:collection`, see
 * scripts/shared-store.ts).
 *
 * Layers stay usable offline: every module keeps its own browser copy
 * (IndexedDB) and this helper reconciles that copy with the server whenever
 * the server is reachable:
 *
 *   - a layer on the server that this browser lacks (or holds an older
 *     version of) is downloaded into the browser copy;
 *   - a layer added while the server was unreachable is uploaded as soon as
 *     it is reachable again — nothing stays stranded on one device;
 *   - a layer that was shared but is no longer on the server was deleted on
 *     another device, so it is removed here too;
 *   - a deletion made while the server was unreachable is queued and sent
 *     later, so a deleted layer never comes back.
 *
 * Without a server (static hosting, offline) everything keeps working from
 * the browser copy alone.
 */
import { sessionHeaders } from './auth'

export type SharedCollection = 'overlays' | 'basemaps'

/** Minimum shape of a record kept in a shared collection. */
export interface SharedRecord {
  id: string
  createdAt: string
  /** Last metadata change on the server (rename / colour). */
  updatedAt?: string
  /** True once the record is on the server. */
  shared?: boolean
  text: string
}

export interface LocalCopy<T extends SharedRecord> {
  all: () => Promise<T[]>
  put: (record: T) => Promise<void>
  remove: (id: string) => Promise<void>
}

const PENDING_KEY = 'geocorp.shared.pendingDeletes.v1'
type Pending = { collection: SharedCollection; id: string }

const readPending = (): Pending[] => {
  try {
    const v = JSON.parse(localStorage.getItem(PENDING_KEY) ?? '[]') as unknown
    return Array.isArray(v) ? (v as Pending[]).filter((p) => p && typeof p.id === 'string') : []
  } catch { return [] }
}
const writePending = (list: Pending[]) => {
  try { localStorage.setItem(PENDING_KEY, JSON.stringify(list)) } catch { /* private mode */ }
}

const base = (collection: SharedCollection) => `/api/shared/${collection}`

/** Metadata list from the server, or null when there is no reachable server. */
export const listServer = async (collection: SharedCollection): Promise<Record<string, unknown>[] | null> => {
  try {
    const res = await fetch(base(collection), { headers: { accept: 'application/json', ...sessionHeaders() }, cache: 'no-store' })
    if (!res.ok) return null
    const ctype = res.headers.get('content-type') ?? ''
    if (!ctype.includes('json')) return null /* static host answered with index.html */
    const body = (await res.json()) as { ok?: boolean; items?: Record<string, unknown>[] }
    return body.ok && Array.isArray(body.items) ? body.items : null
  } catch {
    return null
  }
}

/** Upload a full record (data first, then metadata — it becomes visible only when complete). */
export const uploadRecord = async <T extends SharedRecord>(collection: SharedCollection, record: T): Promise<void> => {
  const { shared: _s, ...full } = record
  const data = await fetch(`${base(collection)}/${encodeURIComponent(record.id)}/data`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json', ...sessionHeaders() },
    body: JSON.stringify(full),
  })
  if (!data.ok) {
    const err = (await data.json().catch(() => ({}))) as { error?: string }
    throw new Error(err.error ?? `Upload failed (HTTP ${data.status})`)
  }
  const { text: _t, ...meta } = full
  const res = await fetch(`${base(collection)}/${encodeURIComponent(record.id)}`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json', ...sessionHeaders() },
    body: JSON.stringify(meta),
  })
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string }
    throw new Error(err.error ?? `Upload failed (HTTP ${res.status})`)
  }
}

export const patchRecord = async (collection: SharedCollection, id: string, patch: Record<string, unknown>): Promise<void> => {
  const res = await fetch(`${base(collection)}/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json', ...sessionHeaders() },
    body: JSON.stringify(patch),
  }).catch(() => null)
  if (res?.ok) return
  throw new Error(`Could not save ${collection} changes: the GeoCorp server did not confirm the change.`)
}

/** Delete on the server and fail visibly if the SQLite-backed service did not commit it. */
export const deleteRecord = async (collection: SharedCollection, id: string): Promise<void> => {
  const res = await fetch(`${base(collection)}/${encodeURIComponent(id)}`, { method: 'DELETE', headers: sessionHeaders() }).catch(() => null)
  if (res?.ok) return
  throw new Error(`Could not delete ${collection} item: the GeoCorp server did not confirm the change.`)
}

const fetchRecord = async <T extends SharedRecord>(collection: SharedCollection, id: string): Promise<T | null> => {
  try {
    const res = await fetch(`${base(collection)}/${encodeURIComponent(id)}/data`, { headers: { accept: 'application/json', ...sessionHeaders() }, cache: 'no-store' })
    if (!res.ok) return null
    return (await res.json()) as T
  } catch {
    return null
  }
}

const inFlight = new Map<SharedCollection, Promise<unknown>>()

/**
 * Reconcile the browser copy with the server and return the merged list.
 * Single-flight per collection — concurrent callers share one pass.
 */
export function reconcile<T extends SharedRecord>(collection: SharedCollection, local: LocalCopy<T>): Promise<T[]> {
  const running = inFlight.get(collection) as Promise<T[]> | undefined
  if (running) return running
  const run = (async (): Promise<T[]> => {
    const pendingAll = readPending()
    const pending = pendingAll.filter((p) => p.collection === collection)
    const items = await listServer(collection)
    const localAll = await local.all()
    const pendingIds = new Set(pending.map((p) => p.id))
    if (!items) return localAll.filter((r) => !pendingIds.has(r.id))

    /* 1. queued deletions first, so a deleted layer is never re-downloaded */
    const stillPending: Pending[] = pendingAll.filter((p) => p.collection !== collection)
    for (const p of pending) {
      try {
        const res = await fetch(`${base(collection)}/${encodeURIComponent(p.id)}`, { method: 'DELETE', headers: sessionHeaders() })
        if (!res.ok) stillPending.push(p)
      } catch { stillPending.push(p) }
    }
    writePending(stillPending)

    const serverById = new Map(items.filter((m) => !pendingIds.has(String(m.id))).map((m) => [String(m.id), m]))
    const byId = new Map(localAll.map((r) => [r.id, r]))
    const out = new Map<string, T>()

    /* 2. local records */
    for (const r of localAll) {
      if (pendingIds.has(r.id)) { await local.remove(r.id).catch(() => {}); continue }
      const remote = serverById.get(r.id)
      if (!remote) {
        if (r.shared) {
          /* shared before, gone now → deleted on another device */
          await local.remove(r.id).catch(() => {})
          continue
        }
        /* added while the server was unreachable → upload now */
        try {
          await uploadRecord(collection, r)
          const next = { ...r, shared: true }
          await local.put(next).catch(() => {})
          out.set(r.id, next)
        } catch {
          out.set(r.id, r)
        }
        continue
      }
      /* on both sides — adopt newer metadata (rename / colour) from the server */
      const remoteUpdated = String(remote.updatedAt ?? '')
      if (!r.shared || (remoteUpdated && remoteUpdated !== (r.updatedAt ?? ''))) {
        const { id: _id, size: _size, ...meta } = remote
        const next = { ...r, ...meta, shared: true } as T
        await local.put(next).catch(() => {})
        out.set(r.id, next)
      } else {
        out.set(r.id, r)
      }
    }

    /* 3. server records this browser does not have yet */
    for (const [id, meta] of serverById) {
      if (byId.has(id)) continue
      const full = await fetchRecord<T>(collection, id)
      if (!full) continue
      const next = { ...full, ...meta, shared: true } as T
      await local.put(next).catch(() => {})
      out.set(id, next)
    }
    return [...out.values()]
  })()
  inFlight.set(collection, run)
  void run.finally(() => inFlight.delete(collection))
  return run
}
