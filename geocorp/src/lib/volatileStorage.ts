/**
 * The browser is a runtime view, not a data store. localStorage remains an
 * in-memory compatibility surface for synchronous legacy call sites; the
 * diskState module commits eligible values to the local GeoCorp server's
 * SQLite database. The original native storage is captured for a one-time
 * verified migration and is cleared only after the server has accepted it.
 */
let installed = false
let nativeStorage: Storage | null = null
const values = new Map<string, string>()
const listeners = new Set<(key: string, value: string | null) => void>()

const storage: Storage = {
  get length() { return values.size },
  clear() {
    const keys = [...values.keys()]
    values.clear()
    for (const key of keys) listeners.forEach((listener) => listener(key, null))
  },
  getItem(key: string) { return values.get(String(key)) ?? null },
  key(index: number) { return [...values.keys()][index] ?? null },
  removeItem(key: string) {
    const name = String(key)
    if (!values.has(name)) return
    values.delete(name)
    listeners.forEach((listener) => listener(name, null))
  },
  setItem(key: string, value: string) {
    const name = String(key)
    const text = String(value)
    if (values.get(name) === text) return
    values.set(name, text)
    listeners.forEach((listener) => listener(name, text))
  },
}

export function installVolatileStorage(): void {
  if (installed || typeof window === 'undefined') return
  installed = true
  try {
    nativeStorage = window.localStorage
    for (let i = 0; i < nativeStorage.length; i++) {
      const key = nativeStorage.key(i)
      if (key) {
        const value = nativeStorage.getItem(key)
        if (value !== null) values.set(key, value)
      }
    }
    Object.defineProperty(window, 'localStorage', { configurable: true, enumerable: true, value: storage })
  } catch {
    nativeStorage = null
  }
}

export function subscribeVolatileStorage(listener: (key: string, value: string | null) => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function snapshotVolatileStorage(): Record<string, string> {
  return Object.fromEntries(values)
}

export function replaceVolatileStorage(entries: Record<string, string>): void {
  values.clear()
  for (const [key, value] of Object.entries(entries)) values.set(key, value)
}

/** Called only after server-side migration and an initial successful sync. */
export function clearLegacyBrowserStorage(): void {
  try {
    if (!nativeStorage) return
    const keys: string[] = []
    for (let i = 0; i < nativeStorage.length; i++) {
      const key = nativeStorage.key(i)
      if (key) keys.push(key)
    }
    for (const key of keys) nativeStorage.removeItem(key)
    nativeStorage.clear()
  } catch { /* keep legacy bytes rather than risk a partial destructive clear */ }
}

export function isVolatileStorageInstalled(): boolean { return installed }
