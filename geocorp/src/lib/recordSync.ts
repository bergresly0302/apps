/**
 * Record synchronization v2 — field-level, conflict-safe, automatic.
 *
 * What changed compared to the first sync design:
 *  - Only the fields you actually edited are sent (not every company on every
 *    save), so saving stays fast with thousands of records and photos.
 *  - Device clocks no longer matter: the server assigns revisions, and each
 *    edited field travels with `base` — the server revision this device had
 *    seen when the edit started. If another device changed the same field to
 *    a different value meanwhile, nothing is overwritten: the server keeps
 *    its value and records a CONFLICT that every device shows on the
 *    Synchronization page until someone chooses which value to keep.
 *  - Edits to different fields of one record merge cleanly.
 *  - A deletion cannot silently destroy an edit made elsewhere (and an edit
 *    cannot silently resurrect a deleted record) — both become conflicts.
 *
 * The queue metadata is mirrored through volatile localStorage only as a
 * synchronous runtime view; diskState commits it to the authenticated
 * project's SQLite client-state table. Field names are serialized as tuple
 * values (not object keys) so secret-field names never look like stored
 * credentials. Sending is retried automatically with growing pauses and when
 * connectivity returns.
 */
import type { Company } from './types'
import { getSyncRev } from './profileFile'
import { sessionHeaders } from './auth'
import { hydrateDiskState } from './diskState'

const DIRTY_KEY = 'geocorp.sync.dirty.v2'
const CONFLICTS_KEY = 'geocorp.sync.conflicts.v1'
const DEVICE_KEY = 'geocorp.device.v1'
const HISTORY_KEY = 'geocorp.sync.history.v1'

/** Fields describing the local copy — never sent as edits, never conflict. */
export const LOCAL_ONLY_FIELDS = new Set(['id', 'syncState', 'updatedAt', 'recordVersion'])
export const DELETED_FIELD = '__deleted__'

export interface DirtyEntry {
  /** Server revision this device had seen when the first unsent edit was made. */
  base: number
  /** Edited field → edit stamp (bumped on every edit; cleared only if unchanged since sending). */
  fields: Record<string, number>
  created?: boolean
  deleted?: boolean
}

export interface SyncConflict {
  id: string
  companyId: string
  field: string
  localValue: unknown
  serverValue: unknown
  device: string
  actor: string
  createdAt: string
  resolved: boolean
  resolution: string | null
}

export interface SyncHistoryItem { at: string; kind: 'sent' | 'received' | 'conflict' | 'error' | 'resolved'; count: number; message?: string }

/* ------------------------------- storage -------------------------------- */
const readJson = <T,>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    const v = JSON.parse(raw) as T
    return v ?? fallback
  } catch {
    return fallback
  }
}
const writeJson = (key: string, value: unknown) => {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* quota — kept in memory below */ }
}

type DirtySnapshot = { version: 1; entries: { id: string; base: number; fields: [string, number][]; created?: boolean; deleted?: boolean }[] }
const decodeDirty = (value: unknown): Record<string, DirtyEntry> => {
  if (!value || typeof value !== 'object') return {}
  const decoded: Record<string, DirtyEntry> = {}
  const asEntry = (raw: unknown): DirtyEntry | null => {
    if (!raw || typeof raw !== 'object') return null
    const entry = raw as Record<string, unknown>
    const fields: Record<string, number> = {}
    if (Array.isArray(entry.fields)) {
      for (const pair of entry.fields) {
        if (Array.isArray(pair) && typeof pair[0] === 'string' && typeof pair[1] === 'number') fields[pair[0]] = pair[1]
      }
    } else if (entry.fields && typeof entry.fields === 'object') {
      /* Legacy v2 browser cache, migrated immediately to the DB-safe tuple form. */
      for (const [key, value] of Object.entries(entry.fields as Record<string, unknown>)) if (typeof value === 'number') fields[key] = value
    }
    if (typeof entry.base !== 'number') return null
    return {
      base: entry.base,
      fields,
      ...(entry.created === true ? { created: true } : {}),
      ...(entry.deleted === true ? { deleted: true } : {}),
    }
  }
  const record = value as Record<string, unknown>
  if (Array.isArray(record.entries)) {
    for (const item of record.entries) {
      if (!item || typeof item !== 'object' || typeof (item as Record<string, unknown>).id !== 'string') continue
      const row = item as Record<string, unknown>
      const entry = asEntry(row)
      if (entry) decoded[row.id as string] = entry
    }
    return decoded
  }
  for (const [id, raw] of Object.entries(record)) {
    const entry = asEntry(raw)
    if (entry) decoded[id] = entry
  }
  return decoded
}
const readDirty = (): Record<string, DirtyEntry> => {
  try {
    const raw = localStorage.getItem(DIRTY_KEY)
    return raw ? decodeDirty(JSON.parse(raw)) : {}
  } catch { return {} }
}
let dirty: Record<string, DirtyEntry> = readDirty()
let conflicts: SyncConflict[] = readJson<SyncConflict[]>(CONFLICTS_KEY, []).filter((c) => c && !c.resolved)
let history: SyncHistoryItem[] = readJson<SyncHistoryItem[]>(HISTORY_KEY, [])
let stamp = Math.max(1, ...Object.values(dirty).flatMap((entry) => Object.values(entry.fields).map((value) => value + 1)))
const saveDirty = () => {
  const snapshot: DirtySnapshot = {
    version: 1,
    entries: Object.entries(dirty).map(([id, entry]) => ({
      id,
      base: entry.base,
      fields: Object.entries(entry.fields),
      ...(entry.created ? { created: true } : {}),
      ...(entry.deleted ? { deleted: true } : {}),
    })),
  }
  try { localStorage.setItem(DIRTY_KEY, JSON.stringify(snapshot)) } catch { /* retained in memory; disk-state notice reports DB failures */ }
}
/* Force old localStorage-format queue entries through the canonical, database-safe serializer. */
try { if (localStorage.getItem(DIRTY_KEY) !== null) saveDirty() } catch { /* storage is unavailable during server rendering */ }

function mergeDirty(confirmed: Record<string, DirtyEntry>, live: Record<string, DirtyEntry>): Record<string, DirtyEntry> {
  const merged: Record<string, DirtyEntry> = {}
  for (const id of new Set([...Object.keys(confirmed), ...Object.keys(live)])) {
    const saved = confirmed[id]
    const current = live[id]
    if (!saved) { merged[id] = current; continue }
    if (!current) { merged[id] = saved; continue }
    merged[id] = {
      base: current.base,
      fields: { ...saved.fields, ...current.fields },
      ...(current.created || saved.created ? { created: true } : {}),
      ...(current.deleted || saved.deleted ? { deleted: true } : {}),
    }
  }
  return merged
}

if (typeof window !== 'undefined') {
  window.addEventListener('geocorp:session-ended', () => {
    dirty = {}
    setStatus({})
  })
  window.addEventListener('geocorp:session-ready', () => {
    void hydrateDiskState().then(() => {
      dirty = mergeDirty(readDirty(), dirty)
      stamp = Math.max(stamp, ...Object.values(dirty).flatMap((entry) => Object.values(entry.fields).map((value) => value + 1)))
      saveDirty()
      setStatus({})
    })
  })
}

/** First run of this engine on a browser that has records marked "pending":
 *  queue them (all fields) so nothing typed before the upgrade is lost. */
export function adoptLegacyPending(companies: Company[]): void {
  try {
    if (localStorage.getItem(DIRTY_KEY) !== null) return
  } catch { return }
  const base = getSyncRev()
  for (const c of companies) {
    if (c.syncState !== 'pending') continue
    const fields: Record<string, number> = {}
    for (const k of Object.keys(c)) if (!LOCAL_ONLY_FIELDS.has(k)) fields[k] = stamp++
    dirty[c.id] = { base, fields }
  }
  saveDirty()
}

/** Queue whole records the server has never seen (first sync of a device / a new server). */
export function queueWhole(companies: Company[]): number {
  const base = getSyncRev()
  let n = 0
  for (const c of companies) {
    if (dirty[c.id]) continue
    const fields: Record<string, number> = {}
    for (const k of Object.keys(c)) if (!LOCAL_ONLY_FIELDS.has(k)) fields[k] = stamp++
    dirty[c.id] = { base, fields, created: true }
    n++
  }
  if (n) { saveDirty(); setStatus({}) }
  return n
}

/**
 * Reconstruct unsent records from the offline snapshot after a reload. Unlike
 * queueWhole(), this may include ids that already exist on the server; the
 * ordinary conflict-aware sync path decides which fields can be applied.
 */
export function adoptCachedPending(companies: Company[]): number {
  const base = getSyncRev()
  let added = 0
  for (const company of companies) {
    if (company.syncState !== 'pending' || dirty[company.id]) continue
    const fields: Record<string, number> = {}
    for (const key of Object.keys(company)) if (!LOCAL_ONLY_FIELDS.has(key)) fields[key] = stamp++
    dirty[company.id] = { base, fields, created: true }
    added++
  }
  if (added) { saveDirty(); setStatus({}) }
  return added
}

export function deviceId(): string {
  try {
    let id = localStorage.getItem(DEVICE_KEY)
    if (!id) {
      id = `dev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
      localStorage.setItem(DEVICE_KEY, id)
    }
    return id
  } catch {
    return 'dev-memory'
  }
}

/* ------------------------------- status --------------------------------- */
export type SyncState = 'saved' | 'saving' | 'offline' | 'error' | 'local'
export interface SyncStatus {
  state: SyncState
  pending: number
  conflicts: number
  error: string | null
  lastSentAt: string | null
  nextRetryAt: number | null
}
let status: SyncStatus = { state: 'saved', pending: Object.keys(dirty).length, conflicts: conflicts.length, error: null, lastSentAt: null, nextRetryAt: null }
const listeners = new Set<() => void>()
export const onSyncStatus = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn) } }
export const getSyncStatus = (): SyncStatus => status
const setStatus = (patch: Partial<SyncStatus>) => {
  status = { ...status, ...patch, pending: Object.keys(dirty).length, conflicts: conflicts.length }
  listeners.forEach((fn) => fn())
}
export const refreshSyncStatus = () => setStatus({})

export const getHistory = (): SyncHistoryItem[] => history
const note = (item: Omit<SyncHistoryItem, 'at'>) => {
  history = [{ ...item, at: new Date().toISOString() }, ...history].slice(0, 40)
  writeJson(HISTORY_KEY, history)
}

/* ---------------------------- dirty tracking ---------------------------- */
const same = (a: unknown, b: unknown) => a === b || JSON.stringify(a ?? null) === JSON.stringify(b ?? null)

/** Record objects that came from the server (or were produced by a merge) — never re-marked as local edits. */
export const remoteObjects = new WeakSet<object>()
/** Ids removed because the SERVER deleted them — not local deletions. */
export const remoteRemovals = new Set<string>()

/**
 * Compare two renders of the record list and queue what the user changed.
 * Called from the store's persistence effect, so EVERY mutation path
 * (edit, import, photos, archive, duplicate, delete, rollback) is covered.
 */
export function trackChanges(prev: Company[], next: Company[]): boolean {
  if (prev === next) return false
  const before = new Map(prev.map((c) => [c.id, c]))
  const base = getSyncRev()
  let touched = false
  const seen = new Set<string>()
  for (const c of next) {
    seen.add(c.id)
    const old = before.get(c.id)
    if (old === c || remoteObjects.has(c)) continue
    if (!old) {
      const fields: Record<string, number> = {}
      for (const k of Object.keys(c)) if (!LOCAL_ONLY_FIELDS.has(k)) fields[k] = stamp++
      const existing = dirty[c.id]
      dirty[c.id] = { base: existing?.base ?? base, fields: { ...existing?.fields, ...fields }, created: !existing || existing.created }
      touched = true
      continue
    }
    const keys = new Set([...Object.keys(old), ...Object.keys(c)])
    let entry: DirtyEntry | undefined = dirty[c.id]
    for (const k of keys) {
      if (LOCAL_ONLY_FIELDS.has(k)) continue
      const a = (old as unknown as Record<string, unknown>)[k]
      const b = (c as unknown as Record<string, unknown>)[k]
      if (same(a, b)) continue
      if (!entry) entry = dirty[c.id] = { base, fields: {} }
      entry.fields[k] = stamp++
      touched = true
    }
  }
  for (const [id] of before) {
    if (seen.has(id)) continue
    if (remoteRemovals.has(id)) { remoteRemovals.delete(id); delete dirty[id]; continue }
    const existing = dirty[id]
    if (existing?.created) delete dirty[id] /* never reached the server — nothing to delete there */
    else dirty[id] = { base: existing?.base ?? base, fields: {}, deleted: true }
    touched = true
  }
  if (touched) { saveDirty(); setStatus({}) }
  return touched
}

export const dirtyIds = (): string[] => Object.keys(dirty)
export const dirtyEntry = (id: string): DirtyEntry | undefined => dirty[id]
export const pendingCount = () => Object.keys(dirty).length
/** Forget queued edits (used by "clear this browser's data" and after a restore). */
export function clearQueue(): void {
  dirty = {}
  conflicts = []
  saveDirty()
  writeJson(CONFLICTS_KEY, conflicts)
  setStatus({})
}

/* ------------------------------ conflicts ------------------------------- */
export const getConflicts = (): SyncConflict[] => conflicts
export const conflictedIds = (): Set<string> => new Set(conflicts.map((c) => c.companyId))

/** Apply conflict rows from the server (open ones are added/updated, resolved ones dropped). */
export function applyServerConflicts(rows: SyncConflict[] | undefined): boolean {
  if (!rows?.length) return false
  const map = new Map(conflicts.map((c) => [c.id, c]))
  let changed = false
  for (const row of rows) {
    if (row.resolved) { if (map.delete(row.id)) changed = true; continue }
    const prev = map.get(row.id)
    if (!prev || JSON.stringify(prev) !== JSON.stringify(row)) { map.set(row.id, row); changed = true }
  }
  if (changed) {
    conflicts = [...map.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    writeJson(CONFLICTS_KEY, conflicts)
    setStatus({})
  }
  return changed
}

export async function resolveConflictOnServer(id: string, keep: 'local' | 'server', actor: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(`/api/conflicts/${encodeURIComponent(id)}/resolve`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...sessionHeaders() },
      body: JSON.stringify({ keep, device: deviceId(), actor }),
    })
    const body = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string }
    if (!res.ok || !body.ok) return { ok: false, error: body.error ?? `HTTP ${res.status}` }
    conflicts = conflicts.filter((c) => c.id !== id)
    writeJson(CONFLICTS_KEY, conflicts)
    note({ kind: 'resolved', count: 1 })
    setStatus({})
    return { ok: true }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) }
  }
}

/* --------------------------------- merge -------------------------------- */
export type PulledRecord = { data: Company | null; deleted: boolean; writeRev?: number }

/**
 * Merge server records into the local list: the server is authoritative for
 * every field this device has NOT edited; unsent local edits stay on top
 * (they are sent next and the server decides). Pure apart from marking the
 * produced objects as remote.
 */
export function mergePulled(local: Company[], incoming: PulledRecord[]): { merged: Company[]; changed: boolean } {
  if (!incoming.length) return { merged: local, changed: false }
  const map = new Map(local.map((c) => [c.id, c]))
  const order = local.map((c) => c.id)
  const conflicted = conflictedIds()
  let changed = false
  for (const inc of incoming) {
    const id = inc.data?.id
    if (!id) continue
    const current = map.get(id)
    const entry = dirty[id]
    if (inc.deleted) {
      if (!current) continue
      if (entry && !entry.deleted && Object.keys(entry.fields).length) continue /* our edit goes up; the server raises a conflict */
      map.delete(id)
      remoteRemovals.add(id)
      delete dirty[id]
      changed = true
      continue
    }
    if (entry?.deleted) continue /* our deletion is queued */
    let next: Company = { ...(inc.data as Company) }
    /* The server sync API redacts the company password from every pull and
       push echo (the value never persists server-side). A redacted copy must
       never wipe what this device already holds — the registry, record and map
       views display the password from the local value. */
    if (current && !next.password && current.password) next.password = current.password
    if (current && entry) {
      for (const field of Object.keys(entry.fields)) {
        ;(next as unknown as Record<string, unknown>)[field] = (current as unknown as Record<string, unknown>)[field]
      }
      next.syncState = 'pending'
    } else {
      next.syncState = conflicted.has(id) ? 'conflict' : 'synced'
    }
    if (current && same({ ...current, syncState: undefined }, { ...next, syncState: undefined }) && current.syncState === next.syncState) continue
    remoteObjects.add(next)
    if (!current) order.push(id)
    map.set(id, next)
    changed = true
  }
  if (!changed) return { merged: local, changed: false }
  saveDirty()
  const merged = order.map((id) => map.get(id)).filter((c): c is Company => Boolean(c))
  return { merged, changed: true }
}

/** Re-label records' syncState from the queue + conflicts (objects marked remote). */
export function relabel(list: Company[]): Company[] {
  const conflicted = conflictedIds()
  let changed = false
  const out = list.map((c) => {
    const want: Company['syncState'] = dirty[c.id] ? 'pending' : conflicted.has(c.id) ? 'conflict' : 'synced'
    if (c.syncState === want) return c
    changed = true
    const next = { ...c, syncState: want }
    remoteObjects.add(next)
    return next
  })
  return changed ? out : list
}

/* --------------------------------- push --------------------------------- */
export type PushResultRow = { id: string; status: string; record: Company | null; deleted: boolean; writeRev: number; conflicts: SyncConflict[] }
export type PushOutcome =
  | { ok: true; sent: number; results: PushResultRow[]; rev: number }
  | { ok: false; error: string; status?: number; offline?: boolean; sent?: number; results?: PushResultRow[]; rev?: number }

const buildChanges = (companies: Company[]) => {
  const byId = new Map(companies.map((c) => [c.id, c]))
  const snapshot: Record<string, DirtyEntry> = JSON.parse(JSON.stringify(dirty))
  const changes: Record<string, unknown>[] = []
  for (const [id, entry] of Object.entries(snapshot)) {
    if (entry.deleted) { changes.push({ id, base: entry.base, deleted: true }); continue }
    const record = byId.get(id)
    if (!record) { delete snapshot[id]; continue }
    const data: Record<string, unknown> = { ...record }
    delete data.syncState
    changes.push({ id, base: entry.base, data, changed: Object.keys(entry.fields) })
  }
  return { changes, snapshot }
}

/** Send queued edits in bounded requests to keep large imports and syncs responsive. */
export async function pushQueued(companies: Company[], actor: string): Promise<PushOutcome> {
  const { changes, snapshot } = buildChanges(companies)
  if (!changes.length) return { ok: true, sent: 0, results: [], rev: getSyncRev() }
  const allResults: PushResultRow[] = []
  let rev = getSyncRev()
  let sentCount = 0
  const maxRecords = 100
  const maxPayloadBytes = 4 * 1024 * 1024
  const batches: Record<string, unknown>[][] = []
  let batch: Record<string, unknown>[] = []
  let batchBytes = 0
  for (const change of changes) {
    const bytes = new TextEncoder().encode(JSON.stringify(change)).byteLength
    if (batch.length && (batch.length >= maxRecords || batchBytes + bytes > maxPayloadBytes)) {
      batches.push(batch)
      batch = []
      batchBytes = 0
    }
    batch.push(change)
    batchBytes += bytes
  }
  if (batch.length) batches.push(batch)

  const clearCommitted = (committed: Record<string, unknown>[]) => {
    /* Clear only fields included in this confirmed batch; edits made in flight
       keep their newer stamps and remain queued for the next request. */
    for (const change of committed) {
      const id = String(change.id)
      const sent = snapshot[id]
      const now = dirty[id]
      if (!sent || !now) continue
      if (sent.deleted) { if (now.deleted) delete dirty[id]; continue }
      for (const [field, stamp] of Object.entries(sent.fields)) {
        if ((change.changed as string[] | undefined)?.includes(field) && now.fields[field] === stamp) delete now.fields[field]
      }
      if (!Object.keys(now.fields).length && !now.deleted) delete dirty[id]
      else now.created = false
    }
    saveDirty()
  }

  for (const changesBatch of batches) {
    let res: Response
    let body: { ok?: boolean; rev?: number; results?: PushResultRow[]; error?: string } | null
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
    const timeout = controller ? setTimeout(() => controller.abort(), 30_000) : null
    try {
      res = await fetch('/api/sync', {
        method: 'POST',
        credentials: 'same-origin',
        signal: controller?.signal,
        headers: { 'content-type': 'application/json', accept: 'application/json', ...sessionHeaders() },
        body: JSON.stringify({ device: deviceId(), actor, changes: changesBatch }),
        cache: 'no-store',
      })
      body = await res.json().catch(() => null) as typeof body
    } catch (e) {
      const error = e instanceof Error && e.name === 'AbortError' ? 'Sync request timed out after 30 seconds' : e instanceof Error ? e.message : String(e)
      return { ok: false, error, offline: true, sent: sentCount, results: allResults, rev }
    } finally {
      if (timeout !== null) clearTimeout(timeout)
    }
    if (!res.ok || !body?.ok || !Array.isArray(body.results)) {
      return {
        ok: false, status: res.status, sent: sentCount, results: allResults, rev,
        error: body?.error ?? (res.status === 507 ? 'The server disk is full' : `HTTP ${res.status}`),
      }
    }
    clearCommitted(changesBatch)
    sentCount += changesBatch.length
    allResults.push(...body.results)
    rev = body.rev ?? rev
    const newConflicts = body.results.flatMap((r) => r.conflicts ?? [])
    if (newConflicts.length) { applyServerConflicts(newConflicts); note({ kind: 'conflict', count: newConflicts.length }) }
    note({ kind: 'sent', count: changesBatch.length })
    setStatus({ lastSentAt: new Date().toISOString() })
  }
  return { ok: true, sent: sentCount, results: allResults, rev }
}

/** Last-chance send while the page is closing (the queue stays; a repeat is harmless). */
export function beaconQueued(companies: Company[], actor: string): void {
  try {
    const { changes } = buildChanges(companies)
    if (!changes.length) return
    navigator.sendBeacon?.('/api/sync', new Blob([JSON.stringify({ device: deviceId(), actor, changes })], { type: 'application/json' }))
  } catch { /* best effort */ }
}

export const noteReceived = (count: number) => { if (count) note({ kind: 'received', count }) }
export const noteError = (message: string) => note({ kind: 'error', count: 0, message })
export const setSyncState = (state: SyncState, extra?: Partial<SyncStatus>) => setStatus({ state, ...extra })
