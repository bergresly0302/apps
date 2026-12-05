/**
 * Server backups through the real client library (src/lib/backup.ts) against
 * the real server middlewares (accounts + backups + records):
 *   1. listing needs a signed-in member; an administrator sees the archives
 *   2. "Back up now" snapshots the SHARED server data (records of every device)
 *   3. download → import of the same file → no duplicate archive
 *   4. restore: safety copy first, then the server data is the archive's
 *   5. a non-administrator cannot restore, delete or change settings
 *   6. settings (daily on/off, keep N) are stored on the server
 *   7. server unreachable → a clear error, nothing half-done
 * Run: npx esbuild … (see package.json "test")
 */
import './test-node-env'
import http from 'node:http'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import type { AddressInfo } from 'node:net'
import { liveEventsMiddleware } from './live-events'
import { profileMiddleware } from './profile-store'
import { accountMiddleware } from './account-store'
import { backupMiddleware } from './backup-store'
import * as bk from '../src/lib/backup'

let failed = 0
let passed = 0
const ok = (label: string, cond: boolean, extra = '') => {
  if (cond) { passed++; console.log(`  OK ${label}`) } else { failed++; console.log(`  FAIL ${label} ${extra}`) }
}
const rejects = async (fn: () => Promise<unknown>): Promise<string | null> => {
  try { await fn(); return null } catch (e) { return (e as Error).message }
}

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'geocorp-bk-'))
type MW = (req: http.IncomingMessage, res: http.ServerResponse, next: () => void) => void
const chain: MW[] = [liveEventsMiddleware(), accountMiddleware(root), backupMiddleware(root, 'test'), profileMiddleware(root)]
const server = http.createServer((req, res) => {
  let i = 0
  const next = () => { const mw = chain[i++]; if (mw) mw(req, res, next); else { res.statusCode = 404; res.end() } }
  next()
})
const realFetch = globalThis.fetch
let base = ''
let serverUp = true
globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
  if (!serverUp) throw new TypeError('Failed to fetch')
  return realFetch(url.startsWith('/') ? base + url : url, init)
}) as typeof fetch
;(globalThis as { window?: unknown }).window ??= globalThis
;(globalThis as { Event?: unknown }).Event ??= class { constructor(public type: string) {} }
;(globalThis as { dispatchEvent?: unknown }).dispatchEvent ??= () => true

const raw = async (method: string, url: string, body?: unknown, session?: string) => {
  const res = await realFetch(base + url, { method, headers: { 'content-type': 'application/json', ...(session ? { 'x-geocorp-session': session } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) })
  return { status: res.status, json: (await res.json()) as Record<string, any> }
}
const signIn = (token: string, account: { id: string; email: string; name: string; roleId: string }) =>
  localStorage.setItem('geocorp.session.v1', JSON.stringify({ accountId: account.id, email: account.email, name: account.name, roleId: account.roleId, at: new Date().toISOString(), token }))
const records = (names: string[]) => names.map((n, i) => ({ id: `c-${i}`, name: n, updatedAt: new Date().toISOString() }))
const serverNames = async () => {
  const body = (await raw('GET', '/api/sync?since=0')).json as { companies: { data: { name: string } | null; deleted: boolean }[] }
  return body.companies.filter((c) => !c.deleted && c.data).map((c) => c.data!.name).sort().join()
}

async function main() {
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', () => r()))
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  localStorage.setItem('geocorp.server.accounts.v1', '1')

  /* An administrator and a field member. */
  const setup = await raw('POST', '/api/accounts/setup', { name: 'Admin', email: 'admin@x.org', password: 'Admin#2026x' })
  const admin = setup.json
  const adminToken = String(admin.token ?? admin.session?.id ?? '')
  const created = await raw('POST', '/api/accounts', { name: 'Field', email: 'field@x.org', password: 'Field#2026x', roleId: 'field', status: 'active' }, adminToken)
  const fieldLogin = await raw('POST', '/api/auth/login', { email: 'field@x.org', password: 'Field#2026x' })
  const fieldToken = String(fieldLogin.json.token ?? fieldLogin.json.session?.id ?? '')
  ok('test accounts ready', Boolean(adminToken && fieldToken && created.status === 200), JSON.stringify({ setup: setup.status, created: created.json.error, login: fieldLogin.json.error }))

  /* Shared data from two devices. */
  await raw('POST', '/api/sync', { device: 'A', actor: 'A', changes: records(['Acme', 'Globex']).map((c) => ({ id: c.id, base: 0, data: c, changed: Object.keys(c), deleted: false })) })

  console.log('1. sign-in required')
  ok('not signed in → refused with a clear message', /sign in/i.test((await rejects(() => bk.listBackups())) ?? ''))
  signIn(adminToken, admin.account)
  ok('administrator lists the server archives', Array.isArray(await bk.listBackups()))
  ok('backups are on the server', bk.backupsOnServer())

  console.log('2. back up now')
  const first = await bk.createBackup('Manual')
  ok('archive created on the server and verified', first.where === 'server' && first.verified && first.records === 2, JSON.stringify(first))
  ok('it records who took it', first.createdBy === 'Admin')
  ok('listed for every device', (await bk.listBackups()).some((b) => b.id === first.id))

  console.log('3. download → import, no duplicate')
  const blob = await bk.backupFileBlob(first)
  const text = await blob.text()
  ok('download holds the data', text.includes('Globex'))
  const file = { name: 'copy.gcb.json', text: async () => text } as unknown as File
  const imported = await bk.importBackupFile(file)
  ok('importing the same archive returns the existing one', imported.id === first.id || imported.checksum === first.checksum)
  ok('…and adds no duplicate', (await bk.listBackups()).filter((b) => b.checksum === first.checksum).length === 1)
  const damaged = { name: 'bad.gcb.json', text: async () => text.replace('Globex', 'Globax') } as unknown as File
  ok('a damaged file is refused', /damaged|checksum/i.test((await rejects(() => bk.importBackupFile(damaged))) ?? ''))

  console.log('4. restore')
  await raw('POST', '/api/sync', { device: 'B', actor: 'B', changes: [{ id: 'c-9', base: 0, data: { id: 'c-9', name: 'Initech' }, changed: ['id', 'name'], deleted: false }] })
  ok('server now has 3 records', (await serverNames()) === 'Acme,Globex,Initech')
  const r = await bk.restoreBackup(first.id)
  ok('a safety copy is taken first', Boolean(r.safety?.name))
  ok('the server data is the archive again (for every device)', (await serverNames()) === 'Acme,Globex', await serverNames())
  const safety = (await bk.listBackups()).find((b) => b.kind === 'Safety')
  ok('the safety copy holds the pre-restore state', safety?.records === 3)

  console.log('5. permissions')
  signIn(fieldToken, fieldLogin.json.account)
  ok('a field member can list', (await bk.listBackups()).length >= 2)
  ok('…cannot restore', /administrator/i.test((await rejects(() => bk.restoreBackup(first.id))) ?? ''))
  ok('…cannot delete', /administrator/i.test((await rejects(() => bk.deleteBackup(first.id))) ?? ''))
  ok('…cannot change settings', /administrator/i.test((await rejects(() => bk.setBackupSettings({ auto: false }))) ?? ''))

  console.log('6. settings')
  signIn(adminToken, admin.account)
  const s = await bk.setBackupSettings({ auto: false, keep: 7 })
  ok('stored on the server', s.auto === false && s.keep === 7)
  await bk.listBackups()
  ok('read back by any device', bk.getBackupSettings().keep === 7 && bk.getBackupSettings().auto === false)
  await bk.deleteBackup(safety!.id)
  ok('administrator deletes an archive', !(await bk.listBackups()).some((b) => b.id === safety!.id))

  console.log('7. server unreachable')
  serverUp = false
  ok('a clear error, nothing half-done', /not reachable/i.test((await rejects(() => bk.createBackup('Manual'))) ?? ''))
  serverUp = true

  server.close()
  fs.rmSync(root, { recursive: true, force: true })
  console.log(failed ? `${failed} FAILED, ${passed} passed` : `ALL PASS (${passed} checks)`)
  process.exit(failed ? 1 : 0)
}
main().catch((e) => { console.error(e); process.exit(1) })
