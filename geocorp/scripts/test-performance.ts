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
  /* Keys are stable while panning (DOM nodes reused). */
  const c1 = clusterWorld(pts, 6)
  const v1 = screenNodes(c1, { zoom: 6, camX: pts[0].x * 64, camY: pts[0].y * 64 }, { w: 1280, h: 800 }).map((n) => n.key)
  const v2 = screenNodes(c1, { zoom: 6, camX: pts[0].x * 64 + 30, camY: pts[0].y * 64 + 12 }, { w: 1280, h: 800 }).map((n) => n.key)
  assert.ok(v1.filter((k) => v2.includes(k)).length >= Math.min(v1.length, v2.length) * 0.8, 'panning keeps cluster keys')

  const placed = list.map((c) => { const [x, y] = project(c.lat, c.lng); return { id: c.id, lat: c.lat, lng: c.lng, x, y } })
  report('world map · cluster 5000 per frame (world view)', time(() => { clusterPoints(placed, defaultView(), 1) }, 9), 12)
}

export { make, time, report }
console.log('\nPASS performance')
