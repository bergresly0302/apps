/* Legacy IndexedDB is import-only; all new persistent state belongs in the project database. */
import assert from 'node:assert'
import 'fake-indexeddb/auto'

const mem = new Map<string, string>()
;(globalThis as Record<string, unknown>).localStorage = {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => { mem.set(k, String(v)) },
  removeItem: (k: string) => { mem.delete(k) },
}

const legacy = await new Promise<IDBDatabase>((resolve, reject) => {
  const req = indexedDB.open('geocorp-browser-store', 1)
  req.onupgradeneeded = () => req.result.createObjectStore('kv')
  req.onsuccess = () => resolve(req.result)
  req.onerror = () => reject(req.error)
})
await new Promise<void>((resolve, reject) => {
  const tx = legacy.transaction('kv', 'readwrite')
  tx.objectStore('kv').put('{"companies":[{"id":"old-record"}]}', 'geocorp.records.v1')
  tx.oncomplete = () => resolve()
  tx.onerror = () => reject(tx.error)
})
legacy.close()

const { browserStoreSet, browserStoreGet, browserStoreHydrate, purgeBrowserStore } = await import('../src/lib/browserStore')

let passed = 0
const ok = async (label: string, fn: () => void | Promise<void>) => {
  await fn()
  passed += 1
  console.log(`  OK ${label}`)
}

await ok('legacy IndexedDB values are imported into the volatile runtime view', async () => {
  const found = await browserStoreHydrate(['geocorp.records.v1'])
  assert.equal(found, true)
  assert.ok(mem.get('geocorp.records.v1')?.includes('old-record'))
  assert.equal(await browserStoreGet('geocorp.records.v1'), '{"companies":[{"id":"old-record"}]}')
})

await ok('new writes are not reported as durably saved in browser storage', async () => {
  const written = await browserStoreSet('geocorp.fields.v1', '[{"id":"field-1"}]')
  assert.equal(written, false)
  assert.equal(await browserStoreGet('geocorp.fields.v1'), '[{"id":"field-1"}]')
  assert.equal(await browserStoreHydrate(['geocorp.fields.v1']), false, 'runtime writes are never written into IndexedDB')
})

await ok('empty legacy keys leave unrelated runtime values unchanged', async () => {
  mem.set('sentinel', 'keep-me')
  const found = await browserStoreHydrate(['geocorp.categories.v1'])
  assert.equal(found, false)
  assert.equal(mem.get('sentinel'), 'keep-me')
})

await ok('purging removes the legacy browser database', async () => {
  await purgeBrowserStore()
  const names = await indexedDB.databases()
  assert.equal(names.some((entry) => entry.name === 'geocorp-browser-store'), false)
})

console.log(`\nPASS browser store: ${passed} checks`)
