/**
 * Profile-file persistence (client side).
 *
 * Same mental model as localStorage — a key/value store that survives reloads
 * — but backed by a real file in the project directory (`data/profile.json`,
 * see `scripts/profile-store.ts`) whenever the dev/preview server is up:
 *
 *  - **Boot:** `prepareProfileStorage()` runs before React renders. If the
 *    profile file exists it is applied over localStorage (the file is the
 *    source of truth), so every record comes back exactly as saved.
 *  - **Saves:** after every persistence tick the store calls
 *    `scheduleProfileSave()`; a debounced, serialized upload writes the whole
 *    record bundle (records/fields/categories) back to the file.
 *  - **Crash safety:** flushes also run on tab-hide, and a `sendBeacon`
 *    fires on unload, so "automatically saved" holds even on close.
 *  - **Fallback:** no server (static hosting) → mode stays `fallback`, the
 *    app keeps working from browser storage exactly as before.
 *
 * Device-local state (signed-in actor, notifications) stays in browser
 * storage on purpose — it is not company data. UI preferences travel with
 * the envelope (they are part of the experience, not the session).
 */
import { PROFILE_FLUSHED_EVENT } from './events'
import { readCached } from './browserStore'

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

const bundleFromLocal = (): Record<string, unknown> => {
  const data: Record<string, unknown> = {}
  for (const key of Object.values(PROFILE_KEYS)) {
    /* A very large registry may live only in IndexedDB (localStorage full);
       readCached still has it, so the form definition keeps syncing. */
    const raw = key === PROFILE_KEYS.records ? readCached(key) : localStorage.getItem(key)
    if (!raw) continue
    try {
      const value = JSON.parse(raw)
      if (key === PROFILE_KEYS.records && value && typeof value === 'object' && !Array.isArray(value)) {
        /* Company records travel through the field-level sync (recordSync.ts)
           — only the form definition rides the envelope. */
        const { companies: _companies, ...rest } = value as { companies?: unknown; [k: string]: unknown }
        data[key] = rest
        continue
      }
      data[key] = value
    } catch {
      /* plain string preferences (layer ids, the display side) travel as strings */
      data[key] = raw
    }
  }
  return data
}

const applyBundle = (data: Record<string, unknown>, when: string | null) => {
  for (const key of Object.values(PROFILE_KEYS)) {
    const value = data[key]
    if (value === undefined) continue
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      /* storage unavailable — boot continues with whatever is readable */
    }
  }
  savedAt = when
}

const beaconFlush = () => {
  try {
    const payload = JSON.stringify({ data: bundleFromLocal(), since: getSyncRev() })
    const ok = navigator.sendBeacon?.('/api/profile', new Blob([payload], { type: 'application/json' }))
    if (ok) dirty = false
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
  try {
    const res = await fetch('/api/profile', { headers: { accept: 'application/json' } })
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
  }, 400)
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
    try {
      const res = await fetch('/api/profile', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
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
