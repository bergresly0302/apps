import { replaceVolatileStorage, snapshotVolatileStorage, subscribeVolatileStorage } from './volatileStorage'
import { sessionHeaders } from './auth'

const PROFILE_KEYS = new Set([
  'geocorp.records.v1', 'geocorp.fields.v1', 'geocorp.categories.v1', 'geocorp.prefs.v1',
  'geocorp.raster.hidden.v1', 'geocorp.raster.hiddenStreaming.v1', 'geocorp.raster.kindOverrides.v1',
  'geocorp.roles.v1', 'geocorp.organization.v1',
])
const forbiddenKey = (key: string) => !key.startsWith('geocorp.') || PROFILE_KEYS.has(key) ||
  /^geocorp\.(?:accounts|session|resets|auth)(?:\.|$)/i.test(key) ||
  /(?:^|\.)(?:pass(?:word|hash)?|credential|secret|token)(?:\.|$)/i.test(key)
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
    } catch (error) {
      for (const [key, value] of batch) if (!pending.has(key)) pending.set(key, value)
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
      if (Object.hasOwn(body.state, key)) merged[key] = body.state[key]
      else if (!pending.has(key)) migration[key] = value
    }
    for (const [key, value] of Object.entries(body.state)) if (!forbiddenKey(key)) merged[key] = value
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
  for (const key of Object.keys(snapshotVolatileStorage())) if (!forbiddenKey(key)) localStorage.removeItem(key)
  emit()
}

/** Retry as soon as connectivity returns; persistent writes never fall back to browser disk. */
if (typeof window !== 'undefined') {
  window.addEventListener('geocorp:session-ready', () => { void hydrateDiskState() })
  window.addEventListener('geocorp:session-ended', () => clearAccountDiskState())
  window.addEventListener('online', () => { void hydrateDiskState() })
}
