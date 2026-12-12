/**
 * Accounts & sessions — shared by every device through the GeoCorp server.
 *
 * The server (scripts/account-store.ts) owns the account list, password
 * hashes and sign-in sessions, so a user added on one device signs in on any
 * other, and approvals, suspensions, role and password changes apply
 * everywhere at once.
 *
 * This module is the browser side:
 *  - a local CACHE of the account list (no hashes) for instant rendering;
 *  - an OFFLINE sign-in cache: after a successful sign-in the device keeps
 *    that member's PBKDF2 hash, so they can still sign in while the server is
 *    unreachable;
 *  - a LOCAL fallback for static hosting (no server ever seen): accounts then
 *    live in this browser, exactly as before.
 *
 * Passwords are hashed with PBKDF2-HMAC-SHA256 (120 000 iterations, random
 * salt); the format is identical on server and browser.
 *
 * Self-registration creates an INACTIVE account until an administrator
 * approves it. There are no built-in/demo accounts: the first person to open
 * a new installation creates the administrator account (first-run setup).
 */
import { flushDiskState } from './diskState'

export type AccountStatus = 'pending' | 'active' | 'rejected' | 'suspended'

/** Who may see a member's profile picture. */
export type PhotoVisibility = 'public' | 'members' | 'private'

export interface Account {
  id: string
  name: string
  email: string
  /** PBKDF2 (or legacy salted) hash — never the raw password. */
  passHash: string
  roleId: string
  createdAt: string
  status?: AccountStatus
  reviewedAt?: string
  /** Whether a profile picture is stored for this account. */
  hasPhoto?: boolean
  /** Privacy setting for the profile picture. */
  photoVisibility?: PhotoVisibility
  /** Server-reported: signed-in devices and the latest activity. */
  devices?: number
  lastSeen?: string | null
  passwordChangedAt?: string
  /** Administrators only: the member asked for a password reset. */
  resetRequestedAt?: string
}

const ACCOUNTS_KEY = 'geocorp.accounts.v2'
const SESSION_KEY = 'geocorp.session.v1'
const RESET_KEY = 'geocorp.resets.v1'

/* ------------------------------ Hashing -------------------------------- */
const PBKDF2_ITERATIONS = 120_000
const encoder = new TextEncoder()

const hasSubtle = (): boolean =>
  typeof crypto !== 'undefined' && !!crypto.subtle && typeof crypto.getRandomValues === 'function'

function bytesToBase64(bytes: Uint8Array): string {
  let s = ''
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i])
  return btoa(s)
}
function base64ToBytes(s: string): Uint8Array {
  const bin = atob(s)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

async function pbkdf2(password: string, salt: Uint8Array, iterations: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: salt as unknown as BufferSource, iterations, hash: 'SHA-256' },
    key,
    256,
  )
  return new Uint8Array(bits)
}

/** Constant-time byte comparison so verification does not leak timing. */
function equalBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i]
  return diff === 0
}

/* Self-contained fallback for non-secure contexts (no Web Crypto). */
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

/** Hash a password for storage. Returns a self-describing string. */
export async function hashPassword(password: string): Promise<string> {
  if (hasSubtle()) {
    const salt = crypto.getRandomValues(new Uint8Array(16))
    const hash = await pbkdf2(password, salt, PBKDF2_ITERATIONS)
    return `pbkdf2$${PBKDF2_ITERATIONS}$${bytesToBase64(salt)}$${bytesToBase64(hash)}`
  }
  /* Fixed salt — verifyPassword checks legacy hashes against 'geocorp'. A
     random salt here produced hashes that could NEVER verify, so in any
     non-secure context (no Web Crypto) sign-in failed permanently after
     seeding or changing a password. */
  return `legacy$${legacyHash(password, 'geocorp')}`
}

/** Verify a password against a stored hash. Never throws. */
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  try {
    if (stored.startsWith('pbkdf2$')) {
      const [, iter, saltB64, hashB64] = stored.split('$')
      const salt = base64ToBytes(saltB64)
      const expected = base64ToBytes(hashB64)
      const actual = await pbkdf2(password, salt, Number(iter))
      return equalBytes(actual, expected)
    }
    if (stored.startsWith('legacy$')) {
      return legacyHash(password, 'geocorp') === stored.slice('legacy$'.length)
    }
  } catch {
    return false
  }
  return false
}

/* --------------------------- Password strength ------------------------ */
export interface PasswordStrength {
  score: number // 0..5
  label: string
}

/** Shared strength meter — used by sign-up, the password change form and reset. */
export function passwordStrength(password: string): PasswordStrength {
  let score = 0
  if (password.length >= 8) score++
  if (password.length >= 12) score++
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++
  if (/\d/.test(password)) score++
  if (/[^A-Za-z0-9]/.test(password)) score++
  return { score, label: ['Very weak', 'Weak', 'Fair', 'Good', 'Strong', 'Excellent'][score] }
}

/** Minimum policy enforced wherever a password is set or changed. */
export function passwordPolicyError(password: string): string | null {
  if (password.length < 8) return 'Use at least 8 characters.'
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password)) return 'Use both upper- and lower-case letters.'
  if (!/\d/.test(password)) return 'Use at least one digit.'
  if (!/[^A-Za-z0-9]/.test(password)) return 'Use at least one symbol.'
  return null
}

/* ------------------------------ Accounts ------------------------------ */
/** Demo logins from earlier builds — never imported, never offered. */
const DEMO_PASSWORD = 'demo1234'
const DEMO_DOMAIN = '@' + 'acme-holding' + '.' + 'com'
const SERVER_KNOWN_KEY = 'geocorp.server.accounts.v1'
const SETUP_KEY = 'geocorp.accounts.setupRequired.v1'

/** Has this browser ever talked to a GeoCorp account server? */
export const serverKnown = (): boolean => {
  try { return localStorage.getItem(SERVER_KNOWN_KEY) === '1' } catch { return false }
}
const markServerKnown = () => { try { localStorage.setItem(SERVER_KNOWN_KEY, '1') } catch { /* private mode */ } }

export function readAccounts(): Account[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as Account[]
    const list = Array.isArray(parsed) && parsed.length ? parsed : []
    return list.map((a) => ({
      ...a,
      passHash: a.passHash ?? '',
      status: a.status ?? 'active',
      hasPhoto: Boolean(a.hasPhoto),
      photoVisibility: a.photoVisibility ?? 'public',
    }))
  } catch {
    return []
  }
}

function writeAccounts(accounts: Account[]) {
  try {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts))
  } catch {
    /* private mode / quota — accounts stay in memory for the session */
  }
  pendingListeners.forEach((listener) => listener())
}

const pendingListeners = new Set<() => void>()

/** Subscribe to account-store changes (register / approve / reject / refresh). Returns an unsubscribe. */
export function subscribeAccounts(listener: () => void): () => void {
  pendingListeners.add(listener)
  const onStorage = (event: StorageEvent) => {
    if (event.key === ACCOUNTS_KEY) listener()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    pendingListeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

/** Kept for older call sites/tests: there are no seeded accounts any more. */
export async function ensureSeededAccounts(): Promise<Account[]> {
  return readAccounts()
}

const isDemoAccount = async (a: Account): Promise<boolean> =>
  a.email.endsWith(DEMO_DOMAIN) && Boolean(a.passHash) && (await verifyPassword(DEMO_PASSWORD, a.passHash))

/* ------------------------------ server I/O ------------------------------ */
type ApiResult = { status: number; body: Record<string, unknown> } | null

/** JSON call to the account server. Null = no server answered (offline or static hosting). */
async function api(method: string, url: string, body?: unknown): Promise<ApiResult> {
  try {
    const session = getSession()
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 10_000) : null
    const res = await fetch(url, {
      method,
      signal: ctrl?.signal,
      headers: { 'content-type': 'application/json', ...(session?.token ? { 'x-geocorp-session': session.token } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    }).finally(() => { if (timer) clearTimeout(timer) })
    const type = res.headers.get('content-type') ?? ''
    if (!type.includes('application/json')) return null /* static host answered with HTML */
    const json = (await res.json()) as Record<string, unknown>
    markServerKnown()
    return { status: res.status, body: json }
  } catch {
    return null
  }
}

/** Header for other server calls that act on behalf of the signed-in member. */
export const sessionHeaders = (): Record<string, string> => {
  const token = getSession()?.token
  return token ? { 'x-geocorp-session': token } : {}
}

/** True when the first administrator still has to be created. */
export const setupRequired = (): boolean => {
  try {
    const flag = localStorage.getItem(SETUP_KEY)
    if (flag !== null) return flag === '1'
  } catch { /* fall through */ }
  return !readAccounts().some((a) => a.status === 'active' && a.roleId === 'admin')
}
const setSetupFlag = (value: boolean) => { try { localStorage.setItem(SETUP_KEY, value ? '1' : '0') } catch { /* ignore */ } }

/**
 * Pull the shared account list into the local cache (hashes are kept only
 * for accounts that signed in on this device). Resolves false without a server.
 */
export async function refreshAccounts(): Promise<boolean> {
  const r = await api('GET', '/api/accounts')
  if (!r || r.status !== 200) return false
  setSetupFlag(Boolean(r.body.setupRequired))
  if (!r.body.signedIn) { pendingListeners.forEach((l) => l()); return true }
  const cached = readAccounts()
  const local = new Map(cached.map((a) => [a.id, a]))
  const list = (Array.isArray(r.body.accounts) ? r.body.accounts : []) as Account[]
  const serverAccounts = list.map((a) => ({ ...a, passHash: local.get(a.id)?.passHash ?? '' }))
  const serverIds = new Set(serverAccounts.map((a) => a.id))
  /* The server only reveals the current member's account to non-admins. Keep
     credentials this device already verified for offline sign-in, without
     restoring any other server account details to the local cache. */
  const offlineOnly = cached.filter((a) => a.passHash && !serverIds.has(a.id))
  writeAccounts([...serverAccounts, ...offlineOnly])
  return true
}

/**
 * Boot step: find out whether this installation still needs its first
 * administrator, and bring accounts that only exist in this browser (created
 * before accounts moved to the server) over to the server. Demo logins are
 * dropped.
 */
export async function initAccounts(): Promise<{ server: boolean; setupRequired: boolean }> {
  const local = readAccounts()
  const legacy: Account[] = []
  for (const a of local) {
    if (await isDemoAccount(a)) continue
    if (a.passHash && !serverKnown()) legacy.push(a)
  }
  const probe = await api('GET', '/api/accounts')
  if (!probe) {
    /* Static hosting / offline: drop demo logins from the local list. */
    const cleaned: Account[] = []
    for (const a of local) if (!(await isDemoAccount(a))) cleaned.push(a)
    if (cleaned.length !== local.length) writeAccounts(cleaned)
    if (!serverKnown()) setSetupFlag(!cleaned.some((a) => a.status === 'active' && a.roleId === 'admin'))
    return { server: false, setupRequired: setupRequired() }
  }
  let needsSetup = Boolean(probe.body.setupRequired)
  if (legacy.length) {
    const imported = await api('POST', '/api/accounts/import', { accounts: legacy })
    if (imported?.status === 200) needsSetup = Boolean(imported.body.setupRequired)
  }
  setSetupFlag(needsSetup)
  /* The HttpOnly server cookie survives a reload even when browser storage is
     volatile. Rebuild the non-secret in-memory session view from the account
     server before rendering the authenticated routes. */
  if (probe.body.signedIn === true && typeof probe.body.me === 'string') {
    const listed = Array.isArray(probe.body.accounts) ? probe.body.accounts as Account[] : []
    const account = listed.find((item) => item.id === probe.body.me)
    if (account) startSession(account)
  }
  /* Sessions without a server token (older builds, demo logins, an offline
     sign-in before this reload) sign in once more against the server. */
  const session = getSession()
  if (session && !session.token) endSession()
  await refreshAccounts()
  return { server: true, setupRequired: needsSetup }
}

export type RegisterResult =
  | { ok: true; account: Account }
  | { ok: false; error: 'name' | 'email' | 'exists' | 'password' | 'policy' | 'offline' | 'forbidden' }

async function buildAccount(input: { name: string; email: string; password: string; roleId: string }, status: AccountStatus): Promise<Account> {
  const email = input.email.trim().toLowerCase()
  return {
    id: `acc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: input.name.trim(),
    email,
    passHash: await hashPassword(input.password),
    roleId: input.roleId || 'company-editor',
    createdAt: new Date().toISOString(),
    status,
    hasPhoto: false,
    photoVisibility: 'public',
  }
}

function validate(input: { name: string; email: string; password: string }): RegisterResult | null {
  if (!input.name.trim()) return { ok: false, error: 'name' }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(input.email.trim().toLowerCase())) return { ok: false, error: 'email' }
  if (input.password.length < 8) return { ok: false, error: 'password' }
  return null
}

const upsertLocal = (account: Account) => {
  const list = readAccounts()
  const existing = list.find((a) => a.id === account.id)
  const merged = { ...existing, ...account, passHash: account.passHash || existing?.passHash || '' }
  writeAccounts(existing ? list.map((a) => (a.id === account.id ? merged : a)) : [...list, merged])
  return merged
}

const serverError = (r: ApiResult): string => String(r?.body.error ?? 'offline')

/** First-run: create the administrator account and sign in. */
export async function setupFirstAdmin(input: { name: string; email: string; password: string }): Promise<{ ok: true; account: Account } | { ok: false; error: string }> {
  const invalid = validate(input)
  if (invalid && !invalid.ok) return { ok: false, error: invalid.error }
  if (passwordPolicyError(input.password)) return { ok: false, error: 'policy' }
  const r = await api('POST', '/api/accounts/setup', { ...input, device: deviceLabel() })
  if (r) {
    if (r.status !== 200) return { ok: false, error: serverError(r) }
    const account = upsertLocal({ ...(r.body.account as Account), passHash: String(r.body.passHash ?? '') })
    startSession(account, String((r.body.session as { id?: string } | undefined)?.id ?? ''))
    setSetupFlag(false)
    await refreshAccounts()
    return { ok: true, account }
  }
  if (serverKnown()) return { ok: false, error: 'offline' }
  /* No server: a browser-only installation. */
  const account = await buildAccount({ ...input, roleId: 'admin' }, 'active')
  writeAccounts([...readAccounts().filter((a) => a.email !== account.email), account])
  setSetupFlag(false)
  startSession(account)
  return { ok: true, account }
}

/** Self-registration: the account stays INACTIVE until an administrator approves it. */
export async function registerAccount(input: { name: string; email: string; password: string; roleId: string }): Promise<RegisterResult> {
  const invalid = validate(input)
  if (invalid) return invalid
  const r = await api('POST', '/api/accounts/register', input)
  if (r) {
    if (r.status !== 200) return { ok: false, error: serverError(r) as 'exists' }
    return { ok: true, account: { ...(r.body.account as Account), passHash: '' } }
  }
  if (serverKnown()) return { ok: false, error: 'offline' }
  const email = input.email.trim().toLowerCase()
  const accounts = readAccounts()
  if (accounts.some((a) => a.email === email)) return { ok: false, error: 'exists' }
  const account = await buildAccount(input, 'pending')
  writeAccounts([...accounts, account])
  return { ok: true, account }
}

/** Administrator direct add: active immediately, no approval round-trip. */
export async function createManagedAccount(input: { name: string; email: string; password: string; roleId: string }): Promise<RegisterResult> {
  const invalid = validate(input)
  if (invalid) return invalid
  const r = await api('POST', '/api/accounts', input)
  if (r) {
    if (r.status !== 200) return { ok: false, error: serverError(r) as 'exists' }
    const account = upsertLocal({ ...(r.body.account as Account), passHash: '' })
    return { ok: true, account }
  }
  if (serverKnown()) return { ok: false, error: 'offline' }
  const email = input.email.trim().toLowerCase()
  const accounts = readAccounts()
  if (accounts.some((a) => a.email === email)) return { ok: false, error: 'exists' }
  const account = await buildAccount(input, 'active')
  writeAccounts([...accounts, account])
  return { ok: true, account }
}

export function listPendingAccounts(): Account[] {
  return readAccounts()
    .filter((a) => a.status === 'pending')
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}

export function countPendingAccounts(): number {
  return listPendingAccounts().length
}

export type AdminResult = { ok: true; account?: Account } | { ok: false; error: string }

/** Administrator change of status / role (also approve & reject). */
export async function adminUpdateAccount(id: string, patch: Partial<Pick<Account, 'status' | 'roleId' | 'name'>>): Promise<AdminResult> {
  const r = await api('PATCH', `/api/accounts/${encodeURIComponent(id)}`, patch)
  if (r) {
    if (r.status !== 200) return { ok: false, error: serverError(r) }
    const account = upsertLocal({ ...(r.body.account as Account), passHash: '' })
    return { ok: true, account }
  }
  if (serverKnown()) return { ok: false, error: 'offline' }
  const target = readAccounts().find((a) => a.id === id)
  if (!target) return { ok: false, error: 'not-found' }
  const next = { ...target, ...patch, ...(patch.status && target.status === 'pending' ? { reviewedAt: new Date().toISOString() } : {}) }
  return { ok: true, account: upsertLocal(next) }
}

/** Approve a pending registration. Returns the reviewed account, or null when it was not pending. */
export async function approveAccount(id: string): Promise<Account | null> {
  const target = readAccounts().find((a) => a.id === id)
  if (target && target.status !== 'pending') return null
  const r = await adminUpdateAccount(id, { status: 'active' })
  return r.ok ? r.account ?? null : null
}

/** Reject a pending registration. The record is kept (marked rejected) so it never activates. */
export async function rejectAccount(id: string): Promise<Account | null> {
  const target = readAccounts().find((a) => a.id === id)
  if (target && target.status !== 'pending') return null
  const r = await adminUpdateAccount(id, { status: 'rejected' })
  return r.ok ? r.account ?? null : null
}

/** Administrator: remove an account (signs it out everywhere). */
export async function removeAccount(id: string): Promise<AdminResult> {
  const r = await api('DELETE', `/api/accounts/${encodeURIComponent(id)}`)
  if (r) {
    if (r.status !== 200) return { ok: false, error: serverError(r) }
  } else if (serverKnown()) return { ok: false, error: 'offline' }
  writeAccounts(readAccounts().filter((a) => a.id !== id))
  return { ok: true }
}

/** Administrator: set a new password for a member (signs them out everywhere). */
export async function adminSetPassword(id: string, password: string): Promise<AdminResult> {
  if (passwordPolicyError(password)) return { ok: false, error: 'policy' }
  const r = await api('POST', `/api/accounts/${encodeURIComponent(id)}/password`, { password })
  if (r) return r.status === 200 ? { ok: true } : { ok: false, error: serverError(r) }
  if (serverKnown()) return { ok: false, error: 'offline' }
  const hash = await hashPassword(password)
  writeAccounts(readAccounts().map((a) => (a.id === id ? { ...a, passHash: hash } : a)))
  return { ok: true }
}

/** Administrator: a one-time 6-digit code the member uses on the sign-in page (valid 30 minutes). */
export async function issueResetCode(id: string): Promise<{ ok: true; code: string } | { ok: false; error: string }> {
  const r = await api('POST', `/api/accounts/${encodeURIComponent(id)}/reset-code`)
  if (r) return r.status === 200 ? { ok: true, code: String(r.body.code) } : { ok: false, error: serverError(r) }
  if (serverKnown()) return { ok: false, error: 'offline' }
  const account = readAccounts().find((a) => a.id === id)
  if (!account) return { ok: false, error: 'not-found' }
  const local = requestLocalReset(account.email)
  return local.ok ? { ok: true, code: local.token } : { ok: false, error: 'not-found' }
}

/** Patch an account's own profile fields (optimistic; the server copy follows). */
export function updateAccount(id: string, patch: Partial<Pick<Account, 'name' | 'photoVisibility' | 'hasPhoto' | 'roleId'>>): Account | null {
  const accounts = readAccounts()
  if (!accounts.some((a) => a.id === id)) return null
  const updated = { ...accounts.find((a) => a.id === id)!, ...patch }
  writeAccounts(accounts.map((a) => (a.id === id ? updated : a)))
  void api('PATCH', `/api/accounts/${encodeURIComponent(id)}`, patch)
  return updated
}

/** Look up a single account. Ownership is enforced by the caller (see store). */
export function getAccount(id: string): Account | null {
  return readAccounts().find((a) => a.id === id) ?? null
}

export type AuthError = 'invalid' | 'pending' | 'rejected' | 'suspended' | 'locked' | 'offline'
export type AuthResult = { ok: true; account: Account; offline?: boolean } | { ok: false; error: AuthError; retryAfter?: number }

/** A short label for the sessions list ("Chrome on Windows"). */
export function deviceLabel(): string {
  try {
    const ua = navigator.userAgent
    const browser = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Browser'
    const os = /iPhone|iPad/.test(ua) ? 'iOS' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac OS X/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : 'device'
    return `${browser} · ${os}`
  } catch {
    return 'Browser'
  }
}

async function localAuthenticate(normalized: string, password: string): Promise<AuthResult> {
  const account = readAccounts().find((a) => a.email === normalized)
  if (!account || !account.passHash || !(await verifyPassword(password, account.passHash))) return { ok: false, error: 'invalid' }
  if (await isDemoAccount(account)) return { ok: false, error: 'invalid' }
  if (account.status === 'pending') return { ok: false, error: 'pending' }
  if (account.status === 'rejected') return { ok: false, error: 'rejected' }
  if (account.status === 'suspended') return { ok: false, error: 'suspended' }
  return { ok: true, account }
}

/**
 * Sign in. With a server: the server checks the password and opens a session
 * (the hash is cached for offline sign-in). Server unreachable: the cached
 * hash is used. A browser-only account the server does not know yet is
 * offered to the server (as a pending account an administrator approves).
 * On success the session is started.
 */
export async function authenticate(email: string, password: string): Promise<AuthResult> {
  const normalized = email.trim().toLowerCase()
  const r = await api('POST', '/api/auth/login', { email: normalized, password, device: deviceLabel() })
  if (r) {
    if (r.status === 200) {
      const account = upsertLocal({ ...(r.body.account as Account), passHash: String(r.body.passHash ?? '') })
      startSession(account, String((r.body.session as { id?: string } | undefined)?.id ?? ''))
      void refreshAccounts()
      return { ok: true, account }
    }
    const error = serverError(r) as AuthError
    if (error === 'invalid') {
      /* A browser-only account from before accounts moved to the server? */
      const local = readAccounts().find((a) => a.email === normalized && a.passHash)
      if (local && (await verifyPassword(password, local.passHash)) && !(await isDemoAccount(local))) {
        const imported = await api('POST', '/api/accounts/import', { accounts: [local], password })
        if (imported?.status === 200 && Number(imported.body.imported) > 0) {
          const retry = await api('POST', '/api/auth/login', { email: normalized, password, device: deviceLabel() })
          if (retry?.status === 200) {
            const account = upsertLocal({ ...(retry.body.account as Account), passHash: String(retry.body.passHash ?? '') })
            startSession(account, String((retry.body.session as { id?: string } | undefined)?.id ?? ''))
            return { ok: true, account }
          }
          return { ok: false, error: (serverError(retry) as AuthError) || 'pending' }
        }
      }
    }
    return { ok: false, error: ['invalid', 'pending', 'rejected', 'suspended', 'locked'].includes(error) ? error : 'invalid', retryAfter: Number(r.body.retryAfter) || undefined }
  }
  /* No server answered — offline sign-in with the cached hash. */
  const local = await localAuthenticate(normalized, password)
  if (local.ok) {
    startSession(local.account)
    /* Kept in memory only (never stored) so the session can be upgraded to a
       server session as soon as the server answers again. */
    if (serverKnown()) offlineCredential = { email: normalized, password }
    return { ...local, offline: serverKnown() }
  }
  if (local.error === 'invalid' && serverKnown() && !readAccounts().some((a) => a.email === normalized && a.passHash)) return { ok: false, error: 'offline' }
  return local
}
let offlineCredential: { email: string; password: string } | null = null

/* ------------------------------- Session -------------------------------- */

export interface Session { email: string; name: string; roleId: string; accountId: string; at: string; token?: string }

export function getSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Session
    return parsed?.email && parsed?.accountId ? parsed : null
  } catch {
    return null
  }
}

export function startSession(account: Pick<Account, 'email' | 'name' | 'roleId' | 'id'>, token?: string): Session {
  const previous = getSession()
  const session: Session = {
    email: account.email, name: account.name, roleId: account.roleId, accountId: account.id, at: new Date().toISOString(),
    token: token || (previous?.accountId === account.id ? previous.token : undefined) || undefined,
  }
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session))
  } catch { /* in-memory only */ }
  try { window.dispatchEvent(new Event('geocorp:session-ready')) } catch { /* non-DOM */ }
  return session
}

export function endSession() {
  offlineCredential = null
  const token = getSession()?.token
  /* Flush in-flight device settings/drafts before revoking the server session. */
  void flushDiskState().finally(() => {
    void fetch('/api/auth/logout', { method: 'POST', headers: token ? { 'x-geocorp-session': token } : {} }).catch(() => undefined)
  })
  try { localStorage.removeItem(SESSION_KEY) } catch { /* nothing to clear */ }
  try { window.dispatchEvent(new Event('geocorp:session-ended')) } catch { /* non-DOM */ }
}

/**
 * Is this device's session still valid? (Another device may have signed it
 * out, the password may have changed, or the account may be suspended.)
 * Resolves 'unknown' without a server or for an offline session.
 */
export async function checkSession(): Promise<{ state: 'valid'; account: Account } | { state: 'invalid' } | { state: 'unknown' }> {
  const session = getSession()
  if (!session) return { state: 'invalid' }
  if (!session.token) {
    if (!serverKnown()) return { state: 'unknown' }
    /* Signed in offline earlier — open the server session now if it answers. */
    const cred = offlineCredential
    if (!cred || cred.email !== session.email) return { state: 'unknown' }
    const r = await api('POST', '/api/auth/login', { email: cred.email, password: cred.password, device: deviceLabel() })
    if (!r) return { state: 'unknown' }
    offlineCredential = null
    if (r.status !== 200) return { state: 'invalid' }
    const account = upsertLocal({ ...(r.body.account as Account), passHash: String(r.body.passHash ?? '') })
    startSession(account, String((r.body.session as { id?: string } | undefined)?.id ?? ''))
    return { state: 'valid', account }
  }
  const r = await api('POST', '/api/sessions/ping')
  if (!r) return { state: 'unknown' }
  if (r.body.valid !== true) return { state: 'invalid' }
  const account = upsertLocal({ ...(r.body.account as Account), passHash: '' })
  return { state: 'valid', account }
}

export interface DeviceSession { id: string; accountId: string; device: string; createdAt: string; lastSeen: string; current: boolean }

/** Sessions of the signed-in member (administrators: `accountId` or '*' for everyone). */
export async function listSessions(accountId?: string): Promise<DeviceSession[] | null> {
  const r = await api('GET', `/api/sessions${accountId ? `?accountId=${encodeURIComponent(accountId)}` : ''}`)
  if (!r || r.status !== 200) return null
  return (r.body.sessions as DeviceSession[]) ?? []
}

export async function revokeSession(id: string): Promise<boolean> {
  const r = await api('DELETE', `/api/sessions/${id}`)
  return Boolean(r && r.status === 200)
}

/* -------------------------- Change / reset password --------------------- */
export type ChangePasswordResult =
  | { ok: true }
  | { ok: false; error: 'current' | 'policy' | 'same' | 'offline' | 'locked' }

/** Change your own password — needs the current password; signs out your other devices. */
export async function changePassword(accountId: string, currentPassword: string, newPassword: string): Promise<ChangePasswordResult> {
  if (currentPassword === newPassword) return { ok: false, error: 'same' }
  if (passwordPolicyError(newPassword)) return { ok: false, error: 'policy' }
  const account = readAccounts().find((a) => a.id === accountId)
  const r = await api('POST', '/api/auth/password', { current: currentPassword, next: newPassword, email: account?.email ?? getSession()?.email })
  if (r) {
    if (r.status !== 200) return { ok: false, error: (serverError(r) as 'current') }
    if (account) upsertLocal({ ...account, passHash: String(r.body.passHash ?? account.passHash) })
    return { ok: true }
  }
  if (serverKnown()) return { ok: false, error: 'offline' }
  if (!account) return { ok: false, error: 'current' }
  if (!(await verifyPassword(currentPassword, account.passHash))) return { ok: false, error: 'current' }
  const updated = { ...account, passHash: await hashPassword(newPassword) }
  writeAccounts(readAccounts().map((a) => (a.id === accountId ? updated : a)))
  return { ok: true }
}

interface ResetRecord { token: string; email: string; expires: number }

function requestLocalReset(email: string): { ok: true; token: string } | { ok: false; error: 'notFound' } {
  const normalized = email.trim().toLowerCase()
  const account = readAccounts().find((a) => a.email === normalized)
  if (!account || account.status !== 'active') return { ok: false, error: 'notFound' }
  const token = Math.floor(100000 + Math.random() * 900000).toString()
  try {
    const raw = localStorage.getItem(RESET_KEY)
    const list: ResetRecord[] = raw ? (JSON.parse(raw) as ResetRecord[]) : []
    list.push({ token, email: normalized, expires: Date.now() + 30 * 60 * 1000 })
    localStorage.setItem(RESET_KEY, JSON.stringify(list))
  } catch { /* private mode — the token simply won't persist */ }
  return { ok: true, token }
}

/**
 * "Forgot password". With a server the request goes to the administrators
 * (bell notification + Users screen); they give the member a one-time code
 * or a new password — the code is never shown to whoever typed the email.
 * Browser-only installations keep the on-screen code.
 */
export async function requestPasswordReset(email: string): Promise<{ ok: true; mode: 'admin' } | { ok: true; mode: 'local'; token: string } | { ok: false; error: 'notFound' | 'email' }> {
  const normalized = email.trim().toLowerCase()
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(normalized)) return { ok: false, error: 'email' }
  const r = await api('POST', '/api/auth/reset-request', { email: normalized })
  if (r && r.status === 200) return { ok: true, mode: 'admin' }
  if (serverKnown()) return { ok: true, mode: 'admin' }
  const local = requestLocalReset(normalized)
  return local.ok ? { ok: true, mode: 'local', token: local.token } : local
}

export type ResetPasswordResult = { ok: true } | { ok: false; error: 'invalid' | 'expired' | 'policy' | 'offline' }

/** Complete a password recovery with the one-time code. */
export async function resetPassword(email: string, token: string, newPassword: string): Promise<ResetPasswordResult> {
  const normalized = email.trim().toLowerCase()
  if (passwordPolicyError(newPassword)) return { ok: false, error: 'policy' }
  const r = await api('POST', '/api/auth/reset', { email: normalized, code: token.trim(), password: newPassword })
  if (r) return r.status === 200 ? { ok: true } : { ok: false, error: serverError(r) as 'invalid' }
  if (serverKnown()) return { ok: false, error: 'offline' }
  let record: ResetRecord | null = null
  try {
    const raw = localStorage.getItem(RESET_KEY)
    const list: ResetRecord[] = raw ? (JSON.parse(raw) as ResetRecord[]) : []
    record = list.find((x) => x.email === normalized && x.token === token.trim()) ?? null
  } catch {
    return { ok: false, error: 'invalid' }
  }
  if (!record) return { ok: false, error: 'invalid' }
  if (record.expires < Date.now()) {
    try { localStorage.removeItem(RESET_KEY) } catch { /* ignore */ }
    return { ok: false, error: 'expired' }
  }
  const account = readAccounts().find((a) => a.email === normalized)
  if (!account) return { ok: false, error: 'invalid' }
  const hash = await hashPassword(newPassword)
  writeAccounts(readAccounts().map((a) => (a.id === account.id ? { ...a, passHash: hash } : a)))
  try { localStorage.removeItem(RESET_KEY) } catch { /* ignore */ }
  return { ok: true }
}
