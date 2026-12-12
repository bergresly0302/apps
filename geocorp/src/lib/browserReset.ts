/**
 * Keeping the browser's cached copy honest.
 *
 * The GeoCorp server (`npm run dev` / `npm run preview`) owns the data:
 * companies, fields, categories and preferences live in `data/`, shared map
 * layers in `data/maps` and `data/shared`. The browser only keeps a cache so
 * the app also opens offline.
 *
 * That cache used to win on boot, so a browser that had been used with an
 * older copy of the project kept showing (and pushing back!) records from a
 * previous session. Now:
 *
 *   - every server data folder has an id (`GET /api/instance`);
 *   - a browser remembers the id it last worked with;
 *   - when the id differs (fresh clone, deleted / replaced `data/`), or the
 *     browser has never seen this server, the cached working set is dropped
 *     and the server's data is loaded instead;
 *   - Settings → "Clear this browser's data" wipes everything on demand.
 */
import { PROFILE_KEYS } from './profileFile'
import { sessionHeaders } from './auth'
import { clearQueue } from './recordSync'

export const INSTANCE_KEY = 'geocorp.server.instance.v1'

/** Keys that are pure per-browser working state — rebuilt from the server. */
const WORKING_KEYS = [
  ...Object.values(PROFILE_KEYS),
  'geocorp.sync.rev.v1',
  'geocorp.sync.tombstones.v1',
  'geocorp.shared.pendingDeletes.v1',
  'geocorp.fields.extraOffered.v1',
  'geocorp.sync.dirty.v2',
  'geocorp.sync.conflicts.v1',
  'geocorp.sync.reconciled.v2',
  'geocorp.sync.lastAt.v1',
  'geocorp.view.knownRaster.v1',
  'geocorp.view.knownVector.v1',
  /* Shared audit log / notifications belong to the server's data folder:
     the cursor restarts so the new server's journal is pulled in full. */
  'geocorp.journal.seq.v1',
  'geocorp.journal.outbox.v1',
  'geocorp.audit.v1',
  'geocorp.notifications.v1',
  'geocorp.sync.history.v1',
]

/** Keys kept by a full reset: the interface language, the offline sign-in
 *  cache (accounts live on the server; this copy only allows offline sign-in)
 *  and this device's id. */
const KEEP_ON_FULL_RESET = new Set(['geocorp.lang.v1', 'geocorp.accounts.v2', 'geocorp.device.v1'])

export type ServerInstance = { id: string }

/** The server's data-folder id, or null when no GeoCorp server answers. */
export async function fetchServerInstance(timeoutMs = 2500): Promise<ServerInstance | null> {
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null
  const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null
  try {
    const res = await fetch('/api/instance', { headers: { accept: 'application/json', ...sessionHeaders() }, cache: 'no-store', signal: ctrl?.signal })
    if (!res.ok || !(res.headers.get('content-type') ?? '').includes('json')) return null
    const body = (await res.json()) as { ok?: boolean; id?: unknown }
    return body.ok && typeof body.id === 'string' && body.id ? { id: body.id } : null
  } catch {
    return null
  } finally {
    if (timer) clearTimeout(timer)
  }
}

const deleteDb = (name: string): Promise<void> =>
  new Promise((resolve) => {
    try {
      const req = indexedDB.deleteDatabase(name)
      req.onsuccess = () => resolve()
      req.onerror = () => resolve()
      req.onblocked = () => resolve()
    } catch {
      resolve()
    }
  })

/** Clear one object store of a database without deleting the database. */
const clearStore = (dbName: string, store: string): Promise<void> =>
  new Promise((resolve) => {
    try {
      const open = indexedDB.open(dbName)
      open.onsuccess = () => {
        const db = open.result
        if (!db.objectStoreNames.contains(store)) { db.close(); resolve(); return }
        const tx = db.transaction(store, 'readwrite')
        tx.objectStore(store).clear()
        tx.oncomplete = () => { db.close(); resolve() }
        tx.onerror = () => { db.close(); resolve() }
        tx.onabort = () => { db.close(); resolve() }
      }
      open.onerror = () => resolve()
      open.onblocked = () => resolve()
    } catch {
      resolve()
    }
  })

/**
 * Drop the cached working set (records, fields, categories, preferences,
 * layer display state, sync cursor) so the server's copy is loaded.
 * `layers: true` also drops cached shared layers (overlays, basemaps) —
 * used when the browser belongs to a different data folder.
 */
export async function clearWorkingSet(opts: { layers: boolean }): Promise<void> {
  for (const key of WORKING_KEYS) {
    try { localStorage.removeItem(key) } catch { /* private mode */ }
  }
  clearQueue() /* the in-memory send queue belonged to the old data folder */
  await deleteDb('geocorp-browser-store')
  await deleteDb('geocorp-offline-records')
  await deleteDb('geocorp-device-outbox')
  await deleteDb('geocorp-profile-outbox')
  if (opts.layers) {
    await clearStore('geocorp-raster', 'vectorLayers')
    await deleteDb('geocorp-maps')
  }
}

/**
 * Settings → "Clear this browser's data": everything GeoCorp stored in this
 * browser (records cache, map packs saved in the browser, layer caches,
 * sign-in, offline app shell). Data on the server is not touched — it loads
 * again right after the reload.
 */
export async function resetThisBrowser(): Promise<void> {
  try {
    const keys: string[] = []
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (k && k.startsWith('geocorp.') && !KEEP_ON_FULL_RESET.has(k)) keys.push(k)
    }
    for (const k of keys) localStorage.removeItem(k)
  } catch { /* private mode */ }
  try { sessionStorage.clear() } catch { /* private mode */ }
  for (const name of ['geocorp-browser-store', 'geocorp-offline-records', 'geocorp-device-outbox', 'geocorp-profile-outbox', 'geocorp-raster', 'geocorp-maps', 'geocorp-profile']) await deleteDb(name)
  try {
    const regs = (await navigator.serviceWorker?.getRegistrations?.()) ?? []
    await Promise.all(regs.map((r) => r.unregister()))
  } catch { /* no service worker */ }
  try {
    const names = (await caches?.keys?.()) ?? []
    await Promise.all(names.filter((n) => n.startsWith('geocorp')).map((n) => caches.delete(n)))
  } catch { /* no Cache Storage */ }
}

/**
 * Boot decision: should the browser cache be used, or the server's data?
 * Returns `'server'` when the cache was dropped and the profile file must be
 * applied, `'browser'` when the cache belongs to this server (normal case —
 * the delta sync brings other devices' changes), `'offline'` without server.
 */
export async function reconcileBrowserWithServer(): Promise<'server' | 'browser' | 'offline'> {
  const instance = await fetchServerInstance()
  if (!instance) return 'offline'
  let known: string | null = null
  try { known = localStorage.getItem(INSTANCE_KEY) } catch { /* private mode */ }
  if (known === instance.id) return 'browser'
  /* Never seen this server (first run of this version, or a new browser) →
     the server's data wins, cached layers are kept so they upload.
     Seen a DIFFERENT server data folder → the cache belongs to another
     installation: drop it entirely, layers included. */
  await clearWorkingSet({ layers: known !== null })
  try { localStorage.setItem(INSTANCE_KEY, instance.id) } catch { /* private mode */ }
  return 'server'
}
