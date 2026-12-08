/**
 * Round 4 · Phase 3 — the pure parts of the de-faked buttons:
 * dashboard growth, per-device preferences, field read-only / include-in-export,
 * record history diff, record links.
 * Run with: npx tsx scripts/test-phase3.ts
 */
import assert from 'node:assert'

/* Minimal localStorage for devicePrefs (node has none). */
const mem = new Map<string, string>()
;(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => { mem.set(k, String(v)) },
  removeItem: (k: string) => { mem.delete(k) },
  clear: () => mem.clear(),
  key: () => null,
  length: 0,
} as Storage

const { growthSeries } = await import('../src/lib/dashboardStats')
const prefs = await import('../src/lib/devicePrefs')
const { makeField } = await import('../src/lib/customFields')
const { historyEvents } = await import('../src/lib/recordHistory')
const { telHref, mailHref, websiteHref, sizeLabel } = await import('../src/lib/recordActions')

let passed = 0
const ok = async (label: string, fn: () => void | Promise<void>) => { await fn(); passed += 1; console.log(`  OK ${label}`) }

const DAY = 86_400_000
const NOW = Date.parse('2026-12-03T12:00:00Z')
const at = (daysAgo: number) => new Date(NOW - daysAgo * DAY).toISOString()

await ok('growth: counts the range, compares with the previous period', () => {
  const list = [
    { createdAt: at(1), updatedAt: at(1) },
    { createdAt: at(10), updatedAt: at(2) },
    { createdAt: at(40), updatedAt: at(3) },   // previous period, changed recently
    { createdAt: at(200), updatedAt: at(200) }, // outside both
  ]
  const g = growthSeries(list, '30d', NOW)
  assert.equal(g.added, 2)
  assert.equal(g.updated, 3)
  assert.equal(g.previous, 1)
  assert.equal(g.change, 100)
  assert.equal(g.addedSeries.reduce((a: number, b: number) => a + b, 0), 2)
  assert.equal(g.addedSeries.length, 15)
})

await ok('growth: no previous records → no made-up percentage', () => {
  const g = growthSeries([{ createdAt: at(1), updatedAt: at(1) }], '90d', NOW)
  assert.equal(g.change, null)
  assert.equal(growthSeries([{ createdAt: 'bad', updatedAt: 'bad' }], '12m', NOW).added, 0)
})

await ok('device prefs: defaults, patch, persisted per device, listeners fire', () => {
  assert.equal(prefs.readDevicePrefs().autoSync, true)
  assert.equal(prefs.readDevicePrefs().idleSignOut, 'never')
  let fired = 0
  const off = prefs.subscribeDevicePrefs(() => { fired += 1 })
  prefs.setDevicePrefs({ autoSync: false, idleSignOut: '15' })
  off()
  prefs.setDevicePrefs({ clustering: false })
  assert.equal(fired, 1)
  const stored = JSON.parse(mem.get(prefs.DEVICE_PREFS_KEY)!)
  assert.equal(stored.autoSync, false)
  assert.equal(stored.idleSignOut, '15')
  assert.equal(stored.clustering, false)
  assert.equal(stored.importNotify, true)
})

await ok('field: read-only and include-in-export (private) are kept, off by default', () => {
  const base = { label: 'Ref', type: 'short_text' as const, required: false, help: '' }
  const plain = makeField(base, [])
  assert.equal(plain.readOnly, undefined)
  assert.equal(plain.private, undefined)
  const locked = makeField({ ...base, readOnly: true, private: true }, [])
  assert.equal(locked.readOnly, true)
  assert.equal(locked.private, true)
})

const company = (over: Record<string, unknown> = {}) => ({
  id: 'c1', name: 'Acme', city: 'Sofia', tags: [], photos: [], documents: [], updatedAt: at(1), createdAt: at(5), ...over,
}) as never

await ok('history: created / edited fields / archived / deleted; book-keeping ignored', () => {
  const a = company()
  assert.deepEqual(historyEvents([], [a]).map((e) => e.type), ['created'])
  const b = company({ city: 'Plovdiv', updatedAt: at(0), healthScore: 80 })
  const ev = historyEvents([a], [b])
  assert.equal(ev.length, 1)
  assert.equal(ev[0].type, 'edited')
  assert.deepEqual((ev[0] as { fields: string[] }).fields, ['city'])
  assert.deepEqual(historyEvents([a], [company({ archived: true })]).map((e) => e.type), ['archived'])
  assert.deepEqual(historyEvents([a], []).map((e) => e.type), ['deleted'])
  assert.deepEqual(historyEvents([a], [company({ updatedAt: at(0) })]), [])
})

await ok('record links: phone, email, website', () => {
  assert.equal(telHref('+359 2 123 4567'), 'tel:+35921234567')
  assert.equal(telHref(''), null)
  assert.equal(mailHref('ops@acme.bg'), 'mailto:ops@acme.bg')
  assert.equal(mailHref('not an email'), null)
  assert.equal(websiteHref('acme.bg'), 'https://acme.bg/')
  assert.equal(websiteHref('javascript:alert(1)'), null)
  assert.match(sizeLabel(2048), /2(\.0)? KB/)
})

console.log(`\nPASS phase 3: ${passed} checks`)
