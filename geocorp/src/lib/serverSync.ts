/**
 * Server synchronization — pull/push against the SQLite-backed API
 * (`GET|POST /api/sync`, see scripts/profile-store.ts).
 *
 * The app stays local-first: localStorage/IndexedDB remain the instant UI
 * source, and this module exchanges record-level deltas with the server so
 * two devices converge:
 *
 *  - **Pull** everything written after the stored revision cursor and merge
 *    it into the local set with per-record last-write-wins (`updatedAt`).
 *  - **Push** the local record set; the server applies the same LWW rule.
 *  - The revision cursor lives in localStorage and advances on every pull,
 *    push and profile flush — it is what makes "since" queries cheap.
 *
 * No server (static hosting) → every call resolves null and the caller keeps
 * its previous behaviour.
 */
import type { Company } from './types'
import type { PulledRecord, SyncConflict } from './recordSync'
import { sessionHeaders } from './auth'
import { advanceSyncRevAfterWrite, getSyncRev, setSyncRev } from './profileFile'

async function fetchTimed(url: string, init: RequestInit = {}, timeoutMs = 20_000): Promise<Response> {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null
  try {
    return await fetch(url, { ...init, signal: controller?.signal ?? init.signal, cache: 'no-store' })
  } finally {
    if (timer !== null) clearTimeout(timer)
  }
}

export type PullMeta = { key: string; value: unknown; updatedAt: string; writeRev: number }
export type PullResult = { rev: number; companies: Company[]; meta: PullMeta[]; deleted: { id: string; updatedAt: string }[] }

type SyncEntry = { id?: string; data?: unknown; deleted?: boolean; updatedAt?: string; writeRev?: number }
type SyncPages = { rev: number; companies: SyncEntry[]; meta: PullMeta[]; conflicts: SyncConflict[] }

/** Fetch bounded server pages so a large registry never becomes one enormous JSON response. */
async function fetchSyncPages(since: number, timeoutMs = 30_000): Promise<SyncPages | null> {
  const companies: SyncEntry[] = []
  let meta: PullMeta[] = []
  let conflicts: SyncConflict[] = []
  let after = ''
  let through: number | null = null
  for (let page = 0; page < 100_000; page += 1) {
    const params = new URLSearchParams({ since: String(since), limit: '100' })
    if (after) params.set('after', after)
    if (through !== null) params.set('through', String(through))
    const res = await fetchTimed(`/api/sync?${params}`, { credentials: 'same-origin', headers: { accept: 'application/json', ...sessionHeaders() } }, timeoutMs)
    if (!res.ok) return null
    const body = await res.json() as {
      ok?: boolean; rev?: number; companies?: SyncEntry[]; meta?: PullMeta[]; conflicts?: SyncConflict[]
      hasMore?: boolean; nextAfter?: string
    }
    if (!body.ok || typeof body.rev !== 'number') return null
    if (through === null) {
      through = body.rev
      meta = Array.isArray(body.meta) ? body.meta : []
      conflicts = Array.isArray(body.conflicts) ? body.conflicts : []
    }
    const pageRows = Array.isArray(body.companies) ? body.companies : []
    companies.push(...pageRows)
    if (!body.hasMore) return { rev: through, companies, meta, conflicts }
    if (typeof body.nextAfter !== 'string' || body.nextAfter <= after) return null
    after = body.nextAfter
  }
  return null
}

/** Fetch everything the server changed after our cursor. Null = no server. */
export async function pullServerChanges(): Promise<PullResult | null> {
  try {
    const body = await fetchSyncPages(getSyncRev())
    if (!body) return null
    const deleted = body.companies
      .filter((entry) => entry.deleted)
      .map((entry) => ({ id: String((entry.data as { id?: unknown } | null)?.id ?? entry.id ?? ''), updatedAt: String(entry.updatedAt ?? '') }))
      .filter((entry) => entry.id)
    const companies = body.companies.filter((entry) => !entry.deleted)
      .map((entry) => entry.data as Company)
      .filter((company): company is Company => Boolean(company && typeof company === 'object' && typeof company.id === 'string'))
    setSyncRev(body.rev)
    return { rev: body.rev, companies, meta: body.meta, deleted }
  } catch { return null }
}

export type PullResultV2 = { rev: number; records: PulledRecord[]; meta: PullMeta[]; conflicts: SyncConflict[] }

/** Field-level delta pull, assembled from bounded server pages. */
export async function pullChanges(): Promise<PullResultV2 | null> {
  try {
    const body = await fetchSyncPages(getSyncRev())
    if (!body) return null
    const records: PulledRecord[] = body.companies.map((entry) => {
      const data = (entry.data && typeof entry.data === 'object' ? entry.data : { id: entry.id }) as Company
      if (!data.id && entry.id) (data as { id: string }).id = entry.id
      return { data, deleted: entry.deleted === true, writeRev: entry.writeRev }
    }).filter((record) => typeof record.data?.id === 'string')
    setSyncRev(body.rev)
    return { rev: body.rev, records, meta: body.meta, conflicts: body.conflicts }
  } catch { return null }
}

/** Full server listing, fetched in bounded pages; does not advance the delta cursor. */
export async function listServerRecords(): Promise<{ rev: number; records: PulledRecord[]; instance: string | null } | null> {
  try {
    const body = await fetchSyncPages(0, 30_000)
    if (!body) return null
    const records: PulledRecord[] = body.companies.map((entry) => {
      const data = (entry.data && typeof entry.data === 'object' ? entry.data : { id: entry.id }) as Company
      if (!data.id && entry.id) (data as { id: string }).id = entry.id
      return { data, deleted: entry.deleted === true, writeRev: entry.writeRev }
    }).filter((record) => typeof record.data?.id === 'string')
    return { rev: body.rev, records, instance: null }
  } catch { return null }
}

/** Push the local record set. Returns the new server revision, or null. */
export async function pushServerChanges(companies: Company[]): Promise<number | null> {
  try {
    const res = await fetchTimed('/api/sync', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json', accept: 'application/json', ...sessionHeaders() },
      body: JSON.stringify({
        companies: companies.map((c) => ({ id: c.id, data: c, updatedAt: c.updatedAt })),
      }),
    })
    if (!res.ok) return null
    const body = (await res.json()) as { ok?: boolean; rev?: number }
    if (!body.ok || typeof body.rev !== 'number') return null
    advanceSyncRevAfterWrite(body.rev)
    return body.rev
  } catch {
    return null
  }
}

/* ------------------------------ tombstones ------------------------------ */
/** Deletions not yet acknowledged by the server — retried on every sync so a
 *  company deleted while offline is still removed everywhere later. */
const TOMBSTONE_KEY = 'geocorp.sync.tombstones.v1'

export const pendingTombstones = (): { id: string; updatedAt: string }[] => {
  try {
    const list = JSON.parse(localStorage.getItem(TOMBSTONE_KEY) ?? '[]') as { id: string; updatedAt: string }[]
    return Array.isArray(list) ? list.filter((t) => t && typeof t.id === 'string') : []
  } catch {
    return []
  }
}

const saveTombstones = (list: { id: string; updatedAt: string }[]) => {
  try { localStorage.setItem(TOMBSTONE_KEY, JSON.stringify(list)) } catch { /* private mode */ }
}

export const queueTombstones = (ids: string[]): void => {
  const at = new Date().toISOString()
  const rest = pendingTombstones().filter((t) => !ids.includes(t.id))
  saveTombstones([...rest, ...ids.map((id) => ({ id, updatedAt: at }))])
}

/** Send queued deletions. Resolves true when the server took them (or none were queued). */
export async function pushTombstones(): Promise<boolean> {
  const list = pendingTombstones()
  if (!list.length) return true
  try {
    const res = await fetchTimed('/api/sync', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json', accept: 'application/json', ...sessionHeaders() },
      body: JSON.stringify({ companies: list.map((t) => ({ id: t.id, data: { id: t.id, deleted: true, updatedAt: t.updatedAt }, updatedAt: t.updatedAt })) }),
    })
    if (!res.ok) return false
    const body = (await res.json()) as { ok?: boolean; rev?: number }
    if (!body.ok) return false
    if (typeof body.rev === 'number') advanceSyncRevAfterWrite(body.rev)
    /* Keep tombstones queued after this snapshot was taken. */
    const sent = new Set(list.map((t) => `${t.id}|${t.updatedAt}`))
    saveTombstones(pendingTombstones().filter((t) => !sent.has(`${t.id}|${t.updatedAt}`)))
    return true
  } catch {
    return false
  }
}

/** Apply deletions from other devices: a tombstone wins over an older local copy. */
export function applyServerDeletions(local: Company[], deleted: { id: string; updatedAt: string }[]): { merged: Company[]; changed: boolean } {
  if (!deleted.length) return { merged: local, changed: false }
  const kill = new Map(deleted.map((d) => [d.id, Date.parse(d.updatedAt) || 0]))
  const merged = local.filter((c) => {
    const at = kill.get(c.id)
    return at === undefined || (Date.parse(c.updatedAt ?? '') || 0) > at
  })
  return { merged: merged.length === local.length ? local : merged, changed: merged.length !== local.length }
}

/**
 * Per-record last-write-wins merge. Pure — exported for tests.
 * Returns the original array reference when nothing changed.
 */
export function mergeServerCompanies(
  local: Company[],
  incoming: Company[],
): { merged: Company[]; adopted: number; changed: boolean } {
  if (!incoming.length) return { merged: local, adopted: 0, changed: false }
  const map = new Map(local.map((c) => [c.id, c]))
  let adopted = 0
  for (const inc of incoming) {
    const current = map.get(inc.id)
    if (!current) {
      map.set(inc.id, inc)
      adopted += 1
      continue
    }
    const incomingAt = Date.parse(inc.updatedAt ?? '') || 0
    const currentAt = Date.parse(current.updatedAt ?? '') || 0
    if (incomingAt > currentAt) {
      map.set(inc.id, inc)
      adopted += 1
    }
  }
  if (!adopted) return { merged: local, adopted: 0, changed: false }
  const merged = local.map((c) => map.get(c.id) ?? c)
  const localIds = new Set(local.map((c) => c.id))
  for (const [id, record] of map) {
    if (!localIds.has(id)) merged.push(record)
  }
  return { merged, adopted, changed: true }
}
