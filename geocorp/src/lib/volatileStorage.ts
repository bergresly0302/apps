/**
 * localStorage is wrapped as a synchronous compatibility surface. Eligible
 * changes are committed to the GeoCorp server's SQLite database by diskState;
 * the original native storage is also kept as a durable offline safety copy
 * so edits made while the server is unavailable survive a page refresh.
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
    try { nativeStorage?.clear() } catch { /* storage can be disabled or quota-limited */ }
    for (const key of keys) listeners.forEach((listener) => listener(key, null))
  },
  getItem(key: string) { return values.get(String(key)) ?? null },
  key(index: number) { return [...values.keys()][index] ?? null },
  removeItem(key: string) {
    const name = String(key)
    if (!values.has(name)) return
    values.delete(name)
    try { nativeStorage?.removeItem(name) } catch { /* storage can be disabled */ }
    listeners.forEach((listener) => listener(name, null))
  },
  setItem(key: string, value: string) {
    const name = String(key)
    const text = String(value)
    if (values.get(name) === text) return
    values.set(name, text)
    /* Keep a durable browser copy as an offline safety net. The app server
       remains authoritative when available; these bytes let fallback/offline
       sessions survive refresh instead of disappearing with this runtime map. */
    try { nativeStorage?.setItem(name, text) } catch { /* quota/private mode: keep runtime copy */ }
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
