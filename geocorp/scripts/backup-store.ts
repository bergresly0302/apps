/**
 * Backups on the GeoCorp server (`data/backups/`), plus health, verification
 * and diagnostics.
 *
 * Backups used to live in one browser: invisible from other devices, limited
 * by browser storage and erased with that browser's data. They are now files
 * on the server's disk, shared by every device:
 *
 *   GET    /api/backups                 list (no payload)
 *   GET    /api/backups/settings        { auto, keep }
 *   PUT    /api/backups/settings
 *   POST   /api/backups                 { kind } → snapshot of the server data now
 *   PUT    /api/backups/:id             store an uploaded/imported archive (checksum verified)
 *   GET    /api/backups/:id             full archive (download)
 *   DELETE /api/backups/:id
 *   POST   /api/backups/:id/restore     safety snapshot first, then restore for every device
 *
 * Automatic backups: once a day (when enabled — default on), the server
 * snapshots its data; the latest `keep` automatic copies are kept (default 14).
 * Safety copies (taken before each restore/import/reset) keep the latest 14 too.
 * Manual and imported backups are kept until someone deletes them.
 *
 * Integrity: every archive carries a SHA-256 over its canonical JSON; it is
 * re-read and re-hashed after writing ("verified") and checked again before a
 * restore — a damaged archive is refused, never half-applied.
 *
 *   GET  /api/health          version, revision, record count, disk, live devices
 *   POST /api/verify          database integrity + files referenced by records (?repair=1 removes unused files)
 */
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { broadcast, liveClientCount } from './live-events'
import { liveCompanies, openDb, readBody, readProfile, restoreSnapshot, sendJson, serverRev } from './profile-store'
import { fileAgeMs, fileExists, listFileIds, removeFile } from './file-store'
import { sessionAccount } from './account-store'

export type BackupKind = 'Automatic' | 'Manual' | 'Safety' | 'Imported'
export interface BackupPayload { format: 'geocorp-backup'; version: 1; createdAt: string; keys: Record<string, string | null>; mapPackages?: string[] }
export interface BackupEntry { id: string; name: string; kind: BackupKind; at: string; size: number; checksum: string; verified: boolean; records: number; payload: BackupPayload; createdBy?: string }

const DAY_MS = 86_400_000
const ID_RE = /^bk-[A-Za-z0-9_-]{1,60}$/
const dir = (root: string) => path.join(root, 'data', 'backups')
const fileOf = (root: string, id: string) => path.join(dir(root), `${id}.json`)
const settingsFile = (root: string) => path.join(dir(root), 'settings.json')

/* Stable JSON — identical to the browser's canonical form, so checksums match. */
const canonical = (payload: unknown): string =>
  JSON.stringify(payload, (_k, v) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, (v as Record<string, unknown>)[k]]))
      : v,
  )
export const checksumOf = (payload: BackupPayload) => 'sha256:' + crypto.createHash('sha256').update(canonical(payload)).digest('hex')

const countRecords = (payload: BackupPayload): number => {
  try {
    const raw = payload.keys['geocorp.records.v1']
    const parsed = raw ? JSON.parse(raw) : null
    if (Array.isArray(parsed)) return parsed.length
    return Array.isArray(parsed?.companies) ? parsed.companies.length : 0
  } catch { return 0 }
}

export function getSettings(root: string): { auto: boolean; keep: number } {
  try {
    const v = JSON.parse(fs.readFileSync(settingsFile(root), 'utf8')) as { auto?: unknown; keep?: unknown }
    return { auto: v.auto !== false, keep: Math.min(Math.max(Number(v.keep) || 14, 1), 365) }
  } catch { return { auto: true, keep: 14 } }
}

const writeAtomic = (file: string, text: string) => {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const tmp = `${file}.${process.pid}.tmp`
  fs.writeFileSync(tmp, text)
  fs.renameSync(tmp, file)
}

export function listBackups(root: string): Omit<BackupEntry, 'payload'>[] {
  let names: string[] = []
  try { names = fs.readdirSync(dir(root)) } catch { return [] }
  const out: Omit<BackupEntry, 'payload'>[] = []
  for (const n of names) {
    if (!n.startsWith('bk-') || !n.endsWith('.json')) continue
    try {
      const e = JSON.parse(fs.readFileSync(path.join(dir(root), n), 'utf8')) as BackupEntry
      const { payload: _payload, ...meta } = e
      out.push(meta)
    } catch { /* unreadable archive skipped */ }
  }
  return out.sort((a, b) => b.at.localeCompare(a.at))
}

export function readBackup(root: string, id: string): BackupEntry | null {
  if (!ID_RE.test(id)) return null
  try { return JSON.parse(fs.readFileSync(fileOf(root, id), 'utf8')) as BackupEntry } catch { return null }
}

/** Write, read back, re-hash. Throws when the copy on disk does not verify. */
function storeBackup(root: string, entry: BackupEntry): BackupEntry {
  writeAtomic(fileOf(root, entry.id), JSON.stringify(entry))
  const back = readBackup(root, entry.id)
  const verified = Boolean(back && checksumOf(back.payload) === entry.checksum)
  const done = { ...entry, verified }
  writeAtomic(fileOf(root, entry.id), JSON.stringify(done))
  if (!verified) throw new Error('The backup was written but could not be verified — the disk may be failing.')
  prune(root)
  broadcast({ type: 'backups' })
  return done
}

function prune(root: string): void {
  const { keep } = getSettings(root)
  const list = listBackups(root)
  for (const kind of ['Automatic', 'Safety'] as const) {
    list.filter((b) => b.kind === kind).slice(kind === 'Automatic' ? keep : 14)
      .forEach((b) => { try { fs.unlinkSync(fileOf(root, b.id)) } catch { /* gone */ } })
  }
}

const stamp = (iso: string) => iso.slice(0, 19).replace(/[:T]/g, '-')
const newId = () => `bk-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`

/** Snapshot the server's current data as a backup archive. */
export function snapshotServer(root: string, kind: BackupKind, createdBy?: string): BackupEntry | null {
  const profile = readProfile(root)
  const keys: Record<string, string | null> = {}
  if (profile.exists) for (const [k, v] of Object.entries(profile.data)) keys[k] = typeof v === 'string' ? v : JSON.stringify(v)
  let mapPackages: string[] = []
  try { mapPackages = fs.readdirSync(path.join(root, 'data', 'maps')).filter((n) => n.endsWith('.json')).map((n) => n.slice(0, -5)) } catch { /* no maps */ }
  const payload: BackupPayload = { format: 'geocorp-backup', version: 1, createdAt: new Date().toISOString(), keys, mapPackages }
  const prefix = kind === 'Automatic' ? 'auto' : kind === 'Safety' ? 'safety' : 'manual'
  const entry: BackupEntry = {
    id: newId(), name: `${prefix}-${stamp(payload.createdAt)}.gcb.json`, kind, at: payload.createdAt,
    size: Buffer.byteLength(canonical(payload)), checksum: checksumOf(payload), verified: false,
    records: countRecords(payload), payload, createdBy,
  }
  return storeBackup(root, entry)
}

/** Daily automatic backup — skipped when nothing changed since the latest backup. */
export function maybeAutoBackup(root: string, now = Date.now()): BackupEntry | null {
  if (!getSettings(root).auto) return null
  const list = listBackups(root)
  const lastAuto = list.find((b) => b.kind === 'Automatic')
  if (lastAuto && now - Date.parse(lastAuto.at) < DAY_MS) return null
  const profile = readProfile(root)
  if (!profile.exists) return null
  return snapshotServer(root, 'Automatic', 'server')
}

const schedulers = new Set<string>()
function startScheduler(root: string) {
  if (schedulers.has(root)) return
  schedulers.add(root)
  const tick = () => { try { maybeAutoBackup(root) } catch (e) { console.warn('[geocorp] automatic backup failed:', (e as Error).message) } }
  setTimeout(tick, 10_000).unref?.()
  setInterval(tick, 60 * 60_000).unref?.()
}

/* ------------------------------ verification ----------------------------- */
const FILE_URL_RE = /\/api\/files\/([a-f0-9]{64})/g
export function verifyData(root: string, repair = false) {
  const db = openDb(root)
  let integrity = (db.prepare('PRAGMA integrity_check').all() as { integrity_check: string }[]).map((r) => r.integrity_check)
  let databaseRepair: 'not-requested' | 'completed' | 'failed' | 'restore-required' = 'not-requested'
  let maintenanceBackup: string | null = null
  if (repair) {
    if (integrity.length !== 1 || integrity[0] !== 'ok') {
      /* SQLite cannot safely reconstruct corrupted pages in place. Preserve
         the current file and require an explicit restore from a verified backup. */
      databaseRepair = 'restore-required'
    } else {
      try {
        const maintenanceDir = path.join(root, 'data', 'maintenance')
        fs.mkdirSync(maintenanceDir, { recursive: true })
        maintenanceBackup = `geocorp-pre-repair-${new Date().toISOString().replace(/[:.]/g, '-')}.sqlite`
        const backupPath = path.join(maintenanceDir, maintenanceBackup)
        db.exec(`VACUUM INTO '${backupPath.replace(/'/g, "''")}'`)
        db.exec('PRAGMA optimize')
        db.exec('VACUUM')
        integrity = (db.prepare('PRAGMA integrity_check').all() as { integrity_check: string }[]).map((r) => r.integrity_check)
        databaseRepair = integrity.length === 1 && integrity[0] === 'ok' ? 'completed' : 'failed'
      } catch {
        databaseRepair = 'failed'
      }
    }
  }
  const companies = liveCompanies(root)
  const referenced = new Set<string>()
  const missing: { companyId: string; name: string; file: string }[] = []
  let inlineFiles = 0
  for (const c of companies) {
    const text = JSON.stringify(c)
    for (const m of text.matchAll(FILE_URL_RE)) {
      referenced.add(m[1])
      if (!fileExists(root, m[1])) missing.push({ companyId: String(c.id), name: String(c.name ?? c.id), file: m[1] })
    }
    inlineFiles += (text.match(/"data:[a-z]+\/[a-z0-9.+-]+;base64,/gi) ?? []).length
  }
  const stored = listFileIds(root)
  const unused = stored.filter((id) => !referenced.has(id))
  /* Files only referenced by a backup must survive the clean-up too. */
  const inBackups = new Set<string>()
  if (unused.length) {
    for (const b of listBackups(root)) {
      const full = readBackup(root, b.id)
      if (!full) continue
      for (const m of JSON.stringify(full.payload).matchAll(FILE_URL_RE)) inBackups.add(m[1])
    }
  }
  /* A file uploaded in the last 7 days may belong to an edit that is still
     queued on a device (offline) — never remove it yet. */
  const removable = unused.filter((id) => !inBackups.has(id) && fileAgeMs(root, id) > 7 * 86_400_000)
  if (repair) removable.forEach((id) => removeFile(root, id))
  const openConflicts = Number((db.prepare('SELECT COUNT(*) AS n FROM conflicts WHERE resolved = 0').get() as { n: number }).n)
  return {
    ok: integrity.length === 1 && integrity[0] === 'ok' && missing.length === 0,
    database: integrity.length === 1 && integrity[0] === 'ok' ? 'ok' : integrity.slice(0, 10),
    databaseRepair,
    maintenanceBackup,
    records: companies.length,
    files: { stored: stored.length, referenced: referenced.size, missing, unused: removable.length, removed: repair ? removable.length : 0, inline: inlineFiles },
    openConflicts,
  }
}

function diskInfo(root: string) {
  try {
    const st = fs.statfsSync(path.join(root, 'data'))
    return { total: Number(st.blocks) * Number(st.bsize), free: Number(st.bavail) * Number(st.bsize) }
  } catch { return null }
}

function dirBytes(p: string): number {
  let total = 0
  let entries: fs.Dirent[] = []
  try { entries = fs.readdirSync(p, { withFileTypes: true }) } catch { return 0 }
  for (const e of entries) {
    const full = path.join(p, e.name)
    if (e.isDirectory()) total += dirBytes(full)
    else { try { total += fs.statSync(full).size } catch { /* vanished */ } }
  }
  return total
}

export function healthReport(root: string, version: string) {
  const db = openDb(root)
  const count = (sql: string) => { try { return Number((db.prepare(sql).get() as { n: number }).n) } catch { return 0 } }
  const data = path.join(root, 'data')
  return {
    ok: true,
    version,
    time: new Date().toISOString(),
    uptimeSeconds: Math.round(process.uptime()),
    node: process.version,
    rev: serverRev(db),
    records: count('SELECT COUNT(*) AS n FROM companies WHERE deleted = 0'),
    accounts: count('SELECT COUNT(*) AS n FROM accounts'),
    sessions: count('SELECT COUNT(*) AS n FROM sessions'),
    openConflicts: count('SELECT COUNT(*) AS n FROM conflicts WHERE resolved = 0'),
    liveDevices: liveClientCount(),
    disk: diskInfo(root),
    usage: {
      database: (() => { try { return fs.statSync(path.join(data, 'geocorp.sqlite')).size } catch { return 0 } })(),
      files: dirBytes(path.join(data, 'files')),
      maps: dirBytes(path.join(data, 'maps')),
      shared: dirBytes(path.join(data, 'shared')),
      backups: dirBytes(path.join(data, 'backups')),
    },
    backups: { count: listBackups(root).length, latest: listBackups(root)[0]?.at ?? null, settings: getSettings(root) },
  }
}

/* ------------------------------- middleware ------------------------------ */
export function backupMiddleware(root: string, version = '0') {
  startScheduler(root)
  return (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const [urlPath, query = ''] = (req.url ?? '').split('?')
    if (urlPath === '/api/health' && req.method === 'GET') { sendJson(res, 200, healthReport(root, version)); return }
    if (urlPath === '/api/verify' && req.method === 'POST') {
      const repair = new URLSearchParams(query).get('repair') === '1'
      const me = sessionAccount(root, req)
      if (!me) { sendJson(res, 401, { ok: false, error: 'session' }); return }
      if (repair && me.roleId !== 'admin') { sendJson(res, 403, { ok: false, error: 'admin' }); return }
      try { sendJson(res, 200, verifyData(root, repair)) } catch (e) { sendJson(res, 500, { ok: false, error: (e as Error).message }) }
      return
    }
    if (urlPath !== '/api/backups' && !urlPath.startsWith('/api/backups/')) return next()
    const run = async () => {
      /* Backups hold every record: listing, downloading and changing them
         needs a signed-in member (the role's backup permissions are checked
         in the app; restoring and settings need an administrator). */
      const me = sessionAccount(root, req)
      if (!me) return sendJson(res, 401, { ok: false, error: 'session' })
      const adminOnly = urlPath === '/api/backups/settings' ? req.method !== 'GET' : /\/restore$/.test(urlPath) || req.method === 'DELETE'
      if (adminOnly && me.roleId !== 'admin') return sendJson(res, 403, { ok: false, error: 'admin' })
      const by = me.name || me.email
      if (urlPath === '/api/backups' && req.method === 'GET') return sendJson(res, 200, { ok: true, backups: listBackups(root), settings: getSettings(root) })
      if (urlPath === '/api/backups/settings') {
        if (req.method === 'GET') return sendJson(res, 200, { ok: true, settings: getSettings(root) })
        if (req.method === 'PUT') {
          const body = JSON.parse((await readBody(req)) || '{}') as { auto?: unknown; keep?: unknown }
          const next = { ...getSettings(root), ...(typeof body.auto === 'boolean' ? { auto: body.auto } : {}), ...(Number(body.keep) > 0 ? { keep: Math.min(Number(body.keep), 365) } : {}) }
          writeAtomic(settingsFile(root), JSON.stringify(next))
          prune(root)
          broadcast({ type: 'backups' })
          return sendJson(res, 200, { ok: true, settings: next })
        }
      }
      if (urlPath === '/api/backups' && req.method === 'POST') {
        const body = JSON.parse((await readBody(req)) || '{}') as { kind?: unknown; createdBy?: unknown }
        const kind: BackupKind = body.kind === 'Safety' ? 'Safety' : 'Manual'
        void body.createdBy
        const entry = snapshotServer(root, kind, by)
        if (!entry) return sendJson(res, 500, { ok: false, error: 'nothing to back up' })
        const { payload: _p, ...meta } = entry
        return sendJson(res, 200, { ok: true, backup: meta })
      }
      const m = /^\/api\/backups\/(bk-[A-Za-z0-9_-]{1,60})(\/restore)?$/.exec(urlPath)
      if (!m) return sendJson(res, 404, { ok: false, error: 'not found' })
      const id = m[1]
      if (m[2] === '/restore' && req.method === 'POST') {
        const entry = readBackup(root, id)
        if (!entry) return sendJson(res, 404, { ok: false, error: 'That backup no longer exists.' })
        if (checksumOf(entry.payload) !== entry.checksum) return sendJson(res, 409, { ok: false, error: 'This backup is damaged (checksum mismatch) — nothing was changed.' })
        const safety = snapshotServer(root, 'Safety', by)
        const result = restoreSnapshot(root, entry.payload.keys)
        broadcast({ type: 'records', rev: result.rev })
        broadcast({ type: 'restored', rev: result.rev })
        return sendJson(res, 200, { ok: true, rev: result.rev, records: result.records, safety: safety ? { id: safety.id, name: safety.name } : null })
      }
      if (req.method === 'GET') {
        const entry = readBackup(root, id)
        return entry ? sendJson(res, 200, { ok: true, backup: entry }) : sendJson(res, 404, { ok: false, error: 'not found' })
      }
      if (req.method === 'DELETE') {
        try { fs.unlinkSync(fileOf(root, id)) } catch { /* already gone */ }
        broadcast({ type: 'backups' })
        return sendJson(res, 200, { ok: true })
      }
      if (req.method === 'PUT') {
        const entry = JSON.parse((await readBody(req)) || '{}') as BackupEntry
        if (!entry?.payload || entry.payload.format !== 'geocorp-backup') return sendJson(res, 400, { ok: false, error: 'This file is not a GeoCorp backup (unknown format).' })
        const checksum = checksumOf(entry.payload)
        if (entry.checksum && entry.checksum.startsWith('sha256:') && entry.checksum !== checksum) {
          return sendJson(res, 409, { ok: false, error: 'The backup file is damaged (checksum mismatch) — it was not imported.' })
        }
        const dup = listBackups(root).find((b) => b.checksum === checksum)
        if (dup) return sendJson(res, 200, { ok: true, backup: dup, duplicate: true })
        const kind: BackupKind = (['Automatic', 'Manual', 'Safety', 'Imported'] as const).includes(entry.kind) ? entry.kind : 'Imported'
        const stored = storeBackup(root, {
          id, name: String(entry.name ?? `${id}.gcb.json`).slice(0, 200), kind, at: String(entry.at ?? new Date().toISOString()),
          size: Buffer.byteLength(canonical(entry.payload)), checksum, verified: false, records: countRecords(entry.payload),
          payload: entry.payload, createdBy: entry.createdBy ?? by,
        })
        const { payload: _p, ...meta } = stored
        return sendJson(res, 200, { ok: true, backup: meta })
      }
      return sendJson(res, 405, { ok: false, error: 'method not allowed' })
    }
    run().catch((err: Error) => sendJson(res, (err as NodeJS.ErrnoException).code === 'ENOSPC' ? 507 : 400, { ok: false, error: err.message }))
  }
}
