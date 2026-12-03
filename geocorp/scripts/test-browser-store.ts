/**
 * §11 — Expanded browser storage: IndexedDB kv with fake-indexeddb.
 * Run with: npx tsx scripts/test-browser-store.ts
 */
import assert from 'node:assert'
import 'fake-indexeddb/auto'

/* Minimal localStorage so hydrate() can mirror values under Node. */
const mem = new Map<string, string>()
;(globalThis as Record<string, unknown>).localStorage = {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => { mem.set(k, String(v)) },
  removeItem: (k: string) => { mem.delete(k) },
}

const { browserStoreSet, browserStoreHydrate } = await import('../src/lib/browserStore')

let passed = 0
const ok = async (label: string, fn: () => void | Promise<void>) => {
  await fn()
  passed += 1
  console.log(`  OK ${label}`)
}

await ok('set writes through to the IndexedDB store', async () => {
  const written = await browserStoreSet('geocorp.records.v1', JSON.stringify({ companies: [{ id: 'c-1' }] }))
  assert.equal(written, true)
})

await ok('hydrate returns true and mirrors keys into localStorage', async () => {
  const found = await browserStoreHydrate(['geocorp.records.v1'])
  assert.equal(found, true)
  const cached = mem.get('geocorp.records.v1')
  assert.ok(cached && cached.includes('c-1'))
})

await ok('hydrate with no stored keys returns false and touches nothing', async () => {
  mem.set('sentinel', 'keep-me')
  const found = await browserStoreHydrate(['geocorp.fields.v1'])
  assert.equal(found, false)
  assert.equal(mem.get('sentinel'), 'keep-me')
  assert.equal(mem.has('geocorp.fields.v1'), false)
})

await ok('a fresh key round-trips after the first write', async () => {
  assert.equal(await browserStoreSet('geocorp.categories.v1', '[{"id":"cat"}]'), true)
  const found = await browserStoreHydrate(['geocorp.categories.v1'])
  assert.equal(found, true)
  assert.equal(mem.get('geocorp.categories.v1'), '[{"id":"cat"}]')
})

console.log(`\nPASS browser store: ${passed} checks`)
