/* Password flows end-to-end, through the real client code (src/lib/auth.ts):
 *
 *   A. Server-backed (the normal installation): first-run administrator,
 *      sign-in, wrong password, lockout, change own password (other devices
 *      signed out, this one kept), forgot password → administrator code →
 *      reset, administrator sets a password, admin-created account, offline
 *      sign-in with the cached hash, and session revocation detected.
 *   B. Browser-only copy (no server): change, reset, admin-created account.
 *   C. Legacy hash round-trip (non-secure context) and the record password field.
 */
import './test-node-env'
import http from 'node:http'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import type { AddressInfo } from 'node:net'
import { liveEventsMiddleware } from './live-events'
import { accountMiddleware } from './account-store'
import { journalMiddleware } from './journal-store'
import { profileMiddleware } from './profile-store'
import {
  authenticate, changePassword, requestPasswordReset, resetPassword, createManagedAccount,
  hashPassword, verifyPassword, readAccounts, initAccounts, setupFirstAdmin, getSession,
  issueResetCode, adminSetPassword, checkSession, listSessions, endSession, startSession,
} from '../src/lib/auth'
import { normalizeCompany } from '../src/lib/normalize'
import { SEED_FIELD_DEFS, readField, formatFieldValue } from '../src/lib/customFields'

let failed = 0
let passed = 0
const ok = (label: string, cond: boolean, extra = '') => {
  if (cond) { passed++; console.log(`  OK ${label}`) } else { failed++; console.log(`  FAIL ${label} ${extra}`) }
}

/* ---------------------------- test server ----------------------------- */
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'geocorp-pwd-'))
type MW = (req: http.IncomingMessage, res: http.ServerResponse, next: () => void) => void
const chain: MW[] = [liveEventsMiddleware(), accountMiddleware(root), journalMiddleware(root), profileMiddleware(root)]
const server = http.createServer((req, res) => {
  let i = 0
  const next = () => { const mw = chain[i++]; if (mw) mw(req, res, next); else { res.statusCode = 404; res.end() } }
  next()
})
const realFetch = globalThis.fetch
let base = ''
let serverUp = true
/* Relative URLs (as in the browser) go to the test server; "offline" throws. */
globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
  if (!serverUp) throw new TypeError('Failed to fetch')
  return realFetch(url.startsWith('/') ? base + url : url, init)
}) as typeof fetch

/* A second device = a second localStorage. */
const swapStorage = () => {
  const saved = new Map<string, string>()
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i)!; saved.set(k, localStorage.getItem(k)!) }
  return () => { localStorage.clear(); for (const [k, v] of saved) localStorage.setItem(k, v) }
}

async function serverBacked() {
  console.log('A. server-backed accounts')
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', () => r()))
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`

  const boot = await initAccounts()
  ok('fresh server needs the first administrator', boot.server && boot.setupRequired)
  const weak = await setupFirstAdmin({ name: 'Admin', email: 'admin@example.org', password: 'weakpass' })
  ok('weak administrator password refused', !weak.ok)
  const setup = await setupFirstAdmin({ name: 'Ada Admin', email: 'admin@example.org', password: 'Admin#2026' })
  ok('first administrator created and signed in', setup.ok && getSession()?.email === 'admin@example.org' && Boolean(getSession()?.token))
  const again = await setupFirstAdmin({ name: 'Eve', email: 'eve@example.org', password: 'Admin#2026' })
  ok('setup cannot run twice', !again.ok)

  const managed = await createManagedAccount({ name: 'Mia Member', email: 'mia@example.org', password: 'Member#2026', roleId: 'company-editor' })
  ok('administrator adds a member', managed.ok)
  const miaId = managed.ok ? managed.account.id : ''

  /* Mia signs in on device 1 (this storage) and on device 2. */
  endSession()
  const signIn = await authenticate('mia@example.org', 'Member#2026')
  ok('member signs in', signIn.ok && Boolean(getSession()?.token))
  const wrong = await authenticate('mia@example.org', 'nope')
  ok('wrong password rejected', !wrong.ok && wrong.error === 'invalid')
  await authenticate('mia@example.org', 'Member#2026')
  const device1 = getSession()!
  const restoreDevice1 = swapStorage()
  localStorage.clear()
  const d2 = await authenticate('mia@example.org', 'Member#2026')
  const device2Token = getSession()?.token
  ok('same member signs in on a second device', d2.ok && Boolean(device2Token) && device2Token !== device1.token)
  restoreDevice1()

  /* Change password on device 1. */
  const sameErr = await changePassword(miaId, 'Member#2026', 'Member#2026')
  ok('new password must differ', !sameErr.ok && sameErr.error === 'same')
  const curErr = await changePassword(miaId, 'wrong-current', 'Changed#2026')
  ok('wrong current password refused', !curErr.ok && curErr.error === 'current')
  const polErr = await changePassword(miaId, 'Member#2026', 'short')
  ok('weak new password refused', !polErr.ok && polErr.error === 'policy')
  const changed = await changePassword(miaId, 'Member#2026', 'Changed#2026')
  ok('password changed', changed.ok, JSON.stringify(changed))
  ok('this device stays signed in', (await checkSession()).state === 'valid')
  const keep = swapStorage()
  localStorage.clear()
  startSession({ id: miaId, email: 'mia@example.org', name: 'Mia Member', roleId: 'company-editor' }, device2Token)
  ok('the other device is signed out', (await checkSession()).state === 'invalid')
  keep()
  endSession()
  ok('old password no longer works', !(await authenticate('mia@example.org', 'Member#2026')).ok)
  ok('new password works on every device', (await authenticate('mia@example.org', 'Changed#2026')).ok)

  /* Forgot password: request → administrator code → reset. */
  endSession()
  const req = await requestPasswordReset('mia@example.org')
  ok('reset request goes to the administrators (no code shown)', req.ok && req.mode === 'admin' && !('token' in req))
  const unknown = await requestPasswordReset('nobody@example.org')
  ok('unknown address does not reveal anything', unknown.ok && unknown.mode === 'admin')
  await authenticate('admin@example.org', 'Admin#2026')
  const code = await issueResetCode(miaId)
  ok('administrator issues a 6-digit code', code.ok && /^\d{6}$/.test(code.ok ? code.code : ''))
  endSession()
  const badCode = await resetPassword('mia@example.org', '000000', 'Reset#2026x')
  ok('wrong code refused', !badCode.ok)
  const applied = code.ok ? await resetPassword('mia@example.org', code.code, 'Reset#2026x') : { ok: false }
  ok('code resets the password', applied.ok, JSON.stringify(applied))
  const reuse = code.ok ? await resetPassword('mia@example.org', code.code, 'Other#2026x') : { ok: true }
  ok('a code works only once', !reuse.ok)
  ok('reset password signs in', (await authenticate('mia@example.org', 'Reset#2026x')).ok)

  /* Administrator sets a password directly. */
  endSession()
  await authenticate('admin@example.org', 'Admin#2026')
  const set = await adminSetPassword(miaId, 'Temp#2026pw')
  ok('administrator sets a new password', set.ok)
  const sessions = await listSessions(miaId)
  ok('member is signed out everywhere after the admin reset', Array.isArray(sessions) && sessions.length === 0, JSON.stringify(sessions))
  endSession()
  ok('temporary password signs in', (await authenticate('mia@example.org', 'Temp#2026pw')).ok)

  /* Lockout after repeated failures. */
  endSession()
  let last: Awaited<ReturnType<typeof authenticate>> | null = null
  for (let i = 0; i < 6; i++) last = await authenticate('mia@example.org', 'bad-' + i)
  ok('repeated failures lock the sign-in briefly', Boolean(last && !last.ok && last.error === 'locked' && (last.retryAfter ?? 0) > 0), JSON.stringify(last))

  /* Offline sign-in with the hash cached by an earlier sign-in. */
  serverUp = false
  const offline = await authenticate('admin@example.org', 'Admin#2026')
  ok('offline sign-in works with the cached hash', offline.ok && offline.offline === true)
  const offlineUnknown = await authenticate('someone@example.org', 'Whatever#1')
  ok('offline sign-in of an unknown account says "offline"', !offlineUnknown.ok && offlineUnknown.error === 'offline')
  serverUp = true
  const upgraded = await checkSession()
  ok('offline session is upgraded to a server session when the server returns', upgraded.state === 'valid' && Boolean(getSession()?.token))
  endSession()
  await new Promise<void>((r) => server.close(() => r()))
  ok('accounts are stored on the server', fs.existsSync(path.join(root, 'data', 'geocorp.sqlite')))
}

async function browserOnly() {
  console.log('B. browser-only copy (no server)')
  serverUp = false
  localStorage.clear()
  const boot = await initAccounts()
  ok('without a server the first administrator is set up locally', !boot.server && boot.setupRequired)
  const setup = await setupFirstAdmin({ name: 'Local Admin', email: 'local@example.org', password: 'Local#2026' })
  ok('local administrator created', setup.ok)
  const id = setup.ok ? setup.account.id : ''
  ok('local sign-in works', (await authenticate('local@example.org', 'Local#2026')).ok)
  const changed = await changePassword(id, 'Local#2026', 'LocalNew#2026')
  ok('local password change', changed.ok, JSON.stringify(changed))
  ok('new local password signs in', (await authenticate('local@example.org', 'LocalNew#2026')).ok)
  const reset = await requestPasswordReset('local@example.org')
  ok('local reset shows the code on screen', reset.ok && reset.mode === 'local')
  if (reset.ok && reset.mode === 'local') {
    const applied = await resetPassword('local@example.org', reset.token, 'LocalReset#2026')
    ok('local reset applied', applied.ok, JSON.stringify(applied))
  }
  const managed = await createManagedAccount({ name: 'Local User', email: 'user@example.org', password: 'Managed#2026', roleId: 'company-editor' })
  ok('local admin-created account signs in', managed.ok && (await authenticate('user@example.org', 'Managed#2026')).ok)
  ok('no demo accounts exist', !readAccounts().some((a) => a.email.endsWith('@acme-holding.com')))
}

async function legacyAndFields() {
  console.log('C. legacy hashes and the record password field')
  const desc = Object.getOwnPropertyDescriptor(globalThis, 'crypto')!
  try {
    Object.defineProperty(globalThis, 'crypto', {
      configurable: true, writable: true,
      value: { subtle: undefined, getRandomValues: (globalThis.crypto as Crypto).getRandomValues.bind(globalThis.crypto) },
    })
    const legacy = await hashPassword('Legacy1!x')
    ok('non-secure context falls back to legacy', legacy.startsWith('legacy$'), legacy.slice(0, 20))
    ok('legacy hash verifies (fixed salt)', await verifyPassword('Legacy1!x', legacy))
    ok('wrong password fails legacy verify', !(await verifyPassword('nope', legacy)))
  } finally {
    Object.defineProperty(globalThis, 'crypto', desc)
  }
  const def = SEED_FIELD_DEFS.find((d) => d.id === 'cf-password')!
  const company = normalizeCompany({ id: 'c-1', name: 'Acme Holding', password: 'S3cret!Pass' }, 'c-1')
  ok('normalize keeps the password', company.password === 'S3cret!Pass', String(company.password))
  ok('readField returns the password', readField(company, def) === 'S3cret!Pass')
  ok('display shows the password verbatim', formatFieldValue(def, 'S3cret!Pass') === 'S3cret!Pass')
}

async function main() {
  try {
    await serverBacked()
    await browserOnly()
    await legacyAndFields()
  } catch (e) {
    failed++
    console.error(e)
  }
  fs.rmSync(root, { recursive: true, force: true })
  if (failed) {
    console.log(`\nFAIL password flows: ${failed} failed, ${passed} passed`)
    process.exitCode = 1
  } else {
    console.log(`\nPASS password flows: ${passed} checks`)
  }
  process.exit()
}

void main()
