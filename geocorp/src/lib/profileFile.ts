/**
 * Profile-file persistence (client side).
 *
 * The server's SQLite database is authoritative. Profile endpoints exchange
 * small configuration metadata only; company rows move through the bounded
 * record-sync API and are never serialized into a browser persistence cache.
 *
 *  - **Boot:** `prepareProfileStorage()` requests a metadata-only profile
 *    summary before React renders. The registry is fetched from `/api/sync`
 *    in bounded pages and retained only in runtime memory for display.
 *  - **Saves:** `scheduleProfileSave()` sends small form/field/category
 *    metadata. Company edits are committed record-by-record through sync.
 *  - **Crash safety:** unsent sync metadata is queued separately; a successful
 *    response from SQLite is the only confirmation that a company change saved.
 *  - **No server:** the client cannot persist or sync company data; browser
 *    storage is not treated as an alternate database.
 */
import { PROFILE_FLUSHED_EVENT } from './events'
import { sessionHeaders } from './auth'

export const PROFILE_KEYS = {
  records: 'geocorp.records.v1',
  fields: 'geocorp.fields.v1',
  categories: 'geocorp.categories.v1',
  /* UI preferences follow you across devices (theme, density, layout). */
  prefs: 'geocorp.prefs.v1',
  /* Raster tombstones + imagery-kind assignments: syncing them keeps
     "removed stays removed" (and Satellite/Terrain picks) even after browser
     data is cleared — the server copy re-applies on the next boot/sync. */
  rasterHidden: 'geocorp.raster.hidden.v1',
  rasterHiddenStreaming: 'geocorp.raster.hiddenStreaming.v1',
  rasterKindOverrides: 'geocorp.raster.kindOverrides.v1',
  /* Role permissions edited on Users & roles apply on every device. */
  roles: 'geocorp.roles.v1',
  /* Organization profile (name, default country / currency). */
  organization: 'geocorp.organization.v1',
  /* NOTE: what the map SHOWS (layers on/off, Satellite/Terrain, base pack,
     custom basemap) is deliberately per device — see lib/deviceView.ts. */
} as const

/** Read a string preference that may be stored raw or JSON-quoted (synced copy). */
export const readStringPref = (key: string): string | null => {
  try {
    const raw = localStorage.getItem(key)
    if (raw == null || raw === '' || raw === 'null') return null
    if (raw.startsWith('"')) {
      try { const v = JSON.parse(raw) as unknown; return typeof v === 'string' && v ? v : null } catch { return raw }
    }
    return raw
  } catch {
    return null
  }
}

/** Server revision cursor — everything we have already seen from /api/sync. */
const SYNC_REV_KEY = 'geocorp.sync.rev.v1'

export const getSyncRev = (): number => {
  try {
    return Number(localStorage.getItem(SYNC_REV_KEY) ?? '0') || 0
  } catch {
    return 0
  }
}

export const setSyncRev = (rev: number): void => {
  try {
    localStorage.setItem(SYNC_REV_KEY, String(rev))
  } catch {
    /* private mode — cursor resets, sync still reconciles by updatedAt */
  }
}

/**
 * After OUR write returns server revision `rev`: advance the cursor only if
 * nobody else wrote in between (rev is exactly cursor + 1). Otherwise another
 * device's change sits between our cursor and `rev`; jumping to `rev` would
 * skip it forever. Leaving the cursor makes the next pull fetch it (our own
 * records come back too, harmlessly — merges are last-write-wins).
 */
export const advanceSyncRevAfterWrite = (rev: number): void => {
  if (rev === getSyncRev() + 1) setSyncRev(rev)
}

export type ProfileStatus = {
  mode: 'file' | 'fallback'
  savedAt: string | null
  saving: boolean
  error: string | null
}

let mode: ProfileStatus['mode'] = 'fallback'
let savedAt: string | null = null
let saving = false
let error: string | null = null
let started = false
let dirty = false
let timer: ReturnType<typeof setTimeout> | null = null
let flushing: Promise<void> | null = null

const listeners = new Set<() => void>()

/** Subscribe to profile save-state changes (Settings screen uses this). */
export const onProfileStatus = (fn: () => void): (() => void) => {
  listeners.add(fn)
  return () => { listeners.delete(fn) }
}

const emit = () => { for (const fn of listeners) fn() }

export const getProfileStatus = (): ProfileStatus => ({ mode, savedAt, saving, error })

let profileForm: unknown = null
export const setProfileForm = (form: unknown): void => { profileForm = form }
export const getProfileForm = <T,>(fallback: T): T =>
  profileForm && typeof profileForm === 'object' ? profileForm as T : fallback

const bundleFromLocal = (): Record<string, unknown> => {
  const data: Record<string, unknown> = {}
  for (const key of Object.values(PROFILE_KEYS)) {
    /* Records are written only through the server's field-level sync API.
       Never read or serialize the browser's legacy whole-registry cache. */
    if (key === PROFILE_KEYS.records) continue
    const raw = localStorage.getItem(key)
    if (!raw) continue
    try { data[key] = JSON.parse(raw) }
    catch { data[key] = raw } /* plain string preferences */
  }
  if (profileForm && typeof profileForm === 'object') data[PROFILE_KEYS.records] = { form: profileForm }
  return data
}

const applyBundle = (data: Record<string, unknown>, when: string | null) => {
  for (const key of Object.values(PROFILE_KEYS)) {
    const value = data[key]
    if (value === undefined) continue
    try {
      if (key === PROFILE_KEYS.records && value && typeof value === 'object' && !Array.isArray(value)) {
        const { companies: _companies, form, ...rest } = value as { companies?: unknown; form?: unknown; [k: string]: unknown }
        profileForm = form && typeof form === 'object' ? form : null
        /* Keep other small record metadata only; never cache companies or form. */
        if (Object.keys(rest).length) localStorage.setItem(key, JSON.stringify(rest))
        else localStorage.removeItem(key)
      } else {
        localStorage.setItem(key, JSON.stringify(value))
      }
    } catch { /* storage unavailable — boot continues with whatever is readable */ }
  }
  savedAt = when
}

const beaconFlush = () => {
  try {
    const payload = JSON.stringify({ data: bundleFromLocal(), since: getSyncRev() })
    void fetch('/api/profile', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json', ...sessionHeaders() },
      body: payload,
      keepalive: true,
    }).then((res) => { if (res.ok) dirty = false }).catch(() => undefined)
  } catch {
    /* best effort only — the next boot's file still holds the last good save */
  }
}

/** Boot hook: fetch the profile file into localStorage before first render.
    Pass `{ apply: false }` when the expanded browser store already holds the
    working set — the file stays a mirror/cold-start source in that case. */
export async function prepareProfileStorage(opts?: { apply?: boolean }): Promise<void> {
  if (started) return
  started = true
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
  const timeout = controller ? setTimeout(() => controller.abort(), 4_000) : null
  try {
    const res = await fetch('/api/profile?summary=1', { credentials: 'same-origin', headers: { accept: 'application/json', ...sessionHeaders() }, signal: controller?.signal, cache: 'no-store' })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const body = (await res.json()) as {
      ok?: boolean
      profile?: { savedAt?: string; rev?: number; data?: Record<string, unknown> } | null
    }
    mode = 'file'
    error = null
    const profile = body.profile
    if (opts?.apply === false) {
      /* IndexedDB already supplied the working set — surface the file's
         last-save time but never let the mirror overwrite fresher data. */
      savedAt = profile?.savedAt ?? savedAt
    } else if (profile?.data && typeof profile.data === 'object') {
      applyBundle(profile.data, profile.savedAt ?? null)
      /* The whole envelope was adopted, so the cursor may advance to the
         revision that envelope came from — future pulls only bring deltas. */
      if (typeof profile.rev === 'number') setSyncRev(profile.rev)
    }
  } catch (e) {
    mode = 'fallback'
    error = e instanceof Error ? e.message : String(e)
  } finally {
    if (timeout !== null) clearTimeout(timeout)
  }
  if (mode === 'file') {
    window.addEventListener('beforeunload', () => { if (dirty) beaconFlush() })
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden' && dirty) void flushProfile()
    })
  }
  emit()
}

/** The server answered after a boot without it — start mirroring the envelope again. */
export const markProfileOnline = (): void => {
  if (mode === 'file') return
  mode = 'file'
  error = null
  dirty = true
  emit()
  scheduleProfileSave()
}

/** Queue a debounced save — call after every record-side persistence tick. */
export const scheduleProfileSave = () => {
  if (mode !== 'file') return
  dirty = true
  if (timer) return
  timer = setTimeout(() => {
    timer = null
    void flushProfile()
  }, 0)
}

/**
 * Write the bundle now. Serialized: one request in flight; changes made
 * during a save re-arm the debounce so nothing is silently dropped.
 */
export async function flushProfile(opts?: { force?: boolean }): Promise<void> {
  if (mode !== 'file') return
  if (flushing) {
    await flushing
    if (dirty) return flushProfile(opts)
    return
  }
  if (!dirty && !opts?.force) return
  dirty = false
  saving = true
  error = null
  emit()
  const data = bundleFromLocal()
  flushing = (async () => {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
    const timeout = controller ? setTimeout(() => controller.abort(), 15_000) : null
    try {
      const res = await fetch('/api/profile', {
        method: 'POST',
        credentials: 'same-origin',
        signal: controller?.signal,
        headers: { 'content-type': 'application/json', accept: 'application/json', ...sessionHeaders() },
        cache: 'no-store',
        /* `since` is the revision we have seen — the server only applies
           envelope (non-company) keys when it is not stale, so a late boot
           flush can never clobber meta another device already wrote. */
        body: JSON.stringify({ data, since: getSyncRev() }),
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const body = (await res.json()) as { savedAt?: string; rev?: number; metaApplied?: boolean }
      savedAt = body.savedAt ?? new Date().toISOString()
      /* Advance the cursor only when meta actually landed — otherwise the
         next pull must still deliver the server's meta to us. Companies are
         re-delivered idempotently (LWW), meta is not. */
      if (body.metaApplied !== false && typeof body.rev === 'number') advanceSyncRevAfterWrite(body.rev)
      error = null
      /* This flush IS the automatic push — tell the store its queued records
         are now on the server (pending → synced happens without a manual
         "Synchronize now"). */
      try {
        window.dispatchEvent(new Event(PROFILE_FLUSHED_EVENT))
      } catch {
        /* non-DOM environment (tests) — nothing to notify */
      }
    } catch (e) {
      dirty = true
      error = e instanceof Error ? e.message : String(e)
    } finally {
      if (timeout !== null) clearTimeout(timeout)
      saving = false
      flushing = null
      emit()
      if (dirty && mode === 'file' && !timer) {
        timer = setTimeout(() => {
          timer = null
          void flushProfile()
        }, 5000)
      }
    }
  })()
  return flushing
}
