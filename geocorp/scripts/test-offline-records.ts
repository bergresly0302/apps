import assert from 'node:assert/strict'
import 'fake-indexeddb/auto'

const storage = await import('../src/lib/offlineRecords')
const fixture = (id: string, name: string) => ({ id, name, updatedAt: new Date().toISOString(), photos: [], documents: [] }) as never

const first = [fixture('offline-1', 'Imported company'), fixture('offline-2', 'Second company')]
assert.equal(await storage.saveOfflineRecords(first), true, 'snapshot is written to IndexedDB')
assert.equal(await storage.flushOfflineRecords(), true, 'all queued writes are durable')

/* Hydration must read the durable database, not the module's in-memory snapshot. */
const loaded = await storage.hydrateOfflineRecords()
assert.deepEqual(loaded?.map((record) => record.name), ['Imported company', 'Second company'])

/* A later snapshot must win when writes are serialized. */
const newer = [fixture('offline-3', 'Newest snapshot')]
const oldWrite = storage.saveOfflineRecords(first)
const newWrite = storage.saveOfflineRecords(newer)
assert.equal(await oldWrite, true)
assert.equal(await newWrite, true)
assert.deepEqual((await storage.hydrateOfflineRecords())?.map((record) => record.id), ['offline-3'])

await storage.clearOfflineRecords()
assert.equal(await storage.hydrateOfflineRecords(), null, 'clear removes the durable snapshot')
console.log('offline record persistence: PASS')
