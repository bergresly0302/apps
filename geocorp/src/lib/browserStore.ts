/**
 * Legacy browser-store migration adapter.
 *
 * IndexedDB was previously treated as a durable application store. It is now
 * read only during boot so older installations can migrate their profile into
 * the project database. New writes stay in memory and are committed through
 * the SQLite-backed profile/device-state APIs; the browser is not a persistence
 * fallback.
 */
const DB_NAME = 'geocorp-browser-store'
const STORE = 'kv'

let dbPromise: Promise<IDBDatabase | null> | null = null
const volatileValues = new Map<string, string>()
const oversized = new Map<string, string>()

const openLegacyDb = (): Promise<IDBDatabase | null> => {
  if (dbPromise) return dbPromise
  dbPromise = new Promise((resolve) => {
    try {
      if (typeof indexedDB === 'undefined') { resolve(null); return }
      /* Do not create a new legacy database just to attempt a migration. */
      const req = indexedDB.open(DB_NAME)
      let wasCreated = false
      req.onupgradeneeded = (event) => { if (event.oldVersion === 0) wasCreated = true }
      req.onsuccess = () => {
        const db = req.result
        if (!wasCreated) { resolve(db); return }
        db.close()
        const remove = indexedDB.deleteDatabase(DB_NAME)
        remove.onsuccess = () => resolve(null)
        remove.onerror = () => resolve(null)
        remove.onblocked = () => resolve(null)
      }
      req.onerror = () => resolve(null)
      req.onblocked = () => resolve(null)
    } catch { resolve(null) }
  })
  return dbPromise
}

const idbGet = async (db: IDBDatabase, key: string): Promise<unknown> =>
  new Promise((resolve) => {
    try {
      if (!db.objectStoreNames.contains(STORE)) { resolve(undefined); return }
      const req = db.transaction(STORE, 'readonly').objectStore(STORE).get(key)
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => resolve(undefined)
    } catch { resolve(undefined) }
  })

/** Runtime compatibility only. Durable success is reported by the DB-backed caller. */
export const browserStoreSet = async (key: string, value: string): Promise<boolean> => {
  volatileValues.set(key, value)
  return false
}

/** Read only the in-memory migration snapshot; never consult browser disk. */
export const browserStoreGet = async (key: string): Promise<string | undefined> => volatileValues.get(key)

/**
 * One-time import of pre-migration IndexedDB values into the runtime view.
 * The caller must send these values to the project database before they are
 * considered saved. The legacy database itself is never written again.
 */
export const browserStoreHydrate = async (keys: readonly string[]): Promise<boolean> => {
  const db = await openLegacyDb()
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
      oversized.set(key, value)
      try { localStorage.removeItem(key) } catch { /* blocked */ }
    }
  }
  return found
}

/** Synchronous runtime read, including migrated values too large for localStorage. */
export const readCached = (key: string): string | null => {
  try {
    const value = localStorage.getItem(key)
    if (value !== null) return value
  } catch { /* storage blocked */ }
  return oversized.get(key) ?? volatileValues.get(key) ?? null
}

export const keepOversized = (key: string, value: string): void => {
  oversized.set(key, value)
  volatileValues.set(key, value)
  try { localStorage.removeItem(key) } catch { /* blocked */ }
}

/** Retained as a no-op for callers from older bundles. */
export const disableBrowserStorePersistence = (): void => {}

/** Delete migrated legacy browser data after its project-database copy is confirmed. */
export const purgeBrowserStore = async (): Promise<void> => {
  volatileValues.clear()
  oversized.clear()
  const db = await openLegacyDb()
  db?.close()
  dbPromise = null
  await new Promise<void>((resolve) => {
    try {
      if (typeof indexedDB === 'undefined') { resolve(); return }
      const req = indexedDB.deleteDatabase(DB_NAME)
      req.onsuccess = () => resolve()
      req.onerror = () => resolve()
      req.onblocked = () => resolve()
    } catch { resolve() }
  })
}
