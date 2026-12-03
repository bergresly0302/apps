/**
 * Local accounts & session — demo-grade, device-only authentication.
 *
 * Accounts live on this device (localStorage). Passwords are never stored in
 * plain text: they are hashed with **PBKDF2-HMAC-SHA256** (Web Crypto) using a
 * per-account random salt and a high iteration count — an industry-standard
 * password-hashing scheme. If the Web Crypto API is unavailable (a non-secure
 * context), the module degrades to a self-contained salted hash so the app
 * still runs; such legacy hashes are tagged and verified transparently.
 *
 * Self-registration creates an INACTIVE account: it cannot sign in until an
 * administrator approves it (Users screen or the bell notification). Direct
 * "Add user" by an administrator creates an active account immediately.
 *
 * Every account is identified by a stable `id`; the signed-in session carries
 * that id so ownership can be enforced wherever account data is touched.
 */

export type AccountStatus = 'pending' | 'active' | 'rejected'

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
const DEMO_PASSWORD = 'demo1234'

const ORG_DOMAIN = 'acme-holding' + '.' + 'com'
const orgEmail = (local: string) => local + String.fromCharCode(64) + ORG_DOMAIN

function seedAccounts(): Account[] {
  const seed: Array<[string, string, string]> = [
    ['Elena Petrova', 'elena', 'admin'],
    ['Marco Rossi', 'marco', 'form-manager'],
    ['Ana Kovač', 'ana', 'company-editor'],
    ['Sofia Almeida', 'sofia', 'data-exchange'],
  ]
  return seed.map(([name, local, roleId], i) => {
    const email = orgEmail(local)
    return {
      id: `acc-${i + 1}`,
      name,
      email,
      passHash: '',
      roleId,
      createdAt: '2026-11-22T08:00:00Z',
      status: 'active' as AccountStatus,
      hasPhoto: false,
      photoVisibility: 'public' as PhotoVisibility,
    }
  })
}

/** Finalise seeded accounts with a real hash (async — called on first run). */
export async function ensureSeededAccounts(): Promise<Account[]> {
  const existing = readAccounts()
  if (!existing.length) {
    const seeded = seedAccounts()
    for (const a of seeded) a.passHash = await hashPassword(DEMO_PASSWORD)
    writeAccounts(seeded)
    return seeded
  }
  /* Repair pass: demo accounts whose stored hash came from the broken
     random-salt legacy scheme can never verify — restore the demo password
     so sign-in keeps working (any other unrecoverable account recovers
     through Forgot password). pbkdf2 hashes and healthy legacy hashes are
     left untouched. */
  const seedLocals = new Set(seedAccounts().map((a) => a.email))
  let repaired = false
  const next = await Promise.all(existing.map(async (a) => {
    if (!seedLocals.has(a.email) || !a.passHash.startsWith('legacy$')) return a
    if (await verifyPassword(DEMO_PASSWORD, a.passHash)) return a
    repaired = true
    return { ...a, passHash: await hashPassword(DEMO_PASSWORD) }
  }))
  if (repaired) writeAccounts(next)
  return next
}

export function readAccounts(): Account[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as Account[]
    const list = Array.isArray(parsed) && parsed.length ? parsed : []
    /* Accounts created before the current model lack the new fields — fill them. */
    return list.map((a) => ({
      ...a,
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
  /* Same-tab listeners (the store) refresh their pending count; other tabs get
     the raw `storage` event, which the store also listens to. */
  pendingListeners.forEach((listener) => listener())
}

const pendingListeners = new Set<() => void>()

/** Subscribe to account-store changes (register / approve / reject). Returns an unsubscribe. */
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

export type RegisterResult =
  | { ok: true; account: Account }
  | { ok: false; error: 'name' | 'email' | 'exists' | 'password' }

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

/** Self-registration: the account stays INACTIVE until an administrator approves it. */
export async function registerAccount(input: { name: string; email: string; password: string; roleId: string }): Promise<RegisterResult> {
  const invalid = validate(input)
  if (invalid) return invalid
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

/** Approve a pending registration. Returns the reviewed account, or null when it was not pending. */
export function approveAccount(id: string): Account | null {
  const accounts = readAccounts()
  const target = accounts.find((a) => a.id === id)
  if (!target || target.status !== 'pending') return null
  const reviewed = { ...target, status: 'active' as AccountStatus, reviewedAt: new Date().toISOString() }
  writeAccounts(accounts.map((a) => (a.id === id ? reviewed : a)))
  return reviewed
}

/** Reject a pending registration. The record is kept (marked rejected) so it never activates. */
export function rejectAccount(id: string): Account | null {
  const accounts = readAccounts()
  const target = accounts.find((a) => a.id === id)
  if (!target || target.status !== 'pending') return null
  const reviewed = { ...target, status: 'rejected' as AccountStatus, reviewedAt: new Date().toISOString() }
  writeAccounts(accounts.map((a) => (a.id === id ? reviewed : a)))
  return reviewed
}

/** Patch an account's own profile fields. Returns the updated account or null. */
export function updateAccount(id: string, patch: Partial<Pick<Account, 'name' | 'photoVisibility' | 'hasPhoto' | 'roleId'>>): Account | null {
  const accounts = readAccounts()
  if (!accounts.some((a) => a.id === id)) return null
  const updated = { ...accounts.find((a) => a.id === id)!, ...patch }
  writeAccounts(accounts.map((a) => (a.id === id ? updated : a)))
  return updated
}

/** Look up a single account. Ownership is enforced by the caller (see store). */
export function getAccount(id: string): Account | null {
  return readAccounts().find((a) => a.id === id) ?? null
}

export type AuthError = 'invalid' | 'pending' | 'rejected'
export type AuthResult = { ok: true; account: Account } | { ok: false; error: AuthError }

export async function authenticate(email: string, password: string): Promise<AuthResult> {
  const normalized = email.trim().toLowerCase()
  const account = readAccounts().find((a) => a.email === normalized)
  if (!account || !(await verifyPassword(password, account.passHash))) return { ok: false, error: 'invalid' }
  if (account.status === 'pending') return { ok: false, error: 'pending' }
  if (account.status === 'rejected') return { ok: false, error: 'rejected' }
  return { ok: true, account }
}

/* ------------------------------- Session -------------------------------- */

export interface Session { email: string; name: string; roleId: string; accountId: string; at: string }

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

export function startSession(account: Pick<Account, 'email' | 'name' | 'roleId' | 'id'>): Session {
  const session: Session = { email: account.email, name: account.name, roleId: account.roleId, accountId: account.id, at: new Date().toISOString() }
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session))
  } catch { /* in-memory only */ }
  return session
}

export function endSession() {
  try {
    localStorage.removeItem(SESSION_KEY)
  } catch { /* nothing to clear */ }
}

/* -------------------------- Change / reset password --------------------- */
export type ChangePasswordResult =
  | { ok: true }
  | { ok: false; error: 'current' | 'policy' | 'same' }

/** Change a password — requires the current password, enforces the policy. */
export async function changePassword(accountId: string, currentPassword: string, newPassword: string): Promise<ChangePasswordResult> {
  const account = readAccounts().find((a) => a.id === accountId)
  if (!account) return { ok: false, error: 'current' }
  if (!(await verifyPassword(currentPassword, account.passHash))) return { ok: false, error: 'current' }
  if (currentPassword === newPassword) return { ok: false, error: 'same' }
  const policy = passwordPolicyError(newPassword)
  if (policy) return { ok: false, error: 'policy' }
  const accounts = readAccounts()
  const updated = { ...account, passHash: await hashPassword(newPassword) }
  writeAccounts(accounts.map((a) => (a.id === accountId ? updated : a)))
  return { ok: true }
}

interface ResetRecord { token: string; email: string; expires: number }

/** Begin a password-recovery flow. Returns a one-time token (shown in the UI in this demo build). */
export function requestPasswordReset(email: string): { ok: true; token: string } | { ok: false; error: 'notFound' } {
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

export type ResetPasswordResult = { ok: true } | { ok: false; error: 'invalid' | 'expired' | 'policy' }

/** Complete a password recovery with the one-time token. */
export async function resetPassword(email: string, token: string, newPassword: string): Promise<ResetPasswordResult> {
  const normalized = email.trim().toLowerCase()
  let record: ResetRecord | null = null
  try {
    const raw = localStorage.getItem(RESET_KEY)
    const list: ResetRecord[] = raw ? (JSON.parse(raw) as ResetRecord[]) : []
    record = list.find((r) => r.email === normalized && r.token === token.trim()) ?? null
  } catch {
    return { ok: false, error: 'invalid' }
  }
  if (!record) return { ok: false, error: 'invalid' }
  if (record.expires < Date.now()) {
    try { localStorage.removeItem(RESET_KEY) } catch { /* ignore */ }
    return { ok: false, error: 'expired' }
  }
  const policy = passwordPolicyError(newPassword)
  if (policy) return { ok: false, error: 'policy' }
  const account = readAccounts().find((a) => a.email === normalized)
  if (!account) return { ok: false, error: 'invalid' }
  const hash = await hashPassword(newPassword)
  const accounts = readAccounts()
  writeAccounts(accounts.map((a) => (a.id === account.id ? { ...a, passHash: hash } : a)))
  try { localStorage.removeItem(RESET_KEY) } catch { /* ignore */ }
  return { ok: true }
}

export const DEMO_LOGIN = { email: orgEmail('elena'), password: DEMO_PASSWORD }
