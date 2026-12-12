import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { Readable } from 'node:stream'
import { accountMiddleware } from './account-store'
import { apiSecurityMiddleware } from './api-security'
import { clientStateMiddleware } from './client-state-store'
import { profileMiddleware, readProfile } from './profile-store'
import { appendJournal, journalMiddleware } from './journal-store'

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'geocorp-api-security-'))
const chain = [accountMiddleware(root), apiSecurityMiddleware(root), clientStateMiddleware(root), profileMiddleware(root), journalMiddleware(root)]
type Result = { status: number; body: Record<string, unknown>; headers: Record<string, string> }
const call = (method: string, url: string, body = '', cookie = '', origin = 'https://geocorp.test') => new Promise<Result>((resolve) => {
  const req = Readable.from(body ? [Buffer.from(body)] : []) as any
  req.url = url
  req.method = method
  req.headers = { host: 'geocorp.test', ...(cookie ? { cookie } : {}), ...(origin ? { origin } : {}) }
  req.socket = { encrypted: true }
  const res = new EventEmitter() as any
  const headers: Record<string, string> = {}
  res.statusCode = 200
  res.setHeader = (key: string, value: string | number) => { headers[key.toLowerCase()] = String(value) }
  res.write = () => true
  res.end = (chunk?: string) => resolve({ status: res.statusCode, body: JSON.parse(String(chunk ?? '{}')), headers })
  const run = (i: number): void => i < chain.length ? chain[i](req, res, () => run(i + 1)) : res.end('{}')
  run(0)
})

async function main() {
  try {
    const anonymous = await call('GET', '/api/sync?since=0', '', '', '')
    assert.equal(anonymous.status, 401, 'shared sync data must not be readable anonymously')
    const anonymousState = await call('GET', '/api/device-state', '', '', '')
    assert.equal(anonymousState.status, 401, 'device state must not be readable anonymously')

    const setup = await call('POST', '/api/accounts/setup', JSON.stringify({ name: 'Admin', email: 'admin@example.test', password: 'GeoCorp!2026' }))
    assert.equal(setup.status, 200)
    const cookieHeader = setup.headers['set-cookie']
    assert.match(cookieHeader, /^geocorp_session=[a-f0-9]{48};/)
    assert.match(cookieHeader, /HttpOnly/)
    assert.match(cookieHeader, /SameSite=Strict/)
    const cookie = cookieHeader.split(';')[0]

    const stateWrite = await call('PUT', '/api/device-state', JSON.stringify({ changes: { 'geocorp.devicePrefs.v1': '{\"autoSync\":true}', 'geocorp.draft.company.1': '{\"name\":\"Acme\"}' } }), cookie)
    assert.equal(stateWrite.status, 200, 'authenticated device state is saved')
    const stateRead = await call('GET', '/api/device-state', '', cookie, '')
    assert.deepEqual(stateRead.body.state, { 'geocorp.devicePrefs.v1': '{\"autoSync\":true}', 'geocorp.draft.company.1': '{\"name\":\"Acme\"}' })
    const reopenedDb = new DatabaseSync(path.join(root, 'data', 'geocorp.sqlite'))
    const persisted = reopenedDb.prepare('SELECT value FROM client_state WHERE account_id = ? AND key = ?').get((setup.body.account as { id: string }).id, 'geocorp.devicePrefs.v1') as { value?: string } | undefined
    reopenedDb.close()
    assert.equal(persisted?.value, '{\"autoSync\":true}', 'device state is committed in the project SQLite database, not browser storage')
    const secretState = await call('PUT', '/api/device-state', JSON.stringify({ changes: { 'geocorp.session.v1': '{\"token\":\"secret\"}' } }), cookie)
    assert.equal(secretState.status, 400, 'browser auth tokens are not copied into the database state table')

    const pull = await call('GET', '/api/sync?since=0', '', cookie, '')
    assert.equal(pull.status, 200, 'session cookie authorizes a shared-data read')
    const push = await call('POST', '/api/sync', JSON.stringify({ device: 'test-device', actor: 'Admin', changes: [{ id: 'company-1', base: 0, data: { id: 'company-1', name: 'Acme' }, changed: ['name'] }] }), cookie)
    assert.equal(push.status, 200, 'same-origin authenticated writes are accepted')

    const csrf = await call('POST', '/api/sync', '{}', cookie, 'https://evil.example')
    assert.equal(csrf.status, 403, 'cross-origin mutations are rejected even with a cookie')

    const created = await call('POST', '/api/accounts', JSON.stringify({ name: 'Viewer', email: 'viewer@example.test', password: 'ViewerPass1', roleId: 'viewer' }), cookie)
    assert.equal(created.status, 200, 'administrator can provision a viewer account')
    const viewerLogin = await call('POST', '/api/auth/login', JSON.stringify({ email: 'viewer@example.test', password: 'ViewerPass1' }))
    assert.equal(viewerLogin.status, 200)
    const viewerCookie = viewerLogin.headers['set-cookie'].split(';')[0]
    appendJournal(root, [
      { id: 'audit-private', kind: 'audit', at: new Date().toISOString(), actor: 'Admin', action: 'Sensitive action', target: 'record' },
      { id: 'notification-public', kind: 'notification', at: new Date().toISOString(), title: 'Team update' },
      { id: 'notification-admin', kind: 'notification', audience: 'admin', at: new Date().toISOString(), title: 'Admin alert' },
    ])
    const viewerJournal = await call('GET', '/api/journal?since=0', '', viewerCookie, '')
    const viewerEntries = viewerJournal.body.entries as any[]
    assert.equal(viewerEntries.some((entry) => entry.kind === 'audit'), false, 'members without audit permission cannot read audit entries')
    assert.equal(viewerEntries.some((entry) => entry.id === 'notification-admin'), false, 'admin-only alerts stay private')
    assert.equal(viewerEntries.some((entry) => entry.id === 'notification-public'), true, 'team notifications remain available')
    const forgedAudit = await call('POST', '/api/journal', JSON.stringify({ entries: [{ id: 'audit-spoof', kind: 'audit', actor: 'Admin', action: 'Forged event', at: new Date().toISOString() }] }), viewerCookie)
    assert.equal(forgedAudit.status, 200)
    const adminJournal = await call('GET', '/api/journal?since=0', '', cookie, '')
    const adminEntries = adminJournal.body.entries as any[]
    assert.equal(adminEntries.some((entry) => entry.kind === 'audit'), true, 'audit permission grants access to audit events')
    assert.equal(adminEntries.find((entry) => entry.id === 'audit-spoof')?.actor, 'Viewer', 'a member cannot impersonate another audit actor')
    const viewerAccounts = await call('GET', '/api/accounts', '', viewerCookie, '')
    assert.equal((viewerAccounts.body.accounts as any[]).length, 1, 'members cannot enumerate other accounts')
    assert.equal((viewerAccounts.body.accounts as any[])[0].email, 'viewer@example.test')
    const viewerPull = await call('GET', '/api/sync?since=0', '', viewerCookie, '')
    assert.equal(viewerPull.status, 200, 'viewer can read shared records')
    const viewerPush = await call('POST', '/api/sync', JSON.stringify({ device: 'viewer-device', actor: 'Viewer', changes: [{ id: 'forbidden', base: 0, data: { id: 'forbidden', name: 'Nope' }, changed: ['name'] }] }), viewerCookie)
    assert.equal(viewerPush.status, 403, 'viewer cannot bypass the UI and write company records')

    const formManagerCreated = await call('POST', '/api/accounts', JSON.stringify({ name: 'Form Manager', email: 'forms@example.test', password: 'FormsPass1', roleId: 'form-manager' }), cookie)
    assert.equal(formManagerCreated.status, 200)
    const formManagerLogin = await call('POST', '/api/auth/login', JSON.stringify({ email: 'forms@example.test', password: 'FormsPass1' }))
    const formManagerCookie = formManagerLogin.headers['set-cookie'].split(';')[0]
    const metadataWrite = await call('POST', '/api/profile', JSON.stringify({ data: {
      'geocorp.fields.v1': [{ id: 'field-1', key: 'region_code', target: 'custom' }],
      'geocorp.roles.v1': [{ id: 'viewer', permissions: ['companies.view', 'companies.edit'] }],
      'geocorp.records.v1': { companies: [{ id: 'not-allowed', name: 'Nope' }], form: { id: 'form-company' } },
    } }), formManagerCookie)
    assert.equal(metadataWrite.status, 200)
    const profileAfter = readProfile(root)
    assert.equal(profileAfter.exists && Array.isArray(profileAfter.data['geocorp.fields.v1']), true, 'form manager can edit field metadata')
    assert.equal(profileAfter.exists && profileAfter.data['geocorp.roles.v1'], undefined, 'form manager cannot alter shared permissions')
    assert.equal(profileAfter.exists && (profileAfter.data['geocorp.records.v1'] as any).companies.some((company: any) => company.id === 'not-allowed'), false, 'form manager cannot push company rows through the profile envelope')
    const formManagerPush = await call('POST', '/api/sync', JSON.stringify({ changes: [{ id: 'not-allowed', base: 0, data: { id: 'not-allowed', name: 'Nope' }, changed: ['name'] }] }), formManagerCookie)
    assert.equal(formManagerPush.status, 403, 'form manager cannot use the record-delta API to bypass the UI')

    await call('POST', '/api/profile', JSON.stringify({ data: { 'geocorp.roles.v1': [{ id: 'create-only', permissions: ['companies.view', 'companies.create'] }] } }), cookie)
    const createOnlyAdded = await call('POST', '/api/accounts', JSON.stringify({ name: 'Creator', email: 'creator@example.test', password: 'CreatorPass1', roleId: 'create-only' }), cookie)
    assert.equal(createOnlyAdded.status, 200)
    const creatorLogin = await call('POST', '/api/auth/login', JSON.stringify({ email: 'creator@example.test', password: 'CreatorPass1' }))
    const creatorCookie = creatorLogin.headers['set-cookie'].split(';')[0]
    const createAllowed = await call('POST', '/api/sync', JSON.stringify({ changes: [{ id: 'created-by-limited-role', base: 0, data: { id: 'created-by-limited-role', name: 'Allowed' }, changed: ['name'] }] }), creatorCookie)
    assert.equal(createAllowed.status, 200, 'create-only role can create a company')
    const editDenied = await call('POST', '/api/sync', JSON.stringify({ changes: [{ id: 'company-1', base: 0, data: { id: 'company-1', name: 'Tampered' }, changed: ['name'] }] }), creatorCookie)
    assert.equal(editDenied.status, 403, 'create permission does not imply edit permission')

    const logout = await call('POST', '/api/auth/logout', '{}', cookie)
    assert.equal(logout.status, 200)
    assert.match(logout.headers['set-cookie'], /Max-Age=0/)
    const revoked = await call('GET', '/api/sync?since=0', '', cookie, '')
    assert.equal(revoked.status, 401, 'revoked sessions immediately lose access')

    console.log('PASS API security: anonymous isolation, HttpOnly session cookie, same-origin writes, CSRF rejection, and logout revocation')
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
}
main().catch((error) => { console.error(error); process.exitCode = 1 })
