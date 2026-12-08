/**
 * Settings that belong to ONE device (never synced): automatic sync on/off,
 * map clustering, which pop-up alerts to show and the idle sign-out time.
 * Every switch on the Dashboard “Quick settings” and Settings → Notifications
 * / Security reads and writes here, and the app applies them at once.
 */
import { useSyncExternalStore } from 'react'

export interface DevicePrefs {
  /** Send and receive changes automatically. Off = only when “Sync now” is pressed. */
  autoSync: boolean
  /** Group nearby markers on the maps. */
  clustering: boolean
  /** Pop-up alert when a conflicting edit needs a decision. */
  conflictNotify: boolean
  /** Bell notification when an import finishes. */
  importNotify: boolean
  /** Warn when this browser's storage passes 80 % of its quota. */
  storageWarn: boolean
  /** Sign out after this many minutes without activity ('never' = stay signed in). */
  idleSignOut: '15' | '30' | '60' | 'never'
}

export const DEVICE_PREFS_KEY = 'geocorp.devicePrefs.v1'
export const DEFAULT_DEVICE_PREFS: DevicePrefs = {
  autoSync: true, clustering: true, conflictNotify: true, importNotify: true, storageWarn: true, idleSignOut: 'never',
}

const listeners = new Set<() => void>()
let cache: DevicePrefs | null = null

export function readDevicePrefs(): DevicePrefs {
  if (cache) return cache
  try {
    const raw = typeof localStorage === 'undefined' ? null : localStorage.getItem(DEVICE_PREFS_KEY)
    const parsed = raw ? (JSON.parse(raw) as Partial<DevicePrefs>) : {}
    cache = { ...DEFAULT_DEVICE_PREFS, ...parsed }
  } catch {
    cache = { ...DEFAULT_DEVICE_PREFS }
  }
  return cache
}

export function setDevicePrefs(patch: Partial<DevicePrefs>): DevicePrefs {
  cache = { ...readDevicePrefs(), ...patch }
  try { localStorage.setItem(DEVICE_PREFS_KEY, JSON.stringify(cache)) } catch { /* private mode: kept for this session */ }
  listeners.forEach((l) => l())
  return cache
}

export function subscribeDevicePrefs(listener: () => void): () => void {
  listeners.add(listener)
  const onStorage = (e: StorageEvent) => { if (e.key === DEVICE_PREFS_KEY) { cache = null; listener() } }
  if (typeof window !== 'undefined') window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    if (typeof window !== 'undefined') window.removeEventListener('storage', onStorage)
  }
}

/** React hook: the current device preferences (re-renders on change, also from other tabs). */
export function useDevicePrefs(): DevicePrefs {
  return useSyncExternalStore(subscribeDevicePrefs, readDevicePrefs, readDevicePrefs)
}
