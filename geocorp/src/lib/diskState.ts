import { replaceVolatileStorage, snapshotVolatileStorage, subscribeVolatileStorage } from './volatileStorage'
import { sessionHeaders } from './auth'

const PROFILE_KEYS = new Set([
  'geocorp.records.v1', 'geocorp.fields.v1', 'geocorp.categories.v1', 'geocorp.prefs.v1',
  'geocorp.raster.hidden.v1', 'geocorp.raster.hiddenStreaming.v1', 'geocorp.raster.kindOverrides.v1',
  'geocorp.roles.v1', 'geocorp.organization.v1',
])
/* These cursors describe this browser's local snapshot. Replicating them to
   server device-state can make a cleared browser believe it already loaded
   rows it no longer has, causing boot to skip its required full reconciliation. */
const DEVICE_LOCAL_KEYS = new Set([
  'geocorp.sync.rev.v1',
  'geocorp.sync.reconciled.v2',
  'geocorp.server.instance.v1',
  'geocorp.sync.lastAt.v1',
])
const forbiddenKey = (key: string) => !key.startsWith('geocorp.') || PROFILE_KEYS.has(key) || DEVICE_LOCAL_KEYS.has(key) ||
  /^geocorp\.(?:accounts|session|resets|auth)(?:\.|$)/i.test(key) ||
  /(?:^|\.)(?:pass(?:word|hash)?|credential|secret|token)(?:\.|$)/i.test(key)
const mergeDirtyQueue = (localRaw: string, serverRaw: string): string => {
  type Entry = { base: number; fields: Map<string, number>; created?: true; deleted?: true }
  const decode = (raw: string): Map<string, Entry> => {
    const out = new Map<string, Entry>()
    try {
      const root = JSON.parse(raw) as Record<string, unknown>
      const rows: [string, unknown][] = Array.isArray(root.entries)
        ? root.entries.flatMap((item) => item && typeof item === 'object' && typeof (item as { id?: unknown }).id === 'string'
          ? [[(item as { id: string }).id, item] as [string, unknown]] : [])
        : Object.entries(root)
      for (const [id, value] of rows) {
        if (!value || typeof value !== 'object') continue
        const item = value as Record<string, unknown>
        if (typeof item.base !== 'number') continue
        const fields = new Map<string, number>()
        if (Array.isArray(item.fields)) {
          for (const pair of item.fields) if (Array.isArray(pair) && typeof pair[0] === 'string' && typeof pair[1] === 'number') fields.set(pair[0], pair[1])
        } else if (item.fields && typeof item.fields === 'object') {
          for (const [key, stamp] of Object.entries(item.fields as Record<string, unknown>)) if (typeof stamp === 'number') fields.set(key, stamp)
        }
        out.set(id, { base: item.base, fields, ...(item.created === true ? { created: true } : {}), ...(item.deleted === true ? { deleted: true } : {}) })
      }
    } catch { /* invalid snapshots are ignored in favor of the other copy */ }
    return out
  }
  const merged = decode(serverRaw)
  for (const [id, local] of decode(localRaw)) {
    const server = merged.get(id)
    if (!server) { merged.set(id, local); continue }
    for (const [field, stamp] of local.fields) server.fields.set(field, Math.max(stamp, server.fields.get(field) ?? 0))
    server.base = Math.min(server.base, local.base)
    if (local.created) server.created = true
    if (local.deleted) server.deleted = true
  }
  return JSON.stringify({ version: 1, entries: [...merged].map(([id, entry]) => ({
    id, base: entry.base, fields: [...entry.fields],
    ...(entry.created ? { created: true } : {}), ...(entry.deleted ? { deleted: true } : {}),
  })) })
}

const containsSecret = (value: unknown): boolean => {
  if (!value || typeof value !== 'object') return false
  if (Array.isArray(value)) return value.some(containsSecret)
  return Object.entries(value as Record<string, unknown>).some(([key, child]) =>
    /password|passhash|credential|secret|token/i.test(key) || containsSecret(child))
}

let ready = false
let flushing: Promise<void> | null = null
let hydrating: Promise<boolean> | null = null
let unsubscribeStorage: (() => void) | null = null
let scheduled = false
let writeFailures = 0
let retryTimer: number | undefined
let lastError: string | null = null
const pending = new Map<string, string | null>()
const listeners = new Set<() => void>()
const OUTBOX_DB = 'geocorp-device-outbox'
const OUTBOX_STORE = 'pending'
let outboxDb: Promise<IDBDatabase | null> | null = null
let outboxWrite: Promise<void> = Promise.resolve()

const openOutbox = (): Promise<IDBDatabase | null> => {
  if (outboxDb) return outboxDb
  outboxDb = new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') { resolve(null); return }
    try {
      const request = indexedDB.open(OUTBOX_DB, 1)
      request.onupgradeneeded = () => { if (!request.result.objectStoreNames.contains(OUTBOX_STORE)) request.result.createObjectStore(OUTBOX_STORE) }
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => resolve(null)
      request.onblocked = () => resolve(null)
    } catch { resolve(null) }
  })
  return outboxDb
}

const persistOutbox = (): Promise<void> => {
  const copy = [...pending]
  outboxWrite = outboxWrite.then(async () => {
    const db = await openOutbox()
    if (!db) return
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(OUTBOX_STORE, 'readwrite')
        const store = tx.objectStore(OUTBOX_STORE)
        store.clear()
        store.put(copy, 'pending')
        tx.oncomplete = () => resolve()
        tx.onerror = () => resolve()
        tx.onabort = () => resolve()
      } catch { resolve() }
    })
  }).catch(() => undefined)
  return outboxWrite
}

const restoreOutbox = async (): Promise<void> => {
  await outboxWrite
  const db = await openOutbox()
  if (!db) return
  await new Promise<void>((resolve) => {
    try {
      const request = db.transaction(OUTBOX_STORE, 'readonly').objectStore(OUTBOX_STORE).get('pending')
      request.onsuccess = () => {
        if (Array.isArray(request.result)) for (const item of request.result) {
          if (!Array.isArray(item) || typeof item[0] !== 'string' || forbiddenKey(item[0])) continue
          const [key, value] = item as [string, string | null]
          if (value !== null && typeof value !== 'string') continue
          if (value !== null) {
            try { if (containsSecret(JSON.parse(value))) continue } catch { /* plain preference */ }
            try { localStorage.setItem(key, value) } catch { /* keep IndexedDB queue even if the sync facade cannot be hydrated */ }
          } else {
            try { localStorage.removeItem(key) } catch { /* blocked */ }
          }
          pending.set(key, value)
        }
        resolve()
      }
      request.onerror = () => resolve()
    } catch { resolve() }
  })
}

export type DiskStateStatus = { ready: boolean; pending: number; error: string | null }
/* useSyncExternalStore requires getSnapshot to return the same object until
   the store actually changes. Creating this in the getter caused React to
   treat every render as a new disk-state update and loop until the depth limit. */
let statusSnapshot: DiskStateStatus = { ready, pending: pending.size, error: lastError }
const emit = () => {
  const next = { ready, pending: pending.size, error: lastError }
  if (statusSnapshot.ready === next.ready && statusSnapshot.pending === next.pending && statusSnapshot.error === next.error) return
  statusSnapshot = next
  listeners.forEach((listener) => listener())
}
export const getDiskStateStatus = (): DiskStateStatus => statusSnapshot
export const subscribeDiskState = (listener: () => void) => { listeners.add(listener); return () => listeners.delete(listener) }

function queueChange(key: string, value: string | null) {
  if (!ready || forbiddenKey(key)) return
  if (value !== null) {
    try { if (containsSecret(JSON.parse(value))) return } catch { /* plain preference string */ }
  }
  pending.set(key, value)
  void persistOutbox()
  emit()
  if (ready) scheduleFlush()
}

function scheduleFlush(delay = 0) {
  if (!ready || pending.size === 0) return
  if (delay > 0) {
    if (typeof window === 'undefined' || !navigator.onLine || retryTimer !== undefined) return
    retryTimer = window.setTimeout(() => {
      retryTimer = undefined
      void flushDiskState()
    }, delay)
    return
  }
  if (scheduled) return
  scheduled = true
  queueMicrotask(() => { scheduled = false; void flushDiskState() })
}

/** Commit every pending browser-compatibility write to the account's SQLite state table. */
export async function flushDiskState(): Promise<void> {
  if (!ready || pending.size === 0) return
  if (flushing) { await flushing; if (pending.size && !lastError) return flushDiskState(); return }
  await persistOutbox()
  const batch = new Map(pending)
  for (const key of batch.keys()) pending.delete(key)
  emit()
  flushing = (async () => {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
    const requestTimer = controller ? setTimeout(() => controller.abort(), 15_000) : null
    try {
      const response = await fetch('/api/device-state', {
        method: 'PUT',
        credentials: 'same-origin',
        signal: controller?.signal,
        headers: { 'content-type': 'application/json', accept: 'application/json', ...sessionHeaders() },
        body: JSON.stringify({ changes: Object.fromEntries(batch) }),
        cache: 'no-store',
      })
      if (!response.ok) throw new Error(`SQLite save failed (HTTP ${response.status})`)
      writeFailures = 0
      if (retryTimer !== undefined && typeof window !== 'undefined') window.clearTimeout(retryTimer)
      retryTimer = undefined
      lastError = null
      await persistOutbox()
    } catch (error) {
      for (const [key, value] of batch) if (!pending.has(key)) pending.set(key, value)
      await persistOutbox()
      lastError = error instanceof Error ? error.message : String(error)
      writeFailures += 1
      const delay = [1_000, 2_000, 5_000, 10_000, 20_000, 30_000][Math.min(writeFailures - 1, 5)]
      scheduleFlush(delay)
    } finally {
      if (requestTimer !== null) clearTimeout(requestTimer)
      flushing = null
      emit()
    }
  })()
  return flushing
}

/**
 * Load account-owned state from SQLite and migrate eligible legacy localStorage
 * values. Server values win on duplicate keys; missing server values are copied
 * from the old browser cache before that cache is deleted by the boot flow.
 */
export function hydrateDiskState(): Promise<boolean> {
  if (hydrating) return hydrating
  hydrating = (async () => {
  ready = false
  await restoreOutbox()
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
  const requestTimer = controller ? setTimeout(() => controller.abort(), 5_000) : null
  try {
    const response = await fetch('/api/device-state', { credentials: 'same-origin', signal: controller?.signal, cache: 'no-store', headers: { accept: 'application/json', ...sessionHeaders() } })
    if (!response.ok) {
      /* A missing session is normal on the sign-in screen. Other failures
         must be visible and subsequent edits must remain queued for retry. */
      if (response.status === 401) {
        ready = false
        lastError = null
      } else {
        ready = true
        lastError = `Could not load saved project data (HTTP ${response.status})`
        if (!unsubscribeStorage) unsubscribeStorage = subscribeVolatileStorage(queueChange)
      }
      emit()
      return false
    }
    const body = await response.json() as { ok?: boolean; state?: Record<string, string> }
    if (!body.ok || !body.state || typeof body.state !== 'object') throw new Error('The project database returned an invalid saved-state response')
    const current = snapshotVolatileStorage()
    const merged = { ...current }
    const migration: Record<string, string | null> = {}
    for (const [key, value] of Object.entries(current)) {
      if (forbiddenKey(key)) continue
      try { if (containsSecret(JSON.parse(value))) continue } catch { /* text preference */ }
      if (Object.hasOwn(body.state, key)) {
        merged[key] = key === 'geocorp.sync.dirty.v2' ? mergeDirtyQueue(value, body.state[key]) : body.state[key]
      } else if (!pending.has(key)) migration[key] = value
    }
    for (const [key, value] of Object.entries(body.state)) {
      if (forbiddenKey(key)) continue
      merged[key] = key === 'geocorp.sync.dirty.v2' && merged[key]
        ? mergeDirtyQueue(merged[key], value)
        : value
    }
    /* Keep changes typed during a temporary database outage; confirmed server
       values replace stale browser copies, but queued edits remain pending. */
    for (const [key, value] of pending) {
      if (value === null) delete merged[key]
      else merged[key] = value
    }
    replaceVolatileStorage(merged)
    for (const [key, value] of Object.entries(migration)) if (!pending.has(key)) pending.set(key, value)
    ready = true
    lastError = null
    if (!unsubscribeStorage) unsubscribeStorage = subscribeVolatileStorage(queueChange)
    emit()
    if (pending.size) await flushDiskState()
    return lastError === null
  } catch (error) {
    ready = true
    lastError = error instanceof Error ? error.message : String(error)
    if (!unsubscribeStorage) unsubscribeStorage = subscribeVolatileStorage(queueChange)
    emit()
    return false
  } finally {
    if (requestTimer !== null) clearTimeout(requestTimer)
  }
  })()
  const active = hydrating
  void active.finally(() => { if (hydrating === active) hydrating = null })
  return active
}

export function clearAccountDiskState(): void {
  ready = false
  lastError = null
  pending.clear()
  void persistOutbox()
  for (const key of Object.keys(snapshotVolatileStorage())) if (!forbiddenKey(key)) localStorage.removeItem(key)
  emit()
}

/** Retry as soon as connectivity returns; persistent writes never fall back to browser disk. */
if (typeof window !== 'undefined') {
  window.addEventListener('geocorp:session-ready', () => { void hydrateDiskState() })
  window.addEventListener('geocorp:session-ended', () => clearAccountDiskState())
  window.addEventListener('online', () => { void hydrateDiskState() })
}
