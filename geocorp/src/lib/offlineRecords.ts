/**
 * Durable browser snapshot for offline/fallback sessions.
 *
 * The server remains authoritative when reachable. IndexedDB is an offline
 * recovery copy so imported and edited records described as "retained on this
 * device" actually survive refresh. This store is deliberately separate from
 * the sync queue and never stores authentication credentials.
 */
import type { Company } from './types'

const DB_NAME = 'geocorp-offline-records'
const DB_VERSION = 1
const STORE = 'snapshots'
const SNAPSHOT_KEY = 'companies'

let dbPromise: Promise<IDBDatabase | null> | null = null
let snapshot: Company[] | null = null
let writeChain: Promise<void> = Promise.resolve()
let lastError: string | null = null

const openDb = (): Promise<IDBDatabase | null> => {
  if (dbPromise) return dbPromise
  dbPromise = new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') { resolve(null); return }
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION)
      request.onupgradeneeded = () => {
        const db = request.result
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE)
      }
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => resolve(null)
      request.onblocked = () => resolve(null)
    } catch { resolve(null) }
  })
  return dbPromise
}

export const getOfflineRecords = (): Company[] | null => snapshot
export const getOfflineRecordsError = (): string | null => lastError

/** Load before mounting React so the initial registry never flashes empty/seed data. */
export async function hydrateOfflineRecords(): Promise<Company[] | null> {
  const db = await openDb()
  if (!db) { lastError = 'Browser offline storage is unavailable'; return null }
  return new Promise((resolve) => {
    try {
      const request = db.transaction(STORE, 'readonly').objectStore(STORE).get(SNAPSHOT_KEY)
      request.onsuccess = () => {
        snapshot = Array.isArray(request.result) ? request.result as Company[] : null
        lastError = null
        resolve(snapshot)
      }
      request.onerror = () => {
        lastError = request.error?.message ?? 'Could not read offline records'
        resolve(null)
      }
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error)
      resolve(null)
    }
  })
}

/** Serialize writes to prevent an older async snapshot overwriting a newer one. */
export function saveOfflineRecords(records: Company[]): Promise<boolean> {
  const copy = records.map((record) => structuredClone(record))
  snapshot = copy
  writeChain = writeChain.then(async () => {
    const db = await openDb()
    if (!db) throw new Error('Browser offline storage is unavailable')
    await new Promise<void>((resolve, reject) => {
      try {
        const tx = db.transaction(STORE, 'readwrite')
        tx.objectStore(STORE).put(copy, SNAPSHOT_KEY)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error ?? new Error('Could not save offline records'))
        tx.onabort = () => reject(tx.error ?? new Error('Offline record save was aborted'))
      } catch (error) { reject(error) }
    })
    lastError = null
  }).catch((error: unknown) => {
    lastError = error instanceof Error ? error.message : String(error)
  })
  return writeChain.then(() => lastError === null)
}

export async function flushOfflineRecords(): Promise<boolean> {
  await writeChain
  return lastError === null
}

export async function clearOfflineRecords(): Promise<void> {
  const db = await openDb()
  snapshot = null
  if (!db) return
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE, 'readwrite')
      tx.objectStore(STORE).delete(SNAPSHOT_KEY)
      tx.oncomplete = () => resolve()
      tx.onerror = () => resolve()
      tx.onabort = () => resolve()
    } catch { resolve() }
  })
}
