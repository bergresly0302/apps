/**
 * Raster tile engine — the framework-free core of the TileMap viewer.
 *
 * Everything here is pure or self-contained so it can be unit-tested in Node
 * (`scripts/test-tile-engine.ts`) without a DOM:
 *
 *   • Web Mercator math + camera helpers (fit bounds, anchored zoom, wheel
 *     normalisation, easing);
 *   • tile-level selection with hysteresis — no flip-flopping between two
 *     pyramid levels around x.5 while the user zooms;
 *   • fallback lookup — the best already-decoded ancestor (stretched) or
 *     descendants (shrunk) for a tile that is not loaded yet, so the viewer
 *     never paints a flat placeholder square where imagery exists;
 *   • a shared, memory-aware LRU of decoded tiles (ImageBitmap where
 *     available — decoded off the main thread) that outlives a single
 *     viewer, so navigating away and back, or a second map on the same page,
 *     reuses what was already decoded;
 *   • a prioritised, cancellable loader: the wanted set is replaced on every
 *     frame, the queue is ordered centre-out, only N requests run at once,
 *     and identical requests from several viewers share one in-flight load.
 */

export const TILE = 256
/** Deepest tile zoom the engine addresses (Web Mercator stays exact well past this in float64). */
export const MAX_TILE_ZOOM = 44
/** Web Mercator latitude envelope (EPSG:3857). */
export const MAX_LAT = 85.05112878

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

/* ------------------------------ Mercator ------------------------------- */
export const worldSize = (zoom: number) => TILE * Math.pow(2, zoom)
export const lngToWorldX = (lng: number, zoom: number) => ((lng + 180) / 360) * worldSize(zoom)
export const latToWorldY = (lat: number, zoom: number) => {
  const s = Math.sin((clamp(lat, -MAX_LAT, MAX_LAT) * Math.PI) / 180)
  return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * worldSize(zoom)
}
export const worldXToLng = (x: number, zoom: number) => (x / worldSize(zoom)) * 360 - 180
export const worldYToLat = (y: number, zoom: number) => {
  const n = Math.PI - (2 * Math.PI * y) / worldSize(zoom)
  return (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)))
}

/** Camera: world-pixel centre at `zoom` (fractional zooms allowed). */
export interface View { camX: number; camY: number; zoom: number }

/** Zoom to `zoom` keeping the world point under screen pixel (px, py) fixed. */
export const zoomAround = (v: View, zoom: number, px: number, py: number, w: number, h: number): View => {
  const s = Math.pow(2, zoom - v.zoom)
  return {
    camX: (px + v.camX - w / 2) * s - px + w / 2,
    camY: (py + v.camY - h / 2) * s - py + h / 2,
    zoom,
  }
}

/** Same camera expressed at another zoom (centre unchanged). */
export const rescaleView = (v: View, zoom: number): View => {
  const s = Math.pow(2, zoom - v.zoom)
  return { camX: v.camX * s, camY: v.camY * s, zoom }
}

export const viewAt = (lng: number, lat: number, zoom: number): View => ({
  camX: lngToWorldX(lng, zoom), camY: latToWorldY(lat, zoom), zoom,
})

/**
 * Camera that fits lon/lat bounds into a w×h viewport with `pad` px margin,
 * clamped to [minZoom, maxZoom]. Bounds crossing the antimeridian
 * (lon0 > lon1) are unwrapped.
 */
export const fitBoundsView = (
  bounds: [number, number, number, number], w: number, h: number,
  minZoom: number, maxZoom: number, pad = 24,
): View => {
  const [lon0, lat0, rawLon1, lat1] = bounds
  const lon1 = rawLon1 < lon0 ? rawLon1 + 360 : rawLon1
  const x0 = lngToWorldX(lon0, 0)
  const x1 = lngToWorldX(lon1, 0)
  const y0 = latToWorldY(Math.max(lat0, lat1), 0)
  const y1 = latToWorldY(Math.min(lat0, lat1), 0)
  const spanX = Math.max(1e-12, x1 - x0)
  const spanY = Math.max(1e-12, y1 - y0)
  const availW = Math.max(32, w - pad * 2)
  const availH = Math.max(32, h - pad * 2)
  const zoom = clamp(Math.log2(Math.min(availW / spanX, availH / spanY)), minZoom, maxZoom)
  const s = Math.pow(2, zoom)
  return { camX: ((x0 + x1) / 2) * s, camY: ((y0 + y1) / 2) * s, zoom }
}

/* ------------------------------ Input ---------------------------------- */
/**
 * Wheel/trackpad → zoom-level delta. Mouse notches (≈100 px, or line/page
 * units) give a fixed, animated ½-level step; trackpads emit many small
 * pixel deltas and get proportional, continuous zoom; pinch-on-trackpad
 * (ctrlKey) is more sensitive, as in every native map.
 */
export const wheelZoomDelta = (e: { deltaY: number; deltaMode: number; ctrlKey?: boolean }): number => {
  let px = e.deltaY
  if (e.deltaMode === 1) px *= 40
  else if (e.deltaMode === 2) px *= 800
  if (px === 0) return 0
  if (e.ctrlKey) return clamp(-px / 100, -1, 1)
  const notch = e.deltaMode !== 0 || Math.abs(px) >= 50
  if (notch) return clamp(-px / 200, -1, 1)
  return clamp(-px / 300, -0.5, 0.5)
}

export const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

/** Exponential approach factor for a frame of `dt` ms with time constant `tau`. */
export const approach = (dt: number, tau: number) => 1 - Math.exp(-Math.max(0, dt) / tau)

/* --------------------------- Level selection --------------------------- */
/**
 * Pyramid level for a fractional view zoom. Rounds (a level is shown from
 * L−0.5 to L+0.5) but with hysteresis: once a level is on screen it stays
 * until the view moves `hysteresis` past the halfway point, so a gesture
 * that hovers around x.5 doesn't flip between two levels and refetch.
 */
export const pickTileLevel = (
  viewZoom: number, minZoom: number, maxZoom: number, prev?: number | null, hysteresis = 0.15,
): number => {
  const hi = Math.min(maxZoom, MAX_TILE_ZOOM)
  const lo = Math.min(Math.max(0, minZoom), hi)
  let level = Math.round(viewZoom)
  if (prev != null && Number.isFinite(prev) && Math.abs(viewZoom - prev) < 0.5 + hysteresis) level = prev
  return clamp(level, lo, hi)
}

export interface TileRange { z: number; tx0: number; tx1: number; ty0: number; ty1: number; tilePx: number }

/** Tiles of level `z` covering the screen rect (left, top, w, h) at `viewZoom`, clipped to the world. */
export const tileRange = (left: number, top: number, w: number, h: number, viewZoom: number, z: number, margin = 0): TileRange => {
  const tilePx = TILE * Math.pow(2, viewZoom - z)
  const n = Math.pow(2, z)
  return {
    z,
    tilePx,
    tx0: Math.max(0, Math.floor(left / tilePx) - margin),
    tx1: Math.min(n - 1, Math.floor((left + w - 1) / tilePx) + margin),
    ty0: Math.max(0, Math.floor(top / tilePx) - margin),
    ty1: Math.min(n - 1, Math.floor((top + h - 1) / tilePx) + margin),
  }
}

/** Tile range of a lon/lat bounds at level z (inclusive) — used to skip tiles outside a pack. */
export const boundsTileRange = (bounds: [number, number, number, number] | undefined, z: number) => {
  if (!bounds) return null
  const [lon0, lat0, lon1, lat1] = bounds
  if (lon1 < lon0) return null /* antimeridian-crossing packs: don't cull */
  const n = Math.pow(2, z)
  const ws = worldSize(z)
  return {
    x0: clamp(Math.floor((lngToWorldX(lon0, z) / ws) * n), 0, n - 1),
    x1: clamp(Math.floor((lngToWorldX(lon1, z) / ws) * n - 1e-9), 0, n - 1),
    y0: clamp(Math.floor((latToWorldY(Math.max(lat0, lat1), z) / ws) * n), 0, n - 1),
    y1: clamp(Math.floor((latToWorldY(Math.min(lat0, lat1), z) / ws) * n - 1e-9), 0, n - 1),
  }
}

export const tileKey = (packId: string, z: number, x: number, y: number) => `${packId}:${z}/${x}/${y}`

/* ------------------------------ Fallbacks ------------------------------ */
export interface AncestorHit<T> {
  img: T
  z: number
  /** Source rectangle inside the ancestor's 256-px image covering the wanted tile. */
  sx: number; sy: number; sSize: number
}

/**
 * Nearest decoded ancestor of (z, x, y) up to `maxUp` levels — drawn
 * stretched as an instant preview while the real tile loads (zoom-in), or
 * forever for holes in sparse packs. Integer math via division, never bit
 * shifts, so it stays exact at z31–z44.
 */
export const findAncestor = <T>(
  get: (key: string) => T | undefined, packId: string, z: number, x: number, y: number, minZoom: number, maxUp = 12,
): AncestorHit<T> | null => {
  for (let d = 1; d <= maxUp && z - d >= minZoom; d++) {
    const f = Math.pow(2, d)
    const ax = Math.floor(x / f)
    const ay = Math.floor(y / f)
    const img = get(tileKey(packId, z - d, ax, ay))
    if (img !== undefined) {
      const sSize = TILE / f
      return { img, z: z - d, sx: (x - ax * f) * sSize, sy: (y - ay * f) * sSize, sSize }
    }
  }
  return null
}

export interface ChildHit<T> { img: T; z: number; x: number; y: number }

/**
 * Decoded descendants (one or two levels down) of (z, x, y) — reused when
 * zooming OUT so the area stays sharp instead of blanking until the coarser
 * tile arrives. Returns what exists; callers draw them over the ancestor.
 */
export const findChildren = <T>(
  get: (key: string) => T | undefined, packId: string, z: number, x: number, y: number, maxZoom: number, depth = 2,
): ChildHit<T>[] => {
  const out: ChildHit<T>[] = []
  const walk = (cz: number, cx: number, cy: number, left: number) => {
    if (left <= 0 || cz + 1 > maxZoom) return
    for (let dy = 0; dy < 2; dy++) {
      for (let dx = 0; dx < 2; dx++) {
        const nx = cx * 2 + dx
        const ny = cy * 2 + dy
        const img = get(tileKey(packId, cz + 1, nx, ny))
        if (img !== undefined) out.push({ img, z: cz + 1, x: nx, y: ny })
        else walk(cz + 1, nx, ny, left - 1)
      }
    }
  }
  walk(z, x, y, depth)
  return out
}

/* ------------------------------- Cache --------------------------------- */
export interface Closable { close?: () => void }

/**
 * LRU of decoded tiles with an adjustable capacity. Evicted ImageBitmaps are
 * `close()`d so their (often GPU-backed) memory is released immediately
 * rather than at the next GC.
 */
export class TileImageCache<T extends Closable | object = Closable> {
  private map = new Map<string, T>()
  private capacity: number
  constructor(capacity: number) {
    this.capacity = Math.max(16, Math.floor(capacity))
  }
  get size() { return this.map.size }
  get limit() { return this.capacity }
  /** Lookup without touching recency (fallback probes). */
  peek(key: string): T | undefined { return this.map.get(key) }
  /** Lookup + mark as recently used (tiles actually drawn). */
  get(key: string): T | undefined {
    const v = this.map.get(key)
    if (v !== undefined) {
      this.map.delete(key)
      this.map.set(key, v)
    }
    return v
  }
  has(key: string) { return this.map.has(key) }
  set(key: string, value: T): void {
    const old = this.map.get(key)
    if (old !== undefined && old !== value) this.release(old)
    this.map.delete(key)
    this.map.set(key, value)
    this.trim()
  }
  /** Resize the budget; shrinking evicts least-recently-used tiles at once. */
  setCapacity(n: number) {
    this.capacity = Math.max(16, Math.floor(n))
    this.trim()
  }
  /** Drop every tile of one pack (layer removed/replaced). */
  purgePrefix(prefix: string) {
    for (const [k, v] of [...this.map]) {
      if (k.startsWith(prefix)) {
        this.map.delete(k)
        this.release(v)
      }
    }
  }
  clear() {
    for (const v of this.map.values()) this.release(v)
    this.map.clear()
  }
  private trim() {
    while (this.map.size > this.capacity) {
      const oldest = this.map.keys().next().value as string | undefined
      if (oldest === undefined) break
      const v = this.map.get(oldest)
      this.map.delete(oldest)
      if (v !== undefined) this.release(v)
    }
  }
  private release(v: T) {
    try { (v as Closable).close?.() } catch { /* already closed */ }
  }
}

/** Default decoded-tile budget from the device's memory class (256² RGBA ≈ 256 KB each). */
export const defaultCacheCapacity = (deviceMemoryGB?: number, phone = false): number => {
  /* A decoded 256-px tile is ≈256 KB of (often GPU) memory. Phones — iPhones
     do not report deviceMemory at all — get a tighter budget (D5). */
  if (phone) return deviceMemoryGB !== undefined && deviceMemoryGB >= 6 ? 500 : 320
  const mem = deviceMemoryGB ?? 4
  if (mem >= 8) return 1400
  if (mem >= 4) return 900
  if (mem >= 2) return 600
  return 400
}

/* ------------------------------- Loader -------------------------------- */
export interface TileRequest {
  key: string
  packId: string
  z: number
  x: number
  y: number
  /** Lower = sooner. Visible tiles centre-out first, then prefetch. */
  priority: number
}

export interface TileLoaderOptions<T> {
  /** Max requests this loader runs at once. */
  concurrency: number
  /** Load + decode one tile; null = hole (no data at that address). */
  load: (req: TileRequest) => Promise<T | null>
  cache: TileImageCache<T & object>
  /** Known holes — shared between viewers, cleared when sources change. */
  holes: Set<string>
  /** Shared in-flight map so two viewers asking for one tile share the load. */
  inflight: Map<string, Promise<T | null>>
  /** A tile landed in the cache (or turned out to be a hole). */
  onSettled: (key: string, loaded: boolean) => void
}

/**
 * Prioritised, cancellable tile loader. `want()` REPLACES the pending
 * queue: tiles the user has already zoomed or panned past are dropped
 * before they start, so the network/disk always works on what is on screen
 * now. Requests already running finish (their result is still cached —
 * cheap to keep, and often wanted again a moment later).
 */
export class TileLoader<T extends object> {
  private queue: TileRequest[] = []
  private running = 0
  private active = new Set<string>()
  private disposed = false
  /** Loads started over the loader's lifetime — diagnostics/tests. */
  started = 0
  private opts: TileLoaderOptions<T>
  constructor(opts: TileLoaderOptions<T>) {
    this.opts = opts
  }

  want(requests: TileRequest[]): void {
    if (this.disposed) return
    const seen = new Set<string>()
    const next: TileRequest[] = []
    for (const r of requests) {
      if (seen.has(r.key)) continue
      seen.add(r.key)
      if (this.active.has(r.key) || this.opts.cache.has(r.key) || this.opts.holes.has(r.key)) continue
      next.push(r)
    }
    next.sort((a, b) => a.priority - b.priority)
    this.queue = next
    this.pump()
  }

  get pending() { return this.queue.length }
  get inFlight() { return this.running }

  dispose() {
    this.disposed = true
    this.queue = []
  }

  private pump() {
    while (!this.disposed && this.running < this.opts.concurrency && this.queue.length) {
      const req = this.queue.shift()!
      if (this.opts.cache.has(req.key) || this.opts.holes.has(req.key) || this.active.has(req.key)) continue
      this.start(req)
    }
  }

  private start(req: TileRequest) {
    this.running++
    this.started++
    this.active.add(req.key)
    let p = this.opts.inflight.get(req.key)
    if (!p) {
      p = this.opts.load(req).catch(() => null)
      this.opts.inflight.set(req.key, p)
      const shared = p
      void shared.then((img) => {
        if (this.opts.inflight.get(req.key) === shared) this.opts.inflight.delete(req.key)
        if (img) this.opts.cache.set(req.key, img as T & object)
        else this.opts.holes.add(req.key)
      })
    }
    void p.then((img) => {
      this.running--
      this.active.delete(req.key)
      if (!this.disposed) this.opts.onSettled(req.key, Boolean(img))
      this.pump()
    })
  }
}

/* ----------------------------- Prioritising ---------------------------- */
/**
 * Build the wanted set for a pack: the visible tiles of `z` ordered from the
 * viewport centre outwards, then (lower priority) a one-tile ring for
 * panning and the parent level for instant zoom-out. Tiles outside the
 * pack's bounds are never requested.
 */
export const plannedRequests = (
  packId: string, left: number, top: number, w: number, h: number, viewZoom: number, z: number,
  opts: { minZoom: number; bounds?: [number, number, number, number]; basePriority?: number; prefetch?: boolean },
): TileRequest[] => {
  const out: TileRequest[] = []
  const base = opts.basePriority ?? 0
  const cxWorld = left + w / 2
  const cyWorld = top + h / 2
  const push = (level: number, margin: number, offset: number, onlyRing: boolean) => {
    const r = tileRange(left, top, w, h, viewZoom, level, margin)
    const inner = margin > 0 ? tileRange(left, top, w, h, viewZoom, level, 0) : null
    const b = boundsTileRange(opts.bounds, level)
    for (let ty = r.ty0; ty <= r.ty1; ty++) {
      for (let tx = r.tx0; tx <= r.tx1; tx++) {
        if (onlyRing && inner && tx >= inner.tx0 && tx <= inner.tx1 && ty >= inner.ty0 && ty <= inner.ty1) continue
        if (b && (tx < b.x0 || tx > b.x1 || ty < b.y0 || ty > b.y1)) continue
        const dx = (tx + 0.5) * r.tilePx - cxWorld
        const dy = (ty + 0.5) * r.tilePx - cyWorld
        const dist = Math.sqrt(dx * dx + dy * dy) / Math.max(1, r.tilePx)
        out.push({ key: tileKey(packId, level, tx, ty), packId, z: level, x: tx, y: ty, priority: base + offset + dist })
      }
    }
  }
  push(z, 0, 0, false)
  if (opts.prefetch !== false) {
    if (z - 1 >= opts.minZoom) push(z - 1, 0, 1000, false)
    push(z, 1, 2000, true)
  }
  return out
}
