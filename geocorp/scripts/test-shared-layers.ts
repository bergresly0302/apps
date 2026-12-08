/**
 * Shared layers + boot reconciliation, end to end against the real server
 * middleware (scripts/shared-store.ts) on a throw-away data folder.
 *
 * Two simulated devices (A, B), each with its own "browser copy":
 *   1. A adds an overlay while the server is DOWN → kept locally, unshared
 *   2. server back → A's overlay is uploaded; B receives it
 *   3. A changes the colour → B adopts it
 *   4. B deletes it → A drops it on its next pass
 *   5. A deletes one while OFFLINE → queued, sent later, never comes back
 *   6. a live event is broadcast for every change
 *   7. /api/instance: stable id, new id when data/ is replaced
 *   8. boot decision: same server → browser cache; unknown / other data
 *      folder → cache dropped and the server wins; no server → offline
 *
 *   run: tsx scripts/test-shared-layers.ts
 */
import http from 'node:http'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import type { AddressInfo } from 'node:net'

let failures = 0
const check = (label: string, ok: boolean, detail = '') => {
  if (ok) console.log(`PASS ${label}`)
  else { failures++; console.log(`FAIL ${label}${detail ? ` — ${detail}` : ''}`) }
}

/* minimal browser globals */
const mem = new Map<string, string>()
;(globalThis as Record<string, unknown>).localStorage = {
  getItem: (k: string) => (mem.has(k) ? mem.get(k)! : null),
  setItem: (k: string, v: string) => { mem.set(k, String(v)) },
  removeItem: (k: string) => { mem.delete(k) },
  clear: () => mem.clear(),
  key: (i: number) => [...mem.keys()][i] ?? null,
  get length() { return mem.size },
}

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'geocorp-shared-'))
const { sharedStoreMiddleware, instanceMiddleware, readInstance } = await import('./shared-store')
const { liveEventsMiddleware } = await import('./live-events')
const shared = sharedStoreMiddleware(root)
const inst = instanceMiddleware(root)
const live = liveEventsMiddleware()
const server = http.createServer((req, res) => live(req, res, () => shared(req, res, () => inst(req, res, () => { res.statusCode = 404; res.end() }))))
await new Promise<void>((r) => server.listen(0, '127.0.0.1', () => r()))
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`

let serverUp = true
const realFetch = globalThis.fetch
globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  if (!serverUp) throw new TypeError('Failed to fetch (server down)')
  const url = typeof input === 'string' ? new URL(input, base) : input
  return realFetch(url as URL, init)
}) as typeof fetch

/* live events */
const events: string[] = []
const sse = await realFetch(`${base}/api/events`)
const reader = sse.body!.getReader()
void (async () => {
  const dec = new TextDecoder()
  for (;;) {
    const { value, done } = await reader.read().catch(() => ({ value: undefined, done: true }))
    if (done) break
    for (const line of dec.decode(value).split('\n')) if (line.startsWith('data: ')) events.push(line.slice(6))
  }
})()

const { reconcile, uploadRecord, deleteRecord, patchRecord } = await import('../src/lib/sharedLayers')
type Rec = { id: string; name: string; createdAt: string; color: string; text: string; size: number; shared?: boolean; updatedAt?: string }
const device = () => {
  const store = new Map<string, Rec>()
  return {
    store,
    copy: {
      all: async () => [...store.values()],
      put: async (r: Rec) => { store.set(r.id, r) },
      remove: async (id: string) => { store.delete(id) },
    },
  }
}
const A = device()
const B = device()
const rec = (id: string): Rec => {
  const text = JSON.stringify({ type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'Point', coordinates: [35, 31] }, properties: { id } }] })
  return { id, name: `Layer ${id}`, createdAt: new Date().toISOString(), color: '#f97316', text, size: text.length }
}

/* 1. offline add */
serverUp = false
const r1 = rec('vov-a1')
try { await uploadRecord('overlays', r1); r1.shared = true } catch { /* expected */ }
await A.copy.put(r1)
let listA = await reconcile('overlays', A.copy)
check('1. offline: layer kept in the browser copy', listA.length === 1 && !listA[0].shared)

/* 2. back online: A uploads, B receives */
serverUp = true
listA = await reconcile('overlays', A.copy)
check('2a. online again: A uploads the offline layer', listA[0]?.shared === true && fs.existsSync(path.join(root, 'data/shared/overlays/vov-a1.data.json')))
let listB = await reconcile('overlays', B.copy)
check('2b. device B sees the layer (with its geometry)', listB.length === 1 && listB[0].id === 'vov-a1' && listB[0].text === r1.text)

/* 3. colour change propagates */
await patchRecord('overlays', 'vov-a1', { color: '#123456' })
listB = await reconcile('overlays', B.copy)
check('3. colour change reaches device B', listB[0]?.color === '#123456')

/* 4. B deletes → A drops it */
await B.copy.remove('vov-a1')
await deleteRecord('overlays', 'vov-a1')
listA = await reconcile('overlays', A.copy)
check('4. deleted on B → gone on A after its next pass', listA.length === 0 && A.store.size === 0)

/* 5. offline deletion is queued and never resurrects */
const r2 = rec('vov-a2')
await uploadRecord('overlays', r2)
await A.copy.put({ ...r2, shared: true })
await reconcile('overlays', B.copy)
serverUp = false
await A.copy.remove('vov-a2')
await deleteRecord('overlays', 'vov-a2')
check('5a. offline deletion queued', (localStorage.getItem('geocorp.shared.pendingDeletes.v1') ?? '').includes('vov-a2'))
serverUp = true
listA = await reconcile('overlays', A.copy)
check('5b. queued deletion sent — not re-downloaded', listA.length === 0 && !fs.existsSync(path.join(root, 'data/shared/overlays/vov-a2.data.json')))
listB = await reconcile('overlays', B.copy)
check('5c. device B drops it too', listB.length === 0)
check('5d. queue emptied', !(localStorage.getItem('geocorp.shared.pendingDeletes.v1') ?? '').includes('vov-a2'))

/* 6. live events */
await new Promise((r) => setTimeout(r, 100))
const sharedEvents = events.filter((e) => e.includes('"shared"'))
check('6. a live event per change', sharedEvents.length >= 5, `got ${sharedEvents.length}`)

/* 7. instance id */
const i1 = readInstance(root)
const i2 = readInstance(root)
fs.rmSync(path.join(root, 'data', 'instance.json'))
const i3 = readInstance(root)
check('7. instance id stable, new when data/ is replaced', i1.id === i2.id && i3.id !== i1.id)

/* 8. boot decision */
const { reconcileBrowserWithServer, INSTANCE_KEY } = await import('../src/lib/browserReset')
const cur = (await (await realFetch(`${base}/api/instance`)).json()) as { id: string }
mem.clear()
localStorage.setItem('geocorp.records.v1', '{"companies":[{"id":"old"}]}')
localStorage.setItem('geocorp.lang.v1', 'ar')
let mode = await reconcileBrowserWithServer()
check('8a. never seen this server → server wins, old cache dropped', mode === 'server' && localStorage.getItem('geocorp.records.v1') === null && localStorage.getItem(INSTANCE_KEY) === cur.id)
check('8b. language preference kept', localStorage.getItem('geocorp.lang.v1') === 'ar')
localStorage.setItem('geocorp.records.v1', '{"companies":[{"id":"fresh"}]}')
mode = await reconcileBrowserWithServer()
check('8c. same server → browser cache used (offline edits safe)', mode === 'browser' && localStorage.getItem('geocorp.records.v1')!.includes('fresh'))
localStorage.setItem(INSTANCE_KEY, 'some-other-folder')
mode = await reconcileBrowserWithServer()
check('8d. other data folder → cache dropped', mode === 'server' && localStorage.getItem('geocorp.records.v1') === null)
serverUp = false
mode = await reconcileBrowserWithServer()
check('8e. no server → offline, nothing dropped', mode === 'offline')
serverUp = true

await reader.cancel().catch(() => {})
server.closeAllConnections?.()
server.close()
fs.rmSync(root, { recursive: true, force: true })
if (failures) { console.log(`\n${failures} check(s) failed`); process.exit(1) }
console.log('\nshared layers: all checks passed')
process.exit(0)
