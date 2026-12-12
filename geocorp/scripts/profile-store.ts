/**
 * Server-side data store — SQLite is the primary durable store.
 *
 * History: the app originally kept one JSON file (`data/profile.json`,
 * atomic temp+rename). This module promotes a real database —
 * `data/geocorp.sqlite` via Node's built-in `node:sqlite` — while keeping
 * the exact `/api/profile` envelope contract the client already speaks, so
 * nothing on the browser side had to change to get a durable, queryable
 * primary store:
 *
 *  - `companies` — one row per record (`data` JSON + `updated_at` +
 *    `write_rev`): per-record last-write-wins, so two devices editing
 *    different records merge cleanly instead of overwriting each other.
 *  - `meta` — field definitions, categories, the form definition and any
 *    other envelope key, each with its own `write_rev`.
 *  - `rev` — a single monotonic server revision; every write bumps it and
 *    clients keep it as their sync cursor (`GET /api/sync?since=<rev>`).
 *
 * Endpoints (dev + preview middleware):
 *  - `GET|POST /api/profile` — the original full-envelope contract (now
 *    assembled from / merged into SQLite). POST accepts an optional `since`
 *    cursor: meta keys are only applied when the client has seen the latest
 *    server meta revision, so a stale device's boot flush cannot clobber
 *    newer field/category edits made elsewhere.
 *  - `GET /api/sync?since=N` — everything (companies + meta) written after
 *    revision N, for pulling changes made on other devices.
 *  - `POST /api/sync` — push record upserts (LWW by `updatedAt`) and meta
 *    (LWW by `updatedAt`); returns the new server revision.
 *
 * Migration: on first open the legacy `data/profile.json` (if present) is
 * imported into SQLite and left in place as a human-readable backup.
 * When no server is running (static hosting) the middleware simply isn't
 * there and the client falls back to browser storage, as before.
 */
import fs from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { broadcast } from './live-events'
import { API_ACTOR_CONTEXT, API_PERMISSION_CONTEXT, type ApiPermissionRequest } from './api-context'

export const PROFILE_RELATIVE = 'data/profile.json'
export const DB_RELATIVE = 'data/geocorp.sqlite'
export const MAX_PROFILE_BYTES = 512 * 1024 * 1024

export type ProfileEnvelope = { savedAt: string; data: Record<string, unknown> }

export const profilePath = (root: string) => path.join(root, PROFILE_RELATIVE)

export type ProfileRead =
  | { exists: true; savedAt: string; bytes: number; rev: number; data: Record<string, unknown> }
  | { exists: false }

const RECORDS_KEY = 'geocorp.records.v1'
const SAVED_AT_KEY = '.savedAt'
const MIGRATED_KEY = '.migrated'

/* ------------------------------- database -------------------------------- */

const dbs = new Map<string, DatabaseSync>()

export function openDb(root: string): DatabaseSync {
  const cached = dbs.get(root)
  if (cached) return cached
  const file = path.join(root, DB_RELATIVE)
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const db = new DatabaseSync(file)
  db.exec(`
    CREATE TABLE IF NOT EXISTS companies (
      id TEXT PRIMARY KEY,
      data TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      deleted INTEGER NOT NULL DEFAULT 0,
      write_rev INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      write_rev INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS rev (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      value INTEGER NOT NULL
    );
    INSERT OR IGNORE INTO rev (id, value) VALUES (1, 0);
    CREATE TABLE IF NOT EXISTS conflicts (
      id TEXT PRIMARY KEY,
      company_id TEXT NOT NULL,
      field TEXT NOT NULL,
      local_value TEXT,
      server_value TEXT,
      device TEXT,
      actor TEXT,
      created_at TEXT NOT NULL,
      resolved INTEGER NOT NULL DEFAULT 0,
      resolution TEXT,
      write_rev INTEGER NOT NULL
    );
  `)
  /* Field-level merge bookkeeping: { field: [rev, deviceId] } per record. */
  const cols = db.prepare('PRAGMA table_info(companies)').all() as { name: string }[]
  if (!cols.some((c) => c.name === 'field_revs')) db.exec("ALTER TABLE companies ADD COLUMN field_revs TEXT NOT NULL DEFAULT '{}'")
  migrateFromJson(root, db)
  dbs.set(root, db)
  return db
}

export const serverRev = (db: DatabaseSync): number =>
  Number((db.prepare('SELECT value FROM rev WHERE id = 1').get() as { value?: number } | undefined)?.value ?? 0)

export const bumpRev = (db: DatabaseSync): number => {
  db.prepare('UPDATE rev SET value = value + 1 WHERE id = 1').run()
  return serverRev(db)
}

const nowIso = () => new Date().toISOString()

/** ISO-8601 strings from toISOString() compare correctly as text. */
const safeIso = (value: unknown, fallback = nowIso()): string =>
  typeof value === 'string' && !Number.isNaN(Date.parse(value)) ? value : fallback

type MetaRow = { key: string; value: string; updated_at: string; write_rev: number }
type CompanyRow = { id: string; data: string; updated_at: string; deleted: number; write_rev: number }

const PRIVATE_FIELD_DEFS_KEY = 'geocorp.fields.v1'

function privateFieldKeys(db: DatabaseSync, defsOverride?: unknown): Set<string> {
  let stored: unknown = []
  try {
    const row = db.prepare('SELECT value FROM meta WHERE key = ?').get(PRIVATE_FIELD_DEFS_KEY) as { value?: string } | undefined
    stored = row?.value ? JSON.parse(row.value) : []
  } catch { /* invalid stored definitions fail closed only for known built-ins */ }
  const defs = [...(Array.isArray(stored) ? stored : []), ...(Array.isArray(defsOverride) ? defsOverride : [])]
  return new Set(defs.flatMap((def) => {
    const item = def as { key?: unknown; target?: unknown; private?: unknown }
    return item?.private === true && item.target === 'custom' && typeof item.key === 'string' ? [item.key] : []
  }))
}

/** Private values are browser-local. Never persist or return them through shared APIs. */
function redactCompany(db: DatabaseSync, raw: unknown, defsOverride?: unknown): Record<string, unknown> | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const record = { ...(raw as Record<string, unknown>) }
  delete record.password
  const privateKeys = privateFieldKeys(db, defsOverride)
  const custom = record.customFields
  if (custom && typeof custom === 'object' && !Array.isArray(custom)) {
    const visible = { ...(custom as Record<string, unknown>) }
    for (const key of privateKeys) delete visible[key]
    record.customFields = visible
  }
  return record
}

function upsertCompany(db: DatabaseSync, raw: unknown, rev: number, defsOverride?: unknown): boolean {
  const record = redactCompany(db, raw, defsOverride)
  const id = typeof record?.id === 'string' && record.id ? record.id : null
  if (!record || !id) return false
  const updatedAt = safeIso(record.updatedAt)
  const deleted = record.deleted === true ? 1 : 0
  /* Whole-record path (older clients, tombstones): last write wins by
     updatedAt. Changed fields are stamped so the field-level path still
     detects a later clash against them. */
  const existing = db.prepare('SELECT data, updated_at, field_revs FROM companies WHERE id = ?').get(id) as { data: string; updated_at: string; field_revs: string } | undefined
  if (existing && updatedAt < existing.updated_at) return true
  const revs: Record<string, [number, string]> = existing ? (() => { try { return JSON.parse(existing.field_revs || '{}') } catch { return {} } })() : {}
  let before: Record<string, unknown> = {}
  try { before = existing ? JSON.parse(existing.data) : {} } catch { /* treat as empty */ }
  for (const key of Object.keys(record)) {
    if (key === 'id' || key === 'syncState' || key === 'updatedAt') continue
    if (JSON.stringify(before[key] ?? null) !== JSON.stringify(record[key] ?? null)) revs[key] = [rev, 'legacy']
  }
  if (deleted) revs.__deleted__ = [rev, 'legacy']
  db.prepare(`
    INSERT INTO companies (id, data, updated_at, deleted, write_rev, field_revs) VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      data = excluded.data, updated_at = excluded.updated_at,
      deleted = excluded.deleted, write_rev = excluded.write_rev, field_revs = excluded.field_revs
  `).run(id, JSON.stringify(record), updatedAt, deleted, rev, JSON.stringify(revs))
  return true
}

function scrubStoredPrivateValues(db: DatabaseSync, defs: unknown): void {
  const rows = db.prepare('SELECT id, data FROM companies').all() as { id: string; data: string }[]
  const update = db.prepare('UPDATE companies SET data = ? WHERE id = ?')
  for (const row of rows) {
    try {
      const original = JSON.parse(row.data) as Record<string, unknown>
      const clean = redactCompany(db, original, defs)
      if (clean && JSON.stringify(clean) !== JSON.stringify(original)) update.run(JSON.stringify(clean), row.id)
    } catch { /* one damaged row cannot block a field-definition update */ }
  }
}

function upsertMeta(db: DatabaseSync, key: string, value: unknown, updatedAt: string, rev: number): void {
  db.prepare(`
    INSERT INTO meta (key, value, updated_at, write_rev) VALUES (?, ?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET
      value = excluded.value, updated_at = excluded.updated_at, write_rev = excluded.write_rev
    WHERE excluded.updated_at >= meta.updated_at
  `).run(key, JSON.stringify(value), updatedAt, rev)
  if (key === PRIVATE_FIELD_DEFS_KEY && Array.isArray(value)) scrubStoredPrivateValues(db, value)
}

/** Write a full client envelope into the database (one transaction). */
function applyEnvelope(db: DatabaseSync, data: Record<string, unknown>, rev: number, savedAt: string): void {
  const defs = data[PRIVATE_FIELD_DEFS_KEY]
  db.exec('BEGIN')
  try {
    for (const [key, value] of Object.entries(data)) {
      if (key.startsWith('.')) continue /* internal markers are server-owned */
      if (key === RECORDS_KEY && value && typeof value === 'object' && !Array.isArray(value)) {
        const { companies, ...rest } = value as { companies?: unknown; [k: string]: unknown }
        if (Array.isArray(companies)) for (const c of companies) upsertCompany(db, c, rev, defs)
        if (Object.keys(rest).length) upsertMeta(db, RECORDS_KEY, rest, savedAt, rev)
        continue
      }
      upsertMeta(db, key, value, savedAt, rev)
    }
    db.prepare('INSERT INTO meta (key, value, updated_at, write_rev) VALUES (?, ?, ?, ?) ' +
      'ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at, write_rev = excluded.write_rev')
      .run(SAVED_AT_KEY, JSON.stringify(savedAt), savedAt, rev)
    db.exec('COMMIT')
  } catch (err) {
    db.exec('ROLLBACK')
    throw err
  }
}

/** One-time import of the legacy JSON profile file (kept as a backup). */
function migrateFromJson(root: string, db: DatabaseSync): void {
  const marker = db.prepare('SELECT value FROM meta WHERE key = ?').get(MIGRATED_KEY) as MetaRow | undefined
  if (marker) return
  let imported = false
  try {
    const file = profilePath(root)
    if (fs.existsSync(file)) {
      const parsed = JSON.parse(fs.readFileSync(file, 'utf8')) as Partial<ProfileEnvelope>
      if (parsed && typeof parsed === 'object' && parsed.data && typeof parsed.data === 'object') {
        const savedAt = safeIso(parsed.savedAt)
        const rev = bumpRev(db)
        applyEnvelope(db, parsed.data as Record<string, unknown>, rev, savedAt)
        imported = true
      }
    }
  } catch {
    /* a corrupt legacy file must not prevent the server from starting */
  }
  const stamp = nowIso()
  db.prepare('INSERT INTO meta (key, value, updated_at, write_rev) VALUES (?, ?, ?, ?) ' +
    'ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at, write_rev = excluded.write_rev')
    .run(MIGRATED_KEY, JSON.stringify(imported ? 'profile.json' : 'fresh'), stamp, serverRev(db))
}

/* ------------------------------ public API ------------------------------- */

export function readProfile(root: string, includeCompanies = true): ProfileRead {
  try {
    const db = openDb(root)
    const savedRow = db.prepare('SELECT value FROM meta WHERE key = ?').get(SAVED_AT_KEY) as MetaRow | undefined
    const hasRows = Boolean(
      savedRow
      || (db.prepare('SELECT key FROM meta WHERE key NOT LIKE ? LIMIT 1').get('.%') as MetaRow | undefined)
      || (db.prepare('SELECT id FROM companies LIMIT 1').get() as { id: string } | undefined),
    )
    if (!hasRows) return { exists: false }

    const data: Record<string, unknown> = {}
    const metaRows = db.prepare('SELECT key, value FROM meta WHERE key NOT LIKE ?').all('.%') as MetaRow[]
    let recordsRest: Record<string, unknown> = {}
    for (const row of metaRows) {
      try {
        const value = JSON.parse(row.value)
        if (row.key === RECORDS_KEY && value && typeof value === 'object' && !Array.isArray(value)) {
          recordsRest = value as Record<string, unknown>
        } else {
          data[row.key] = value
        }
      } catch { /* skip an unreadable meta value rather than failing the boot */ }
    }
    const companyRows = includeCompanies
      ? db.prepare('SELECT data FROM companies WHERE deleted = 0 ORDER BY id').all() as { data: string }[]
      : []
    if (includeCompanies) {
      const companies: unknown[] = []
      for (const row of companyRows) {
        try { companies.push(redactCompany(db, JSON.parse(row.data))) } catch { /* skip corrupt row */ }
      }
      data[RECORDS_KEY] = { ...recordsRest, companies }
    } else if (Object.keys(recordsRest).length) {
      /* The browser only needs small profile metadata here. Record data is
         fetched from the sync API and is never copied into browser storage. */
      data[RECORDS_KEY] = recordsRest
    }

    const savedAt = savedRow ? (JSON.parse(savedRow.value) as string) : new Date(0).toISOString()
    /* This value is informational only. Avoid serializing the complete profile
       a second time just to count bytes: a large legacy inline attachment can
       make V8 throw "Invalid string length" before the HTTP layer can report a
       useful response. Count the persisted JSON fragments instead. */
    const metaBytes = metaRows.reduce((total, row) => total + Buffer.byteLength(row.key, 'utf8') + Buffer.byteLength(row.value, 'utf8'), 0)
    const companyBytes = companyRows.reduce((total, row) => total + Buffer.byteLength(row.data, 'utf8'), 0)
    const bytes = metaBytes + companyBytes + Buffer.byteLength(savedAt, 'utf8') + 128
    return { exists: true, savedAt, bytes, rev: serverRev(db), data }
  } catch {
    return { exists: false }
  }
}

export function writeProfile(root: string, data: Record<string, unknown>): { savedAt: string; bytes: number; rev: number } {
  const db = openDb(root)
  const savedAt = nowIso()
  const rev = bumpRev(db)
  applyEnvelope(db, data, rev, savedAt)
  const serialized = JSON.stringify({ savedAt, data } satisfies ProfileEnvelope)
  return { savedAt, bytes: Buffer.byteLength(serialized, 'utf8'), rev }
}

/* -------------------------------- HTTP ----------------------------------- */

export const sendJson = (res: ServerResponse, status: number, body: unknown) => {
  let payload: string
  try {
    payload = JSON.stringify(body)
  } catch (error) {
    /* A large legacy inline file or a malformed response object must not throw
       out of Vite's middleware stack and trigger its development error overlay.
       Keep this fallback literal so serializing the error response cannot fail
       for the same reason. The persisted data is untouched and callers receive
       a visible API error that can be retried after payload repair/offload. */
    const message = error instanceof RangeError && /string length/i.test(error.message)
      ? 'API response is too large to serialize; check for inline attachments in the saved records.'
      : 'API response could not be serialized.'
    const fallback = `{"ok":false,"error":${JSON.stringify(message)}}`
    res.statusCode = 500
    res.setHeader('content-type', 'application/json; charset=utf-8')
    res.setHeader('content-length', Buffer.byteLength(fallback))
    res.setHeader('cache-control', 'no-store')
    res.end(fallback)
    return
  }
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('content-length', Buffer.byteLength(payload))
  /* Live state — never let an HTTP cache replay an old envelope. */
  res.setHeader('cache-control', 'no-store')
  res.end(payload)
}

export const readBody = (req: IncomingMessage): Promise<string> =>
  new Promise((resolve, reject) => {
    let size = 0
    const chunks: Buffer[] = []
    req.on('data', (chunk: Buffer) => {
      size += chunk.length
      if (size > MAX_PROFILE_BYTES) {
        reject(new Error('profile payload too large'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    req.on('error', reject)
  })

type SyncPushBody = {
  since?: unknown
  companies?: unknown
  meta?: unknown
}

function handleSyncGet(root: string, params: URLSearchParams): unknown {
  const db = openDb(root)
  const since = Number.parseInt(params.get('since') ?? '0', 10) || 0
  const currentRev = serverRev(db)
  const throughRaw = params.get('through')
  const throughValue = throughRaw === null ? currentRev : Number.parseInt(throughRaw, 10)
  const through = Number.isFinite(throughValue) ? Math.min(currentRev, Math.max(0, throughValue)) : currentRev
  const after = params.get('after') ?? ''
  const limitValue = Number.parseInt(params.get('limit') ?? '100', 10) || 100
  const limit = Math.min(250, Math.max(1, limitValue))
  const companyRows = db.prepare('SELECT id, data, updated_at, deleted, write_rev FROM companies WHERE write_rev > ? AND write_rev <= ? AND id > ? ORDER BY id LIMIT ?')
    .all(since, through, after, limit) as CompanyRow[]
  const companies = companyRows.map((row) => {
    let data: unknown = null
    try { data = redactCompany(db, JSON.parse(row.data)) } catch { /* skip below */ }
    return data === null ? null : {
      id: row.id,
      data,
      updatedAt: row.updated_at,
      deleted: row.deleted === 1,
      writeRev: row.write_rev,
    }
  }).filter((c): c is NonNullable<typeof c> => c !== null)
  const nextAfter = companyRows.at(-1)?.id ?? after
  const hasMore = Boolean(db.prepare('SELECT 1 AS found FROM companies WHERE write_rev > ? AND write_rev <= ? AND id > ? LIMIT 1')
    .get(since, through, nextAfter))
  const firstPage = !after
  const metaRows = firstPage
    ? db.prepare('SELECT key, value, updated_at, write_rev FROM meta WHERE write_rev > ? AND key NOT LIKE ? ORDER BY key').all(since, '.%') as MetaRow[]
    : []
  const meta = metaRows.map((row) => {
    let value: unknown = null
    try { value = JSON.parse(row.value) } catch { /* skip below */ }
    return value === null ? null : { key: row.key, value, updatedAt: row.updated_at, writeRev: row.write_rev }
  }).filter((m): m is NonNullable<typeof m> => m !== null)
  return {
    ok: true, rev: through, companies, meta, conflicts: firstPage ? conflictsSince(db, since) : [],
    hasMore, ...(hasMore ? { nextAfter } : {}),
  }
}

function handleSyncPush(db: DatabaseSync, body: SyncPushBody): unknown {
  const incomingCompanies = Array.isArray(body.companies) ? body.companies : []
  const incomingMeta = Array.isArray(body.meta) ? body.meta : []
  if (!incomingCompanies.length && !incomingMeta.length) {
    return { ok: true, rev: serverRev(db), applied: 0 }
  }
  const rev = bumpRev(db)
  let applied = 0
  db.exec('BEGIN')
  try {
    for (const entry of incomingCompanies) {
      if (!entry || typeof entry !== 'object') continue
      const record = entry as Record<string, unknown>
      if (upsertCompany(db, record.data ?? record, rev)) applied += 1
    }
    for (const entry of incomingMeta) {
      if (!entry || typeof entry !== 'object') continue
      const { key, value, updatedAt } = entry as { key?: unknown; value?: unknown; updatedAt?: unknown }
      if (typeof key !== 'string' || key.startsWith('.') || value === undefined) continue
      upsertMeta(db, key, value, safeIso(updatedAt), rev)
      applied += 1
    }
    db.exec('COMMIT')
  } catch (err) {
    db.exec('ROLLBACK')
    throw err
  }
  return { ok: true, rev, applied }
}

/* ------------------------- field-level merge (v2) ------------------------ */
/**
 * `POST /api/sync` with `changes: [{ id, base, data, changed, deleted }]`.
 *
 * Every record remembers, per field, the server revision and the device that
 * last wrote it (`field_revs`). A device sends only the fields it edited plus
 * `base` — the server revision it had seen when it started editing. For each
 * edited field:
 *   - nobody else wrote it after `base` → applied;
 *   - another device wrote a DIFFERENT value after `base` → nothing is
 *     overwritten: the server keeps its value and records a conflict that
 *     every device shows on the Synchronization page until someone chooses.
 * Edits to different fields of the same record merge cleanly. Device clocks
 * never matter (revisions are server-assigned).
 */
type FieldRevs = Record<string, [number, string]>
type ChangeIn = { id?: unknown; base?: unknown; data?: unknown; changed?: unknown; deleted?: unknown }
type ConflictOut = { id: string; companyId: string; field: string; localValue: unknown; serverValue: unknown; device: string; actor: string; createdAt: string; resolved: boolean; resolution: string | null; writeRev: number }
type ChangeResult = { id: string; status: 'created' | 'applied' | 'unchanged' | 'deleted' | 'conflict'; writeRev: number; record: unknown; deleted: boolean; conflicts: ConflictOut[] }

/** Fields that describe the local copy, never user data — not merged, never conflict. */
const LOCAL_ONLY_FIELDS = new Set(['id', 'syncState', 'updatedAt', 'recordVersion'])
export const DELETED_FIELD = '__deleted__'

const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null)

type FullCompanyRow = CompanyRow & { field_revs: string }
const readRow = (db: DatabaseSync, id: string): FullCompanyRow | undefined =>
  db.prepare('SELECT id, data, updated_at, deleted, write_rev, field_revs FROM companies WHERE id = ?').get(id) as FullCompanyRow | undefined

function canWriteCompany(db: DatabaseSync, raw: unknown, permissions: Set<string> | null, changedFields?: unknown): boolean {
  if (!permissions) return true
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false
  const entry = raw as Record<string, unknown>
  if (entry.deleted === true) return permissions.has('companies.delete')
  const data = entry.data && typeof entry.data === 'object' && !Array.isArray(entry.data) ? entry.data as Record<string, unknown> : entry
  const id = typeof data.id === 'string' ? data.id : typeof entry.id === 'string' ? entry.id : ''
  if (!id) return false
  const row = readRow(db, id)
  if (!row || row.deleted === 1) return permissions.has('companies.create')
  if (permissions.has('companies.edit')) return true
  const current = redactCompany(db, parseObj<Record<string, unknown>>(row.data, {})) ?? {}
  const keys = Array.isArray(changedFields)
    ? [...new Set(changedFields.filter((field): field is string => typeof field === 'string' && !LOCAL_ONLY_FIELDS.has(field)))]
    : [...new Set([...Object.keys(current), ...Object.keys(data)])].filter((key) => !LOCAL_ONLY_FIELDS.has(key) && !same(current[key], data[key]))
  if (!keys.length) return true
  return keys.every((key) => key === 'archived') && permissions.has('companies.archive')
}

function permittedCompanyList(db: DatabaseSync, rows: unknown[], permissions: Set<string> | null): { rows: unknown[]; filtered: boolean } {
  if (!permissions) return { rows, filtered: false }
  const allowed = rows.filter((row) => canWriteCompany(db, row, permissions))
  return { rows: allowed, filtered: allowed.length !== rows.length }
}

function permittedRecordChanges(db: DatabaseSync, changes: unknown[], permissions: Set<string> | null): boolean {
  return !permissions || changes.every((change) => {
    const raw = change && typeof change === 'object' ? change as Record<string, unknown> : null
    return Boolean(raw && canWriteCompany(db, raw, permissions, raw.changed))
  })
}

const parseObj = <T,>(text: string | null | undefined, fallback: T): T => {
  try { const v = JSON.parse(text ?? ''); return v && typeof v === 'object' ? (v as T) : fallback } catch { return fallback }
}

const writeRow = (db: DatabaseSync, id: string, data: Record<string, unknown>, revs: FieldRevs, deleted: boolean, rev: number, defsOverride?: unknown) => {
  const cleanData = redactCompany(db, data, defsOverride) ?? data
  db.prepare(`
    INSERT INTO companies (id, data, updated_at, deleted, write_rev, field_revs) VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at,
      deleted = excluded.deleted, write_rev = excluded.write_rev, field_revs = excluded.field_revs
  `).run(id, JSON.stringify(cleanData), safeIso(cleanData.updatedAt), deleted ? 1 : 0, rev, JSON.stringify(revs))
}

const conflictRowToOut = (row: Record<string, unknown>): ConflictOut => ({
  id: String(row.id), companyId: String(row.company_id), field: String(row.field),
  localValue: parseJsonValue(row.local_value as string), serverValue: parseJsonValue(row.server_value as string),
  device: String(row.device ?? ''), actor: String(row.actor ?? ''), createdAt: String(row.created_at),
  resolved: Number(row.resolved) === 1, resolution: (row.resolution as string | null) ?? null, writeRev: Number(row.write_rev),
})
const parseJsonValue = (text: string | null): unknown => { try { return text == null ? null : JSON.parse(text) } catch { return null } }

function recordConflict(db: DatabaseSync, companyId: string, field: string, localValue: unknown, serverValue: unknown, device: string, actor: string, rev: number): ConflictOut {
  /* One open conflict per record+field: a newer clash replaces the older proposal. */
  const open = db.prepare('SELECT id FROM conflicts WHERE company_id = ? AND field = ? AND resolved = 0').get(companyId, field) as { id?: string } | undefined
  const id = open?.id ?? `cf-${rev}-${Math.random().toString(36).slice(2, 8)}`
  db.prepare(`
    INSERT INTO conflicts (id, company_id, field, local_value, server_value, device, actor, created_at, resolved, resolution, write_rev)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, NULL, ?)
    ON CONFLICT(id) DO UPDATE SET local_value = excluded.local_value, server_value = excluded.server_value,
      device = excluded.device, actor = excluded.actor, created_at = excluded.created_at, write_rev = excluded.write_rev
  `).run(id, companyId, field, JSON.stringify(localValue ?? null), JSON.stringify(serverValue ?? null), device, actor, nowIso(), rev)
  return conflictRowToOut(db.prepare('SELECT * FROM conflicts WHERE id = ?').get(id) as Record<string, unknown>)
}

function applyChange(db: DatabaseSync, change: ChangeIn, rev: number, device: string, actor: string): ChangeResult | null {
  const id = typeof change.id === 'string' && change.id ? change.id : null
  if (!id) return null
  const base = typeof change.base === 'number' && Number.isFinite(change.base) ? change.base : 0
  const incoming = redactCompany(db, change.data)
  const row = readRow(db, id)
  const result = (status: ChangeResult['status'], data: Record<string, unknown> | null, deleted: boolean, writeRev: number, conflicts: ConflictOut[] = []): ChangeResult =>
    ({ id, status, writeRev, record: data, deleted, conflicts })

  /* ---- deletion from this device ---- */
  if (change.deleted === true) {
    if (!row) { writeRow(db, id, { id, deleted: true, updatedAt: nowIso() }, {}, true, rev); return result('deleted', null, true, rev) }
    if (row.deleted === 1) return result('unchanged', null, true, row.write_rev)
    const revs = parseObj<FieldRevs>(row.field_revs, {})
    const current = redactCompany(db, parseObj<Record<string, unknown>>(row.data, {})) ?? {}
    const editedElsewhere = Object.values(revs).some(([r, dev]) => r > base && dev !== device)
    if (editedElsewhere) {
      /* Someone edited it after this device last saw it — do not lose that edit. */
      const cf = recordConflict(db, id, DELETED_FIELD, true, false, device, actor, rev)
      return result('conflict', current, false, row.write_rev, [cf])
    }
    revs[DELETED_FIELD] = [rev, device]
    writeRow(db, id, { ...current, updatedAt: nowIso() }, revs, true, rev)
    return result('deleted', null, true, rev)
  }
  if (!incoming) return null

  /* ---- new record ---- */
  if (!row) {
    const revs: FieldRevs = {}
    for (const key of Object.keys(incoming)) if (!LOCAL_ONLY_FIELDS.has(key)) revs[key] = [rev, device]
    const data: Record<string, unknown> = { ...incoming, id }
    delete data.syncState
    writeRow(db, id, data, revs, false, rev)
    return result('created', data, false, rev)
  }

  const revs = parseObj<FieldRevs>(row.field_revs, {})
  const current = redactCompany(db, parseObj<Record<string, unknown>>(row.data, {})) ?? {}

  /* ---- edit of a record another device deleted ---- */
  if (row.deleted === 1) {
    const [deletedRev = 0, deletedBy = ''] = revs[DELETED_FIELD] ?? []
    if (deletedRev > base && deletedBy !== device) {
      const cf = recordConflict(db, id, DELETED_FIELD, { ...incoming, syncState: undefined }, true, device, actor, rev)
      return result('conflict', null, true, row.write_rev, [cf])
    }
  }

  const changed = Array.isArray(change.changed)
    ? (change.changed as unknown[]).filter((k): k is string => typeof k === 'string')
    : Object.keys(incoming)
  const next = { ...current }
  const conflicts: ConflictOut[] = []
  let applied = 0
  for (const field of changed) {
    if (LOCAL_ONLY_FIELDS.has(field) || field === DELETED_FIELD) continue
    if (!(field in incoming)) continue
    if (same(current[field], incoming[field])) continue
    const [fieldRev = 0, fieldDev = ''] = revs[field] ?? []
    if (fieldRev > base && fieldDev !== device) {
      conflicts.push(recordConflict(db, id, field, incoming[field], current[field], device, actor, rev))
      continue
    }
    next[field] = incoming[field]
    revs[field] = [rev, device]
    applied += 1
  }
  if (!applied && row.deleted !== 1) return result(conflicts.length ? 'conflict' : 'unchanged', current, false, row.write_rev, conflicts)
  next.updatedAt = typeof incoming.updatedAt === 'string' && incoming.updatedAt > String(current.updatedAt ?? '') ? incoming.updatedAt : nowIso()
  next.recordVersion = (Number(current.recordVersion) || 0) + 1
  delete next.syncState
  writeRow(db, id, next, revs, false, rev)
  return result(conflicts.length ? 'conflict' : 'applied', next, false, rev, conflicts)
}

export function handleChangesPush(db: DatabaseSync, body: { changes?: unknown; device?: unknown; actor?: unknown }): { ok: true; rev: number; applied: number; results: ChangeResult[] } {
  const changes = Array.isArray(body.changes) ? (body.changes as ChangeIn[]) : []
  const device = typeof body.device === 'string' ? body.device.slice(0, 80) : 'unknown'
  const actor = typeof body.actor === 'string' ? body.actor.slice(0, 120) : ''
  if (!changes.length) return { ok: true, rev: serverRev(db), applied: 0, results: [] }
  const rev = bumpRev(db)
  const results: ChangeResult[] = []
  db.exec('BEGIN')
  try {
    for (const change of changes) {
      if (!change || typeof change !== 'object') continue
      const r = applyChange(db, change, rev, device, actor)
      if (r) results.push(r)
    }
    db.exec('COMMIT')
  } catch (err) {
    db.exec('ROLLBACK')
    throw err
  }
  const applied = results.filter((r) => r.status !== 'unchanged').length
  return { ok: true, rev, applied, results }
}

/** Conflicts changed after `since` (open and recently resolved, so every device can drop them). */
export function conflictsSince(db: DatabaseSync, since: number): ConflictOut[] {
  const privateKeys = privateFieldKeys(db)
  return (db.prepare('SELECT * FROM conflicts WHERE write_rev > ? ORDER BY created_at').all(since) as Record<string, unknown>[]).map(conflictRowToOut).map((conflict) => {
    const clean = (value: unknown): unknown => {
      if (conflict.field === 'password' || privateKeys.has(conflict.field)) return null
      if (conflict.field === 'customFields' && value && typeof value === 'object') return redactCompany(db, { customFields: value })?.customFields ?? {}
      return value
    }
    return { ...conflict, localValue: clean(conflict.localValue), serverValue: clean(conflict.serverValue) }
  })
}

/**
 * Settle a conflict: `keep: 'local'` applies the proposed value, `'server'`
 * keeps the current one. Either way it becomes a normal new write so every
 * device converges on the choice.
 */
export function resolveConflict(db: DatabaseSync, conflictId: string, keep: 'local' | 'server', device: string, actor: string): { ok: boolean; rev?: number; error?: string } {
  const row = db.prepare('SELECT * FROM conflicts WHERE id = ?').get(conflictId) as Record<string, unknown> | undefined
  if (!row) return { ok: false, error: 'not found' }
  if (Number(row.resolved) === 1) return { ok: true, rev: serverRev(db) }
  const conflict = conflictRowToOut(row)
  const rev = bumpRev(db)
  db.exec('BEGIN')
  try {
    if (keep === 'local') {
      const company = readRow(db, conflict.companyId)
      const revs = parseObj<FieldRevs>(company?.field_revs, {})
      const current = redactCompany(db, parseObj<Record<string, unknown>>(company?.data, { id: conflict.companyId })) ?? { id: conflict.companyId }
      if (conflict.field === DELETED_FIELD) {
        if (conflict.localValue === true) {
          /* "Delete it anyway" */
          revs[DELETED_FIELD] = [rev, device]
          writeRow(db, conflict.companyId, { ...current, updatedAt: nowIso() }, revs, true, rev)
        } else {
          /* "Restore my version" of a record deleted elsewhere */
          const restored: Record<string, unknown> = { ...current, ...((conflict.localValue as Record<string, unknown> | null) ?? {}), id: conflict.companyId, updatedAt: nowIso() }
          delete restored.syncState
          for (const key of Object.keys(restored)) if (!LOCAL_ONLY_FIELDS.has(key)) revs[key] = [rev, device]
          delete revs[DELETED_FIELD]
          writeRow(db, conflict.companyId, restored, revs, false, rev)
        }
      } else {
        current[conflict.field] = conflict.localValue
        current.updatedAt = nowIso()
        current.recordVersion = (Number(current.recordVersion) || 0) + 1
        revs[conflict.field] = [rev, device]
        writeRow(db, conflict.companyId, current, revs, company?.deleted === 1, rev)
      }
    }
    db.prepare('UPDATE conflicts SET resolved = 1, resolution = ?, write_rev = ?, actor = COALESCE(NULLIF(?, \'\'), actor) WHERE id = ?')
      .run(keep, rev, actor, conflictId)
    db.exec('COMMIT')
  } catch (err) {
    db.exec('ROLLBACK')
    throw err
  }
  return { ok: true, rev }
}

/**
 * Replace the working data with a backup snapshot (`keys` = the raw
 * per-key strings a backup holds). Every restored record becomes a fresh
 * server write and records missing from the snapshot are deleted, so every
 * device converges on the restored state through normal sync.
 */
export function restoreSnapshot(root: string, keys: Record<string, string | null>, device = 'restore'): { rev: number; records: number } {
  const db = openDb(root)
  const rev = bumpRev(db)
  const stamp = nowIso()
  let restoredCount = 0
  let restoreFieldDefs: unknown = []
  try { restoreFieldDefs = keys[PRIVATE_FIELD_DEFS_KEY] == null ? [] : JSON.parse(keys[PRIVATE_FIELD_DEFS_KEY] as string) } catch { restoreFieldDefs = [] }
  db.exec('BEGIN')
  try {
    for (const [key, raw] of Object.entries(keys)) {
      if (raw == null || key.startsWith('.')) continue
      let value: unknown
      try { value = JSON.parse(raw) } catch { value = raw }
      if (key === RECORDS_KEY) {
        const companies = Array.isArray(value) ? value : (value && typeof value === 'object' ? (value as { companies?: unknown }).companies : null)
        const rest: Record<string, unknown> = value && typeof value === 'object' && !Array.isArray(value) ? { ...(value as Record<string, unknown>) } : {}
        delete rest.companies
        if (Array.isArray(companies)) {
          const keep = new Set<string>()
          for (const c of companies as Record<string, unknown>[]) {
            if (!c || typeof c.id !== 'string') continue
            const data: Record<string, unknown> = { ...c, updatedAt: stamp }
            delete data.syncState
            const revs: FieldRevs = {}
            for (const k of Object.keys(data)) if (!LOCAL_ONLY_FIELDS.has(k)) revs[k] = [rev, device]
            writeRow(db, c.id, data, revs, false, rev, restoreFieldDefs)
            keep.add(c.id)
            restoredCount += 1
          }
          const live = db.prepare('SELECT id, data, field_revs FROM companies WHERE deleted = 0').all() as { id: string; data: string; field_revs: string }[]
          for (const row of live) {
            if (keep.has(row.id)) continue
            const revs = parseObj<FieldRevs>(row.field_revs, {})
            revs[DELETED_FIELD] = [rev, device]
            writeRow(db, row.id, { ...parseObj<Record<string, unknown>>(row.data, {}), updatedAt: stamp }, revs, true, rev)
          }
        }
        if (Object.keys(rest).length) upsertMetaForced(db, RECORDS_KEY, rest, stamp, rev)
        continue
      }
      upsertMetaForced(db, key, value, stamp, rev)
    }
    db.prepare("UPDATE conflicts SET resolved = 1, resolution = 'restore', write_rev = ? WHERE resolved = 0").run(rev)
    db.exec('COMMIT')
  } catch (err) {
    db.exec('ROLLBACK')
    throw err
  }
  return { rev, records: restoredCount }
}

function upsertMetaForced(db: DatabaseSync, key: string, value: unknown, updatedAt: string, rev: number): void {
  db.prepare(`
    INSERT INTO meta (key, value, updated_at, write_rev) VALUES (?, ?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at, write_rev = excluded.write_rev
  `).run(key, JSON.stringify(value), updatedAt, rev)
}

/** Every record (live only) — used by backups, verification and diagnostics. */
export function liveCompanies(root: string): Record<string, unknown>[] {
  const rows = openDb(root).prepare('SELECT data FROM companies WHERE deleted = 0').all() as { data: string }[]
  return rows.flatMap((r) => { try { const clean = redactCompany(openDb(root), JSON.parse(r.data)); return clean ? [clean] : [] } catch { return [] } })
}

function handleProfilePost(root: string, body: { data?: unknown; since?: unknown }): { savedAt: string; bytes: number; rev: number; metaApplied: boolean } {
  const data = body.data
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('missing data object')
  }
  const db = openDb(root)
  const savedAt = nowIso()
  const rev = bumpRev(db)
  const since = typeof body.since === 'number' && Number.isFinite(body.since) ? body.since : null

  db.exec('BEGIN')
  let metaApplied = true
  try {
    const bundle = data as Record<string, unknown>
    const incomingFieldDefs = bundle[PRIVATE_FIELD_DEFS_KEY]
    /* Meta (fields / categories / form) applies only when this client has
       seen the latest server meta revision — a stale device's automatic
       boot flush must not clobber edits made on another device. */
    const maxMetaRev = Number((db.prepare('SELECT COALESCE(MAX(write_rev), 0) AS r FROM meta').get() as { r?: number } | undefined)?.r ?? 0)
    const metaAllowed = since === null || since >= maxMetaRev
    for (const [key, value] of Object.entries(bundle)) {
      if (key.startsWith('.')) continue
      if (key === RECORDS_KEY && value && typeof value === 'object' && !Array.isArray(value)) {
        const { companies, ...rest } = value as { companies?: unknown; [k: string]: unknown }
        if (Array.isArray(companies)) for (const c of companies) upsertCompany(db, c, rev, incomingFieldDefs)
        if (Object.keys(rest).length) {
          if (metaAllowed) upsertMeta(db, RECORDS_KEY, rest, savedAt, rev)
          else metaApplied = false
        }
        continue
      }
      /* Per-record data always merges (LWW); other envelope keys are meta. */
      if (metaAllowed) upsertMeta(db, key, value, savedAt, rev)
      else metaApplied = false
    }
    db.prepare('INSERT INTO meta (key, value, updated_at, write_rev) VALUES (?, ?, ?, ?) ' +
      'ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at, write_rev = excluded.write_rev')
      .run(SAVED_AT_KEY, JSON.stringify(savedAt), savedAt, rev)
    db.exec('COMMIT')
  } catch (err) {
    db.exec('ROLLBACK')
    throw err
  }
  const serialized = JSON.stringify({ savedAt, data: data as Record<string, unknown> } satisfies ProfileEnvelope)
  return { savedAt, bytes: Buffer.byteLength(serialized, 'utf8'), rev, metaApplied }
}

const profilePermissions = (req: IncomingMessage): Set<string> | null =>
  (req as IncomingMessage & ApiPermissionRequest)[API_PERMISSION_CONTEXT] ?? null

function canWriteMeta(key: string, permissions: Set<string> | null): boolean {
  if (!permissions) return true /* middleware unit tests / local callers */
  if (key === 'geocorp.fields.v1') return permissions.has('fields.edit')
  if (key === 'geocorp.categories.v1') return permissions.has('settings.categories.manage') || permissions.has('settings.statuses.manage')
  if (key === 'geocorp.roles.v1') return permissions.has('settings.roles.manage')
  if (key === 'geocorp.organization.v1') return permissions.has('settings.organization.manage')
  if (key === 'geocorp.prefs.v1') return permissions.has('settings.appearance.manage')
  if (key.startsWith('geocorp.raster.')) return permissions.has('settings.map.manage')
  return false
}

function filterProfileBundle(root: string, data: Record<string, unknown>, permissions: Set<string> | null): { data: Record<string, unknown>; filtered: boolean } {
  const clean: Record<string, unknown> = { ...data }
  let filtered = false
  for (const key of Object.keys(clean)) {
    if (key.startsWith('.')) { delete clean[key]; filtered = true; continue }
    if (key === RECORDS_KEY) {
      const value = clean[key]
      if (value && typeof value === 'object' && !Array.isArray(value)) {
        const source = value as Record<string, unknown>
        const recordBundle: Record<string, unknown> = {}
        if (Array.isArray(source.companies)) {
          const permitted = permittedCompanyList(openDb(root), source.companies, permissions)
          recordBundle.companies = permitted.rows
          filtered ||= permitted.filtered
        }
        if (source.form && (!permissions || permissions.has('forms.edit'))) recordBundle.form = source.form
        else if (source.form) filtered = true
        if (Object.keys(source).some((part) => part !== 'companies' && part !== 'form')) filtered = true
        clean[key] = recordBundle
      }
      continue
    }
    if (!canWriteMeta(key, permissions)) { delete clean[key]; filtered = true }
  }
  return { data: clean, filtered }
}

function filterSyncMeta(root: string, body: SyncPushBody, permissions: Set<string> | null): { body: SyncPushBody; filtered: boolean } {
  if (!permissions) return { body, filtered: false }
  let filtered = false
  let companies = body.companies
  if (Array.isArray(body.companies)) {
    const permitted = permittedCompanyList(openDb(root), body.companies, permissions)
    companies = permitted.rows
    filtered ||= permitted.filtered
  }
  let meta = body.meta
  if (Array.isArray(body.meta)) {
    meta = (body.meta as Record<string, unknown>[]).filter((entry) => {
      const key = typeof entry?.key === 'string' ? entry.key : ''
      const allowed = key === RECORDS_KEY ? permissions.has('forms.edit') : canWriteMeta(key, permissions)
      if (!allowed) filtered = true
      return allowed
    })
  }
  return { body: { ...body, companies, meta }, filtered }
}

/** Connect-style middleware for the profile + sync APIs. */
export function profileMiddleware(root: string) {
  return (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const [urlPath, query = ''] = (req.url ?? '').split('?')
    const resolveMatch = /^\/api\/conflicts\/([A-Za-z0-9_-]{1,80})\/resolve$/.exec(urlPath)
    if (resolveMatch && req.method === 'POST') {
      void readBody(req)
        .then((raw) => {
          const body = JSON.parse(raw || '{}') as { keep?: unknown; device?: unknown; actor?: unknown }
          const keep = body.keep === 'local' ? 'local' : 'server'
          const trustedActor = (req as IncomingMessage & ApiPermissionRequest)[API_ACTOR_CONTEXT]?.name ?? String(body.actor ?? '')
          const result = resolveConflict(openDb(root), resolveMatch[1], keep, String(body.device ?? ''), trustedActor)
          sendJson(res, result.ok ? 200 : 404, result)
          if (result.ok && result.rev) broadcast({ type: 'records', rev: result.rev })
        })
        .catch((err: Error) => sendJson(res, 400, { ok: false, error: err.message }))
      return
    }
    if (urlPath !== '/api/profile' && urlPath !== '/api/sync') return next()

    if (urlPath === '/api/profile') {
      if (req.method === 'GET') {
        const summaryOnly = new URLSearchParams(query).get('summary') === '1'
        const profile = readProfile(root, !summaryOnly)
        sendJson(res, 200, { ok: true, profile: profile.exists ? profile : null })
        return
      }
      if (req.method === 'POST') {
        void readBody(req)
          .then((raw) => {
            let parsed: unknown
            try {
              parsed = JSON.parse(raw || '{}')
            } catch {
              throw new Error('request body is not valid JSON')
            }
            const input = (parsed ?? {}) as { data?: unknown; since?: unknown }
            if (!input.data || typeof input.data !== 'object' || Array.isArray(input.data)) throw new Error('missing data object')
            const data = input.data as Record<string, unknown>
            const filtered = filterProfileBundle(root, data, profilePermissions(req))
            const result = handleProfilePost(root, { ...input, data: filtered.data })
            sendJson(res, 200, { ok: true, ...result, ...(filtered.filtered ? { metaApplied: false } : {}) })
            broadcast({ type: 'records', rev: result.rev })
          })
          .catch((err: Error) => sendJson(res, 400, { ok: false, error: err.message }))
        return
      }
      sendJson(res, 405, { ok: false, error: 'method not allowed' })
      return
    }

    /* /api/sync */
    if (req.method === 'GET') {
      const params = new URLSearchParams(query)
      sendJson(res, 200, handleSyncGet(root, params))
      return
    }
    if (req.method === 'POST') {
      void readBody(req)
        .then((raw) => {
          let parsed: unknown
          try {
            parsed = JSON.parse(raw || '{}')
          } catch {
            throw new Error('request body is not valid JSON')
          }
          const body = (parsed ?? {}) as SyncPushBody & { changes?: unknown }
          const permissions = profilePermissions(req)
          if (Array.isArray(body.changes) && !permittedRecordChanges(openDb(root), body.changes, permissions)) {
            sendJson(res, 403, { ok: false, error: 'permission denied' })
            return
          }
          const filtered = filterSyncMeta(root, body, permissions)
          const actor = (req as IncomingMessage & ApiPermissionRequest)[API_ACTOR_CONTEXT]?.name ?? String(body.actor ?? '')
          const result = (Array.isArray(body.changes)
            ? handleChangesPush(openDb(root), { ...body, actor })
            : handleSyncPush(openDb(root), filtered.body)) as { rev?: number; applied?: number }
          sendJson(res, 200, result)
          if (result.applied) broadcast({ type: 'records', rev: result.rev })
        })
        .catch((err: Error) => sendJson(res, 400, { ok: false, error: err.message }))
      return
    }
    sendJson(res, 405, { ok: false, error: 'method not allowed' })
  }
}
