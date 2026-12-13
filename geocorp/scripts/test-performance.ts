/**
 * D2–D4 performance measurements with 1,000 and 5,000 companies.
 * Bundled with esbuild (see package.json "test"); prints timings and fails
 * when a budget is exceeded. Budgets are for this sandbox CPU; a mid-range
 * phone is roughly 3–4× slower, so the budgets are a quarter of the targets.
 */
import assert from 'node:assert'

const mem = new Map<string, string>()
;(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => { mem.set(k, String(v)) },
  removeItem: (k: string) => { mem.delete(k) },
  clear: () => mem.clear(), key: () => null, length: 0,
} as Storage

import { companies as seed } from '../src/lib/seed'
import { trackChanges } from '../src/lib/recordSync'
import { historyEvents } from '../src/lib/recordHistory'
import type { Company } from '../src/lib/types'

const make = (n: number): Company[] => Array.from({ length: n }, (_, i) => {
  const s = seed[i % seed.length]
  return { ...s, id: `perf-${i}`, name: `${s.name} ${i}`, lat: (s.lat ?? 42) + ((i % 97) - 48) * 0.05, lng: (s.lng ?? 23) + ((i % 89) - 44) * 0.05, photos: [], documents: [] }
})
const time = (fn: () => void, runs = 5) => {
  const out: number[] = []
  for (let i = 0; i < runs; i++) { const t = performance.now(); fn(); out.push(performance.now() - t) }
  return out.sort((a, b) => a - b)[Math.floor(runs / 2)]
}
export const results: Record<string, number> = {}
const report = (label: string, ms: number, budget: number) => {
  results[label] = ms
  console.log(`  ${ms <= budget ? 'OK  ' : 'SLOW'} ${label.padEnd(52)} ${ms.toFixed(1).padStart(7)} ms  (budget ${budget} ms)`)
  assert.ok(ms <= budget, `${label}: ${ms.toFixed(1)} ms > ${budget} ms`)
}

/* D2 — one edit: change detection for sync + history + the snapshot write. */
for (const n of [1000, 5000]) {
  const list = make(n)
  const edited = list.map((c, i) => (i === 7 ? { ...c, city: 'Plovdiv' } : c))
  report(`save one edit · ${n} companies (track + history)`, time(() => { trackChanges(list, edited); historyEvents(list, edited) }), n === 1000 ? 50 : 150)
  console.log(`       snapshot size · ${n} companies: ${(JSON.stringify({ companies: list }).length / 1048576).toFixed(2)} MB`)
  report(`save one edit · ${n} companies (snapshot JSON)`, time(() => { JSON.stringify({ companies: edited }) }), n === 1000 ? 50 : 200)
}

/* D4 — markers: tile map (project once, cluster per zoom, cull per frame) and the vector world map. */
import { projectPoints, clusterWorld, screenNodes, clusterZoom } from '../src/lib/markerCluster'
import { defaultCacheCapacity } from '../src/lib/tileEngine'
import { packsToClose } from '../src/lib/rasterLayers'
import { clusterPoints, project, defaultView } from '../src/components/map/geo'
{
  const list = make(5000).filter((c) => c.lat !== null && c.lng !== null) as (Company & { lat: number; lng: number })[]
  const pts = projectPoints(list)
  report('tile map · project 5000 markers (once per data change)', time(() => { projectPoints(list) }), 20)
  for (const zoom of [3, 7, 12]) {
    const clusters = clusterWorld(pts, clusterZoom(zoom))
    report(`tile map · cluster 5000 at zoom ${zoom} (on zoom change)`, time(() => { clusterWorld(pts, clusterZoom(zoom)) }), 15)
    const s = 2 ** zoom
    const view = { zoom, camX: pts[0].x * s, camY: pts[0].y * s }
    const frame = time(() => { screenNodes(clusters, view, { w: 1280, h: 800 }) }, 9)
    report(`tile map · pan frame at zoom ${zoom} (cull + position)`, frame, 4)
    const nodes = screenNodes(clusters, view, { w: 1280, h: 800 })
    console.log(`       zoom ${zoom}: ${clusters.length} clusters, ${nodes.length} on screen`)
    assert.equal(clusters.reduce((a, c) => a + c.members.length, 0), list.length, 'every marker belongs to one cluster')
  }
  /* Close zooms reveal individual companies and spiderfy exact overlaps. */
  const duplicates = [pts[0], { ...pts[0], id: `${pts[0].id}-duplicate` }]
  const closeZoom = clusterWorld(duplicates, 14)
  assert.equal(closeZoom.length, 2, 'tile map has no cluster buttons at close zoom')
  assert.ok(closeZoom.every((node) => node.members.length === 1), 'each close-zoom marker is an individual company')
  assert.ok(Math.hypot(closeZoom[0].x - closeZoom[1].x, closeZoom[0].y - closeZoom[1].y) > 0, 'co-located companies are fanned apart for one-click selection')

  /* Keys are stable while panning (DOM nodes reused). */
  const c1 = clusterWorld(pts, 6)
  const v1 = screenNodes(c1, { zoom: 6, camX: pts[0].x * 64, camY: pts[0].y * 64 }, { w: 1280, h: 800 }).map((n) => n.key)
  const v2 = screenNodes(c1, { zoom: 6, camX: pts[0].x * 64 + 30, camY: pts[0].y * 64 + 12 }, { w: 1280, h: 800 }).map((n) => n.key)
  assert.ok(v1.filter((k) => v2.includes(k)).length >= Math.min(v1.length, v2.length) * 0.8, 'panning keeps cluster keys')

  const placed = list.map((c) => { const [x, y] = project(c.lat, c.lng); return { id: c.id, lat: c.lat, lng: c.lng, x, y } })
  report('world map · cluster 5000 per frame (world view)', time(() => { clusterPoints(placed, defaultView(), 1) }, 9), 12)
  const duplicatesPlaced = [placed[0], { ...placed[0], id: `${placed[0].id}-duplicate` }]
  const closeWorld = clusterPoints(duplicatesPlaced, { ...defaultView(), k: 32 }, 1)
  assert.equal(closeWorld.length, 2, 'world map disables cluster buttons at close zoom')
  assert.ok(closeWorld.every((node) => node.members.length === 1), 'world map shows individual companies at close zoom')
  assert.ok(Math.hypot(closeWorld[0].x - closeWorld[1].x, closeWorld[0].y - closeWorld[1].y) > 0, 'world map fans apart co-located companies')
}

/* ---- D5: memory over a long session ---- */
console.log('\nD5 · memory over a long session')
{
  /* Decoded tile cache: phones get a tighter budget (iPhones report no deviceMemory). */
  assert.equal(defaultCacheCapacity(undefined, true), 320, 'phone without deviceMemory → 320 tiles')
  assert.equal(defaultCacheCapacity(8, true), 500, 'large phone → 500 tiles')
  assert.ok(defaultCacheCapacity(8) > defaultCacheCapacity(8, true), 'desktop keeps a larger cache')
  console.log(`  OK   tile cache: phone 320–500 tiles (≈${Math.round(320 * 0.25)}–${Math.round(500 * 0.25)} MB), desktop up to ${defaultCacheCapacity(8)}`)

  const MIN = 60_000
  const now = 100 * MIN
  /* Opened map packs: idle ones close, at most 2 stay open, recent ones never close. */
  assert.deepEqual(packsToClose([['a', now - 4 * MIN], ['b', now - MIN]], now), ['a'], 'idle 3+ min → closed')
  assert.deepEqual(packsToClose([['a', now - 2 * MIN], ['b', now - MIN], ['c', now - 10_000]], now), ['a'], 'over 2 open → least recently used closed')
  assert.deepEqual(packsToClose([['a', now - 5_000], ['b', now - 4_000], ['c', now - 3_000]], now), [], 'packs read in the last 30 s are never closed')
  assert.deepEqual(packsToClose([], now), [], 'nothing open → nothing to do')
  /* A 30-minute session switching between 6 packs never holds more than 2 for long. */
  const used = new Map<string, number>()
  let peakAfterSweep = 0
  for (let t = 0; t <= 30 * MIN; t += 15_000) {
    if (t % (5 * MIN) === 0) used.set(`pack-${(t / (5 * MIN)) % 6}`, t)
    const last = [...used.keys()].pop()!
    used.set(last, t)
    if (t % MIN === 0) for (const id of packsToClose([...used.entries()], t)) used.delete(id)
    if (t % MIN === 0) peakAfterSweep = Math.max(peakAfterSweep, used.size)
  }
  assert.ok(peakAfterSweep <= 2, `at most 2 packs stay open (saw ${peakAfterSweep})`)
  console.log(`  OK   map packs: idle ones close after 3 min, max ${peakAfterSweep} open during a 30-minute session`)
}

export { make, time, report }
console.log('\nPASS performance')
