/**
 * Unit tests for src/lib/tileEngine.ts — the pure core of the raster viewer:
 * level selection + hysteresis, fallback lookup (incl. z31–z44 where bit
 * shifts would overflow), the decoded-tile LRU, the prioritised/cancellable
 * loader, request planning, and camera math.
 *
 * Run:  node scripts/test-tile-engine.ts        (Node ≥ 22, runs TS directly)
 */
import {
  TileImageCache, TileLoader, approach, boundsTileRange, findAncestor, findChildren, fitBoundsView,
  latToWorldY, lngToWorldX, pickTileLevel, plannedRequests, tileKey, tileRange, wheelZoomDelta,
  worldXToLng, worldYToLat, zoomAround, type TileRequest,
} from '../src/lib/tileEngine.ts'

let failures = 0
const ok = (cond: boolean, label: string) => {
  if (cond) console.log(`  ✓ ${label}`)
  else {
    failures++
    console.error(`  ✗ ${label}`)
  }
}
const near = (a: number, b: number, eps = 1e-6) => Math.abs(a - b) <= eps

console.log('1. level selection')
{
  ok(pickTileLevel(12.4, 0, 18) === 12 && pickTileLevel(12.6, 0, 18) === 13, 'rounds without history')
  ok(pickTileLevel(12.6, 0, 18, 12) === 12, 'hysteresis: 12 stays on screen at 12.6')
  ok(pickTileLevel(12.7, 0, 18, 12) === 13, 'hysteresis: switches past 12.65')
  ok(pickTileLevel(11.4, 0, 18, 12) === 12 && pickTileLevel(11.3, 0, 18, 12) === 11, 'hysteresis works zooming out too')
  ok(pickTileLevel(20, 0, 16) === 16, 'clamped to the pack max (over-zoom scales the finest tiles)')
  ok(pickTileLevel(3, 9, 12) === 9, 'clamped to the pack min')
  ok(pickTileLevel(43.2, 0, 44) === 43 && pickTileLevel(50, 0, 60) === 44, 'deep zoom up to z44')
}

console.log('2. fallback lookup')
{
  const store = new Map<string, string>()
  const get = (k: string) => store.get(k)
  store.set(tileKey('p', 10, 300, 200), 'parent10')
  const hit = findAncestor(get, 'p', 12, 1203, 801, 0)
  ok(hit?.img === 'parent10' && hit.z === 10, 'nearest ancestor two levels up')
  ok(hit != null && near(hit.sSize, 64) && near(hit.sx, 3 * 64) && near(hit.sy, 1 * 64), 'ancestor sub-rect = quadrant (3,1) of 4×4')
  ok(findAncestor(get, 'p', 12, 1203, 801, 11) === null, 'never looks above the pack min zoom')
  /* z40 tile whose z36 ancestor exists — numbers beyond 2^31 */
  const x40 = 2 ** 39 + 12345
  const y40 = 2 ** 38 + 777
  store.set(tileKey('p', 36, Math.floor(x40 / 16), Math.floor(y40 / 16)), 'deep')
  const deep = findAncestor(get, 'p', 40, x40, y40, 0)
  ok(deep?.img === 'deep' && near(deep.sx, (x40 % 16) * 16) && near(deep.sy, (y40 % 16) * 16), 'exact at z40 (no 32-bit shift overflow)')
  store.set(tileKey('p', 13, 2406, 1602), 'c00')
  store.set(tileKey('p', 13, 2407, 1603), 'c11')
  store.set(tileKey('p', 14, 4814, 3204), 'g') /* under the MISSING child (2407,1602) */
  const kids = findChildren(get, 'p', 12, 1203, 801, 18)
  ok(kids.length === 3 && kids.some((k) => k.img === 'g' && k.z === 14), 'children + grandchildren where a child is missing')
  ok(findChildren(get, 'p', 12, 1203, 801, 12).length === 0, 'no children beyond the pack max zoom')
}

console.log('3. decoded-tile LRU')
{
  const closed: string[] = []
  const img = (id: string) => ({ id, close: () => closed.push(id) })
  const cache = new TileImageCache<{ id: string; close: () => void }>(16)
  for (let i = 0; i < 16; i++) cache.set(`k${i}`, img(`k${i}`))
  cache.get('k0') /* touch → most recent */
  cache.set('k16', img('k16'))
  ok(cache.has('k0') && !cache.has('k1') && closed.includes('k1'), 'evicts the least recently used and close()s it')
  cache.peek('k2')
  cache.set('k17', img('k17'))
  ok(!cache.has('k2'), 'peek() does not refresh recency (fallback probes)')
  cache.purgePrefix('k1')
  ok(!cache.has('k16') && !cache.has('k17') && cache.has('k0'), 'purgePrefix drops one pack')
}

console.log('4. loader: priority, concurrency, cancellation, dedup')
{
  type Img = { key: string }
  const cache = new TileImageCache<Img>(1000)
  const holes = new Set<string>()
  const inflight = new Map<string, Promise<Img | null>>()
  const started: string[] = []
  const resolvers = new Map<string, (v: Img | null) => void>()
  let loads = 0
  const settled: string[] = []
  const mk = () => new TileLoader<Img>({
    concurrency: 2,
    cache,
    holes,
    inflight,
    load: (req) => {
      loads++
      started.push(req.key)
      return new Promise((resolve) => resolvers.set(req.key, resolve))
    },
    onSettled: (key) => settled.push(key),
  })
  const req = (key: string, priority: number): TileRequest => ({ key, packId: 'p', z: 1, x: 0, y: 0, priority })
  const a = mk()
  a.want([req('far', 9), req('near', 1), req('mid', 5), req('edge', 7)])
  ok(started.join(',') === 'near,mid' && a.inFlight === 2 && a.pending === 2, 'starts the two highest-priority tiles first, holds the rest')
  /* The user zoomed: the queue is REPLACED — far/edge never start. */
  a.want([req('new1', 1), req('new2', 2), req('near', 0)])
  resolvers.get('near')!({ key: 'near' })
  await new Promise((r) => setTimeout(r, 0))
  ok(started.includes('new1') && !started.includes('far') && !started.includes('edge'), 'stale queued tiles are cancelled before they start')
  ok(cache.has('near') && settled.includes('near'), 'finished tile lands in the shared cache')
  resolvers.get('mid')!(null)
  await new Promise((r) => setTimeout(r, 0))
  ok(holes.has('mid'), 'a tile with no data is remembered as a hole')
  a.want([req('mid', 0), req('near', 0)])
  ok(!started.slice(2).includes('mid') && started.filter((k) => k === 'near').length === 1, 'holes and cached tiles are never re-requested')
  /* Second viewer asks for a tile already in flight → shares the load. */
  const b = mk()
  const before = loads
  b.want([req('new1', 0)])
  ok(loads === before, 'identical requests from two viewers share one in-flight load')
  resolvers.get('new1')!({ key: 'new1' })
  resolvers.get('new2')!({ key: 'new2' })
  await new Promise((r) => setTimeout(r, 0))
  ok(settled.filter((k) => k === 'new1').length === 2, 'both viewers are notified')
  a.dispose()
  b.dispose()
}

console.log('5. request planning')
{
  const w = 1024
  const h = 768
  const z = 12
  const cx = lngToWorldX(34.8, z)
  const cy = latToWorldY(32.1, z)
  const reqs = plannedRequests('p', cx - w / 2, cy - h / 2, w, h, z, z, { minZoom: 0 })
  const visible = reqs.filter((r) => r.priority < 1000)
  const r0 = tileRange(cx - w / 2, cy - h / 2, w, h, z, z)
  ok(visible.length === (r0.tx1 - r0.tx0 + 1) * (r0.ty1 - r0.ty0 + 1), 'every visible tile is requested')
  const sorted = [...visible].sort((a, b) => a.priority - b.priority)
  const first = sorted[0]
  const centreTx = Math.floor(cx / 256)
  const centreTy = Math.floor(cy / 256)
  ok(first.x === centreTx && first.y === centreTy, 'the tile under the viewport centre comes first')
  ok(reqs.some((r) => r.z === z - 1 && r.priority >= 1000) && reqs.some((r) => r.priority >= 2000), 'parent level + ring prefetch at lower priority')
  const bounds: [number, number, number, number] = [34.7, 32.0, 34.75, 32.05]
  const culled = plannedRequests('p', cx - w / 2, cy - h / 2, w, h, z, z, { minZoom: 0, bounds, prefetch: false })
  const br = boundsTileRange(bounds, z)!
  ok(culled.length > 0 && culled.every((r) => r.x >= br.x0 && r.x <= br.x1 && r.y >= br.y0 && r.y <= br.y1), 'tiles outside the pack bounds are never requested')
}

console.log('6. camera math')
{
  const v = { camX: 5000, camY: 3000, zoom: 6 }
  const w = 800
  const h = 600
  const px = 123
  const py = 456
  const before = { lng: worldXToLng(px + v.camX - w / 2, v.zoom), lat: worldYToLat(py + v.camY - h / 2, v.zoom) }
  const z2 = zoomAround(v, 8.37, px, py, w, h)
  const after = { lng: worldXToLng(px + z2.camX - w / 2, z2.zoom), lat: worldYToLat(py + z2.camY - h / 2, z2.zoom) }
  ok(near(before.lng, after.lng, 1e-9) && near(before.lat, after.lat, 1e-9), 'anchored zoom keeps the point under the cursor fixed')
  /* Stepwise anchored zoom equals one jump — the animation can't drift. */
  let s = v
  for (const z of [6.4, 7.1, 7.9, 8.37]) s = zoomAround(s, z, px, py, w, h)
  ok(near(s.camX, z2.camX, 1e-6) && near(s.camY, z2.camY, 1e-6), 'an eased multi-step zoom lands exactly on the target view')
  const fit = fitBoundsView([34.2, 29.4, 35.9, 33.4], 1000, 700, 0, 18)
  const cLng = worldXToLng(fit.camX, fit.zoom)
  const cLat = worldYToLat(fit.camY, fit.zoom)
  ok(cLng > 34.2 && cLng < 35.9 && cLat > 29.4 && cLat < 33.4 && fit.zoom > 6 && fit.zoom < 8.5, `fit bounds centres the pack (zoom ${fit.zoom.toFixed(2)})`)
  ok(fitBoundsView([34.2, 29.4, 35.9, 33.4], 1000, 700, 9, 12).zoom === 9, 'fit respects the min zoom clamp')
  ok(near(wheelZoomDelta({ deltaY: -100, deltaMode: 0 }), 0.5) && near(wheelZoomDelta({ deltaY: 3, deltaMode: 1 }), -0.6), 'mouse notch → ½ level (pixel or line mode)')
  ok(Math.abs(wheelZoomDelta({ deltaY: 4, deltaMode: 0 })) < 0.02, 'trackpad deltas → small continuous steps')
  ok(wheelZoomDelta({ deltaY: -10, deltaMode: 0, ctrlKey: true }) > 0.09, 'trackpad pinch (ctrl+wheel) is more sensitive')
  ok(approach(0, 80) === 0 && approach(16, 80) > 0.15 && approach(1000, 80) > 0.99, 'exponential easing factor')
}

console.log(failures === 0 ? '\nALL PASS' : `\n${failures} FAILURE(S)`)
process.exit(failures === 0 ? 0 : 1)
