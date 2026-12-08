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
import { advanceSyncRevAfterWrite, getSyncRev, setSyncRev } from './profileFile'

export type PullMeta = { key: string; value: unknown; updatedAt: string; writeRev: number }
export type PullResult = { rev: number; companies: Company[]; meta: PullMeta[]; deleted: { id: string; updatedAt: string }[] }

/** Fetch everything the server changed after our cursor. Null = no server. */
export async function pullServerChanges(): Promise<PullResult | null> {
  try {
    const res = await fetch(`/api/sync?since=${getSyncRev()}`, { headers: { accept: 'application/json' } })
    if (!res.ok) return null
    const body = (await res.json()) as {
      ok?: boolean
      rev?: number
      companies?: { data?: unknown; deleted?: boolean; updatedAt?: string }[]
      meta?: PullMeta[]
    }
    if (!body.ok || typeof body.rev !== 'number') return null
    const entries = (Array.isArray(body.companies) ? body.companies : []) as { data?: unknown; deleted?: boolean; updatedAt?: string }[]
    /* Tombstones (a company deleted on another device) travel separately. */
    const deleted = entries
      .filter((e) => e.deleted === true)
      .map((e) => ({ id: String((e.data as { id?: unknown } | null)?.id ?? ''), updatedAt: String(e.updatedAt ?? '') }))
      .filter((d) => d.id)
    const companies = entries
      .filter((e) => e.deleted !== true)
      .map((entry) => entry.data as Company)
      .filter((c): c is Company => Boolean(c && typeof c === 'object' && typeof (c as Company).id === 'string'))
    /* Cursor first: the caller applies the returned set synchronously right
       after this resolves, so nothing can be lost in between. */
    setSyncRev(body.rev)
    return { rev: body.rev, companies, meta: Array.isArray(body.meta) ? body.meta : [], deleted }
  } catch {
    return null
  }
}

export type PullResultV2 = { rev: number; records: PulledRecord[]; meta: PullMeta[]; conflicts: SyncConflict[] }

/**
 * Field-level pull: every record written after our cursor (deleted ones
 * included, with their write revision) plus conflict updates. Null = no server.
 */
export async function pullChanges(): Promise<PullResultV2 | null> {
  try {
    const res = await fetch(`/api/sync?since=${getSyncRev()}`, { headers: { accept: 'application/json' } })
    if (!res.ok) return null
    const body = (await res.json()) as {
      ok?: boolean
      rev?: number
      companies?: { id?: string; data?: unknown; deleted?: boolean; writeRev?: number }[]
      meta?: PullMeta[]
      conflicts?: SyncConflict[]
    }
    if (!body.ok || typeof body.rev !== 'number') return null
    const records: PulledRecord[] = (Array.isArray(body.companies) ? body.companies : []).map((e) => {
      const data = (e.data && typeof e.data === 'object' ? e.data : { id: e.id }) as Company
      if (!data.id && e.id) (data as { id: string }).id = e.id
      return { data, deleted: e.deleted === true, writeRev: e.writeRev }
    }).filter((r) => typeof r.data?.id === 'string')
    setSyncRev(body.rev)
    return { rev: body.rev, records, meta: Array.isArray(body.meta) ? body.meta : [], conflicts: Array.isArray(body.conflicts) ? body.conflicts : [] }
  } catch {
    return null
  }
}

/**
 * Full listing (since 0) — every record id the server knows, deleted ones
 * included. Used once per device + server to find records only this device
 * has. Does not move the incremental cursor.
 */
export async function listServerRecords(): Promise<{ rev: number; records: PulledRecord[]; instance: string | null } | null> {
  try {
    const res = await fetch('/api/sync?since=0', { headers: { accept: 'application/json' } })
    if (!res.ok) return null
    const body = (await res.json()) as { ok?: boolean; rev?: number; instance?: string; companies?: { id?: string; data?: unknown; deleted?: boolean; writeRev?: number }[] }
    if (!body.ok || typeof body.rev !== 'number') return null
    const records: PulledRecord[] = (Array.isArray(body.companies) ? body.companies : []).map((e) => {
      const data = (e.data && typeof e.data === 'object' ? e.data : { id: e.id }) as Company
      if (!data.id && e.id) (data as { id: string }).id = e.id
      return { data, deleted: e.deleted === true, writeRev: e.writeRev }
    }).filter((r) => typeof r.data?.id === 'string')
    return { rev: body.rev, records, instance: typeof body.instance === 'string' ? body.instance : null }
  } catch {
    return null
  }
}

/** Push the local record set. Returns the new server revision, or null. */
export async function pushServerChanges(companies: Company[]): Promise<number | null> {
  try {
    const res = await fetch('/api/sync', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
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
    const res = await fetch('/api/sync', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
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
