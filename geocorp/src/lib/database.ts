/** @module lib/database — SQLite-backed persistent store (single source of truth) */

// ---------------------------------------------------------------------------
// Boot-time sqlite initialization (shared singleton, one wasm load per session).
// The database lives in memory while the app is open and is persisted to the
// GeoCorp server's data/ folder (or IndexedDB as a cold-start cache) on save.
// ---------------------------------------------------------------------------

import { createRequire } from 'module'
import { readCached } from './browserStore'

const require = createRequire(import.meta.url)
let SQ: typeof import('sql.js') | null = null
let SQ_INIT: Promise<void> | null = null

async function ensureSql(): Promise<typeof import('sql.js')> {
  if (SQ) return SQ
  if (!SQ_INIT) {
    SQ_INIT = import('sql.js').then((m) => { SQ = m }).catch(() => { SQ = null })
  }
  await SQ_INIT
  if (!SQ) throw new Error('sql.js could not be loaded')
  return SQ
}

// ---- in-memory instances ----
let DB: ReturnType<typeof SQ['Database']> | null = null
let CURRENT_REV = 0
let SAVE_PENDING = false
let SAVE_TIMER: ReturnType<typeof setTimeout> | null = null

// ---- keys (mirror the profile-key convention so the server folder is the same) ----
const DB_SERVER_KEY = 'geocorp.database.v1'

// ---- helpers ----
const pad = (n: number) => String(n).padStart(6, '0')

// ---- serialize/deserialize helpers for JSON columns ----
function serializeJSON(value: unknown): string {
  return JSON.stringify(value ?? null)
}

function deserializeJSON(raw: unknown): Record<string, unknown> | null {
  if (raw === null || raw === undefined) return null
  try {
    const parsed = JSON.parse(String(raw))
    return typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null
  } catch {
    return null
  }
}

// ============================================================================
// Initialization
// ============================================================================

function fireSave() {
  if (!DB) return
  SAVE_PENDING = true
  if (SAVE_TIMER) clearTimeout(SAVE_TIMER)
  SAVE_TIMER = setTimeout(() => {
    SAVE_TIMER = null
    void saveToServer()
  }, 300)
}

export async function initDatabase(): Promise<void> {
  if (DB) return
  const SQ = await ensureSql()
  const wasm = `/sql-wasm.wasm`

  // Load the existing database from the server (if available), or create fresh.
  let dbData: Uint8Array | null = null
  try {
    const res = await fetch(`/api/${DB_SERVER_KEY}`, {
      headers: { accept: 'application/octet-stream' },
    })
    if (res.ok) {
      const buf = await res.arrayBuffer()
      dbData = new Uint8Array(buf)
    }
  } catch {
    // Server unavailable — fall through to IndexedDB / fresh
  }

  // Fallback: IndexedDB may hold a cold-start copy
  if (!dbData) {
    try {
      const cached = readCached(DB_SERVER_KEY)
      if (cached) {
        // stored as base64 (JSON stringified Uint8Array)
        const decoded = atob(cached.replace(/^"(.*)"$/, '$1'))
        const arr = new Uint8Array(decoded.length)
        for (let i = 0; i < decoded.length; i++) arr[i] = decoded.charCodeAt(i)
        dbData = arr
      }
    } catch {
      /* private mode */
    }
  }

  DB = dbData ? new SQ.Database(dbData) : new SQ.Database()

  // ---- Schema ----
  DB.run(`CREATE TABLE IF NOT EXISTS companies (
    id TEXT PRIMARY KEY,
    name TEXT,
    categoryId TEXT,
    statusId TEXT,
    country TEXT,
    region TEXT,
    city TEXT,
    address TEXT,
    lat REAL,
    lng REAL,
    phone TEXT,
    email TEXT,
    website TEXT,
    employees INTEGER,
    revenue INTEGER,
    description TEXT,
    tags TEXT,
    contacts TEXT,
    formVersion INTEGER,
    syncState TEXT,
    updatedAt TEXT,
    createdAt TEXT,
    createdBy TEXT,
    archived INTEGER DEFAULT 0,
    healthScore INTEGER,
    summary TEXT,
    governorate TEXT,
    port TEXT,
    ipAddress TEXT,
    username TEXT,
    password TEXT,
    importance TEXT,
    type TEXT,
    note TEXT,
    number TEXT,
    serialNumber TEXT,
    registerCode TEXT,
    logo TEXT,
    photos TEXT,
    documents TEXT,
    recordVersion INTEGER,
    customFields TEXT
  )`)

  DB.run(`CREATE TABLE IF NOT EXISTS field_definitions (
    id TEXT PRIMARY KEY,
    key TEXT NOT NULL,
    label TEXT NOT NULL,
    type TEXT NOT NULL,
    target TEXT NOT NULL,
    options TEXT,
    optionValues TEXT,
    required INTEGER DEFAULT 0,
    help TEXT,
    placeholder TEXT,
    builtin INTEGER DEFAULT 0,
    hidden INTEGER DEFAULT 0,
    span TEXT,
    sectionId TEXT,
    private INTEGER DEFAULT 0,
    readOnly INTEGER DEFAULT 0,
    defaultValue TEXT,
    sortOrder INTEGER NOT NULL
  )`)

  DB.run(`CREATE TABLE IF NOT EXISTS categories (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    color TEXT NOT NULL,
    icon TEXT NOT NULL,
    description TEXT,
    sortOrder INTEGER NOT NULL
  )`)

  DB.run(`CREATE TABLE IF NOT EXISTS import_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    file TEXT,
    format TEXT,
    recordsImported INTEGER,
    recordsUpdated INTEGER,
    recordsSkipped INTEGER,
    attachmentsFound INTEGER,
    attachmentsMissed INTEGER,
    warnings TEXT,
    errors TEXT,
    importedAt TEXT
  )`)

  // ---- Migrate data from localStorage (first boot) ----
  const localStorageData = readCached('geocorp.records.v1')
  if (localStorageData) {
    try {
      const parsed = JSON.parse(localStorageData)
      const companies = parsed.companies
      if (Array.isArray(companies) && companies.length) {
        const stmt = DB.prepare(
          `INSERT OR REPLACE INTO companies VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
        )
        for (const c of companies as Record<string, unknown>[]) {
          stmt.run([
            c.id, c.name, c.categoryId, c.statusId, c.country, c.region,
            c.city, c.address, c.lat ?? null, c.lng ?? null, c.phone, c.email,
            c.website, c.employees ?? 0, c.revenue ?? 0, c.description,
            serializeJSON(c.tags ?? []), serializeJSON(c.contacts ?? []),
            c.formVersion ?? 3, c.syncState ?? 'synced', c.updatedAt ?? new Date().toISOString(),
            c.createdAt ?? new Date().toISOString(), c.createdBy ?? '',
            c.archived ? 1 : 0, c.healthScore ?? 50, c.summary ?? '',
            c.governorate ?? '', c.port ?? '', c.ipAddress ?? '', c.username ?? '',
            c.password ?? '', c.importance ?? '', c.type ?? '', c.note ?? '',
            c.number ?? '', c.serialNumber ?? '', c.registerCode ?? '',
            serializeJSON(c.logo ?? null), serializeJSON(c.photos ?? []),
            serializeJSON(c.documents ?? []), c.recordVersion ?? 1,
            serializeJSON(c.customFields ?? {}),
          ])
        }
        stmt.free()
      }
    } catch {
      /* corrupt localStorage — start fresh */
    }
  }

  // ---- Field defs from localStorage ----
  const fieldData = readCached('geocorp.fields.v1')
  if (fieldData) {
    try {
      const defs = JSON.parse(fieldData) as Record<string, unknown>[]
      if (Array.isArray(defs) && defs.length) {
        const stmt = DB.prepare(
          `INSERT OR REPLACE INTO field_definitions VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
        )
        defs.forEach((d, idx) => {
          stmt.run([
            d.id, d.key, d.label, d.type, d.target,
            serializeJSON(d.options ?? []), serializeJSON(d.optionValues ?? null),
            d.required ? 1 : 0, d.help ?? null, d.placeholder ?? null,
            d.builtin ? 1 : 0, d.hidden ? 1 : 0, d.span ?? null,
            d.sectionId ?? null, d.private ? 1 : 0, d.readOnly ? 1 : 0,
            d.defaultValue ?? null, idx,
          ])
        })
        stmt.free()
      }
    } catch {
      /* ignore */
    }
  }

  // ---- Categories from localStorage ----
  const catData = readCached('geocorp.categories.v1')
  if (catData) {
    try {
      const cats = JSON.parse(catData) as Record<string, unknown>[]
      if (Array.isArray(cats) && cats.length) {
        const stmt = DB.prepare(
          `INSERT OR REPLACE INTO categories VALUES (?,?,?,?,?)`
        )
        cats.forEach((c, idx) => {
          stmt.run([c.id, c.name, c.color, c.icon, c.description ?? '', idx])
        })
        stmt.free()
      }
    } catch {
      /* ignore */
    }
  }

  // Mark the singleton as ready (used by store to know DB is available).
  localStorage.setItem('__geocorp.db.ready__', '1')
}

// ============================================================================
// Companies CRUD
// ============================================================================

export interface CompanyRow {
  id: string
  name: string
  categoryId: string
  statusId: string
  country: string
  region: string
  city: string
  address: string
  lat: number | null
  lng: number | null
  phone: string
  email: string
  website: string
  employees: number
  revenue: number
  description: string
  tags: string | null
  contacts: string | null
  formVersion: number
  syncState: string
  updatedAt: string
  createdAt: string
  createdBy: string
  archived: number
  healthScore: number
  summary: string
  governorate: string
  port: string
  ipAddress: string
  username: string
  password: string
  importance: string
  type: string
  note: string
  number: string
  serialNumber: string
  registerCode: string
  logo: string
  photos: string
  documents: string
  recordVersion: number
  customFields: string
}

function rowToCompany(row: CompanyRow): Record<string, unknown> {
  return {
    id: row.id,
    name: row.name,
    categoryId: row.categoryId,
    statusId: row.statusId,
    country: row.country,
    region: row.region,
    city: row.city,
    address: row.address,
    lat: row.lat,
    lng: row.lng,
    phone: row.phone,
    email: row.email,
    website: row.website,
    employees: row.employees,
    revenue: row.revenue,
    description: row.description,
    tags: deserializeJSON(row.tags) ?? [],
    contacts: deserializeJSON(row.contacts) ?? [],
    formVersion: row.formVersion,
    syncState: row.syncState as 'synced' | 'pending' | 'syncing' | 'conflict',
    updatedAt: row.updatedAt,
    createdAt: row.createdAt,
    createdBy: row.createdBy,
    archived: row.archived === 1,
    healthScore: row.healthScore,
    summary: row.summary,
    governorate: row.governorate,
    port: row.port,
    ipAddress: row.ipAddress,
    username: row.username,
    password: row.password,
    importance: row.importance,
    type: row.type,
    note: row.note,
    number: row.number,
    serialNumber: row.serialNumber,
    registerCode: row.registerCode,
    logo: deserializeJSON(row.logo) ?? null,
    photos: deserializeJSON(row.photos) ?? [],
    documents: deserializeJSON(row.documents) ?? [],
    recordVersion: row.recordVersion,
    customFields: deserializeJSON(row.customFields) ?? {},
  }
}

export function dbAllCompanies(): Record<string, unknown>[] {
  if (!DB) return []
  const rows = DB.exec(
    `SELECT * FROM companies ORDER BY updatedAt DESC`,
  )
  if (!rows.length) return []
  const cols = rows[0].columns
  return rows[0].values.map((v) => {
    const obj: Record<string, unknown> = {}
    cols.forEach((c, i) => { obj[c] = v[i] })
    return rowToCompany(obj as unknown as CompanyRow)
  }) as Record<string, unknown>[]
}

export function dbActiveCompanies(): Record<string, unknown>[] {
  if (!DB) return []
  const rows = DB.exec(
    `SELECT * FROM companies WHERE archived = 0 ORDER BY updatedAt DESC`,
  )
  if (!rows.length) return []
  const cols = rows[0].columns
  return rows[0].values.map((v) => {
    const obj: Record<string, unknown> = {}
    cols.forEach((c, i) => { obj[c] = v[i] })
    return rowToCompany(obj as unknown as CompanyRow)
  }) as Record<string, unknown>[]
}

export function dbCompanyById(id: string): Record<string, unknown> | null {
  if (!DB) return null
  const rows = DB.exec(`SELECT * FROM companies WHERE id = ?`, [id])
  if (!rows.length || !rows[0].values.length) return null
  const cols = rows[0].columns
  const obj: Record<string, unknown> = {}
  cols.forEach((c, i) => { obj[c] = rows[0].values[0][i] })
  return rowToCompany(obj as unknown as CompanyRow)
}

export function dbCompanyCount(archived = false): number {
  if (!DB) return 0
  const rows = DB.exec(
    `SELECT COUNT(*) as cnt FROM companies WHERE archived = ?`,
    [archived ? 1 : 0],
  )
  return (rows[0]?.values[0]?.[0] as number) ?? 0
}

export function dbInsertCompany(
  company: Record<string, unknown>,
  silent = false,
): string {
  if (!DB) throw new Error('Database not initialized')
  const id = String(company.id ?? '')

  const stmt = DB.prepare(
    `INSERT OR REPLACE INTO companies VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
  )

  stmt.run([
    company.id, company.name, company.categoryId, company.statusId,
    company.country ?? '', company.region ?? '', company.city ?? '',
    company.address ?? '', company.lat ?? null, company.lng ?? null,
    company.phone ?? '', company.email ?? '', company.website ?? '',
    company.employees ?? 0, company.revenue ?? 0, company.description ?? '',
    serializeJSON(company.tags ?? []), serializeJSON(company.contacts ?? []),
    company.formVersion ?? 3, company.syncState ?? 'pending',
    company.updatedAt ?? new Date().toISOString(),
    company.createdAt ?? new Date().toISOString(),
    company.createdBy ?? '', company.archived ? 1 : 0,
    company.healthScore ?? 50, company.summary ?? '',
    company.governorate ?? '', company.port ?? '', company.ipAddress ?? '',
    company.username ?? '', company.password ?? '',
    company.importance ?? '', company.type ?? '', company.note ?? '',
    company.number ?? '', company.serialNumber ?? '', company.registerCode ?? '',
    serializeJSON(company.logo ?? null),
    serializeJSON(company.photos ?? []),
    serializeJSON(company.documents ?? []),
    company.recordVersion ?? 1,
    serializeJSON(company.customFields ?? {}),
  ])
  stmt.free()
  fireSave()
  return id
}

export function dbUpdateCompany(
  id: string,
  patch: Partial<Record<string, unknown>>,
): void {
  if (!DB) return
  const existing = dbCompanyById(id)
  if (!existing) return

  const updated = { ...existing, ...patch, updatedAt: new Date().toISOString() }
  const stmt = DB.prepare(
    `INSERT OR REPLACE INTO companies VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
  )
  stmt.run([
    updated.id, updated.name, updated.categoryId, updated.statusId,
    updated.country ?? '', updated.region ?? '', updated.city ?? '',
    updated.address ?? '', updated.lat ?? null, updated.lng ?? null,
    updated.phone ?? '', updated.email ?? '', updated.website ?? '',
    updated.employees ?? 0, updated.revenue ?? 0, updated.description ?? '',
    serializeJSON(updated.tags ?? []), serializeJSON(updated.contacts ?? []),
    updated.formVersion ?? 3, updated.syncState ?? 'pending',
    updated.updatedAt, updated.createdAt, updated.createdBy ?? '',
    updated.archived ? 1 : 0, updated.healthScore ?? 50, updated.summary ?? '',
    updated.governorate ?? '', updated.port ?? '', updated.ipAddress ?? '',
    updated.username ?? '', updated.password ?? '',
    updated.importance ?? '', updated.type ?? '', updated.note ?? '',
    updated.number ?? '', updated.serialNumber ?? '', updated.registerCode ?? '',
    serializeJSON(updated.logo ?? null),
    serializeJSON(updated.photos ?? []),
    serializeJSON(updated.documents ?? []),
    updated.recordVersion ?? 1,
    serializeJSON(updated.customFields ?? {}),
  ])
  stmt.free()
  fireSave()
}

export function dbDeleteCompany(id: string): void {
  if (!DB) return
  DB.run(`DELETE FROM companies WHERE id = ?`, [id])
  fireSave()
}

export function dbArchiveCompany(id: string): void {
  dbUpdateCompany(id, { archived: true, updatedAt: new Date().toISOString() })
}

export function dbRestoreCompany(id: string): void {
  dbUpdateCompany(id, { archived: false, updatedAt: new Date().toISOString() })
}

export function dbDuplicateCompany(
  id: string,
  newName: string,
  actorName: string,
): string | null {
  const src = dbCompanyById(id)
  if (!src) return null
  const now = new Date().toISOString()
  const dup: Record<string, unknown> = {
    ...src,
    id: `c-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    name: newName,
    createdBy: actorName,
    createdAt: now,
    updatedAt: now,
    syncState: 'pending',
    archived: false,
    photos: [],
    documents: [],
    customFields: { ...(src.customFields ?? {}) },
  }
  dbInsertCompany(dup, true)
  fireSave()
  return String(dup.id)
}

// ============================================================================
// Field Definitions CRUD
// ============================================================================

export function dbAllFieldDefs(): Array<Record<string, unknown>> {
  if (!DB) return []
  const rows = DB.exec(
    `SELECT * FROM field_definitions ORDER BY sortOrder`,
  )
  if (!rows.length) return []
  const cols = rows[0].columns
  return rows[0].values.map((v) => {
    const obj: Record<string, unknown> = {}
    cols.forEach((c, i) => {
      if (c === 'options' || c === 'optionValues') {
        obj[c] = deserializeJSON(v[i]) ?? null
      } else {
        obj[c] = v[i]
      }
    })
    return obj
  }) as Array<Record<string, unknown>>
}

export function dbInsertFieldDef(def: Record<string, unknown>): void {
  if (!DB) return
  const stmt = DB.prepare(
    `INSERT INTO field_definitions VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
  )
  stmt.run([
    def.id, def.key, def.label, def.type, def.target,
    serializeJSON(def.options ?? []), serializeJSON(def.optionValues ?? null),
    def.required ? 1 : 0, def.help ?? null, def.placeholder ?? null,
    def.builtin ? 1 : 0, def.hidden ? 1 : 0, def.span ?? null,
    def.sectionId ?? null, def.private ? 1 : 0, def.readOnly ? 1 : 0,
    def.defaultValue ?? null, def.sortOrder ?? 0,
  ])
  stmt.free()
  fireSave()
}

export function dbUpdateFieldDef(id: string, patch: Partial<Record<string, unknown>>): void {
  if (!DB) return
  const existing = dbAllFieldDefs().find((d) => d.id === id)
  if (!existing) return

  const updated = { ...existing, ...patch }
  const stmt = DB.prepare(
    `INSERT OR REPLACE INTO field_definitions VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
  )
  stmt.run([
    updated.id, updated.key, updated.label, updated.type, updated.target,
    serializeJSON(updated.options ?? []), serializeJSON(updated.optionValues ?? null),
    updated.required ? 1 : 0, updated.help ?? null, updated.placeholder ?? null,
    updated.builtin ? 1 : 0, updated.hidden ? 1 : 0, updated.span ?? null,
    updated.sectionId ?? null, updated.private ? 1 : 0, updated.readOnly ? 1 : 0,
    updated.defaultValue ?? null, updated.sortOrder ?? 0,
  ])
  stmt.free()
  fireSave()
}

export function dbDeleteFieldDef(id: string): void {
  if (!DB) return
  DB.run(`DELETE FROM field_definitions WHERE id = ?`, [id])
  fireSave()
}

// ============================================================================
// Categories CRUD
// ============================================================================

export interface CategoryRow {
  id: string
  name: string
  color: string
  icon: string
  description: string
  sortOrder: number
}

export function dbAllCategories(): Array<Record<string, unknown>> {
  if (!DB) return []
  const rows = DB.exec(`SELECT * FROM categories ORDER BY sortOrder`)
  if (!rows.length) return []
  const cols = rows[0].columns
  return rows[0].values.map((v) => {
    const obj: Record<string, unknown> = {}
    cols.forEach((c, i) => { obj[c] = v[i] })
    return obj
  }) as Array<Record<string, unknown>>
}

export function dbInsertCategory(cat: Record<string, unknown>): void {
  if (!DB) return
  const stmt = DB.prepare(`INSERT INTO categories VALUES (?,?,?,?,?)`)
  stmt.run([cat.id, cat.name, cat.color, cat.icon, cat.description ?? '', cat.sortOrder ?? 0])
  stmt.free()
  fireSave()
}

export function dbUpdateCategory(id: string, patch: Partial<Record<string, unknown>>): void {
  if (!DB) return
  const existing = dbAllCategories().find((c) => c.id === id)
  if (!existing) return
  const updated = { ...existing, ...patch }
  const stmt = DB.prepare(`INSERT OR REPLACE INTO categories VALUES (?,?,?,?,?)`)
  stmt.run([updated.id, updated.name, updated.color, updated.icon, updated.description ?? '', existing.sortOrder ?? 0])
  stmt.free()
  fireSave()
}

export function dbDeleteCategory(id: string): void {
  if (!DB) return
  DB.run(`DELETE FROM categories WHERE id = ?`, [id])
  fireSave()
}

// ============================================================================
// Import History
// ============================================================================

export function dbLogImport(entry: {
  file: string
  format: string
  recordsImported: number
  recordsUpdated: number
  recordsSkipped: number
  attachmentsFound: number
  attachmentsMissed: number
  warnings: string
  errors: string
}): void {
  if (!DB) return
  DB.run(
    `INSERT INTO import_history (file, format, recordsImported, recordsUpdated, recordsSkipped, attachmentsFound, attachmentsMissed, warnings, errors, importedAt)
     VALUES (?,?,?,?,?,?,?,?,?,?)`,
    [
      entry.file, entry.format, entry.recordsImported, entry.recordsUpdated,
      entry.recordsSkipped, entry.attachmentsFound, entry.attachmentsMissed,
      entry.warnings ?? '', entry.errors ?? '', new Date().toISOString(),
    ],
  )
  fireSave()
}

export function dbImportHistory(): Array<Record<string, unknown>> {
  if (!DB) return []
  const rows = DB.exec(`SELECT * FROM import_history ORDER BY importedAt DESC`)
  if (!rows.length) return []
  const cols = rows[0].columns
  return rows[0].values.map((v) => {
    const obj: Record<string, unknown> = {}
    cols.forEach((c, i) => { obj[c] = v[i] })
    return obj
  }) as Array<Record<string, unknown>>
}

// ============================================================================
// Persistence
// ============================================================================

async function saveToServer(): Promise<void> {
  if (!DB) return
  SAVE_PENDING = false
  const buf = DB.export()
  const b64 = btoa(String.fromCharCode(...new Uint8Array(buf)))
  try {
    const res = await fetch(`/api/${DB_SERVER_KEY}`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'application/json',
      },
      body: JSON.stringify({ db: b64, rev: CURRENT_REV }),
    })
    if (res.ok) {
      const data = (await res.json().catch(() => ({}))) as { rev?: number }
      if (typeof data.rev === 'number') CURRENT_REV = data.rev
    }
  } catch {
    // Store in IndexedDB as cold-start cache for next boot
    try {
      localStorage.setItem(DB_SERVER_KEY, `"${b64}"`)
    } catch {
      /* private mode */
    }
  }
}

/** Load the database from the server's cold-start cache (IndexedDB/localStorage) */
export async function loadColdStart(): Promise<Uint8Array | null> {
  try {
    const cached = localStorage.getItem(DB_SERVER_KEY)
    if (cached && cached.startsWith('"')) {
      const decoded = atob(cached.replace(/^"(.*)"$/, '$1'))
      const arr = new Uint8Array(decoded.length)
      for (let i = 0; i < decoded.length; i++) arr[i] = decoded.charCodeAt(i)
      return arr
    }
  } catch {
    /* ignore */
  }
  return null
}

/** Clear the database (for settings reset or debug) */
export function clearDatabase(): void {
  if (!DB) return
  DB.run(`DELETE FROM companies`)
  DB.run(`DELETE FROM field_definitions`)
  DB.run(`DELETE FROM categories`)
  DB.run(`DELETE FROM import_history`)
  fireSave()
}

/** Check whether the database has been initialized */
export function isDatabaseReady(): boolean {
  return DB !== null
}
