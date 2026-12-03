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

function openDb(root: string): DatabaseSync {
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
  `)
  migrateFromJson(root, db)
  dbs.set(root, db)
  return db
}

const serverRev = (db: DatabaseSync): number =>
  Number((db.prepare('SELECT value FROM rev WHERE id = 1').get() as { value?: number } | undefined)?.value ?? 0)

const bumpRev = (db: DatabaseSync): number => {
  db.prepare('UPDATE rev SET value = value + 1 WHERE id = 1').run()
  return serverRev(db)
}

const nowIso = () => new Date().toISOString()

/** ISO-8601 strings from toISOString() compare correctly as text. */
const safeIso = (value: unknown, fallback = nowIso()): string =>
  typeof value === 'string' && !Number.isNaN(Date.parse(value)) ? value : fallback

type MetaRow = { key: string; value: string; updated_at: string; write_rev: number }
type CompanyRow = { id: string; data: string; updated_at: string; deleted: number; write_rev: number }

function upsertCompany(db: DatabaseSync, raw: unknown, rev: number): boolean {
  const record = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : null
  const id = typeof record?.id === 'string' && record.id ? record.id : null
  if (!record || !id) return false
  const updatedAt = safeIso(record.updatedAt)
  const deleted = record.deleted === true ? 1 : 0
  db.prepare(`
    INSERT INTO companies (id, data, updated_at, deleted, write_rev) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      data = excluded.data, updated_at = excluded.updated_at,
      deleted = excluded.deleted, write_rev = excluded.write_rev
    WHERE excluded.updated_at >= companies.updated_at
  `).run(id, JSON.stringify(record), updatedAt, deleted, rev)
  return true
}

function upsertMeta(db: DatabaseSync, key: string, value: unknown, updatedAt: string, rev: number): void {
  db.prepare(`
    INSERT INTO meta (key, value, updated_at, write_rev) VALUES (?, ?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET
      value = excluded.value, updated_at = excluded.updated_at, write_rev = excluded.write_rev
    WHERE excluded.updated_at >= meta.updated_at
  `).run(key, JSON.stringify(value), updatedAt, rev)
}

/** Write a full client envelope into the database (one transaction). */
function applyEnvelope(db: DatabaseSync, data: Record<string, unknown>, rev: number, savedAt: string): void {
  db.exec('BEGIN')
  try {
    for (const [key, value] of Object.entries(data)) {
      if (key.startsWith('.')) continue /* internal markers are server-owned */
      if (key === RECORDS_KEY && value && typeof value === 'object' && !Array.isArray(value)) {
        const { companies, ...rest } = value as { companies?: unknown; [k: string]: unknown }
        if (Array.isArray(companies)) for (const c of companies) upsertCompany(db, c, rev)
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

export function readProfile(root: string): ProfileRead {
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
    const companyRows = db.prepare('SELECT data FROM companies WHERE deleted = 0 ORDER BY id').all() as { data: string }[]
    const companies: unknown[] = []
    for (const row of companyRows) {
      try { companies.push(JSON.parse(row.data)) } catch { /* skip corrupt row */ }
    }
    data[RECORDS_KEY] = { ...recordsRest, companies }

    const savedAt = savedRow ? (JSON.parse(savedRow.value) as string) : new Date(0).toISOString()
    const envelope: ProfileEnvelope = { savedAt, data }
    const serialized = JSON.stringify(envelope)
    return { exists: true, savedAt, bytes: Buffer.byteLength(serialized, 'utf8'), rev: serverRev(db), data }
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

const sendJson = (res: ServerResponse, status: number, body: unknown) => {
  const payload = JSON.stringify(body)
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('content-length', Buffer.byteLength(payload))
  /* Live state — never let an HTTP cache replay an old envelope. */
  res.setHeader('cache-control', 'no-store')
  res.end(payload)
}

const readBody = (req: IncomingMessage): Promise<string> =>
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

function handleSyncGet(root: string, sinceRaw: string): unknown {
  const db = openDb(root)
  const since = Number.parseInt(sinceRaw || '0', 10) || 0
  const rev = serverRev(db)
  const companyRows = db.prepare('SELECT id, data, updated_at, deleted, write_rev FROM companies WHERE write_rev > ? ORDER BY id')
    .all(since) as CompanyRow[]
  const metaRows = db.prepare('SELECT key, value, updated_at, write_rev FROM meta WHERE write_rev > ? AND key NOT LIKE ? ORDER BY key')
    .all(since, '.%') as MetaRow[]
  const companies = companyRows.map((row) => {
    let data: unknown = null
    try { data = JSON.parse(row.data) } catch { /* skip below */ }
    return data === null ? null : {
      id: row.id,
      data,
      updatedAt: row.updated_at,
      deleted: row.deleted === 1,
      writeRev: row.write_rev,
    }
  }).filter((c): c is NonNullable<typeof c> => c !== null)
  const meta = metaRows.map((row) => {
    let value: unknown = null
    try { value = JSON.parse(row.value) } catch { /* skip below */ }
    return value === null ? null : { key: row.key, value, updatedAt: row.updated_at, writeRev: row.write_rev }
  }).filter((m): m is NonNullable<typeof m> => m !== null)
  return { ok: true, rev, companies, meta }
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
    /* Meta (fields / categories / form) applies only when this client has
       seen the latest server meta revision — a stale device's automatic
       boot flush must not clobber edits made on another device. */
    const maxMetaRev = Number((db.prepare('SELECT COALESCE(MAX(write_rev), 0) AS r FROM meta').get() as { r?: number } | undefined)?.r ?? 0)
    const metaAllowed = since === null || since >= maxMetaRev
    for (const [key, value] of Object.entries(bundle)) {
      if (key.startsWith('.')) continue
      if (key === RECORDS_KEY && value && typeof value === 'object' && !Array.isArray(value)) {
        const { companies, ...rest } = value as { companies?: unknown; [k: string]: unknown }
        if (Array.isArray(companies)) for (const c of companies) upsertCompany(db, c, rev)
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
  const serialized = JSON.stringify({ savedAt, data } satisfies ProfileEnvelope)
  return { savedAt, bytes: Buffer.byteLength(serialized, 'utf8'), rev, metaApplied }
}

/** Connect-style middleware for the profile + sync APIs. */
export function profileMiddleware(root: string) {
  return (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const [urlPath, query = ''] = (req.url ?? '').split('?')
    if (urlPath !== '/api/profile' && urlPath !== '/api/sync') return next()

    if (urlPath === '/api/profile') {
      if (req.method === 'GET') {
        const profile = readProfile(root)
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
            const result = handleProfilePost(root, (parsed ?? {}) as { data?: unknown; since?: unknown })
            sendJson(res, 200, { ok: true, ...result })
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
      sendJson(res, 200, handleSyncGet(root, params.get('since') ?? '0'))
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
          const result = handleSyncPush(openDb(root), (parsed ?? {}) as SyncPushBody) as { rev?: number; applied?: number }
          sendJson(res, 200, result)
          if (result.applied) broadcast({ type: 'records', rev: result.rev })
        })
        .catch((err: Error) => sendJson(res, 400, { ok: false, error: err.message }))
      return
    }
    sendJson(res, 405, { ok: false, error: 'method not allowed' })
  }
}
