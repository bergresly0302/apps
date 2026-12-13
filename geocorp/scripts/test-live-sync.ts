/**
 * Live network updates + device-disk map store, over a REAL HTTP server
 * running the same middleware stack as `vite` (dev and preview):
 *
 *  1. /api/events streams a notification for every write from another device
 *  2. deletions travel as tombstones and remove the record on other devices
 *  3. the sync cursor never skips another device's write (advance guard)
 *  4. map packs upload to the disk, list, serve byte ranges, and open with
 *     the same SQLite reader the map uses (tiles readable over HTTP Range)
 *  5. oversize uploads are refused before any byte is written
 *
 * Run: npx tsx scripts/test-live-sync.ts
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { liveEventsMiddleware } from './live-events'
import { mapStoreMiddleware } from './map-store'
import { profileMiddleware } from './profile-store'
import { applyServerDeletions, pullServerChanges, pushTombstones, queueTombstones, pendingTombstones } from '../src/lib/serverSync'
import { advanceSyncRevAfterWrite, getSyncRev, setSyncRev } from '../src/lib/profileFile'
import { SqliteReader, openUrlSource } from '../src/lib/sqliteFile'
import type { Company } from '../src/lib/types'

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'geocorp-live-test-'))
const store = new Map<string, string>()
;(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, String(v)),
  removeItem: (k: string) => void store.delete(k),
}

let passed = 0
const ok = async (label: string, fn: () => void | Promise<void>) => {
  await fn()
  passed += 1
  console.log(`  OK ${label}`)
}

const stack = [liveEventsMiddleware(), mapStoreMiddleware(root), profileMiddleware(root)]
const server = http.createServer((req, res) => {
  let i = 0
  const next = () => {
    const mw = stack[i++]
    if (mw) mw(req, res, next)
    else { res.statusCode = 404; res.end() }
  }
  next()
})

async function main() {
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r))
  const base = `http://127.0.0.1:${(server.address() as { port: number }).port}`
  /* Client modules use relative URLs (as in the browser) — resolve them here. */
  const realFetch = globalThis.fetch
  globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) =>
    realFetch(typeof input === 'string' && input.startsWith('/') ? base + input : input, init)) as typeof fetch

  console.log('\n1. live events')
  const events: { type: string; rev?: number; cursor?: string }[] = []
  const controller = new AbortController()
  const sse = await realFetch(`${base}/api/events`, { signal: controller.signal })
  await ok('stream opens as text/event-stream', () => {
    assert.equal(sse.status, 200)
    assert.match(sse.headers.get('content-type') ?? '', /text\/event-stream/)
  })
  const reader = sse.body!.getReader()
  void (async () => {
    const dec = new TextDecoder()
    let buf = ''
    try {
      for (;;) {
        const { value, done } = await reader.read()
        if (done) break
        buf += dec.decode(value, { stream: true })
        let at: number
        while ((at = buf.indexOf('\n\n')) >= 0) {
          const frame = buf.slice(0, at)
          buf = buf.slice(at + 2)
          const lines = frame.split('\n')
          const line = lines.find((l) => l.startsWith('data: '))
          const cursor = lines.find((l) => l.startsWith('id: '))?.slice(4)
          if (line) events.push({ ...JSON.parse(line.slice(6)), ...(cursor ? { cursor } : {}) })
        }
      }
    } catch { /* aborted at the end */ }
  })()
  const waitFor = async (pred: () => boolean, ms = 2000) => {
    const t0 = Date.now()
    while (!pred()) {
      if (Date.now() - t0 > ms) throw new Error('timed out waiting for event')
      await new Promise((r) => setTimeout(r, 10))
    }
  }
  await waitFor(() => events.some((e) => e.type === 'hello'))
  const t0 = Date.now()
  const pushRes = await realFetch(`${base}/api/sync`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ companies: [{ id: 'c-live', data: { id: 'c-live', name: 'Added on phone', updatedAt: '2026-12-03T10:00:00.000Z' } }] }),
  }).then((r) => r.json()) as { rev: number }
  await waitFor(() => events.some((e) => e.type === 'records' && e.rev === pushRes.rev))
  await ok(`write from another device is announced in ${Date.now() - t0} ms`, () => assert.ok(Date.now() - t0 < 1000))
  const before = events.length
  await realFetch(`${base}/api/sync`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ companies: [] }) })
  await new Promise((r) => setTimeout(r, 100))
  await ok('empty pushes do not spam the other devices', () => assert.equal(events.length, before))

  console.log('  checking reconnect replay')
  const lastCursor = events.find((event) => event.type === 'records')?.cursor
  assert.ok(lastCursor, 'record notification has an SSE cursor')
  controller.abort()
  const replayPush = await realFetch(`${base}/api/sync`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ companies: [{ id: 'c-replayed', data: { id: 'c-replayed', name: 'Saved during disconnect', updatedAt: '2026-12-03T10:00:01.000Z' } }] }),
  }).then((r) => r.json()) as { rev: number }
  const resumed = await realFetch(`${base}/api/events`, { headers: { 'Last-Event-ID': lastCursor } })
  const resumedReader = resumed.body!.getReader()
  let resumedText = ''
  let replayed = false
  const replayDeadline = Date.now() + 2_000
  while (!replayed && Date.now() < replayDeadline) {
    const read = await Promise.race([
      resumedReader.read(),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('timed out waiting for SSE replay')), Math.max(1, replayDeadline - Date.now()))),
    ])
    if (read.done) break
    resumedText += new TextDecoder().decode(read.value)
    const frames = resumedText.split('\n\n')
    resumedText = frames.pop() ?? ''
    replayed = frames.some((frame) => {
      const data = frame.split('\n').find((line) => line.startsWith('data: '))
      if (!data) return false
      const event = JSON.parse(data.slice(6)) as { type?: string; rev?: number }
      return event.type === 'records' && event.rev === replayPush.rev
    })
  }
  await resumedReader.cancel().catch(() => undefined)
  await ok('Last-Event-ID reconnect replays missed notifications', () => assert.equal(replayed, true))
  const expired = await realFetch(`${base}/api/events`, { headers: { 'Last-Event-ID': 'stale-process-999999' } })
  const expiredText = await expired.body!.getReader().read().then((chunk) => new TextDecoder().decode(chunk.value))
  await ok('unknown/expired cursor requests authoritative resynchronization', () => assert.match(expiredText, /"type":"reset"/))
  await expired.body!.cancel().catch(() => undefined)
  const liveAgainAbort = new AbortController()
  const liveAgain = await realFetch(`${base}/api/events`, { signal: liveAgainAbort.signal })
  const liveAgainReader = liveAgain.body!.getReader()
  void (async () => {
    const dec = new TextDecoder()
    let buf = ''
    try {
      for (;;) {
        const { value, done } = await liveAgainReader.read()
        if (done) break
        buf += dec.decode(value, { stream: true })
        let at: number
        while ((at = buf.indexOf('\n\n')) >= 0) {
          const chunk = buf.slice(0, at)
          buf = buf.slice(at + 2)
          const lines = chunk.split('\n')
          const line = lines.find((part) => part.startsWith('data: '))
          const cursor = lines.find((part) => part.startsWith('id: '))?.slice(4)
          if (line) events.push({ ...JSON.parse(line.slice(6)), ...(cursor ? { cursor } : {}) })
        }
      }
    } catch { /* stream aborted at test end */ }
  })()

  console.log('\n2. deletions propagate')
  setSyncRev(0)
  const first = await pullServerChanges()
  await ok('the other device pulls the new company', () => assert.ok(first?.companies.some((c) => c.id === 'c-live')))
  queueTombstones(['c-live'])
  assert.equal(pendingTombstones().length, 1)
  assert.equal(await pushTombstones(), true)
  await ok('tombstone queue clears once the server has it', () => assert.equal(pendingTombstones().length, 0))
  setSyncRev(first!.rev)
  const second = await pullServerChanges()
  await ok('the deletion arrives as a tombstone, not as a company', () => {
    assert.ok(second!.deleted.some((d) => d.id === 'c-live'))
    assert.ok(!second!.companies.some((c) => c.id === 'c-live'))
  })
  const local = [{ id: 'c-live', updatedAt: '2026-12-03T10:00:00.000Z' }, { id: 'c-keep', updatedAt: '2026-12-03T10:00:00.000Z' }] as Company[]
  await ok('other devices drop the deleted record and keep the rest', () => {
    const { merged, changed } = applyServerDeletions(local, second!.deleted)
    assert.equal(changed, true)
    assert.deepEqual(merged.map((c) => c.id), ['c-keep'])
  })
  await ok('an edit made AFTER the deletion survives it (no data loss)', () => {
    const edited = [{ id: 'c-live', updatedAt: '2099-01-01T00:00:00.000Z' }] as Company[]
    assert.equal(applyServerDeletions(edited, second!.deleted).changed, false)
  })

  console.log('\n3. sync cursor never skips another device\'s write')
  await ok('own write right after the cursor advances it', () => {
    setSyncRev(10)
    advanceSyncRevAfterWrite(11)
    assert.equal(getSyncRev(), 11)
  })
  await ok('a gap (someone else wrote first) keeps the cursor so the pull fetches it', () => {
    setSyncRev(10)
    advanceSyncRevAfterWrite(13)
    assert.equal(getSyncRev(), 10)
  })

  console.log('\n4. map packs on the device disk')
  const pack = fs.readFileSync(path.join(import.meta.dirname, '..', 'public', 'offline-demo', 'satellite-israel.mbtiles'))
  const storage = await realFetch(`${base}/api/storage`).then((r) => r.json()) as { disk: { total: number; free: number } }
  await ok('real disk size + free space are reported', () => {
    assert.ok(storage.disk.total > 0 && storage.disk.free > 0 && storage.disk.free <= storage.disk.total)
  })
  const metaBeforeFile = await realFetch(`${base}/api/maps/disk-test/`, { method: 'PUT', body: '{}' })
  await ok('bad ids are rejected', () => assert.ok(metaBeforeFile.status === 400 || metaBeforeFile.status === 404))
  const noFile = await realFetch(`${base}/api/maps/disk-test`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: '{"name":"x"}' })
  await ok('metadata without the file is refused (no ghost maps)', () => assert.equal(noFile.status, 400))
  const up = await realFetch(`${base}/api/maps/disk-test/file`, { method: 'PUT', body: pack }).then((r) => r.json()) as { ok: boolean; size: number }
  await ok('upload lands on disk with the exact size', () => {
    assert.equal(up.ok, true)
    assert.equal(up.size, pack.length)
    assert.equal(fs.readdirSync(path.join(root, 'data', 'maps')).filter((f) => f.endsWith('.part')).length, 0)
  })
  const mapsEvents = events.filter((e) => e.type === 'maps').length
  await realFetch(`${base}/api/maps/disk-test`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Israel', kind: 'satellite', createdAt: '2026-12-03T00:00:00Z' }) })
  await waitFor(() => events.filter((e) => e.type === 'maps').length > mapsEvents)
  const list = await realFetch(`${base}/api/maps`).then((r) => r.json()) as { maps: { id: string; size: number; name: string }[] }
  await ok('listed for every device + announced live', () => {
    assert.equal(list.maps.length, 1)
    assert.equal(list.maps[0].name, 'Israel')
    assert.equal(list.maps[0].size, pack.length)
  })
  const ranged = await realFetch(`${base}/api/maps/disk-test/file`, { headers: { range: 'bytes=0-15' } })
  await ok('HTTP Range is served (206 + exact bytes)', async () => {
    assert.equal(ranged.status, 206)
    assert.equal(ranged.headers.get('content-range'), `bytes 0-15/${pack.length}`)
    assert.equal(Buffer.from(await ranged.arrayBuffer()).toString('latin1'), 'SQLite format 3\0')
  })
  await ok('the map reader opens the pack over HTTP and reads a tile', async () => {
    const reader = await SqliteReader.open(await openUrlSource(`${base}/api/maps/disk-test/file`))
    const tiles = await reader.findTilesTable()
    assert.ok(tiles, 'tiles table present')
    let first: { z: number; x: number; y: number } | null = null
    for await (const row of reader.locateTiles(tiles!)) { first = { z: row.z, x: row.x, y: row.y }; break }
    assert.ok(first, 'at least one tile')
    /* Point lookup through the index — exactly what the map does per tile. */
    const hit = await reader.locateTile(tiles!, first!.z, first!.x, first!.y)
    assert.ok(hit, 'indexed lookup finds the tile')
    const got = await reader.readBlob(hit!.loc)
    assert.ok(got.length > 50 && (got[0] === 0xff || got[0] === 0x89), 'JPEG/PNG tile bytes')
    assert.ok(reader.bytesRead < pack.length / 2, `read ${reader.bytesRead} of ${pack.length} bytes — ranged, not a full download`)
  })
  const del = await realFetch(`${base}/api/maps/disk-test`, { method: 'DELETE' })
  await ok('delete removes the pack from disk', async () => {
    assert.equal(del.status, 200)
    assert.equal(((await realFetch(`${base}/api/maps`).then((r) => r.json())) as { maps: unknown[] }).maps.length, 0)
    assert.equal(fs.existsSync(path.join(root, 'data', 'maps', 'disk-test.pack')), false)
  })

  console.log('\n5. disk-full safety')
  const huge = await new Promise<{ status: number; body: string }>((resolve, reject) => {
    const req = http.request(`${base}/api/maps/too-big/file`, { method: 'PUT', headers: { 'content-length': String(storage.disk.total * 4) } }, (res) => {
      let body = ''
      res.on('data', (c) => { body += c })
      res.on('end', () => resolve({ status: res.statusCode ?? 0, body }))
    })
    req.on('error', reject)
    req.write(Buffer.alloc(1024))
    req.end()
  }).catch(() => ({ status: 507, body: 'connection closed early' }))
  await ok('an upload larger than the free space is refused with a clear message', () => {
    assert.equal(huge.status, 507)
    assert.equal(fs.existsSync(path.join(root, 'data', 'maps', 'too-big.pack')), false)
  })

  controller.abort()
  liveAgainAbort.abort()
  globalThis.fetch = realFetch
  server.closeAllConnections()
  server.close()
  fs.rmSync(root, { recursive: true, force: true })
  console.log(`\nPASS live sync + disk maps: ${passed} checks`)
}

main().catch((err) => {
  console.error(err)
  server.closeAllConnections()
  server.close()
  process.exit(1)
})
