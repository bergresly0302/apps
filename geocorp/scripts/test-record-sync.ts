/**
 * Field-level sync, through the real client engine (src/lib/recordSync.ts +
 * serverSync.pullChanges) against the real server (/api/sync).
 *
 * Device A = this process' client code; device B = raw HTTP, as another
 * browser would send it. Checks:
 *   1. a new record and its edits reach the server; the queue empties
 *   2. edits of DIFFERENT fields on two devices merge (nothing lost)
 *   3. the SAME field changed differently → a conflict, both values kept
 *   4. resolving the conflict on one device clears it everywhere
 *   5. server unreachable → edits stay queued (persisted) and go out later
 *   6. an edit made while a send is in flight is not lost
 *   7. delete on one device vs. edit on another → no silent loss
 *   8. unsent local fields survive a pull of other devices' changes
 *   9. retrying the same send never duplicates anything
 * Run: npx esbuild … (see package.json "test") or npx tsx scripts/test-record-sync.ts
 */
import './test-node-env'
import http from 'node:http'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import type { AddressInfo } from 'node:net'
import { liveEventsMiddleware } from './live-events'
import { profileMiddleware } from './profile-store'
import {
  trackChanges, pushQueued, mergePulled, pendingCount, dirtyEntry, applyServerConflicts,
  getConflicts, resolveConflictOnServer, queueWhole, conflictedIds,
} from '../src/lib/recordSync'
import { pullChanges } from '../src/lib/serverSync'
import type { Company } from '../src/lib/types'

let failed = 0
let passed = 0
const ok = (label: string, cond: boolean, extra = '') => {
  if (cond) { passed++; console.log(`  OK ${label}`) } else { failed++; console.log(`  FAIL ${label} ${extra}`) }
}

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'geocorp-rsync-'))
type MW = (req: http.IncomingMessage, res: http.ServerResponse, next: () => void) => void
const chain: MW[] = [liveEventsMiddleware(), profileMiddleware(root)]
const server = http.createServer((req, res) => {
  let i = 0
  const next = () => { const mw = chain[i++]; if (mw) mw(req, res, next); else { res.statusCode = 404; res.end() } }
  next()
})
const realFetch = globalThis.fetch
let base = ''
let serverUp = true
let gate: Promise<void> | null = null
let syncPostCount = 0
let failOnSyncPost: number | null = null
globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
  if (!serverUp) throw new TypeError('Failed to fetch')
  if (gate) await gate
  if (url === '/api/sync' && init?.method === 'POST') {
    syncPostCount++
    if (syncPostCount === failOnSyncPost) return new Response(JSON.stringify({ ok: false, error: 'simulated batch interruption' }), { status: 503 })
  }
  return realFetch(url.startsWith('/') ? base + url : url, init)
}) as typeof fetch

/* Device B: raw protocol. */
const deviceB = async (changes: unknown[]) => {
  const res = await realFetch(base + '/api/sync', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ device: 'dev-B', actor: 'Bob', changes }),
  })
  return (await res.json()) as { ok: boolean; rev: number; results: { id: string; status: string; record: Record<string, unknown> | null; conflicts: unknown[] }[] }
}
const serverRecord = async (id: string) => {
  const res = await realFetch(base + '/api/sync?since=0')
  const body = (await res.json()) as { companies: { id: string; data: Record<string, unknown>; deleted: boolean }[] }
  return body.companies.find((c) => c.id === id) ?? null
}

const make = (id: string, extra: Partial<Company> = {}): Company => ({
  id, name: 'Nile Trading', city: 'Cairo', phone: '100', email: 'a@nile.example', updatedAt: new Date().toISOString(),
  syncState: 'pending', recordVersion: 1, ...extra,
} as unknown as Company)

/* The app's working list on device A, edited the way the store does it. */
let list: Company[] = []
const edit = (fn: (l: Company[]) => Company[]) => {
  const next = fn(list)
  trackChanges(list, next)
  list = next
}
const pull = async () => {
  const pulled = await pullChanges()
  if (!pulled) return false
  applyServerConflicts(pulled.conflicts)
  list = mergePulled(list, pulled.records).merged
  return true
}
const push = async () => {
  const out = await pushQueued(list, 'Alice')
  if (out.ok) list = mergePulled(list, out.results.map((r) => ({ data: r.record ?? ({ id: r.id } as Company), deleted: r.deleted, writeRev: r.writeRev }))).merged
  return out
}

async function main() {
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', () => r()))
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`

  console.log('1. create + edit')
  edit((l) => [...l, make('c-1')])
  ok('a new record is queued', pendingCount() === 1 && Boolean(dirtyEntry('c-1')?.created))
  let out = await push()
  ok('it reaches the server', out.ok && (await serverRecord('c-1'))?.data.name === 'Nile Trading')
  ok('the queue is empty afterwards', pendingCount() === 0)
  await pull()

  console.log('2. different fields on two devices merge')
  const b1 = await deviceB([{ id: 'c-1', base: 1, data: { ...(await serverRecord('c-1'))!.data, phone: '200' }, changed: ['phone'] }])
  ok('device B changes the phone', b1.ok && b1.results[0].status !== 'conflict')
  edit((l) => l.map((c) => (c.id === 'c-1' ? { ...c, city: 'Alexandria' } : c)))
  ok('only the edited field is queued', JSON.stringify(Object.keys(dirtyEntry('c-1')?.fields ?? {})) === '["city"]')
  out = await push()
  const merged = await serverRecord('c-1')
  ok('server keeps BOTH edits', merged?.data.city === 'Alexandria' && merged?.data.phone === '200', JSON.stringify(merged?.data))
  await pull()
  const local = list.find((c) => c.id === 'c-1')!
  ok('device A shows both edits too', local.city === 'Alexandria' && local.phone === '200')

  console.log('3. same field, different values → conflict')
  await deviceB([{ id: 'c-1', base: (await (await realFetch(base + '/api/sync?since=0')).json()).rev, data: { ...(await serverRecord('c-1'))!.data, email: 'bob@nile.example' }, changed: ['email'] }])
  edit((l) => l.map((c) => (c.id === 'c-1' ? { ...c, email: 'alice@nile.example' } : c)))
  out = await push()
  const conflicts = getConflicts()
  ok('a conflict is reported', out.ok && conflicts.length === 1 && conflicts[0].field === 'email', JSON.stringify(conflicts))
  ok('both values are kept for the chooser', conflicts[0]?.localValue === 'alice@nile.example' && conflicts[0]?.serverValue === 'bob@nile.example')
  ok('the record is marked as conflicting', conflictedIds().has('c-1'))

  console.log('4. resolve')
  const resolved = await resolveConflictOnServer(conflicts[0].id, 'local', 'Alice')
  await pull()
  ok('choosing a value resolves it', resolved.ok && getConflicts().length === 0)
  ok('the chosen value is on the server', (await serverRecord('c-1'))?.data.email === 'alice@nile.example')

  console.log('5. offline queue')
  serverUp = false
  edit((l) => l.map((c) => (c.id === 'c-1' ? { ...c, name: 'Nile Trading Co.' } : c)))
  out = await push()
  ok('send fails while offline, nothing is lost', !out.ok && pendingCount() === 1)
  ok('the volatile queue view uses the database-safe tuple format', (() => {
    const saved = JSON.parse(localStorage.getItem('geocorp.sync.dirty.v2') ?? '{}') as { version?: number; entries?: { id: string; fields: [string, number][] }[] }
    return saved.version === 1 && saved.entries?.some((entry) => entry.id === 'c-1' && Array.isArray(entry.fields)) === true
  })())
  serverUp = true
  out = await push()
  ok('it is sent when the connection returns', out.ok && pendingCount() === 0 && (await serverRecord('c-1'))?.data.name === 'Nile Trading Co.')

  console.log('6. edit during an in-flight send')
  let release!: () => void
  gate = new Promise<void>((r) => { release = r })
  edit((l) => l.map((c) => (c.id === 'c-1' ? { ...c, city: 'Giza' } : c)))
  const inflight = push()
  edit((l) => l.map((c) => (c.id === 'c-1' ? { ...c, city: 'Luxor' } : c)))
  release(); gate = null
  await inflight
  ok('the newer edit stays queued', pendingCount() === 1 && Boolean(dirtyEntry('c-1')?.fields.city))
  await push()
  ok('…and lands next', (await serverRecord('c-1'))?.data.city === 'Luxor')

  console.log('7. delete vs edit')
  await pull()
  edit((l) => [...l, make('c-2', { name: 'Delta Foods' })])
  await push(); await pull()
  const r2 = await serverRecord('c-2')
  await deviceB([{ id: 'c-2', base: 0, deleted: true }])
  edit((l) => l.map((c) => (c.id === 'c-2' ? { ...c, phone: '999' } : c)))
  out = await push()
  const after = await serverRecord('c-2')
  ok('an edit made without seeing the deletion is not silently lost', Boolean(r2) && (after?.deleted === false || getConflicts().some((c) => c.companyId === 'c-2')), JSON.stringify(after))

  console.log('8. unsent fields survive a pull')
  serverUp = false
  edit((l) => l.map((c) => (c.id === 'c-1' ? { ...c, phone: '555' } : c)))
  serverUp = true
  await deviceB([{ id: 'c-1', base: 9999, data: { ...(await serverRecord('c-1'))!.data, name: 'Renamed by Bob' }, changed: ['name'] }])
  await pull()
  const c1 = list.find((c) => c.id === 'c-1')!
  ok('pulled change applied', c1.name === 'Renamed by Bob')
  ok('local unsent edit kept', c1.phone === '555' && pendingCount() >= 1)
  await push()

  console.log('9. retries never duplicate')
  edit((l) => [...l, make('c-3', { name: 'Sinai Ltd' })])
  const body = { device: 'dev-A', actor: 'Alice', changes: [{ id: 'c-3', base: 0, data: { ...make('c-3', { name: 'Sinai Ltd' }) }, changed: ['name', 'city'] }] }
  for (let i = 0; i < 3; i++) await realFetch(base + '/api/sync', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
  await push()
  const all = (await (await realFetch(base + '/api/sync?since=0')).json()) as { companies: { id: string }[] }
  ok('the same record sent 4 times exists once', all.companies.filter((c) => c.id === 'c-3').length === 1)

  console.log('10. first sync of a device with records the server never saw')
  const fresh = make('c-local', { name: 'Only On This Device' })
  list = [...list, fresh]
  ok('whole records are queued', queueWhole([fresh]) === 1)
  await push()
  ok('they reach the server', (await serverRecord('c-local'))?.data.name === 'Only On This Device')

  console.log('11. large dirty queues use bounded, retryable requests')
  const bulk = Array.from({ length: 105 }, (_, index) => make(`bulk-${index}`, { name: `Bulk Company ${index}` }))
  list = [...list, ...bulk]
  queueWhole(bulk)
  failOnSyncPost = syncPostCount + 2
  out = await push()
  ok('the first batch is database-confirmed before the simulated second-batch failure', !out.ok && out.sent === 100 && out.results?.length === 100 && pendingCount() === 5)
  ok('confirmed first-batch data remains on the server', (await serverRecord('bulk-0'))?.data.name === 'Bulk Company 0' && (await serverRecord('bulk-99'))?.data.name === 'Bulk Company 99')
  ok('unconfirmed records remain queued safely for retry', !(await serverRecord('bulk-100')) && Boolean(dirtyEntry('bulk-100')))
  failOnSyncPost = null
  out = await push()
  ok('retry sends only the unconfirmed records and empties the queue', out.ok && out.sent === 5 && pendingCount() === 0)
  ok('last bulk record is persisted', (await serverRecord('bulk-104'))?.data.name === 'Bulk Company 104')

  await new Promise<void>((r) => server.close(() => r()))
  fs.rmSync(root, { recursive: true, force: true })
  if (failed) { console.log(`\nFAIL record sync: ${failed} failed, ${passed} passed`); process.exitCode = 1 } else console.log(`\nPASS record sync: ${passed} checks`)
  process.exit()
}

main().catch((e) => { console.error(e); process.exit(1) })
