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
import { getSyncRev, setSyncRev } from './profileFile'

export type PullMeta = { key: string; value: unknown; updatedAt: string; writeRev: number }
export type PullResult = { rev: number; companies: Company[]; meta: PullMeta[] }

/** Fetch everything the server changed after our cursor. Null = no server. */
export async function pullServerChanges(): Promise<PullResult | null> {
  try {
    const res = await fetch(`/api/sync?since=${getSyncRev()}`, { headers: { accept: 'application/json' } })
    if (!res.ok) return null
    const body = (await res.json()) as {
      ok?: boolean
      rev?: number
      companies?: { data?: unknown }[]
      meta?: PullMeta[]
    }
    if (!body.ok || typeof body.rev !== 'number') return null
    const companies = (Array.isArray(body.companies) ? body.companies : [])
      .map((entry) => entry.data as Company)
      .filter((c): c is Company => Boolean(c && typeof c === 'object' && typeof (c as Company).id === 'string'))
    /* Cursor first: the caller applies the returned set synchronously right
       after this resolves, so nothing can be lost in between. */
    setSyncRev(body.rev)
    return { rev: body.rev, companies, meta: Array.isArray(body.meta) ? body.meta : [] }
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
    setSyncRev(body.rev)
    return body.rev
  } catch {
    return null
  }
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
