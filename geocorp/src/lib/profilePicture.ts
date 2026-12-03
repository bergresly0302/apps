/**
 * Profile-picture storage.
 *
 * Profile photos can be large, so the bytes are kept in IndexedDB (not
 * localStorage, which has a ~5 MB cap) keyed by account id. The store keeps a
 * lightweight `hasPhoto` flag on the account record so the UI can render the
 * avatar without an async probe, while the actual image is loaded on demand.
 *
 * A module-level URL cache avoids recreating object URLs on every render. The
 * cache is cleared on sign-out so memory is reclaimed.
 */

const DB_NAME = 'geocorp-profile'
const DB_VERSION = 1
const STORE = 'photos'
export const PROFILE_PHOTO_EVENT = 'geocorp:profile-photo'

interface PhotoRecord {
  accountId: string
  blob: Blob
  updatedAt: string
}

let dbPromise: Promise<IDBDatabase | null> | null = null

function openDb(): Promise<IDBDatabase | null> {
  if (dbPromise) return dbPromise
  dbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION)
      req.onupgradeneeded = () => {
        const db = req.result
        if (!db.objectStoreNames.contains(STORE)) {
          db.createObjectStore(STORE, { keyPath: 'accountId' })
        }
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

const urlCache = new Map<string, string>()

/** Persist a new profile picture for an account, replacing any existing one. */
export async function saveProfilePhoto(accountId: string, blob: Blob): Promise<void> {
  const db = await openDb()
  if (!db) return
  const record: PhotoRecord = { accountId, blob, updatedAt: new Date().toISOString() }
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    tx.objectStore(STORE).put(record)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(new Error('Could not store the profile picture'))
  })
  urlCache.delete(accountId)
  dispatch()
}

/** Remove the stored picture for an account (the account flag is updated by the store). */
export async function deleteProfilePhoto(accountId: string): Promise<void> {
  const db = await openDb()
  if (!db) return
  await new Promise<void>((resolve) => {
    const tx = db.transaction(STORE, 'readwrite')
    tx.objectStore(STORE).delete(accountId)
    tx.oncomplete = () => resolve()
    tx.onerror = () => resolve()
  })
  const cached = urlCache.get(accountId)
  if (cached) {
    URL.revokeObjectURL(cached)
    urlCache.delete(accountId)
  }
  dispatch()
}

/** Raw blob for an account, or null when none is stored. */
export async function getProfilePhotoBlob(accountId: string): Promise<Blob | null> {
  const db = await openDb()
  if (!db) return null
  return new Promise((resolve) => {
    const req = db.transaction(STORE, 'readonly').objectStore(STORE).get(accountId)
    req.onsuccess = () => resolve((req.result as PhotoRecord | undefined)?.blob ?? null)
    req.onerror = () => resolve(null)
  })
}

/** Object URL for an account's picture, or null when none is stored. */
export async function getProfilePhotoUrl(accountId: string): Promise<string | null> {
  const cached = urlCache.get(accountId)
  if (cached) return cached
  const blob = await getProfilePhotoBlob(accountId)
  if (!blob) return null
  const url = URL.createObjectURL(blob)
  urlCache.set(accountId, url)
  return url
}

function dispatch() {
  try { window.dispatchEvent(new Event(PROFILE_PHOTO_EVENT)) } catch { /* non-DOM */ }
}

/** Release cached object URLs (called on sign-out). */
export function clearProfilePhotoCache() {
  for (const url of urlCache.values()) URL.revokeObjectURL(url)
  urlCache.clear()
}
