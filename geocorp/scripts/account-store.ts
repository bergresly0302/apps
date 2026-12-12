/**
 * Accounts, sign-in sessions and passwords — kept on the GeoCorp server so
 * every device on the network shares one list of users.
 *
 * Before this module accounts lived in each browser's localStorage: a user
 * added on the desktop could not sign in on the phone, and an approval or a
 * password change on one device was invisible on the others.
 *
 * Security model (LAN application):
 *  - Passwords are hashed with PBKDF2-HMAC-SHA256 (120 000 iterations, random
 *    salt) — the same self-describing format the browser used, so accounts
 *    created before the move keep their passwords. Hashes never leave the
 *    server except to the device that just proved the password (offline
 *    sign-in cache).
 *  - Signing in creates a server session (random 192-bit id). Admin actions
 *    require the `x-geocorp-session` header of an administrator.
 *  - Suspending a user, an administrator setting a new password or a password
 *    reset signs that user out on every device. Changing your own password
 *    signs out your OTHER devices.
 *  - Five wrong passwords in a row lock that email for 30 seconds.
 *
 * Endpoints:
 *   GET    /api/accounts                    list (no hashes) + setupRequired
 *   POST   /api/accounts/setup              first administrator (only when none exists)
 *   POST   /api/accounts/register           self-registration → pending
 *   POST   /api/accounts                    admin: add an active user
 *   POST   /api/accounts/import             bring browser-only accounts to the server
 *   PATCH  /api/accounts/:id                profile fields (self) / role, status (admin)
 *   DELETE /api/accounts/:id                admin: remove
 *   POST   /api/accounts/:id/password       admin: set a new password
 *   POST   /api/accounts/:id/reset-code     admin: one-time reset code for the user
 *   POST   /api/auth/login                  → session
 *   POST   /api/auth/logout
 *   POST   /api/auth/password               change own password (needs current)
 *   POST   /api/auth/reset-request          "forgot password" → administrators notified
 *   POST   /api/auth/reset                  complete with the code from an administrator
 *   GET    /api/sessions                    own sessions (admin: ?accountId= / all)
 *   POST   /api/sessions/ping               keep-alive + validity check
 *   DELETE /api/sessions/:id                sign out a device
 */
import crypto from 'node:crypto'
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { DatabaseSync } from 'node:sqlite'
import { broadcast } from './live-events'
import { openDb, readBody, sendJson } from './profile-store'
import { appendJournal } from './journal-store'

export type AccountStatus = 'pending' | 'active' | 'rejected' | 'suspended'
export interface PublicAccount {
  id: string
  name: string
  email: string
  roleId: string
  createdAt: string
  status: AccountStatus
  reviewedAt?: string
  hasPhoto?: boolean
  photoVisibility?: 'public' | 'members' | 'private'
  passwordChangedAt?: string
  resetRequestedAt?: string
}

const PBKDF2_ITERATIONS = 120_000
const SESSION_DAYS = 30
const ROLES_META_KEY = 'geocorp.roles.v1'
const DEMO_EMAIL_DOMAIN = '@acme-holding.com'

/* ------------------------------- hashing -------------------------------- */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16)
  const hash = crypto.pbkdf2Sync(password, salt, PBKDF2_ITERATIONS, 32, 'sha256')
  return `pbkdf2$${PBKDF2_ITERATIONS}$${salt.toString('base64')}$${hash.toString('base64')}`
}

function legacyHash(password: string, salt: string): string {
  let h1 = 0xdeadbeef ^ salt.length
  let h2 = 0x41c6ce57 ^ password.length
  const input = `${salt}::${password}`
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i)
    h1 = Math.imul(h1 ^ ch, 2654435761)
    h2 = Math.imul(h2 ^ ch, 1597334677)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  return `${(h2 >>> 0).toString(16)}${(h1 >>> 0).toString(16)}`
}

export function verifyPassword(password: string, stored: string): boolean {
  try {
    if (stored.startsWith('pbkdf2$')) {
      const [, iter, saltB64, hashB64] = stored.split('$')
      const expected = Buffer.from(hashB64, 'base64')
      const actual = crypto.pbkdf2Sync(password, Buffer.from(saltB64, 'base64'), Number(iter), expected.length, 'sha256')
      return expected.length === actual.length && crypto.timingSafeEqual(actual, expected)
    }
    if (stored.startsWith('legacy$')) return legacyHash(password, 'geocorp') === stored.slice('legacy$'.length)
  } catch { /* malformed hash → no match */ }
  return false
}

export function passwordPolicyError(password: string): string | null {
  if (typeof password !== 'string' || password.length < 8) return 'Use at least 8 characters.'
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password)) return 'Use both upper- and lower-case letters.'
  if (!/\d/.test(password)) return 'Use at least one digit.'
  if (!/[^A-Za-z0-9]/.test(password)) return 'Use at least one symbol.'
  return null
}

/* ------------------------------- database ------------------------------- */
const prepared = new WeakSet<DatabaseSync>()
function db(root: string): DatabaseSync {
  const d = openDb(root)
  if (!prepared.has(d)) {
    d.exec(`
      CREATE TABLE IF NOT EXISTS accounts (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        data TEXT NOT NULL,
        pass_hash TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS sessions (
        id TEXT PRIMARY KEY,
        account_id TEXT NOT NULL,
        device TEXT,
        created_at TEXT NOT NULL,
        last_seen TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS reset_codes (
        email TEXT PRIMARY KEY,
        code TEXT NOT NULL,
        expires INTEGER NOT NULL,
        attempts INTEGER NOT NULL DEFAULT 0
      );
    `)
    prepared.add(d)
  }
  return d
}

type AccountRow = { id: string; email: string; data: string; pass_hash: string; updated_at: string }
const nowIso = () => new Date().toISOString()
const normEmail = (e: unknown) => String(e ?? '').trim().toLowerCase()
const validEmail = (e: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)

const toPublic = (row: AccountRow): PublicAccount => {
  let data: Partial<PublicAccount> = {}
  try { data = JSON.parse(row.data) as Partial<PublicAccount> } catch { /* defaults below */ }
  return {
    id: row.id,
    email: row.email,
    name: String(data.name ?? row.email),
    roleId: String(data.roleId ?? 'company-editor'),
    createdAt: String(data.createdAt ?? row.updated_at),
    status: (data.status as AccountStatus) ?? 'active',
    reviewedAt: data.reviewedAt,
    hasPhoto: Boolean(data.hasPhoto),
    photoVisibility: data.photoVisibility ?? 'public',
    passwordChangedAt: data.passwordChangedAt,
    resetRequestedAt: data.resetRequestedAt,
  }
}

const getRow = (d: DatabaseSync, id: string) => d.prepare('SELECT * FROM accounts WHERE id = ?').get(id) as AccountRow | undefined
const getRowByEmail = (d: DatabaseSync, email: string) => d.prepare('SELECT * FROM accounts WHERE email = ?').get(email) as AccountRow | undefined
const allRows = (d: DatabaseSync) => d.prepare('SELECT * FROM accounts ORDER BY email').all() as AccountRow[]

function saveAccount(d: DatabaseSync, acc: PublicAccount, passHash?: string): void {
  const { id, email, ...rest } = acc
  const existing = getRow(d, id)
  d.prepare(`
    INSERT INTO accounts (id, email, data, pass_hash, updated_at) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET email = excluded.email, data = excluded.data, pass_hash = excluded.pass_hash, updated_at = excluded.updated_at
  `).run(id, email, JSON.stringify(rest), passHash ?? existing?.pass_hash ?? '', nowIso())
}

function roleCanManageUsers(d: DatabaseSync, roleId: string): boolean {
  if (roleId === 'admin') return true
  try {
    const row = d.prepare('SELECT value FROM meta WHERE key = ?').get(ROLES_META_KEY) as { value?: string } | undefined
    const roles = row?.value ? (JSON.parse(row.value) as { id: string; permissions?: string[] }[]) : []
    return Boolean(roles.find((r) => r.id === roleId)?.permissions?.includes('settings.users.manage'))
  } catch {
    return false
  }
}

const hasActiveAdmin = (d: DatabaseSync) =>
  allRows(d).map(toPublic).some((a) => a.status === 'active' && roleCanManageUsers(d, a.roleId))

/* ------------------------------- sessions ------------------------------- */
type SessionRow = { id: string; account_id: string; device: string | null; created_at: string; last_seen: string }

function createSession(d: DatabaseSync, accountId: string, device: string): SessionRow {
  const row: SessionRow = { id: crypto.randomBytes(24).toString('hex'), account_id: accountId, device: device.slice(0, 200), created_at: nowIso(), last_seen: nowIso() }
  d.prepare('INSERT INTO sessions (id, account_id, device, created_at, last_seen) VALUES (?, ?, ?, ?, ?)').run(row.id, row.account_id, row.device, row.created_at, row.last_seen)
  return row
}

/** The signed-in account behind a request's `x-geocorp-session` header (other stores use it to authorise reads). */
export function sessionAccount(root: string, req: IncomingMessage): PublicAccount | null {
  return sessionFrom(db(root), req)?.account ?? null
}

function sessionFrom(d: DatabaseSync, req: IncomingMessage): { session: SessionRow; account: PublicAccount } | null {
  const cookie = String(req.headers.cookie ?? '').split(';').map((part) => part.trim()).find((part) => part.startsWith('geocorp_session='))?.slice('geocorp_session='.length) ?? ''
  const id = String(req.headers['x-geocorp-session'] ?? cookie)
  if (!/^[a-f0-9]{48}$/.test(id)) return null
  const session = d.prepare('SELECT * FROM sessions WHERE id = ?').get(id) as SessionRow | undefined
  if (!session) return null
  if (Date.now() - Date.parse(session.last_seen) > SESSION_DAYS * 86_400_000) {
    d.prepare('DELETE FROM sessions WHERE id = ?').run(id)
    return null
  }
  const row = getRow(d, session.account_id)
  if (!row) return null
  const account = toPublic(row)
  if (account.status !== 'active') return null
  return { session, account }
}

const endSessionsOf = (d: DatabaseSync, accountId: string, except?: string) => {
  if (except) d.prepare('DELETE FROM sessions WHERE account_id = ? AND id <> ?').run(accountId, except)
  else d.prepare('DELETE FROM sessions WHERE account_id = ?').run(accountId)
}

/* ---------------------------- brute-force guard ------------------------- */
const failures = new Map<string, { count: number; until: number }>()
const lockedFor = (email: string): number => {
  const f = failures.get(email)
  return f && f.until > Date.now() ? Math.ceil((f.until - Date.now()) / 1000) : 0
}
const noteFailure = (email: string) => {
  const f = failures.get(email) ?? { count: 0, until: 0 }
  f.count += 1
  if (f.count >= 5) { f.until = Date.now() + 30_000; f.count = 0 }
  failures.set(email, f)
}

/* ------------------------------- helpers -------------------------------- */
const newId = () => `acc-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`

/**
 * Recovery from the server computer (npm run admin): create an administrator,
 * or make an existing account an active administrator with a new password.
 * Its other sessions are signed out. Never reachable over the network.
 */
export function upsertAdministrator(root: string, input: { email: string; password: string; name?: string }): { account: PublicAccount; created: boolean } {
  const email = normEmail(input.email)
  if (!validEmail(email)) throw new Error('Enter a valid e-mail address.')
  const policy = passwordPolicyError(input.password)
  if (policy) throw new Error(policy)
  const d = db(root)
  const row = getRowByEmail(d, email)
  const now = nowIso()
  const account: PublicAccount = row
    ? { ...toPublic(row), roleId: 'admin', status: 'active', passwordChangedAt: now, ...(input.name ? { name: input.name } : {}) }
    : { id: newId(), email, name: input.name || email.split('@')[0], roleId: 'admin', status: 'active', createdAt: now, hasPhoto: false, photoVisibility: 'public', passwordChangedAt: now } as PublicAccount
  saveAccount(d, account, hashPassword(input.password))
  if (row) d.prepare('DELETE FROM sessions WHERE account_id = ?').run(account.id)
  d.prepare('DELETE FROM reset_codes WHERE email = ?').run(email)
  return { account, created: !row }
}
const changed = (kind: 'accounts' | 'sessions', id?: string) => broadcast({ type: kind, id })

function notifyAdmins(title: string, body: string, action?: Record<string, unknown>) {
  try {
    appendJournalSafe({ kind: 'notification', id: `n-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`, at: nowIso(), title, body, audience: 'admin', action })
  } catch { /* notifications are best effort */ }
}
let journalRoot = ''
const appendJournalSafe = (entry: Record<string, unknown>) => { if (journalRoot) appendJournal(journalRoot, [entry]) }

function audit(actor: string, action: string, target: string, tone = 'info') {
  try {
    appendJournalSafe({ kind: 'audit', id: `au-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`, at: nowIso(), actor, action, target, entryKind: 'access', tone })
  } catch { /* best effort */ }
}

const setSessionCookie = (req: IncomingMessage, res: ServerResponse, id: string | null) => {
  const secure = req.socket.encrypted || String(req.headers['x-forwarded-proto'] ?? '').split(',')[0].trim() === 'https'
  const value = id ? `geocorp_session=${id}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${SESSION_DAYS * 86400}${secure ? '; Secure' : ''}` : `geocorp_session=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${secure ? '; Secure' : ''}`
  res.setHeader('set-cookie', value)
}

const readJson = async (req: IncomingMessage): Promise<Record<string, unknown>> => {
  const raw = await readBody(req)
  const v = JSON.parse(raw || '{}') as unknown
  return v && typeof v === 'object' ? (v as Record<string, unknown>) : {}
}

/* ------------------------------ middleware ------------------------------ */
export function accountMiddleware(root: string) {
  journalRoot = root
  return (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const urlPath = (req.url ?? '').split('?')[0]
    if (!urlPath.startsWith('/api/accounts') && !urlPath.startsWith('/api/auth/') && !urlPath.startsWith('/api/sessions')) return next()
    const query = new URLSearchParams((req.url ?? '').split('?')[1] ?? '')
    const d = db(root)
    const method = req.method ?? 'GET'
    const fail = (status: number, error: string, extra?: Record<string, unknown>) => sendJson(res, status, { ok: false, error, ...extra })

    const run = async () => {
      const auth = sessionFrom(d, req)
      const isAdmin = Boolean(auth && roleCanManageUsers(d, auth.account.roleId))

      /* ---------------- GET /api/accounts ---------------- */
      if (urlPath === '/api/accounts' && method === 'GET') {
        const setupRequired = !hasActiveAdmin(d)
        if (!auth) return sendJson(res, 200, { ok: true, setupRequired, accounts: [], signedIn: false })
        const sessions = d.prepare('SELECT account_id, COUNT(*) AS n, MAX(last_seen) AS seen FROM sessions GROUP BY account_id').all() as { account_id: string; n: number; seen: string }[]
        const byAccount = new Map(sessions.map((s) => [s.account_id, s]))
        const accounts = allRows(d).filter((row) => isAdmin || row.id === auth.account.id).map(toPublic).map((a) => ({
          ...a,
          devices: byAccount.get(a.id)?.n ?? 0,
          lastSeen: byAccount.get(a.id)?.seen ?? null,
          /* Reset requests are only meaningful to administrators. */
          resetRequestedAt: isAdmin ? a.resetRequestedAt : undefined,
        }))
        return sendJson(res, 200, { ok: true, setupRequired, accounts, signedIn: true, me: auth.account.id })
      }

      /* ---------------- first administrator ---------------- */
      if (urlPath === '/api/accounts/setup' && method === 'POST') {
        if (hasActiveAdmin(d)) return fail(409, 'setup-done')
        const body = await readJson(req)
        const email = normEmail(body.email)
        const name = String(body.name ?? '').trim()
        const password = String(body.password ?? '')
        if (!name) return fail(400, 'name')
        if (!validEmail(email)) return fail(400, 'email')
        if (passwordPolicyError(password)) return fail(400, 'policy', { message: passwordPolicyError(password) })
        const existing = getRowByEmail(d, email)
        const acc: PublicAccount = existing
          ? { ...toPublic(existing), name, roleId: 'admin', status: 'active', passwordChangedAt: nowIso() }
          : { id: newId(), email, name, roleId: 'admin', status: 'active', createdAt: nowIso(), hasPhoto: false, photoVisibility: 'public', passwordChangedAt: nowIso() }
        saveAccount(d, acc, hashPassword(password))
        const session = createSession(d, acc.id, String(body.device ?? req.headers['user-agent'] ?? ''))
        setSessionCookie(req, res, session.id)
        audit(acc.name, 'Created administrator account', acc.email, 'success')
        changed('accounts', acc.id)
        return sendJson(res, 200, { ok: true, account: acc, session: { id: session.id }, passHash: getRow(d, acc.id)?.pass_hash })
      }

      /* ---------------- self-registration ---------------- */
      if (urlPath === '/api/accounts/register' && method === 'POST') {
        const body = await readJson(req)
        const email = normEmail(body.email)
        const name = String(body.name ?? '').trim()
        const password = String(body.password ?? '')
        if (!name) return fail(400, 'name')
        if (!validEmail(email)) return fail(400, 'email')
        if (password.length < 8) return fail(400, 'password')
        if (getRowByEmail(d, email)) return fail(409, 'exists')
        const roleId = String(body.roleId ?? 'company-editor')
        const acc: PublicAccount = { id: newId(), email, name, roleId: roleId === 'admin' ? 'company-editor' : roleId, status: 'pending', createdAt: nowIso(), hasPhoto: false, photoVisibility: 'public' }
        saveAccount(d, acc, hashPassword(password))
        notifyAdmins('Registration awaiting approval', `${name} (${email}) requested an account.`, { kind: 'account-approval', accountId: acc.id })
        changed('accounts', acc.id)
        return sendJson(res, 200, { ok: true, account: acc })
      }

      /* ---------------- import browser-only accounts ---------------- */
      if (urlPath === '/api/accounts/import' && method === 'POST') {
        const body = await readJson(req)
        const list = Array.isArray(body.accounts) ? (body.accounts as Record<string, unknown>[]) : []
        const serverEmpty = allRows(d).length === 0
        /* Proof of password lets a member bring their own browser-only account
           to an already set-up server — as a PENDING account an administrator
           approves, so nobody can smuggle in an administrator. */
        const proof = typeof body.password === 'string' ? body.password : ''
        let imported = 0
        for (const raw of list) {
          const email = normEmail(raw.email)
          const passHash = String(raw.passHash ?? '')
          if (!validEmail(email) || !passHash || getRowByEmail(d, email)) continue
          if (email.endsWith(DEMO_EMAIL_DOMAIN) && verifyPassword('demo1234', passHash)) continue /* never import demo logins */
          let status = (['pending', 'active', 'rejected', 'suspended'].includes(String(raw.status)) ? raw.status : 'active') as AccountStatus
          if (!serverEmpty && !isAdmin) {
            if (!proof || !verifyPassword(proof, passHash)) continue
            if (status === 'active') status = 'pending'
          }
          const acc: PublicAccount = {
            id: typeof raw.id === 'string' && raw.id && !getRow(d, raw.id) ? raw.id : newId(),
            email, name: String(raw.name ?? email), roleId: String(raw.roleId ?? 'company-editor'), status,
            createdAt: String(raw.createdAt ?? nowIso()), reviewedAt: raw.reviewedAt as string | undefined,
            hasPhoto: Boolean(raw.hasPhoto), photoVisibility: (raw.photoVisibility as PublicAccount['photoVisibility']) ?? 'public',
          }
          saveAccount(d, acc, passHash)
          if (status === 'pending' && !serverEmpty) notifyAdmins('Registration awaiting approval', `${acc.name} (${email}) requested an account.`, { kind: 'account-approval', accountId: acc.id })
          imported += 1
        }
        if (imported) changed('accounts')
        return sendJson(res, 200, { ok: true, imported, setupRequired: !hasActiveAdmin(d) })
      }

      /* ---------------- admin: add user ---------------- */
      if (urlPath === '/api/accounts' && method === 'POST') {
        if (!isAdmin) return fail(403, 'forbidden')
        const body = await readJson(req)
        const email = normEmail(body.email)
        const name = String(body.name ?? '').trim()
        const password = String(body.password ?? '')
        if (!name) return fail(400, 'name')
        if (!validEmail(email)) return fail(400, 'email')
        if (password.length < 8) return fail(400, 'password')
        if (getRowByEmail(d, email)) return fail(409, 'exists')
        const acc: PublicAccount = { id: newId(), email, name, roleId: String(body.roleId ?? 'company-editor'), status: 'active', createdAt: nowIso(), hasPhoto: false, photoVisibility: 'public' }
        saveAccount(d, acc, hashPassword(password))
        audit(auth!.account.name, 'Added user', acc.name)
        changed('accounts', acc.id)
        return sendJson(res, 200, { ok: true, account: acc })
      }

      /* ---------------- per-account routes ---------------- */
      const m = /^\/api\/accounts\/([A-Za-z0-9_.-]{1,80})(\/password|\/reset-code)?$/.exec(urlPath)
      if (m) {
        const row = getRow(d, m[1])
        if (!row) return fail(404, 'not-found')
        const acc = toPublic(row)
        const self = auth?.account.id === acc.id
        if (!m[2] && method === 'PATCH') {
          if (!self && !isAdmin) return fail(403, 'forbidden')
          const body = await readJson(req)
          const next: PublicAccount = { ...acc }
          if (typeof body.name === 'string' && body.name.trim()) next.name = body.name.trim().slice(0, 120)
          if (['public', 'members', 'private'].includes(String(body.photoVisibility))) next.photoVisibility = body.photoVisibility as PublicAccount['photoVisibility']
          if (typeof body.hasPhoto === 'boolean') next.hasPhoto = body.hasPhoto
          if (isAdmin) {
            if (typeof body.roleId === 'string' && body.roleId) next.roleId = body.roleId
            if (['pending', 'active', 'rejected', 'suspended'].includes(String(body.status))) {
              next.status = body.status as AccountStatus
              if (acc.status === 'pending' && next.status !== 'pending') next.reviewedAt = nowIso()
            }
          }
          /* Never let the last administrator lock everyone out. */
          if (acc.status === 'active' && roleCanManageUsers(d, acc.roleId) && (next.status !== 'active' || !roleCanManageUsers(d, next.roleId))) {
            const otherAdmins = allRows(d).map(toPublic).filter((a) => a.id !== acc.id && a.status === 'active' && roleCanManageUsers(d, a.roleId))
            if (!otherAdmins.length) return fail(409, 'last-admin')
          }
          saveAccount(d, next)
          if (next.status !== 'active') endSessionsOf(d, acc.id)
          if (isAdmin && !self && (next.status !== acc.status || next.roleId !== acc.roleId)) {
            audit(auth!.account.name, next.status !== acc.status ? `Set status to ${next.status}` : `Changed role to ${next.roleId}`, acc.name)
          }
          changed('accounts', acc.id)
          if (next.status !== 'active') changed('sessions', acc.id)
          return sendJson(res, 200, { ok: true, account: next })
        }
        if (!m[2] && method === 'DELETE') {
          if (!isAdmin) return fail(403, 'forbidden')
          if (self) return fail(409, 'self')
          if (acc.status === 'active' && roleCanManageUsers(d, acc.roleId)) {
            const otherAdmins = allRows(d).map(toPublic).filter((a) => a.id !== acc.id && a.status === 'active' && roleCanManageUsers(d, a.roleId))
            if (!otherAdmins.length) return fail(409, 'last-admin')
          }
          d.prepare('DELETE FROM accounts WHERE id = ?').run(acc.id)
          endSessionsOf(d, acc.id)
          audit(auth!.account.name, 'Removed user', acc.name, 'warning')
          changed('accounts', acc.id)
          changed('sessions', acc.id)
          return sendJson(res, 200, { ok: true })
        }
        if (m[2] === '/password' && method === 'POST') {
          if (!isAdmin) return fail(403, 'forbidden')
          const body = await readJson(req)
          const password = String(body.password ?? '')
          const policy = passwordPolicyError(password)
          if (policy) return fail(400, 'policy', { message: policy })
          saveAccount(d, { ...acc, passwordChangedAt: nowIso(), resetRequestedAt: undefined }, hashPassword(password))
          d.prepare('DELETE FROM reset_codes WHERE email = ?').run(acc.email)
          /* An administrator reset means "this password may be known" — sign out everywhere. */
          endSessionsOf(d, acc.id, self ? auth!.session.id : undefined)
          audit(auth!.account.name, 'Set a new password', acc.name, 'warning')
          changed('accounts', acc.id)
          changed('sessions', acc.id)
          return sendJson(res, 200, { ok: true })
        }
        if (m[2] === '/reset-code' && method === 'POST') {
          if (!isAdmin) return fail(403, 'forbidden')
          const code = String(crypto.randomInt(100000, 1000000))
          d.prepare('INSERT INTO reset_codes (email, code, expires, attempts) VALUES (?, ?, ?, 0) ON CONFLICT(email) DO UPDATE SET code = excluded.code, expires = excluded.expires, attempts = 0')
            .run(acc.email, code, Date.now() + 30 * 60_000)
          audit(auth!.account.name, 'Issued a password reset code', acc.name, 'info')
          return sendJson(res, 200, { ok: true, code, expiresInMinutes: 30 })
        }
        return fail(405, 'method not allowed')
      }

      /* ---------------- sign in / out ---------------- */
      if (urlPath === '/api/auth/login' && method === 'POST') {
        const body = await readJson(req)
        const email = normEmail(body.email)
        const wait = lockedFor(email)
        if (wait) return fail(429, 'locked', { retryAfter: wait })
        const row = getRowByEmail(d, email)
        if (!row || !verifyPassword(String(body.password ?? ''), row.pass_hash)) {
          noteFailure(email)
          return fail(401, 'invalid')
        }
        failures.delete(email)
        const acc = toPublic(row)
        if (acc.status === 'pending') return fail(403, 'pending')
        if (acc.status === 'rejected') return fail(403, 'rejected')
        if (acc.status === 'suspended') return fail(403, 'suspended')
        const session = createSession(d, acc.id, String(body.device ?? req.headers['user-agent'] ?? ''))
        setSessionCookie(req, res, session.id)
        changed('sessions', acc.id)
        return sendJson(res, 200, { ok: true, account: acc, session: { id: session.id }, passHash: row.pass_hash })
      }
      if (urlPath === '/api/auth/logout' && method === 'POST') {
        if (auth) {
          d.prepare('DELETE FROM sessions WHERE id = ?').run(auth.session.id)
          changed('sessions', auth.account.id)
        }
        setSessionCookie(req, res, null)
        return sendJson(res, 200, { ok: true })
      }

      /* ---------------- change own password ---------------- */
      if (urlPath === '/api/auth/password' && method === 'POST') {
        const body = await readJson(req)
        /* Works with a session, or — for a device that signed in offline — with the email. */
        const row = auth ? getRow(d, auth.account.id) : getRowByEmail(d, normEmail(body.email))
        if (!row) return fail(401, 'current')
        const current = String(body.current ?? '')
        const nextPassword = String(body.next ?? '')
        const wait = lockedFor(row.email)
        if (wait) return fail(429, 'locked', { retryAfter: wait })
        if (!verifyPassword(current, row.pass_hash)) { noteFailure(row.email); return fail(400, 'current') }
        if (current === nextPassword) return fail(400, 'same')
        const policy = passwordPolicyError(nextPassword)
        if (policy) return fail(400, 'policy', { message: policy })
        const acc = toPublic(row)
        const passHash = hashPassword(nextPassword)
        saveAccount(d, { ...acc, passwordChangedAt: nowIso(), resetRequestedAt: undefined }, passHash)
        endSessionsOf(d, acc.id, auth?.session.id)
        audit(acc.name, 'Changed password', acc.email, 'success')
        changed('sessions', acc.id)
        return sendJson(res, 200, { ok: true, passHash })
      }

      /* ---------------- forgot password ---------------- */
      if (urlPath === '/api/auth/reset-request' && method === 'POST') {
        const body = await readJson(req)
        const email = normEmail(body.email)
        const row = getRowByEmail(d, email)
        if (row) {
          const acc = toPublic(row)
          if (acc.status === 'active') {
            saveAccount(d, { ...acc, resetRequestedAt: nowIso() })
            notifyAdmins('Password reset requested', `${acc.name} (${acc.email}) cannot sign in and asked for a new password.`, { kind: 'password-reset', accountId: acc.id })
            changed('accounts', acc.id)
          }
        }
        /* Same answer whether or not the email exists — no account discovery. */
        return sendJson(res, 200, { ok: true })
      }
      if (urlPath === '/api/auth/reset' && method === 'POST') {
        const body = await readJson(req)
        const email = normEmail(body.email)
        const rec = d.prepare('SELECT * FROM reset_codes WHERE email = ?').get(email) as { code: string; expires: number; attempts: number } | undefined
        if (!rec) return fail(400, 'invalid')
        if (rec.expires < Date.now()) { d.prepare('DELETE FROM reset_codes WHERE email = ?').run(email); return fail(400, 'expired') }
        if (rec.attempts >= 5) { d.prepare('DELETE FROM reset_codes WHERE email = ?').run(email); return fail(400, 'expired') }
        if (String(body.code ?? '').trim() !== rec.code) {
          d.prepare('UPDATE reset_codes SET attempts = attempts + 1 WHERE email = ?').run(email)
          return fail(400, 'invalid')
        }
        const password = String(body.password ?? '')
        const policy = passwordPolicyError(password)
        if (policy) return fail(400, 'policy', { message: policy })
        const row = getRowByEmail(d, email)
        if (!row) return fail(400, 'invalid')
        const acc = toPublic(row)
        saveAccount(d, { ...acc, passwordChangedAt: nowIso(), resetRequestedAt: undefined }, hashPassword(password))
        d.prepare('DELETE FROM reset_codes WHERE email = ?').run(email)
        endSessionsOf(d, acc.id)
        audit(acc.name, 'Reset password with a code', acc.email, 'success')
        changed('accounts', acc.id)
        changed('sessions', acc.id)
        return sendJson(res, 200, { ok: true })
      }

      /* ---------------- sessions ---------------- */
      if (urlPath === '/api/sessions/ping' && method === 'POST') {
        if (!auth) return sendJson(res, 200, { ok: true, valid: false })
        d.prepare('UPDATE sessions SET last_seen = ? WHERE id = ?').run(nowIso(), auth.session.id)
        return sendJson(res, 200, { ok: true, valid: true, account: auth.account })
      }
      if (urlPath === '/api/sessions' && method === 'GET') {
        if (!auth) return fail(401, 'signed-out')
        const target = query.get('accountId')
        const rows = (isAdmin && target === '*')
          ? d.prepare('SELECT * FROM sessions ORDER BY last_seen DESC').all() as SessionRow[]
          : d.prepare('SELECT * FROM sessions WHERE account_id = ? ORDER BY last_seen DESC').all(isAdmin && target ? target : auth.account.id) as SessionRow[]
        return sendJson(res, 200, {
          ok: true,
          sessions: rows.map((s) => ({ id: s.id, accountId: s.account_id, device: s.device ?? '', createdAt: s.created_at, lastSeen: s.last_seen, current: s.id === auth.session.id })),
        })
      }
      const sm = /^\/api\/sessions\/([a-f0-9]{48})$/.exec(urlPath)
      if (sm && method === 'DELETE') {
        if (!auth) return fail(401, 'signed-out')
        const s = d.prepare('SELECT * FROM sessions WHERE id = ?').get(sm[1]) as SessionRow | undefined
        if (!s) return sendJson(res, 200, { ok: true })
        if (s.account_id !== auth.account.id && !isAdmin) return fail(403, 'forbidden')
        d.prepare('DELETE FROM sessions WHERE id = ?').run(s.id)
        audit(auth.account.name, 'Signed out a device', s.device ?? s.id.slice(0, 8), 'warning')
        changed('sessions', s.account_id)
        return sendJson(res, 200, { ok: true })
      }

      return fail(404, 'not found')
    }

    run().catch((err: Error) => sendJson(res, 400, { ok: false, error: err.message }))
  }
}
