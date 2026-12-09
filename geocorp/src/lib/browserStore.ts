/**
 * Expanded browser storage — the local-storage layer, upgraded.
 *
 * localStorage is synchronous but tiny (~5 MB) and dies with the browser
 * profile. This module keeps the same key/value mental model on top of
 * **IndexedDB** instead: origin-private, typically hundreds of MB, and
 * eligible for eviction protection (`navigator.storage.persist()`).
 *
 * Contract:
 *  - `browserStoreSet` — dual-write target; always called together with the
 *    synchronous localStorage cache so reads stay sync after boot.
 *  - `browserStoreHydrate` — one-time boot migration: copies whatever the
 *    IndexedDB store already holds into localStorage (and reports whether it
 *    held anything), so React can keep its synchronous initial read. A fresh
 *    browser (empty IndexedDB) falls through to the profile file / legacy
 *    localStorage untouched.
 *  - Every failure (unsupported, blocked, quota) degrades to a no-op — the
 *    localStorage cache alone keeps the app fully functional.
 *
 * Eviction: without persisted storage the browser may clear IndexedDB under
 * pressure; Settings → Storage surfaces the status and offers the standard
 * `persist()` request (see rasterLayers.requestPersistentStorage).
 */

const DB_NAME = 'geocorp-browser-store'
const DB_VERSION = 1
const STORE = 'kv'

let dbPromise: Promise<IDBDatabase | null> | null = null
let persistentWritesDisabled = false
const volatileValues = new Map<string, string>()

const openDb = (): Promise<IDBDatabase | null> => {
  if (dbPromise) return dbPromise
  dbPromise = new Promise((resolve) => {
    try {
      const factory = globalThis.indexedDB
      if (!factory) {
        resolve(null)
        return
      }
      const req = factory.open(DB_NAME, DB_VERSION)
      req.onupgradeneeded = () => {
        const db = req.result
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE)
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => resolve(null)
      req.onblocked = () => resolve(null)
    } catch {
      resolve(null)
    }
  })
  return dbPromise
}

/** Write one key into the expanded store. Returns false when unavailable. */
export const browserStoreSet = async (key: string, value: string): Promise<boolean> => {
  volatileValues.set(key, value)
  if (persistentWritesDisabled) return false
  const db = await openDb()
  if (!db) return false
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE, 'readwrite')
      tx.objectStore(STORE).put(value, key)
      tx.oncomplete = () => resolve(true)
      tx.onerror = () => resolve(false)
      tx.onabort = () => resolve(false)
    } catch {
      resolve(false)
    }
  })
}

const idbGet = async (db: IDBDatabase, key: string): Promise<unknown> =>
  new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE, 'readonly')
      const req = tx.objectStore(STORE).get(key)
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => resolve(undefined)
    } catch {
      resolve(undefined)
    }
  })

/** Read one key from the expanded store. Undefined when absent/unavailable. */
export const browserStoreGet = async (key: string): Promise<string | undefined> => {
  const inMemory = volatileValues.get(key)
  if (inMemory !== undefined) return inMemory
  if (persistentWritesDisabled) return undefined
  const db = await openDb()
  if (!db) return undefined
  const value = await idbGet(db, key)
  return typeof value === 'string' ? value : undefined
}

/**
 * Boot migration: apply every key the expanded store holds to the
 * localStorage cache. Returns true when at least one key was found — i.e.
 * when this device already has an expanded working set and the profile file
 * must not overwrite it.
 */
/* Values too large for localStorage (≈5 MB — about 4,000 companies) are kept
   here after hydration, so the synchronous first read still finds them. */
const oversized = new Map<string, string>()

/** Synchronous read: localStorage first, then a value hydrated from IndexedDB that did not fit. */
export const readCached = (key: string): string | null => {
  try {
    const v = localStorage.getItem(key)
    if (v !== null) return v
  } catch { /* storage blocked */ }
  return oversized.get(key) ?? null
}

/** Remember a value that the localStorage cache refused (the IndexedDB copy is authoritative). */
export const keepOversized = (key: string, value: string): void => {
  oversized.set(key, value)
  /* A stale smaller copy must never be read back after a reload. */
  try { localStorage.removeItem(key) } catch { /* blocked */ }
}

export const disableBrowserStorePersistence = (): void => { persistentWritesDisabled = true }

/** Remove the old browser cache only after the SQLite-backed sync succeeds. */
export const purgeBrowserStore = async (): Promise<void> => {
  persistentWritesDisabled = true
  const db = await openDb()
  db?.close()
  dbPromise = null
  volatileValues.clear()
  await new Promise<void>((resolve) => {
    try {
      const req = indexedDB.deleteDatabase(DB_NAME)
      req.onsuccess = () => resolve()
      req.onerror = () => resolve()
      req.onblocked = () => resolve()
    } catch { resolve() }
  })
}

export const browserStoreHydrate = async (keys: readonly string[]): Promise<boolean> => {
  const db = await openDb()
  if (!db) return false
  let found = false
  for (const key of keys) {
    const value = await idbGet(db, key)
    if (typeof value !== 'string') continue
    found = true
    volatileValues.set(key, value)
    try {
      localStorage.setItem(key, value)
      oversized.delete(key)
    } catch {
      /* Too big for the localStorage cache: keep it in memory for the first
         read, and drop any older copy so it cannot shadow the real data. */
      keepOversized(key, value)
    }
  }
  return found
}
