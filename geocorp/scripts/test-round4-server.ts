/**
 * Round 4 server tests — accounts & sessions, password change / reset,
 * field-level merge with conflicts, delete-vs-edit, journal, file store,
 * server backups + restore, health and verification.
 * Run: npx tsx scripts/test-round4-server.ts
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import type { AddressInfo } from 'node:net'
import { liveEventsMiddleware } from './live-events'
import { profileMiddleware } from './profile-store'
import { accountMiddleware, upsertAdministrator } from './account-store'
import { journalMiddleware } from './journal-store'
import { fileStoreMiddleware } from './file-store'
import { backupMiddleware, maybeAutoBackup } from './backup-store'

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'geocorp-r4-'))
type MW = (req: http.IncomingMessage, res: http.ServerResponse, next: () => void) => void
const chain: MW[] = [liveEventsMiddleware(), accountMiddleware(root), journalMiddleware(root), fileStoreMiddleware(root), backupMiddleware(root, 'test'), profileMiddleware(root)]
const server = http.createServer((req, res) => {
  let i = 0
  const next = () => { const mw = chain[i++]; if (mw) mw(req, res, next); else { res.statusCode = 404; res.end() } }
  next()
})

let base = ''
let passed = 0
const ok = async (label: string, fn: () => Promise<void> | void) => {
  try { await fn(); passed += 1; console.log(`  PASS ${label}`) } catch (e) { console.error(`  FAIL ${label}\n`, e); process.exitCode = 1 }
}
const call = async (method: string, url: string, body?: unknown, session?: string) => {
  const res = await fetch(base + url, {
    method,
    headers: { 'content-type': 'application/json', ...(session ? { 'x-geocorp-session': session } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const text = await res.text()
  let json: Record<string, any> = {}
  try { json = JSON.parse(text) } catch { /* binary */ }
  return { status: res.status, json }
}

async function main() {
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', () => r()))
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  let admin = ''
  let adminId = ''
  let userId = ''
  let userSession = ''

  console.log('Accounts & sessions')
  await ok('fresh server asks for first-run setup', async () => {
    const r = await call('GET', '/api/accounts')
    assert.equal(r.json.setupRequired, true)
  })
  await ok('demo accounts are never imported', async () => {
    const { hashPassword } = await import('./account-store')
    const r = await call('POST', '/api/accounts/import', { accounts: [{ email: 'elena@acme-holding.com', name: 'Elena', passHash: hashPassword('demo1234'), roleId: 'admin' }] })
    assert.equal(r.json.imported, 0)
    assert.equal(r.json.setupRequired, true)
  })
  await ok('setup creates the administrator and signs in', async () => {
    const weak = await call('POST', '/api/accounts/setup', { name: 'Admin', email: 'admin@example.org', password: 'short' })
    assert.equal(weak.json.error, 'policy')
    const r = await call('POST', '/api/accounts/setup', { name: 'Admin', email: 'Admin@Example.org', password: 'Admin#2026x' })
    assert.equal(r.status, 200)
    admin = r.json.session.id
    adminId = r.json.account.id
    assert.equal(r.json.account.email, 'admin@example.org')
    const again = await call('POST', '/api/accounts/setup', { name: 'X', email: 'x@example.org', password: 'Admin#2026x' })
    assert.equal(again.status, 409)
  })
  await ok('list needs a session and never contains password hashes', async () => {
    const anon = await call('GET', '/api/accounts')
    assert.equal(anon.json.accounts.length, 0)
    const r = await call('GET', '/api/accounts', undefined, admin)
    assert.equal(r.json.accounts.length, 1)
    assert.ok(!JSON.stringify(r.json).includes('pbkdf2$'))
  })
  await ok('registration is pending, duplicates refused, admins notified', async () => {
    const r = await call('POST', '/api/accounts/register', { name: 'Sara', email: 'sara@example.org', password: 'Sara#2026x', roleId: 'admin' })
    assert.equal(r.json.account.status, 'pending')
    assert.notEqual(r.json.account.roleId, 'admin', 'self-registration can never grant admin')
    userId = r.json.account.id
    const dup = await call('POST', '/api/accounts/register', { name: 'Sara 2', email: 'SARA@example.org', password: 'Sara#2026x' })
    assert.equal(dup.json.error, 'exists')
    const pending = await call('POST', '/api/auth/login', { email: 'sara@example.org', password: 'Sara#2026x' })
    assert.equal(pending.json.error, 'pending')
    const j = await call('GET', '/api/journal?since=0', undefined, admin)
    assert.ok(j.json.entries.some((e: any) => e.kind === 'notification' && e.action?.accountId === userId))
  })
  await ok('only an administrator can approve', async () => {
    const anon = await call('PATCH', `/api/accounts/${userId}`, { status: 'active' })
    assert.equal(anon.status, 403)
    const r = await call('PATCH', `/api/accounts/${userId}`, { status: 'active' }, admin)
    assert.equal(r.json.account.status, 'active')
    assert.ok(r.json.account.reviewedAt)
  })
  await ok('sign in works from any device; wrong password refused; lockout after 5', async () => {
    const r = await call('POST', '/api/auth/login', { email: 'sara@example.org', password: 'Sara#2026x', device: 'Phone' })
    assert.equal(r.status, 200)
    userSession = r.json.session.id
    assert.ok(String(r.json.passHash).startsWith('pbkdf2$'))
    for (let i = 0; i < 5; i++) await call('POST', '/api/auth/login', { email: 'nobody@example.org', password: 'x' })
    const locked = await call('POST', '/api/auth/login', { email: 'nobody@example.org', password: 'x' })
    assert.equal(locked.status, 429)
  })
  await ok('change own password: needs the current one, policy enforced, other devices signed out', async () => {
    const second = await call('POST', '/api/auth/login', { email: 'sara@example.org', password: 'Sara#2026x', device: 'Laptop' })
    const laptop = second.json.session.id
    const wrong = await call('POST', '/api/auth/password', { current: 'nope', next: 'New#Pass2026' }, userSession)
    assert.equal(wrong.json.error, 'current')
    const weak = await call('POST', '/api/auth/password', { current: 'Sara#2026x', next: 'weak' }, userSession)
    assert.equal(weak.json.error, 'policy')
    const same = await call('POST', '/api/auth/password', { current: 'Sara#2026x', next: 'Sara#2026x' }, userSession)
    assert.equal(same.json.error, 'same')
    const r = await call('POST', '/api/auth/password', { current: 'Sara#2026x', next: 'New#Pass2026' }, userSession)
    assert.equal(r.status, 200)
    const pingLaptop = await call('POST', '/api/sessions/ping', {}, laptop)
    assert.equal(pingLaptop.json.valid, false, 'the other device is signed out')
    const pingPhone = await call('POST', '/api/sessions/ping', {}, userSession)
    assert.equal(pingPhone.json.valid, true, 'this device stays signed in')
    assert.equal((await call('POST', '/api/auth/login', { email: 'sara@example.org', password: 'Sara#2026x' })).status, 401)
    assert.equal((await call('POST', '/api/auth/login', { email: 'sara@example.org', password: 'New#Pass2026' })).status, 200)
  })
  await ok('forgot password → admins notified → reset code → new password', async () => {
    const req = await call('POST', '/api/auth/reset-request', { email: 'sara@example.org' })
    assert.equal(req.status, 200)
    const unknown = await call('POST', '/api/auth/reset-request', { email: 'ghost@example.org' })
    assert.equal(unknown.status, 200, 'same answer for unknown emails')
    const list = await call('GET', '/api/accounts', undefined, admin)
    assert.ok(list.json.accounts.find((a: any) => a.id === userId).resetRequestedAt)
    const code = await call('POST', `/api/accounts/${userId}/reset-code`, {}, admin)
    assert.match(code.json.code, /^\d{6}$/)
    const bad = await call('POST', '/api/auth/reset', { email: 'sara@example.org', code: '000000', password: 'Reset#2026x' })
    assert.equal(bad.json.error, 'invalid')
    const r = await call('POST', '/api/auth/reset', { email: 'sara@example.org', code: code.json.code, password: 'Reset#2026x' })
    assert.equal(r.status, 200)
    assert.equal((await call('POST', '/api/sessions/ping', {}, userSession)).json.valid, false, 'reset signs out everywhere')
    const login = await call('POST', '/api/auth/login', { email: 'sara@example.org', password: 'Reset#2026x' })
    userSession = login.json.session.id
  })
  await ok('administrator sets a new password for a member', async () => {
    const r = await call('POST', `/api/accounts/${userId}/password`, { password: 'Admin#Set2026' }, admin)
    assert.equal(r.status, 200)
    assert.equal((await call('POST', '/api/auth/login', { email: 'sara@example.org', password: 'Admin#Set2026' })).status, 200)
    const forbidden = await call('POST', `/api/accounts/${adminId}/password`, { password: 'Hack#2026xx' }, userSession)
    assert.equal(forbidden.status, 403)
  })
  await ok('sessions: list, remote sign-out; suspension signs out', async () => {
    const login = await call('POST', '/api/auth/login', { email: 'sara@example.org', password: 'Admin#Set2026', device: 'Tablet' })
    const s = login.json.session.id
    const mine = await call('GET', '/api/sessions', undefined, s)
    assert.ok(mine.json.sessions.some((x: any) => x.current && x.device === 'Tablet'))
    const other = mine.json.sessions.find((x: any) => !x.current)
    if (other) {
      await call('DELETE', `/api/sessions/${other.id}`, undefined, s)
      assert.ok(!(await call('GET', '/api/sessions', undefined, s)).json.sessions.some((x: any) => x.id === other.id))
    }
    await call('PATCH', `/api/accounts/${userId}`, { status: 'suspended' }, admin)
    assert.equal((await call('POST', '/api/sessions/ping', {}, s)).json.valid, false)
    assert.equal((await call('POST', '/api/auth/login', { email: 'sara@example.org', password: 'Admin#Set2026' })).json.error, 'suspended')
    await call('PATCH', `/api/accounts/${userId}`, { status: 'active' }, admin)
  })
  await ok('server-side recovery (npm run admin) creates or restores an administrator', async () => {
    assert.throws(() => upsertAdministrator(root, { email: 'rescue@x.org', password: 'weak' }))
    const made = upsertAdministrator(root, { email: 'Rescue@X.org', password: 'Rescue#2026x', name: 'Rescue' })
    assert.equal(made.created, true)
    const login = await call('POST', '/api/auth/login', { email: 'rescue@x.org', password: 'Rescue#2026x' })
    assert.equal(login.json.account.roleId, 'admin')
    const again = upsertAdministrator(root, { email: 'rescue@x.org', password: 'Rescue#2027y' })
    assert.equal(again.created, false)
    assert.equal((await call('POST', '/api/sessions/ping', {}, login.json.session.id)).json.valid, false, 'old sessions signed out')
    assert.equal((await call('POST', '/api/auth/login', { email: 'rescue@x.org', password: 'Rescue#2027y' })).json.ok, true)
    assert.equal((await call('DELETE', `/api/accounts/${made.account.id}`, undefined, admin)).json.ok, true)
  })
  await ok('the last administrator cannot be demoted, suspended or removed', async () => {
    const r = await call('PATCH', `/api/accounts/${adminId}`, { roleId: 'viewer' }, admin)
    assert.equal(r.json.error, 'last-admin')
    const d = await call('DELETE', `/api/accounts/${adminId}`, undefined, admin)
    assert.equal(d.status, 409)
  })

  console.log('Field-level sync & conflicts')
  const push = (device: string, changes: unknown[]) => call('POST', '/api/sync', { device, actor: device, changes })
  let rev0 = 0
  await ok('create via changes', async () => {
    const r = await push('A', [{ id: 'c-1', base: 0, data: { id: 'c-1', name: 'Alpha', city: 'Erbil', phone: '1', updatedAt: '2026-12-01T00:00:00Z' }, changed: ['name', 'city', 'phone'] }])
    assert.equal(r.json.results[0].status, 'created')
    rev0 = r.json.rev
  })
  await ok('two devices editing different fields merge cleanly', async () => {
    const a = await push('A', [{ id: 'c-1', base: rev0, data: { id: 'c-1', name: 'Alpha Ltd' }, changed: ['name'] }])
    assert.equal(a.json.results[0].status, 'applied')
    const b = await push('B', [{ id: 'c-1', base: rev0, data: { id: 'c-1', city: 'Duhok' }, changed: ['city'] }])
    assert.equal(b.json.results[0].status, 'applied')
    assert.equal(b.json.results[0].record.name, 'Alpha Ltd')
    assert.equal(b.json.results[0].record.city, 'Duhok')
  })
  let conflictId = ''
  await ok('same field, different values → conflict, nothing overwritten', async () => {
    const a = await push('A', [{ id: 'c-1', base: rev0, data: { id: 'c-1', phone: '111' }, changed: ['phone'] }])
    assert.equal(a.json.results[0].status, 'applied')
    const b = await push('B', [{ id: 'c-1', base: rev0, data: { id: 'c-1', phone: '222' }, changed: ['phone'] }])
    assert.equal(b.json.results[0].status, 'conflict')
    assert.equal(b.json.results[0].record.phone, '111', 'server value kept')
    conflictId = b.json.results[0].conflicts[0].id
    const pull = await call('GET', '/api/sync?since=0')
    assert.ok(pull.json.conflicts.some((c: any) => c.id === conflictId && !c.resolved && c.localValue === '222' && c.serverValue === '111'))
  })
  await ok('a device never conflicts with its own earlier write', async () => {
    const a = await push('A', [{ id: 'c-1', base: rev0, data: { id: 'c-1', phone: '333' }, changed: ['phone'] }])
    assert.equal(a.json.results[0].status, 'applied')
  })
  await ok('choosing a value resolves it for every device', async () => {
    const r = await call('POST', `/api/conflicts/${conflictId}/resolve`, { keep: 'local', device: 'B', actor: 'B' })
    assert.equal(r.status, 200)
    const pull = await call('GET', '/api/sync?since=0')
    assert.equal(pull.json.companies.find((c: any) => c.id === 'c-1').data.phone, '222')
    assert.ok(pull.json.conflicts.find((c: any) => c.id === conflictId).resolved)
  })
  await ok('delete vs. edit: an edit made elsewhere blocks a stale delete', async () => {
    const pull = await call('GET', '/api/sync?since=0')
    const now = pull.json.rev
    await push('A', [{ id: 'c-1', base: now, data: { id: 'c-1', name: 'Alpha Group' }, changed: ['name'] }])
    const del = await push('B', [{ id: 'c-1', base: now, deleted: true }])
    assert.equal(del.json.results[0].status, 'conflict')
    const after = await call('GET', '/api/sync?since=0')
    assert.equal(after.json.companies.find((c: any) => c.id === 'c-1').deleted, false)
  })
  await ok('edit of a record deleted elsewhere → conflict with "restore my version"', async () => {
    await push('A', [{ id: 'c-2', base: 0, data: { id: 'c-2', name: 'Beta' }, changed: ['name'] }])
    const r1 = (await call('GET', '/api/sync?since=0')).json.rev
    await push('A', [{ id: 'c-2', base: r1, deleted: true }])
    const edit = await push('B', [{ id: 'c-2', base: r1, data: { id: 'c-2', name: 'Beta 2' }, changed: ['name'] }])
    assert.equal(edit.json.results[0].status, 'conflict')
    const cf = edit.json.results[0].conflicts[0]
    assert.equal(cf.field, '__deleted__')
    await call('POST', `/api/conflicts/${cf.id}/resolve`, { keep: 'local', device: 'B' })
    const after = await call('GET', '/api/sync?since=0')
    const c2 = after.json.companies.find((c: any) => c.id === 'c-2')
    assert.equal(c2.deleted, false)
    assert.equal(c2.data.name, 'Beta 2')
  })
  await ok('re-sending the same change is harmless (no duplicates)', async () => {
    const r = (await call('GET', '/api/sync?since=0')).json.rev
    const change = { id: 'c-3', base: r, data: { id: 'c-3', name: 'Gamma' }, changed: ['name'] }
    await push('A', [change])
    const again = await push('A', [change])
    assert.equal(again.json.results[0].status, 'unchanged')
    const all = (await call('GET', '/api/sync?since=0')).json.companies.filter((c: any) => c.id === 'c-3')
    assert.equal(all.length, 1)
  })

  console.log('Journal')
  await ok('append is idempotent by id; read state per member', async () => {
    const e = { id: 'au-test-1', kind: 'audit', at: new Date().toISOString(), actor: 'Admin', action: 'Test', target: 'x' }
    await call('POST', '/api/journal', { entries: [e] })
    await call('POST', '/api/journal', { entries: [e] })
    assert.equal((await call('GET', '/api/journal?since=0')).status, 401, 'the shared log is not readable without signing in')
    const j = await call('GET', '/api/journal?since=0', undefined, admin)
    assert.equal(j.json.entries.filter((x: any) => x.id === 'au-test-1').length, 1)
    await call('POST', '/api/journal/reads', { accountId: 'someone-else', ids: ['au-test-1'] }, admin)
    assert.deepEqual((await call('GET', `/api/journal/reads?accountId=${adminId}`, undefined, admin)).json.ids, ['au-test-1'])
  })

  console.log('Files')
  let fileUrl = ''
  await ok('upload is content-addressed and de-duplicated', async () => {
    const bytes = Buffer.from('hello geocorp photo')
    const put = async () => (await fetch(base + '/api/files', { method: 'PUT', headers: { 'x-file-type': 'image/png', 'x-geocorp-session': admin }, body: bytes })).json() as Promise<any>
    assert.equal((await fetch(base + '/api/files', { method: 'PUT', body: bytes })).status, 401, 'uploading needs a signed-in member')
    const a = await put()
    const b = await put()
    assert.equal(a.id, b.id)
    fileUrl = a.url
    const got = await fetch(base + a.url)
    assert.equal(got.headers.get('content-type'), 'image/png')
    assert.match(String(got.headers.get('cache-control')), /immutable/)
    assert.equal(await got.text(), 'hello geocorp photo')
  })

  console.log('Backups, health, verification')
  let backupId = ''
  await ok('manual backup on the server is verified', async () => {
    await push('A', [{ id: 'c-4', base: 0, data: { id: 'c-4', name: 'Delta', photos: [{ id: 'p1', src: fileUrl }] }, changed: ['name', 'photos'] }])
    const r = await call('POST', '/api/backups', { kind: 'Manual' }, admin)
    assert.equal(r.json.backup.verified, true)
    assert.ok(r.json.backup.records >= 3)
    backupId = r.json.backup.id
  })
  await ok('daily automatic backup runs once per day', async () => {
    const first = maybeAutoBackup(root, Date.now())
    assert.ok(first)
    assert.equal(maybeAutoBackup(root, Date.now() + 60_000), null)
    assert.ok(maybeAutoBackup(root, Date.now() + 25 * 3600_000))
  })
  await ok('retention keeps the configured number of automatic copies', async () => {
    assert.equal((await call('GET', '/api/backups')).status, 401, 'backups need a signed-in member')
    await call('PUT', '/api/backups/settings', { keep: 1 }, admin)
    const list = (await call('GET', '/api/backups', undefined, admin)).json.backups
    assert.equal(list.filter((b: any) => b.kind === 'Automatic').length, 1)
    await call('PUT', '/api/backups/settings', { keep: 14 }, admin)
  })
  await ok('restore: safety copy first, then every device converges', async () => {
    await push('A', [{ id: 'c-5', base: 0, data: { id: 'c-5', name: 'Added after backup' }, changed: ['name'] }])
    const r = await call('POST', `/api/backups/${backupId}/restore`, {}, admin)
    assert.equal(r.status, 200)
    assert.ok(r.json.safety)
    const pull = (await call('GET', '/api/sync?since=0')).json
    assert.equal(pull.companies.find((c: any) => c.id === 'c-5').deleted, true)
    assert.equal(pull.companies.find((c: any) => c.id === 'c-4').deleted, false)
  })
  await ok('a damaged archive is refused', async () => {
    const full = (await call('GET', `/api/backups/${backupId}`, undefined, admin)).json.backup
    full.payload.keys['geocorp.records.v1'] = '{"companies":[]}'
    const r = await call('PUT', '/api/backups/bk-tampered', full, admin)
    assert.equal(r.status, 409)
  })
  await ok('health and verification report real numbers', async () => {
    const h = (await call('GET', '/api/health')).json
    assert.equal(h.ok, true)
    assert.ok(h.records >= 3 && h.accounts === 2)
    const v = (await call('POST', '/api/verify', undefined, admin)).json
    assert.equal(v.database, 'ok')
    assert.equal(v.files.missing.length, 0)
    assert.ok(v.files.referenced >= 1)
  })

  server.close()
  fs.rmSync(root, { recursive: true, force: true })
  console.log(`\n${passed} passed${process.exitCode ? ' — FAILURES above' : ''}`)
  process.exit(process.exitCode ?? 0)
}

main().catch((e) => { console.error(e); process.exit(1) })
