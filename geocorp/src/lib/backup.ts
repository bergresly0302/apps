/**
 * Local backups of the registry — real snapshots, not a mock.
 *
 * What a snapshot holds: every profile key (records, form fields,
 * categories, UI preferences, imagery tombstones/kind picks — PROFILE_KEYS),
 * i.e. exactly the data the profile file and server sync carry. Map packages
 * are NOT copied (they are large binary files that live in their own store
 * and can be re-imported from disk); the snapshot lists them by name so a
 * restore can tell the user what to reconnect.
 *
 * Integrity: each snapshot carries a SHA-256 of its canonical payload. It is
 * re-read and re-hashed right after writing ("verified"), and checked again
 * before a restore or after importing a file — a damaged archive is refused,
 * never half-applied.
 *
 * Restore = deliberate edit. A safety snapshot of the current state is taken
 * first, then every key is written to BOTH browser stores (localStorage cache
 * + IndexedDB, which wins at boot) and the profile file is flushed. Restored
 * records are stamped with a fresh `updatedAt` so server sync's
 * last-write-wins keeps the restored version instead of silently undoing it.
 */
import { PROFILE_KEYS, flushProfile, scheduleProfileSave } from './profileFile'
import { browserStoreGet, browserStoreSet } from './browserStore'

export type BackupKind = 'Automatic' | 'Manual' | 'Safety' | 'Imported'

export interface BackupPayload {
  format: 'geocorp-backup'
  version: 1
  createdAt: string
  /** Raw localStorage strings per profile key (null = key absent). */
  keys: Record<string, string | null>
  /** Map packages known at backup time — for the restore summary only. */
  mapPackages?: string[]
}

export interface BackupEntry {
  id: string
  name: string
  kind: BackupKind
  at: string
  size: number
  checksum: string
  verified: boolean
  records: number
  payload: BackupPayload
}

const LIST_KEY = 'geocorp.backups.v1'
const SETTINGS_KEY = 'geocorp.backup.settings.v1'
/** Snapshots kept on this device; the oldest automatic/safety ones go first. */
export const BACKUP_RETENTION = 10
const DAY_MS = 24 * 60 * 60 * 1000

export const BACKUP_EVENT = 'geocorp:backups-changed'

/* ------------------------------- hashing ------------------------------- */

/** Stable JSON: sorted keys, so the same data always hashes the same. */
const canonical = (payload: BackupPayload): string =>
  JSON.stringify(payload, (_k, v) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, (v as Record<string, unknown>)[k]]))
      : v,
  )

export const checksumOf = async (payload: BackupPayload): Promise<string> => {
  const text = canonical(payload)
  const subtle = globalThis.crypto?.subtle
  if (subtle) {
    const digest = await subtle.digest('SHA-256', new TextEncoder().encode(text))
    return 'sha256:' + Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
  }
  /* Insecure context without SubtleCrypto: FNV-1a 64 — integrity, not security. */
  let h = 0xcbf29ce484222325n
  for (let i = 0; i < text.length; i++) {
    h ^= BigInt(text.charCodeAt(i))
    h = (h * 0x100000001b3n) & 0xffffffffffffffffn
  }
  return 'fnv1a64:' + h.toString(16).padStart(16, '0')
}

/* ------------------------------- storage ------------------------------- */

const readList = async (): Promise<BackupEntry[]> => {
  const raw = (await browserStoreGet(LIST_KEY)) ?? safeLocal(LIST_KEY)
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw) as BackupEntry[]
    return Array.isArray(parsed) ? parsed.filter((b) => b && typeof b.id === 'string' && b.payload) : []
  } catch {
    return []
  }
}

const safeLocal = (key: string): string | null => {
  try { return localStorage.getItem(key) } catch { return null }
}

/** Persist the list. IndexedDB first (room for many MB); localStorage only as
 *  a fallback when IndexedDB is unavailable. Throws when neither worked. */
const writeList = async (list: BackupEntry[]): Promise<void> => {
  const text = JSON.stringify(list)
  if (await browserStoreSet(LIST_KEY, text)) {
    try { localStorage.removeItem(LIST_KEY) } catch { /* ignore */ }
  } else {
    try {
      localStorage.setItem(LIST_KEY, text)
    } catch {
      throw new Error('Browser storage is full or unavailable — the backup could not be saved. Download it instead, or free some space.')
    }
  }
  try { window.dispatchEvent(new Event(BACKUP_EVENT)) } catch { /* non-browser */ }
}

const prune = (list: BackupEntry[]): BackupEntry[] =>
  [...list].sort((x, y) => y.at.localeCompare(x.at)).slice(0, BACKUP_RETENTION)

export const listBackups = async (): Promise<BackupEntry[]> =>
  (await readList()).sort((a, b) => b.at.localeCompare(a.at))

/* ------------------------------ snapshots ------------------------------ */

const countRecords = (payload: BackupPayload): number => {
  try {
    const raw = payload.keys[PROFILE_KEYS.records]
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.length : 0
  } catch {
    return 0
  }
}

const snapshotPayload = (mapPackages?: string[]): BackupPayload => {
  const keys: Record<string, string | null> = {}
  for (const key of Object.values(PROFILE_KEYS)) keys[key] = safeLocal(key)
  return { format: 'geocorp-backup', version: 1, createdAt: new Date().toISOString(), keys, mapPackages }
}

const fileStamp = (iso: string) => iso.slice(0, 19).replace(/[:T]/g, '-')

const entryFrom = async (payload: BackupPayload, kind: BackupKind, name?: string): Promise<BackupEntry> => {
  const checksum = await checksumOf(payload)
  const prefix = kind === 'Automatic' ? 'auto' : kind === 'Safety' ? 'pre-restore' : kind === 'Imported' ? 'imported' : 'manual'
  return {
    id: `bk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    name: name ?? `${prefix}-${fileStamp(payload.createdAt)}.gcb.json`,
    kind,
    at: kind === 'Imported' ? new Date().toISOString() : payload.createdAt,
    size: new Blob([canonical(payload)]).size,
    checksum,
    verified: false,
    records: countRecords(payload),
    payload,
  }
}

/** Write an entry, then read it back and re-hash it — `verified` is earned. */
const store = async (entry: BackupEntry): Promise<BackupEntry> => {
  const list = await readList()
  await writeList(prune([entry, ...list.filter((b) => b.id !== entry.id)]))
  const back = (await readList()).find((b) => b.id === entry.id)
  const verified = Boolean(back && (await checksumOf(back.payload)) === entry.checksum)
  const done = { ...entry, verified }
  const list2 = await readList()
  await writeList(list2.map((b) => (b.id === entry.id ? done : b)))
  if (!verified) throw new Error('The backup was written but could not be verified — storage may be failing. Download a copy to be safe.')
  return done
}

export const createBackup = async (kind: BackupKind = 'Manual', mapPackages?: string[]): Promise<BackupEntry> => {
  /* Make sure the newest edits are in the cache before snapshotting. */
  try { await flushProfile() } catch { /* offline file mirror — localStorage is still current */ }
  return store(await entryFrom(snapshotPayload(mapPackages), kind))
}

/* ------------------------------- settings ------------------------------ */

export interface BackupSettings { auto: boolean }

export const getBackupSettings = (): BackupSettings => {
  try {
    const parsed = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}') as Partial<BackupSettings>
    return { auto: parsed.auto !== false }
  } catch {
    return { auto: true }
  }
}

export const setBackupSettings = (next: BackupSettings): void => {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(next)) } catch { /* private mode */ }
}

/** Daily automatic snapshot — called once at app start. Skips when the data
 *  is unchanged since the last snapshot (no duplicate archives). */
export const maybeAutoBackup = async (now = Date.now()): Promise<BackupEntry | null> => {
  if (!getBackupSettings().auto) return null
  const list = await readList()
  const lastAuto = list.filter((b) => b.kind === 'Automatic').sort((a, b) => b.at.localeCompare(a.at))[0]
  if (lastAuto && now - Date.parse(lastAuto.at) < DAY_MS) return null
  const payload = snapshotPayload()
  if (!countRecords(payload) && Object.values(payload.keys).every((v) => v == null)) return null
  const latest = list.sort((a, b) => b.at.localeCompare(a.at))[0]
  if (latest && JSON.stringify(latest.payload.keys) === JSON.stringify(payload.keys)) return null
  return store(await entryFrom(payload, 'Automatic'))
}

/* ------------------------------ file I/O ------------------------------- */

export const backupFileBlob = (entry: BackupEntry): Blob =>
  new Blob([JSON.stringify({ ...entry.payload, checksum: entry.checksum }, null, 1)], { type: 'application/json' })

/** Validate a downloaded archive and add it to the list. */
export const importBackupFile = async (file: File): Promise<BackupEntry> => {
  let parsed: (BackupPayload & { checksum?: string }) | null = null
  try {
    parsed = JSON.parse(await file.text())
  } catch {
    throw new Error('This file is not a GeoCorp backup (not valid JSON).')
  }
  if (!parsed || parsed.format !== 'geocorp-backup' || parsed.version !== 1 || typeof parsed.keys !== 'object') {
    throw new Error('This file is not a GeoCorp backup (unknown format).')
  }
  const { checksum, ...payload } = parsed
  const known = new Set<string>(Object.values(PROFILE_KEYS))
  const keys: Record<string, string | null> = {}
  for (const [k, v] of Object.entries(payload.keys)) if (known.has(k)) keys[k] = typeof v === 'string' ? v : null
  const clean: BackupPayload = { format: 'geocorp-backup', version: 1, createdAt: String(payload.createdAt ?? new Date().toISOString()), keys, mapPackages: payload.mapPackages }
  if (checksum && (await checksumOf(clean)) !== checksum) {
    throw new Error('The backup file is damaged (checksum mismatch) — it was not imported.')
  }
  const existing = (await readList()).find((b) => b.checksum === checksum && checksum)
  if (existing) return existing /* same archive imported twice → no duplicate */
  return store(await entryFrom(clean, 'Imported', file.name))
}

/* ------------------------------- restore ------------------------------- */

/** Restore a snapshot. Returns the safety snapshot taken first. The caller
 *  reloads the app afterwards so every view re-reads the restored data. */
export const restoreBackup = async (id: string): Promise<{ safety: BackupEntry; restored: BackupEntry }> => {
  const entry = (await readList()).find((b) => b.id === id)
  if (!entry) throw new Error('That backup no longer exists.')
  if ((await checksumOf(entry.payload)) !== entry.checksum) {
    throw new Error('This backup is damaged (checksum mismatch) — nothing was changed.')
  }
  const safety = await createBackup('Safety')
  const now = new Date().toISOString()
  const writes: [string, string | null][] = Object.entries(entry.payload.keys).map(([key, value]) => {
    if (key !== PROFILE_KEYS.records || !value) return [key, value]
    try {
      const records = JSON.parse(value) as { updatedAt?: string }[]
      return [key, JSON.stringify(Array.isArray(records) ? records.map((r) => ({ ...r, updatedAt: now })) : records)]
    } catch {
      return [key, value]
    }
  })
  for (const [key, value] of writes) {
    /* Absent in the snapshot (e.g. no preferences saved back then): keep the
       current value rather than blanking it. */
    if (value == null) continue
    try {
      localStorage.setItem(key, value)
    } catch {
      throw new Error(`Browser storage is full — the restore stopped. Your previous data is safe in “${safety.name}”.`)
    }
    if (!(await browserStoreSet(key, value))) {
      /* IndexedDB unavailable: localStorage alone is then authoritative at boot. */
    }
  }
  scheduleProfileSave()
  try { await flushProfile({ force: true }) } catch { /* no file mirror — browser stores hold it */ }
  return { safety, restored: entry }
}
