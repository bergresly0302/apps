import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useDevicePrefs } from '../../lib/devicePrefs'
import clsx from 'clsx'
import { geoMercator, geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import world50 from 'world-atlas/countries-50m.json'
import { Icon } from '../ui/Icon'
import { MapPopup } from './MapPopup'
import { initialOf, markerColor } from './geo'
import { RASTER_EVENT, getTileBytes, setActiveRasterId, type RasterLayer } from '../../lib/rasterLayers'
import { parseOverlayText, hexToRgba, isPolygonType, isLineType, isPointType } from '../../lib/vectorRender'
import { GcpPins } from './GcpPins'
import { lngLatToWebMercator, type ControlPoint } from '../../lib/georef'
import type { Category, Company, StatusDef } from '../../lib/types'
import { useT } from '../../lib/i18n'
import { categoryLabel } from '../../lib/categoryLabels'
import {
  MAX_TILE_ZOOM, TILE, TileImageCache, TileLoader, approach, boundsTileRange, clamp, defaultCacheCapacity,
  easeInOutCubic, findAncestor, findChildren, fitBoundsView, latToWorldY, lngToWorldX, pickTileLevel,
  plannedRequests, tileKey, tileRange, viewAt, wheelZoomDelta, worldXToLng, worldYToLat, zoomAround,
  type TileRequest, type View,
} from '../../lib/tileEngine'
import { LAYER_FOCUS_EVENT, clearLayerFocus, loadCamera, peekLayerFocus, saveCamera } from '../../lib/layerFocus'

/**
 * Google-Maps-style offline raster engine.
 *
 * Reference grid: Web Mercator (EPSG:3857), the same tiling every consumer
 * web map uses — one world pixel = one CSS pixel, tiles addressed by `{z}/{x}/{y}`.
 * Tiles come from MBTiles packs (bundled demos, imported archives, files
 * opened without copying, or a region downloaded on this device) — no
 * network is ever needed to *view* the map. Companies are re-projected into
 * the same grid, so markers, clusters, the popup, scale bar and readout all
 * stay in register with the imagery.
 *
 * Rendering pipeline (see lib/tileEngine.ts for the pure parts):
 *   • the camera lives in a ref; React state mirrors it only for the DOM
 *     chrome (markers, readouts), and the canvas repaints in the same commit;
 *   • tile arrivals never re-render React — they schedule ONE canvas repaint
 *     per animation frame no matter how many tiles landed;
 *   • missing tiles are covered by the nearest decoded ancestor (stretched)
 *     and any decoded descendants (shrunk) — never a flat placeholder square;
 *   • zoom is animated and eased (wheel, buttons, double-click, keys, focus),
 *     drag pans keep their momentum, pinch stays 1:1 with the fingers;
 *   • while a zoom/fly animation runs, tiles are requested for where the
 *     camera is GOING, centre-out, and the queue is replaced every frame so
 *     tiles the user already zoomed past are never loaded first;
 *   • decoding uses createImageBitmap (off the main thread) into an LRU
 *     shared by every viewer, sized from the device's memory class.
 */

/** Ceiling for the canvas backing store — 2× covers retina without 3× memory. */
const MAX_DPR = 2
const NICE_STEPS = [
  0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000,
  10000, 20000, 50000, 100000, 200000, 500000, 1000000, 2000000,
]

/* ---------------- Natural Earth reference data (precomputed) ---------------- */
interface CountryFeature {
  type: 'Feature'
  geometry: unknown
  properties?: { name?: string }
}
interface CountryEntry {
  feature: CountryFeature
  /** Bounding box + label anchor in zoom-0 world pixels (256-px world). */
  x0: number; y0: number; x1: number; y1: number
  cx: number; cy: number
}
let countryEntries: CountryEntry[] | null = null
/** Country polygons with zoom-0 boxes, computed once — per frame the
 *  boundaries are culled to the viewport and labels placed by scaling,
 *  instead of re-measuring 240 polygons with d3 on every animation frame. */
const getCountries = (): CountryEntry[] => {
  if (countryEntries) return countryEntries
  try {
    const topo = world50 as unknown as { objects: { countries: object } }
    const fc = feature(topo as never, topo.objects.countries as never) as unknown as { features: CountryFeature[] }
    const proj = geoMercator().scale(TILE / (2 * Math.PI)).translate([TILE / 2, TILE / 2]).precision(0)
    const path = geoPath(proj)
    countryEntries = (fc.features ?? []).map((f) => {
      const [[x0, y0], [x1, y1]] = path.bounds(f as never)
      const [cx, cy] = path.centroid(f as never)
      return { feature: f, x0, y0, x1, y1, cx, cy }
    }).filter((e) => [e.x0, e.y0, e.x1, e.y1].every(Number.isFinite))
  } catch {
    countryEntries = []
  }
  return countryEntries
}

/* ------------------------ Shared decoded-tile store ------------------------ */
type TileImage = ImageBitmap | HTMLImageElement
const deviceMemory = typeof navigator !== 'undefined'
  ? (navigator as Navigator & { deviceMemory?: number }).deviceMemory
  : undefined
/** One LRU for every viewer (main map, dashboard, detail page, pickers) —
 *  remounting a map or opening a second one reuses decoded tiles. */
const tileCache = new TileImageCache<TileImage>(defaultCacheCapacity(deviceMemory))
const baseCacheCapacity = tileCache.limit
/** Addresses that returned no data. Re-probed after any layer change
 *  (a reconnected file, a finished download) or when the network returns. */
const tileHoles = new Set<string>()
const tileInflight = new Map<string, Promise<TileImage | null>>()
if (typeof window !== 'undefined') {
  const resetHoles = () => tileHoles.clear()
  window.addEventListener(RASTER_EVENT, resetHoles)
  window.addEventListener('online', resetHoles)
}

const mimeOf = (b: Uint8Array): string => {
  if (b[0] === 0x89 && b[1] === 0x50) return 'image/png'
  if (b[0] === 0xff && b[1] === 0xd8) return 'image/jpeg'
  if (b[0] === 0x52 && b[1] === 0x49 && b[8] === 0x57 && b[9] === 0x45) return 'image/webp'
  if (b[0] === 0x47 && b[1] === 0x49) return 'image/gif'
  return 'application/octet-stream'
}

/** Bytes → drawable. createImageBitmap decodes off the main thread; the
 *  <img> path covers engines/formats where it is unavailable or refuses. */
const decodeTile = async (bytes: Uint8Array): Promise<TileImage | null> => {
  const blob = new Blob([bytes as BlobPart], { type: mimeOf(bytes) })
  if (typeof createImageBitmap === 'function') {
    try {
      return await createImageBitmap(blob)
    } catch { /* fall back to <img> */ }
  }
  const url = URL.createObjectURL(blob)
  try {
    const img = new Image()
    img.decoding = 'async'
    img.src = url
    await img.decode()
    return img
  } catch {
    return null
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** A raster pack drawn on top of the base layer, in draw order. */
export interface RasterOverlayItem {
  kind: 'raster'
  layer: RasterLayer
  opacity: number
}
/** A stackable vector overlay (GeoJSON-family) drawn on top of any base map, in draw order. */
export interface VectorOverlayItem {
  kind: 'vector'
  layer: { id: string; name: string; attribution?: string; color: string; text: string }
  opacity: number
}
export type MapOverlay = RasterOverlayItem | VectorOverlayItem

/** Renders the current map view (imagery + overlays + markers) to a PNG. */
export type MapExporter = () => Promise<Blob | null>

/** Usable bounds: four finite numbers that describe a non-empty box. */
const usableBounds = (b?: [number, number, number, number]): b is [number, number, number, number] =>
  Array.isArray(b) && b.length === 4 && b.every(Number.isFinite) && b[3] > b[1] && b[2] !== b[0]

/** Camera that shows a whole pack: fit its bounds (spec §1.5 step 6), else its
 *  declared centre, else a neutral default — clamped to its zoom range. */
const fitPack = (layer: RasterLayer, w: number, h: number): View => {
  const lo = Math.max(0, layer.minZoom)
  const hi = Math.max(lo, layer.maxZoom)
  const worldWide = usableBounds(layer.bounds) && Math.abs(layer.bounds[2] - layer.bounds[0]) >= 350
  if (usableBounds(layer.bounds) && !(worldWide && layer.center)) {
    return fitBoundsView(layer.bounds, w, h, lo, hi)
  }
  if (layer.center && layer.center.every(Number.isFinite)) {
    return viewAt(layer.center[0], layer.center[1], clamp(layer.center[2], lo, hi))
  }
  return viewAt(10.5, 53.5, clamp(Math.min(5, hi), lo, hi))
}

/** Is the camera's centre inside (a margin around) the pack's coverage? */
const viewInside = (v: View, layer: RasterLayer): boolean => {
  if (!usableBounds(layer.bounds)) return true
  const lng = worldXToLng(v.camX, v.zoom)
  const lat = worldYToLat(v.camY, v.zoom)
  const [lon0, lat0, lon1, lat1] = layer.bounds
  const mx = Math.max(0.05, (lon1 - lon0) * 0.1)
  const my = Math.max(0.05, (lat1 - lat0) * 0.1)
  const inLon = lon1 >= lon0 ? lng >= lon0 - mx && lng <= lon1 + mx : lng >= lon0 - mx || lng <= lon1 + mx
  return inLon && lat >= lat0 - my && lat <= lat1 + my
}

const prefersReducedMotion = () => {
  try { return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false } catch { return false }
}

type Anim =
  | { kind: 'zoom'; target: number; ax: number; ay: number; last: number }
  | { kind: 'fly'; from: View; to: View; t0: number; dur: number }
  | { kind: 'inertia'; vx: number; vy: number; last: number }

interface Props {
  layer: RasterLayer
  companies: Company[]
  categories: Category[]
  statuses: StatusDef[]
  selectedId: string | null
  onSelect: (id: string | null) => void
  labels: boolean
  showMarkers?: boolean
  height?: number
  /**
   * full — interactive chrome; preview — inert, page scrolls over it;
   * compact — interactive (pan/zoom/pick) but chrome is minimal (zoom only).
   */
  variant?: 'full' | 'preview' | 'compact'
  focusToken?: number
  suppressPopup?: boolean
  onDetails?: (id: string) => void
  onEdit?: (company: Company) => void
  canEdit?: boolean
  /** Extra in-map controls rendered in the top-right stack, after the reset/target button. */
  controls?: React.ReactNode
  /** A single location pin (e.g. the form's chosen coordinate), screen-projected. */
  pin?: { lat: number; lng: number } | null
  /** The device position (Locate me): drawn as a blue dot; the map recentres when `token` changes. */
  locate?: { lat: number; lng: number; token: number; accuracyPx?: number } | null
  /** Control points captured on the canvas (persisted by the caller). */
  controlPoints?: ControlPoint[]
  /** When true, a canvas click drops a control point instead of clearing selection. */
  captureMode?: boolean
  onCapture?: (lng: number, lat: number) => void
  /** Overlays drawn above the base layer, in draw order (merged compositing — raster packs and vector overlays). */
  overlays?: MapOverlay[]
  /** Draw Natural Earth country boundaries over the raster stack. */
  vectorBoundaries?: boolean
  /** Draw country name labels over the raster stack. */
  vectorLabels?: boolean
  /** Receives a function that renders the current view to a PNG («Export image»). */
  exportRef?: React.MutableRefObject<MapExporter | null>
}

export function TileMap({
  layer, companies, categories, statuses, selectedId, onSelect, labels,
  showMarkers = true, height = 560, variant = 'full', focusToken = 0,
  suppressPopup = false, onDetails, onEdit, canEdit = true,
  controlPoints = [], captureMode = false, onCapture, pin = null, locate = null, controls,
  overlays = [], vectorBoundaries = false, vectorLabels = false, exportRef,
}: Props) {
  const t = useT()
  const hostRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const scratchRef = useRef<HTMLCanvasElement | null>(null)
  const [size, setSize] = useState({ w: 800, h: height })
  const sizeRef = useRef(size)
  sizeRef.current = size

  /* ------------------------------ Camera ------------------------------- */
  /* The ref is the source of truth (animations + paint read it every frame);
     the state mirror re-renders the DOM chrome in step with the canvas. */
  const [view, setViewState] = useState<View>(() => fitPack(layer, size.w, size.h))
  const viewRef = useRef(view)
  const setView = useCallback((next: View | ((v: View) => View)) => {
    const v = typeof next === 'function' ? next(viewRef.current) : next
    if (!Number.isFinite(v.camX) || !Number.isFinite(v.camY) || !Number.isFinite(v.zoom)) return
    viewRef.current = v
    setViewState(v)
  }, [])

  const [hover, setHover] = useState<{ id: string; x: number; y: number } | null>(null)
  const [cursor, setCursor] = useState<{ lat: number; lng: number } | null>(null)
  const drag = useRef<{ x: number; y: number; camX: number; camY: number; moved: boolean } | null>(null)
  const dragSamples = useRef<{ x: number; y: number; t: number }[]>([])
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const pinch = useRef<{ dist: number; mid: { x: number; y: number }; zoom: number; camX: number; camY: number } | null>(null)

  /* Every pack on screen, by id — the loader resolves requests through it. */
  const rasterOverlays = useMemo(
    () => overlays.filter((o): o is RasterOverlayItem => o.kind === 'raster'),
    [overlays],
  )
  const packsRef = useRef(new Map<string, RasterLayer>())
  packsRef.current = new Map([[layer.id, layer], ...rasterOverlays.map((o) => [o.layer.id, o.layer] as const)])

  /* Zoom range: from two levels above the base's coarsest tiles (whole-pack
     overview) to four levels of over-zoom past the finest pack on screen. */
  const zoomBounds = useMemo(() => {
    const nativeMax = Math.max(layer.maxZoom, ...rasterOverlays.map((o) => o.layer.maxZoom))
    const min = Math.max(0, Math.min(layer.minZoom - 2, MAX_TILE_ZOOM))
    return { min, max: Math.max(min + 1, Math.min(MAX_TILE_ZOOM, nativeMax + 4)) }
  }, [layer.maxZoom, layer.minZoom, rasterOverlays])
  const zoomBoundsRef = useRef(zoomBounds)
  zoomBoundsRef.current = zoomBounds

  /* ---------------------------- Repaint loop ---------------------------- */
  const paintRef = useRef<() => void>(() => {})
  const paintFrame = useRef(0)
  const requestPaint = useCallback(() => {
    if (paintFrame.current) return
    paintFrame.current = requestAnimationFrame(() => {
      paintFrame.current = 0
      paintRef.current()
    })
  }, [])

  /* ------------------------------ Loader -------------------------------- */
  const loaderRef = useRef<TileLoader<TileImage> | null>(null)
  useEffect(() => {
    const loader = new TileLoader<TileImage>({
      /* Local archives answer in milliseconds — a few parallel lookups hide
         the per-read latency; streaming layers stay polite to the server. */
      concurrency: 6,
      cache: tileCache,
      holes: tileHoles,
      inflight: tileInflight,
      load: async (req: TileRequest) => {
        const pack = packsRef.current.get(req.packId)
        if (!pack) return null
        const bytes = await getTileBytes(pack, req.z, req.x, req.y)
        return bytes && bytes.length ? decodeTile(bytes) : null
      },
      onSettled: () => requestPaint(),
    })
    loaderRef.current = loader
    requestPaint()
    /* Sources changed (reconnect, download finished, Save map): holes were
       reset by the shared listener — repaint so they are asked for again. */
    window.addEventListener(RASTER_EVENT, requestPaint)
    window.addEventListener('online', requestPaint)
    return () => {
      loader.dispose()
      if (loaderRef.current === loader) loaderRef.current = null
      window.removeEventListener(RASTER_EVENT, requestPaint)
      window.removeEventListener('online', requestPaint)
      if (paintFrame.current) cancelAnimationFrame(paintFrame.current)
      paintFrame.current = 0
    }
  }, [requestPaint])

  /* ---------------------------- Animations ------------------------------ */
  const animRef = useRef<Anim | null>(null)
  const animFrame = useRef(0)
  /** Where the running animation will leave the camera — tiles are fetched for it. */
  const targetViewRef = useRef<View | null>(null)

  const stopAnim = useCallback(() => {
    animRef.current = null
    targetViewRef.current = null
    if (animFrame.current) cancelAnimationFrame(animFrame.current)
    animFrame.current = 0
  }, [])

  const stepRef = useRef<(now: number) => void>(() => {})
  stepRef.current = (now: number) => {
    animFrame.current = 0
    const a = animRef.current
    if (!a) { targetViewRef.current = null; return }
    const v = viewRef.current
    const { w, h } = sizeRef.current
    let next: View = v
    let done = false
    if (a.kind === 'zoom') {
      const k = approach(now - a.last, 80)
      a.last = Math.max(a.last, now)
      let z = v.zoom + (a.target - v.zoom) * k
      if (Math.abs(a.target - z) < 0.004) { z = a.target; done = true }
      next = zoomAround(v, z, a.ax, a.ay, w, h)
    } else if (a.kind === 'fly') {
      const p = a.dur <= 0 ? 1 : clamp((now - a.t0) / a.dur, 0, 1)
      const e = easeInOutCubic(p)
      /* Interpolate the centre in zoom-independent (zoom-0) world units. */
      const fs = Math.pow(2, a.from.zoom)
      const ts = Math.pow(2, a.to.zoom)
      const fx = a.from.camX / fs
      const fy = a.from.camY / fs
      const tx = a.to.camX / ts
      const ty = a.to.camY / ts
      const z = a.from.zoom + (a.to.zoom - a.from.zoom) * e
      const s = Math.pow(2, z)
      next = { camX: (fx + (tx - fx) * e) * s, camY: (fy + (ty - fy) * e) * s, zoom: z }
      if (p >= 1) { next = a.to; done = true }
    } else {
      const dt = Math.min(64, Math.max(0, now - a.last))
      a.last = Math.max(a.last, now)
      const decay = Math.exp(-dt / 325)
      a.vx *= decay
      a.vy *= decay
      next = { ...v, camX: v.camX + a.vx * dt, camY: v.camY + a.vy * dt }
      if (Math.hypot(a.vx, a.vy) < 0.02) done = true
    }
    setView(next)
    if (done) {
      animRef.current = null
      targetViewRef.current = null
      requestPaint() /* settle: full prefetch for the resting view */
    } else {
      animFrame.current = requestAnimationFrame((ts) => stepRef.current(ts))
    }
  }
  const startAnim = useCallback((a: Anim, target: View) => {
    animRef.current = a
    targetViewRef.current = target
    if (!animFrame.current) animFrame.current = requestAnimationFrame((ts) => stepRef.current(ts))
  }, [])
  useEffect(() => () => stopAnim(), [stopAnim])

  /** Animated zoom by `delta` levels, anchored at screen point (px, py).
   *  Successive calls (wheel ticks) extend the same eased animation. */
  const zoomBy = useCallback((delta: number, px?: number, py?: number) => {
    const { w, h } = sizeRef.current
    const ax = px ?? w / 2
    const ay = py ?? h / 2
    const v = viewRef.current
    const a = animRef.current
    const zb = zoomBoundsRef.current
    const from = a?.kind === 'zoom' ? a.target : v.zoom
    const target = clamp(from + delta, zb.min, zb.max)
    if (prefersReducedMotion()) {
      stopAnim()
      setView(zoomAround(v, target, ax, ay, w, h))
      return
    }
    const targetView = zoomAround(v, target, ax, ay, w, h)
    if (a?.kind === 'zoom') {
      a.target = target
      a.ax = ax
      a.ay = ay
      targetViewRef.current = targetView
    } else {
      startAnim({ kind: 'zoom', target, ax, ay, last: performance.now() }, targetView)
    }
  }, [setView, startAnim, stopAnim])

  /** Legacy factor API (cluster clicks): ×factor = log2(factor) levels. */
  const zoomAt = useCallback((factor: number, px?: number, py?: number) => zoomBy(Math.log2(factor), px, py), [zoomBy])

  /** Eased flight to a camera (focus, reset, keyboard pans). */
  const flyTo = useCallback((to: View, durMs?: number) => {
    const zb = zoomBoundsRef.current
    const target = { ...to, zoom: clamp(to.zoom, zb.min, zb.max) }
    if (target.zoom !== to.zoom) {
      const s = Math.pow(2, target.zoom - to.zoom)
      target.camX = to.camX * s
      target.camY = to.camY * s
    }
    const from = viewRef.current
    const dz = Math.abs(target.zoom - from.zoom)
    const dur = prefersReducedMotion() ? 0 : durMs ?? clamp(320 + dz * 90, 320, 1100)
    if (dur <= 0) {
      stopAnim()
      setView(target)
      return
    }
    stopAnim()
    startAnim({ kind: 'fly', from, to: target, t0: performance.now(), dur }, target)
  }, [setView, startAnim, stopAnim])

  /** Per-pack pyramid level on screen — the hysteresis memory. */
  const levelMemo = useRef(new Map<string, number>())

  /* ----------------------- Initial camera & focus ----------------------- */
  /* Consume a pending «Use this map» focus request if its layer is on screen. */
  const tryFocus = useCallback((animate: boolean): boolean => {
    if (variant !== 'full') return false
    const id = peekLayerFocus()
    if (!id) return false
    const pack = packsRef.current.get(id)
    if (!pack) return false
    clearLayerFocus()
    const { w, h } = sizeRef.current
    const target = fitPack(pack, w, h)
    if (animate) flyTo(target)
    else { stopAnim(); setView(target) }
    return true
  }, [flyTo, setView, stopAnim, variant])

  /* Measure synchronously before the first paint so the first fit is right. */
  const initialisedRef = useRef(false)
  useLayoutEffect(() => {
    const el = hostRef.current
    if (!el) return
    const measure = () => {
      const rect = el.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      const prev = sizeRef.current
      if (prev.w === rect.width && prev.h === rect.height) return
      const next = { w: rect.width, h: rect.height }
      sizeRef.current = next
      setSize(next)
      requestPaint()
    }
    measure()
    if (!initialisedRef.current) {
      initialisedRef.current = true
      const { w, h } = sizeRef.current
      const saved = variant === 'full' ? loadCamera() : null
      if (!tryFocus(false)) {
        const restored = saved ? viewAt(saved.lng, saved.lat, saved.zoom) : null
        setView(restored && viewInside(restored, layer) ? restored : fitPack(layer, w, h))
      }
    }
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
    /* eslint-disable-next-line react-hooks/exhaustive-deps */
  }, [height])

  /* Base layer switched (Satellite ⇄ Terrain, another pack): keep the
     user's camera when the new layer covers it — only fly to the new
     layer's coverage when the current view would show nothing. */
  const appliedLayerRef = useRef(layer.id)
  useEffect(() => {
    if (appliedLayerRef.current === layer.id) return
    appliedLayerRef.current = layer.id
    levelMemo.current.clear()
    if (tryFocus(true)) return
    if (!viewInside(viewRef.current, layer)) {
      const { w, h } = sizeRef.current
      flyTo(fitPack(layer, w, h))
    } else {
      const zb = zoomBoundsRef.current
      const v = viewRef.current
      if (v.zoom < zb.min || v.zoom > zb.max) flyTo({ ...v }, 300)
    }
    /* eslint-disable-next-line react-hooks/exhaustive-deps */
  }, [layer.id])

  /* A focus request for an overlay that just joined the stack, or one raised
     while the map is already open (layer panel). */
  const overlayIds = rasterOverlays.map((o) => o.layer.id).join('|')
  useEffect(() => { tryFocus(true) }, [overlayIds, tryFocus])
  useEffect(() => {
    const onFocus = () => { tryFocus(true) }
    window.addEventListener(LAYER_FOCUS_EVENT, onFocus)
    return () => window.removeEventListener(LAYER_FOCUS_EVENT, onFocus)
  }, [tryFocus])

  /* Remember the main map's camera for the session (throttled by idle). */
  useEffect(() => {
    if (variant !== 'full') return
    const id = window.setTimeout(() => {
      saveCamera({ lng: worldXToLng(view.camX, view.zoom), lat: worldYToLat(view.camY, view.zoom), zoom: view.zoom })
    }, 400)
    return () => window.clearTimeout(id)
  }, [view, variant])

  /* ------------------------------ Painting ------------------------------ */

  paintRef.current = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const { w, h } = sizeRef.current
    const v = viewRef.current
    const dpr = Math.min(MAX_DPR, window.devicePixelRatio || 1)
    const cw = Math.max(1, Math.round(w * dpr))
    const ch = Math.max(1, Math.round(h * dpr))
    /* Resizing the backing store reallocates it — only when it changes. */
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw
      canvas.height = ch
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.globalAlpha = 1
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'

    /* Ocean/backdrop — a neutral deep slate behind the imagery */
    ctx.fillStyle = '#0d141d'
    ctx.fillRect(0, 0, w, h)

    const left = v.camX - w / 2
    const top = v.camY - h / 2
    const snap = (value: number) => Math.round(value * dpr) / dpr
    const peek = (key: string) => tileCache.peek(key)

    /* Where the camera is heading (mid-animation) — tiles are fetched for it. */
    const goal = targetViewRef.current
    const animating = Boolean(animRef.current)
    const requests: TileRequest[] = []
    let visibleCount = 0

    const coverage = (pack: RasterLayer, fill: string, stroke?: string) => {
      if (!usableBounds(pack.bounds)) return
      const [lon0, lat0, lon1, lat1] = pack.bounds
      const x0 = lngToWorldX(lon0, v.zoom) - left
      const y0 = latToWorldY(lat1, v.zoom) - top
      const x1 = lngToWorldX(lon1, v.zoom) - left
      const y1 = latToWorldY(lat0, v.zoom) - top
      ctx.fillStyle = fill
      ctx.fillRect(x0, y0, x1 - x0, y1 - y0)
      if (stroke) {
        ctx.strokeStyle = stroke
        ctx.lineWidth = 1
        ctx.strokeRect(x0 + 0.5, y0 + 0.5, x1 - x0 - 1, y1 - y0 - 1)
      }
    }

    /* One raster pack: its own Web Mercator grid and zoom clamp, so packs stay
       congruent with each other and with the markers. Missing tiles show the
       best decoded ancestor (stretched) under any decoded descendants. */
    const drawPack = (target: CanvasRenderingContext2D, pack: RasterLayer, stackIndex: number) => {
      const level = pickTileLevel(v.zoom, pack.minZoom, pack.maxZoom, levelMemo.current.get(pack.id))
      levelMemo.current.set(pack.id, level)
      const r = tileRange(left, top, w, h, v.zoom, level)
      const b = boundsTileRange(usableBounds(pack.bounds) ? pack.bounds : undefined, level)
      for (let ty = r.ty0; ty <= r.ty1; ty++) {
        for (let tx = r.tx0; tx <= r.tx1; tx++) {
          if (b && (tx < b.x0 || tx > b.x1 || ty < b.y0 || ty > b.y1)) continue
          visibleCount++
          const x0 = snap(tx * r.tilePx - left)
          const y0 = snap(ty * r.tilePx - top)
          const dw = snap((tx + 1) * r.tilePx - left) - x0
          const dh = snap((ty + 1) * r.tilePx - top) - y0
          const img = tileCache.get(tileKey(pack.id, level, tx, ty))
          if (img) {
            target.drawImage(img, x0, y0, dw, dh)
            continue
          }
          const anc = findAncestor(peek, pack.id, level, tx, ty, pack.minZoom)
          if (anc) {
            tileCache.get(tileKey(pack.id, anc.z, Math.floor(tx / 2 ** (level - anc.z)), Math.floor(ty / 2 ** (level - anc.z))))
            target.drawImage(anc.img, anc.sx, anc.sy, anc.sSize, anc.sSize, x0, y0, dw, dh)
          }
          for (const kid of findChildren(peek, pack.id, level, tx, ty, pack.maxZoom, 2)) {
            const f = Math.pow(2, kid.z - level)
            const kp = r.tilePx / f
            const kx = snap(kid.x * kp - left)
            const ky = snap(kid.y * kp - top)
            target.drawImage(kid.img, kx, ky, snap((kid.x + 1) * kp - left) - kx, snap((kid.y + 1) * kp - top) - ky)
          }
        }
      }
      /* Wanted set: the goal view while animating (plus what is on screen
         now, a notch lower), the resting view with prefetch otherwise. */
      const basePriority = stackIndex * 0.35
      const zoomRange = { minZoom: pack.minZoom, bounds: usableBounds(pack.bounds) ? pack.bounds : undefined }
      if (goal && animating) {
        const gLevel = pickTileLevel(goal.zoom, pack.minZoom, pack.maxZoom)
        requests.push(...plannedRequests(pack.id, goal.camX - w / 2, goal.camY - h / 2, w, h, goal.zoom, gLevel,
          { ...zoomRange, basePriority, prefetch: false }))
        requests.push(...plannedRequests(pack.id, left, top, w, h, v.zoom, level,
          { ...zoomRange, basePriority: basePriority + 500, prefetch: false }))
      } else {
        requests.push(...plannedRequests(pack.id, left, top, w, h, v.zoom, level, { ...zoomRange, basePriority }))
      }
    }

    coverage(layer, '#131c27', 'rgba(94, 234, 212, 0.22)')
    drawPack(ctx, layer, 0)

    /* Overlays with opacity < 1 are composed on a scratch canvas first, so the
       ancestor + descendant fallback draws can't double up their alpha. */
    const scratchCtx = (): CanvasRenderingContext2D | null => {
      let sc = scratchRef.current
      if (!sc) {
        sc = document.createElement('canvas')
        scratchRef.current = sc
      }
      if (sc.width !== cw || sc.height !== ch) {
        sc.width = cw
        sc.height = ch
      }
      const sctx = sc.getContext('2d')
      if (!sctx) return null
      sctx.setTransform(1, 0, 0, 1, 0, 0)
      sctx.clearRect(0, 0, cw, ch)
      sctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      sctx.imageSmoothingEnabled = true
      sctx.imageSmoothingQuality = 'high'
      return sctx
    }

    /* Vector overlay — GeoJSON-family layer drawn with the same calibrated
       Web Mercator grid, so it stays perfectly registered with the imagery. */
    const drawVectorOverlay = (item: VectorOverlayItem) => {
      const fc = parseOverlayText(item.layer.id, item.layer.text)
      if (!fc || !fc.features.length) return
      const ws = TILE * Math.pow(2, v.zoom)
      const projection = geoMercator()
        .scale(ws / (2 * Math.PI))
        .translate([ws / 2 - left, ws / 2 - top])
        .precision(0)
        .clipExtent([[-4, -4], [w + 4, h + 4]])
      const path = geoPath(projection, ctx)
      const color = item.layer.color || '#f97316'

      const polygons = fc.features.filter((f) => isPolygonType(f.geometry?.type))
      const lines = fc.features.filter((f) => isLineType(f.geometry?.type))
      const points = fc.features.filter((f) => isPointType(f.geometry?.type))

      ctx.globalAlpha = item.opacity
      /* polygons: translucent fill + solid edge */
      if (polygons.length) {
        const fcPoly = { type: 'FeatureCollection', features: polygons } as never
        ctx.beginPath()
        path(fcPoly)
        ctx.fillStyle = hexToRgba(color, 0.24)
        ctx.fill()
        ctx.lineWidth = 1.5
        ctx.lineJoin = 'round'
        ctx.strokeStyle = color
        ctx.stroke()
      }
      /* lines: dark casing underneath for legibility on any imagery */
      if (lines.length) {
        const fcLine = { type: 'FeatureCollection', features: lines } as never
        ctx.beginPath()
        path(fcLine)
        ctx.lineWidth = 3.2
        ctx.lineJoin = 'round'
        ctx.lineCap = 'round'
        ctx.strokeStyle = 'rgba(10, 16, 24, 0.55)'
        ctx.stroke()
        ctx.beginPath()
        path(fcLine)
        ctx.lineWidth = 1.7
        ctx.strokeStyle = color
        ctx.stroke()
      }
      /* points: filled dot with light halo */
      if (points.length) {
        ctx.lineWidth = 1.4
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)'
        for (const f of points) {
          const geometry = f.geometry
          const coords = geometry?.type === 'MultiPoint' ? (geometry as { coordinates: number[][] }).coordinates : [(geometry as { coordinates: number[] } | null)?.coordinates ?? []]
          for (const c of coords) {
            if (!c || c.length < 2) continue
            const p = projection([c[0], c[1]])
            if (!p) continue
            const [x, y] = p
            if (x < -20 || y < -20 || x > w + 20 || y > h + 20) continue
            ctx.beginPath()
            ctx.arc(x, y, 4.2, 0, 2 * Math.PI)
            ctx.fillStyle = color
            ctx.fill()
            ctx.stroke()
          }
        }
      }
      ctx.globalAlpha = 1
    }

    overlays.forEach((overlay, i) => {
      if (overlay.opacity <= 0) return
      if (overlay.kind === 'raster') {
        /* Coverage rectangle — translucent so the imagery underneath shows
           through the overlay's empty margins */
        coverage(overlay.layer, 'rgba(19, 28, 39, 0.45)')
        if (overlay.opacity >= 0.999) {
          drawPack(ctx, overlay.layer, i + 1)
        } else {
          const sctx = scratchCtx()
          if (!sctx) return
          drawPack(sctx, overlay.layer, i + 1)
          ctx.save()
          ctx.setTransform(1, 0, 0, 1, 0, 0)
          ctx.globalAlpha = overlay.opacity
          ctx.drawImage(scratchRef.current!, 0, 0)
          ctx.restore()
        }
      } else {
        drawVectorOverlay(overlay)
      }
    })

    /* ----------------- Vector reference overlays (d3) ------------------- */
    if (vectorBoundaries || vectorLabels) {
      const countries = getCountries()
      const s = Math.pow(2, v.zoom)
      /* Viewport in zoom-0 world pixels, for culling. */
      const vx0 = left / s
      const vy0 = top / s
      const vx1 = (left + w) / s
      const vy1 = (top + h) / s
      const inView = countries.filter((c) => c.x1 >= vx0 && c.x0 <= vx1 && c.y1 >= vy0 && c.y0 <= vy1)
      if (vectorBoundaries && inView.length) {
        const ws = TILE * s
        const projection = geoMercator()
          .scale(ws / (2 * Math.PI))
          .translate([ws / 2 - left, ws / 2 - top])
          .precision(0)
          .clipExtent([[-4, -4], [w + 4, h + 4]])
        const path = geoPath(projection, ctx)
        const fc = { type: 'FeatureCollection', features: inView.map((c) => c.feature) } as never
        /* Dark casing first, light line on top — legible on any imagery */
        ctx.beginPath()
        path(fc)
        ctx.lineWidth = 1.5
        ctx.lineJoin = 'round'
        ctx.strokeStyle = 'rgba(13, 20, 29, 0.85)'
        ctx.stroke()
        ctx.lineWidth = 0.7
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)'
        ctx.stroke()
      }
      if (vectorLabels) {
        /* Atlas-style hierarchy: only countries wide enough to read are named */
        const candidates: { name: string; x: number; y: number; w: number }[] = []
        for (const c of inView) {
          const name = c.feature.properties?.name
          if (!name) continue
          const bw = (c.x1 - c.x0) * s
          const bh = (c.y1 - c.y0) * s
          if (bw < 64 || bh < 18) continue
          const x = c.cx * s - left
          const y = c.cy * s - top
          if (!Number.isFinite(x) || !Number.isFinite(y)) continue
          if (x < -80 || x > w + 80 || y < -40 || y > h + 40) continue
          candidates.push({ name, x, y, w: bw })
        }
        candidates.sort((a, b) => b.w - a.w)
        ctx.font = '600 10.5px "IBM Plex Sans", system-ui, sans-serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.lineWidth = 3
        ctx.strokeStyle = 'rgba(13, 20, 29, 0.8)'
        ctx.fillStyle = 'rgba(255, 255, 255, 0.95)'
        for (const c of candidates.slice(0, 60)) {
          ctx.strokeText(c.name, c.x, c.y)
          ctx.fillText(c.name, c.x, c.y)
        }
      }
    }

    /* Keep a few screens of decoded tiles for the current viewport size. */
    const wantCapacity = Math.min(baseCacheCapacity * 2, Math.max(baseCacheCapacity, visibleCount * 6))
    if (wantCapacity > tileCache.limit) tileCache.setCapacity(wantCapacity)

    loaderRef.current?.want(requests)
  }

  /* Repaint in the same commit as the DOM chrome (markers move with the map). */
  useLayoutEffect(() => {
    paintRef.current()
  }, [size, view, layer, overlays, vectorBoundaries, vectorLabels])

  /* ------------------------------ Markers ------------------------------- */
  const toScreen = useCallback(
    (lng: number, lat: number, v: View = view): [number, number] => {
      const wx = lngToWorldX(lng, v.zoom)
      const wy = latToWorldY(lat, v.zoom)
      return [wx - v.camX + size.w / 2, wy - v.camY + size.h / 2]
    },
    [view, size],
  )

  const screenToLngLat = useCallback(
    (px: number, py: number) => {
      const v = viewRef.current
      const { w, h } = sizeRef.current
      const wx = px + v.camX - w / 2
      const wy = py + v.camY - h / 2
      return { lng: worldXToLng(wx, v.zoom), lat: worldYToLat(wy, v.zoom) }
    },
    [],
  )

  const located = useMemo(
    () => companies.filter((c): c is Company & { lat: number; lng: number } => c.lat !== null && c.lng !== null),
    [companies],
  )

  const { clustering } = useDevicePrefs()
  const nodes = useMemo(() => {
    const placed = located.map((c) => {
      const [x, y] = toScreen(c.lng, c.lat)
      return { id: c.id, lat: c.lat, lng: c.lng, x, y }
    })
    if (variant === 'preview' || !clustering) return placed.map((p) => ({ key: p.id, x: p.x, y: p.y, members: [p] }))
    /* Screen-space grid clustering (56 px cells) */
    const grid = new Map<string, { x: number; y: number; members: typeof placed }>()
    for (const p of placed) {
      const key = `${Math.floor(p.x / 56)}:${Math.floor(p.y / 56)}`
      const cell = grid.get(key)
      if (cell) {
        cell.x += (p.x - cell.x / cell.members.length) / (cell.members.length + 1)
        cell.y += (p.y - cell.y / cell.members.length) / (cell.members.length + 1)
        cell.members.push(p)
      } else {
        grid.set(key, { x: p.x, y: p.y, members: [p] })
      }
    }
    return [...grid.entries()].map(([key, cell]) => ({ key, x: cell.x, y: cell.y, members: cell.members }))
  }, [located, toScreen, variant, clustering])

  const byId = useMemo(() => new Map(companies.map((c) => [c.id, c])), [companies])
  const catById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories])
  const statusById = useMemo(() => new Map(statuses.map((s) => [s.id, s])), [statuses])
  const selected = selectedId ? byId.get(selectedId) ?? null : null
  const popupAnchor = selected && selected.lat !== null && selected.lng !== null && !suppressPopup
    ? toScreen(selected.lng, selected.lat)
    : null

  /* ------------------------------- Export ------------------------------- */
  /* «Export image»: imagery + overlays (the canvas) plus markers and the
     attribution, composited at the canvas's device resolution. */
  const nodesRef = useRef(nodes)
  nodesRef.current = nodes
  useEffect(() => {
    if (!exportRef) return
    exportRef.current = async () => {
      const canvas = canvasRef.current
      if (!canvas) return null
      paintRef.current()
      const out = document.createElement('canvas')
      out.width = canvas.width
      out.height = canvas.height
      const ctx = out.getContext('2d')
      if (!ctx) return null
      ctx.drawImage(canvas, 0, 0)
      const { w, h } = sizeRef.current
      const scale = canvas.width / Math.max(1, w)
      ctx.setTransform(scale, 0, 0, scale, 0, 0)
      if (showMarkers) {
        for (const node of nodesRef.current) {
          if (node.x < -20 || node.y < -20 || node.x > w + 20 || node.y > h + 20) continue
          const single = node.members.length === 1
          const member = single ? byId.get(node.members[0].id) : undefined
          ctx.beginPath()
          ctx.arc(node.x, node.y, single ? 9 : 13, 0, Math.PI * 2)
          ctx.fillStyle = single && member ? markerColor(member.categoryId) : '#14b8a6'
          ctx.fill()
          ctx.lineWidth = 2
          ctx.strokeStyle = 'rgba(255,255,255,0.95)'
          ctx.stroke()
          ctx.fillStyle = '#ffffff'
          ctx.font = '700 10px "IBM Plex Sans", system-ui, sans-serif'
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          ctx.fillText(single ? (member ? initialOf(member.name) : '') : String(node.members.length), node.x, node.y + 0.5)
        }
      }
      const attribution = [layer.attribution, ...overlays.map((o) => o.layer.attribution)]
        .filter((val, i, arr) => val && arr.indexOf(val) === i).join('  ·  ')
      if (attribution) {
        ctx.font = '500 10px "IBM Plex Sans", system-ui, sans-serif'
        const tw = Math.min(w - 8, ctx.measureText(attribution).width + 12)
        ctx.fillStyle = 'rgba(13, 20, 29, 0.72)'
        ctx.fillRect(w - tw - 4, h - 20, tw, 16)
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)'
        ctx.textAlign = 'right'
        ctx.textBaseline = 'middle'
        ctx.fillText(attribution, w - 10, h - 12, tw - 12)
      }
      return new Promise<Blob | null>((resolve) => out.toBlob((b) => resolve(b), 'image/png'))
    }
    return () => { if (exportRef) exportRef.current = null }
  }, [exportRef, showMarkers, byId, layer.attribution, overlays])

  /* ---------------------------- Interaction ----------------------------- */
  const reset = () => {
    const { w, h } = sizeRef.current
    flyTo(fitPack(layer, w, h))
  }
  const centerOn = useCallback((lng: number, lat: number, zoom?: number) => {
    const zb = zoomBoundsRef.current
    const z = clamp(zoom ?? Math.max(viewRef.current.zoom, Math.min(5, layer.maxZoom)), zb.min, zb.max)
    flyTo(viewAt(lng, lat, z))
  }, [layer.maxZoom, flyTo])

  /* useRef(0): a mount-time focusToken must not be swallowed */
  const lastFocus = useRef(0)
  useEffect(() => {
    if (focusToken === lastFocus.current) return
    lastFocus.current = focusToken
    const c = selectedId ? byId.get(selectedId) : undefined
    if (c && c.lat !== null && c.lng !== null) centerOn(c.lng, c.lat)
  }, [focusToken, selectedId, byId, centerOn])

  const lastLocate = useRef(0)
  useEffect(() => {
    if (!locate || locate.token === lastLocate.current) return
    lastLocate.current = locate.token
    centerOn(locate.lng, locate.lat, Math.max(viewRef.current.zoom, Math.min(12, zoomBoundsRef.current.max)))
  }, [locate, centerOn])

  const localPoint = (e: { clientX: number; clientY: number }) => {
    const rect = hostRef.current!.getBoundingClientRect()
    return { x: e.clientX - rect.left, y: e.clientY - rect.top }
  }

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return
    if (variant === 'preview') return
    stopAnim() /* grabbing the map stops any glide/zoom in progress */
    const p = localPoint(e)
    pointers.current.set(e.pointerId, p)
    const v = viewRef.current
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()]
      pinch.current = {
        dist: Math.hypot(a.x - b.x, a.y - b.y),
        mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
        zoom: v.zoom,
        camX: v.camX,
        camY: v.camY,
      }
      drag.current = null
      return
    }
    drag.current = { x: p.x, y: p.y, camX: v.camX, camY: v.camY, moved: false }
    dragSamples.current = [{ x: p.x, y: p.y, t: performance.now() }]
  }

  const onPointerMove = (e: React.PointerEvent) => {
    const p = localPoint(e)
    if (variant !== 'preview' && e.pointerType === 'mouse') setCursor(screenToLngLat(p.x, p.y))
    if (pointers.current.has(e.pointerId)) pointers.current.set(e.pointerId, p)

    /* Pinch zoom + pan — 1:1 with the fingers, no easing */
    if (pinch.current && pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()]
      const dist = Math.hypot(a.x - b.x, a.y - b.y)
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
      const p0 = pinch.current
      const { w, h } = sizeRef.current
      const zb = zoomBoundsRef.current
      const factor = dist / Math.max(1, p0.dist)
      const zoom = clamp(p0.zoom + Math.log2(factor), zb.min, zb.max)
      const s = Math.pow(2, zoom - p0.zoom)
      /* Zoom about the initial midpoint, then translate by the mid drift */
      const camX = (p0.mid.x + p0.camX - w / 2) * s - mid.x + w / 2
      const camY = (p0.mid.y + p0.camY - h / 2) * s - mid.y + h / 2
      setView({ camX, camY, zoom })
      return
    }

    const d = drag.current
    if (!d) return
    const dx = p.x - d.x
    const dy = p.y - d.y
    if (!d.moved) {
      if (Math.hypot(dx, dy) < 4) return
      d.moved = true
      ;(e.currentTarget as Element).setPointerCapture(e.pointerId)
    }
    const now = performance.now()
    const samples = dragSamples.current
    samples.push({ x: p.x, y: p.y, t: now })
    while (samples.length > 2 && now - samples[0].t > 100) samples.shift()
    setView((v) => ({ ...v, camX: d.camX - dx, camY: d.camY - dy }))
  }

  const endPointer = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId)
    if (pointers.current.size < 2) pinch.current = null
    if (pointers.current.size === 0) {
      /* Fling: keep the drag's momentum and let it glide to rest. */
      const d = drag.current
      const samples = dragSamples.current
      if (d?.moved && samples.length >= 2 && e.type === 'pointerup' && !prefersReducedMotion()) {
        const first = samples[0]
        const last = samples[samples.length - 1]
        const dt = last.t - first.t
        if (dt > 0 && performance.now() - last.t < 60) {
          let vx = -(last.x - first.x) / dt
          let vy = -(last.y - first.y) / dt
          const speed = Math.hypot(vx, vy)
          const cap = 3.2
          if (speed > cap) { vx *= cap / speed; vy *= cap / speed }
          if (speed > 0.25) {
            const v = viewRef.current
            startAnim({ kind: 'inertia', vx, vy, last: performance.now() },
              { ...v, camX: v.camX + vx * 325, camY: v.camY + vy * 325 })
          }
        }
      }
      dragSamples.current = []
      window.setTimeout(() => { drag.current = null }, 0)
    }
  }

  /* Native non-passive wheel listener — React registers wheel handlers as
     passive, where preventDefault() is ignored and the page would scroll. */
  useEffect(() => {
    const el = hostRef.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      if (variant === 'preview') return /* inert previews let the page scroll */
      e.preventDefault()
      const delta = wheelZoomDelta(e)
      if (!delta) return
      const rect = el.getBoundingClientRect()
      zoomBy(delta, e.clientX - rect.left, e.clientY - rect.top)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [variant, zoomBy])

  const onDoubleClick = (e: React.MouseEvent) => {
    if (variant === 'preview') return
    const p = localPoint(e)
    zoomBy(e.shiftKey ? -1 : 1, p.x, p.y)
  }

  const onCanvasClick = (e: React.MouseEvent) => {
    if (drag.current?.moved) return
    if (captureMode && onCapture) {
      const p = localPoint(e)
      const ll = screenToLngLat(p.x, p.y)
      onCapture(ll.lng, ll.lat)
      return
    }
    onSelect(null)
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    const pan = Math.round(Math.min(sizeRef.current.w, sizeRef.current.h) * 0.25)
    const v = viewRef.current
    const panBy = (dx: number, dy: number) => flyTo({ ...v, camX: v.camX + dx, camY: v.camY + dy }, 200)
    switch (e.key) {
      case '+': case '=': e.preventDefault(); zoomBy(1); break
      case '-': case '_': e.preventDefault(); zoomBy(-1); break
      case 'ArrowLeft': e.preventDefault(); panBy(-pan, 0); break
      case 'ArrowRight': e.preventDefault(); panBy(pan, 0); break
      case 'ArrowUp': e.preventDefault(); panBy(0, -pan); break
      case 'ArrowDown': e.preventDefault(); panBy(0, pan); break
      case '0': case 'Home': e.preventDefault(); reset(); break
      default: break
    }
  }

  const activeAttribution = [layer.attribution, ...overlays.map((o) => o.layer.attribution)]
    .filter((v, i, arr) => v && arr.indexOf(v) === i)
    .join('  ·  ')

  /* ------------------------------ Chrome -------------------------------- */
  const centreLat = useMemo(() => worldYToLat(view.camY, view.zoom), [view])
  const mpp = useMemo(
    () => (156543.03392 * Math.cos((centreLat * Math.PI) / 180)) / Math.pow(2, view.zoom),
    [centreLat, view.zoom],
  )
  const bar = useMemo(() => {
    const metres = mpp * 96
    let chosen = NICE_STEPS[NICE_STEPS.length - 1]
    for (const step of NICE_STEPS) {
      if (step >= metres) { chosen = step; break }
    }
    const label = chosen >= 1000 ? `${chosen / 1000} km` : chosen >= 1 ? `${chosen} m` : `${Math.round(chosen * 100)} cm`
    return { width: Math.max(28, Math.min(220, chosen / mpp)), label }
  }, [mpp])

  return (
    <div
      ref={hostRef}
      className={clsx('map-shell', variant === 'preview' && 'map-shell--preview')}
      style={{ height }}
      data-markers={showMarkers ? 'on' : 'off'}
    >
      <canvas
        ref={canvasRef}
        className={clsx('map-canvas-raster', captureMode && 'map-canvas--capturing')}
        role="application"
        aria-label={t('map.canvasLabel')}
        tabIndex={variant === 'preview' ? -1 : 0}
        style={{ width: size.w, height: size.h, touchAction: 'none' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endPointer}
        onPointerCancel={endPointer}
        onPointerLeave={() => { pointers.current.clear(); pinch.current = null; drag.current = null; setCursor(null); setHover(null) }}
        onDoubleClick={onDoubleClick}
        onClick={onCanvasClick}
        onKeyDown={onKeyDown}
      />

      {/* ------------------------------ Markers ------------------------------ */}
      {showMarkers && (
        <div className={clsx('marker-layer', captureMode && 'marker-layer--capturing')} aria-hidden={variant === 'preview'}>
          {nodes.map((node) => {
            const single = node.members.length === 1
            const member = single ? byId.get(node.members[0].id) : undefined
            const isSelected = single && node.members[0].id === selectedId
            const color = single && member ? markerColor(member.categoryId) : 'var(--accent)'

            if (!single) {
              return (
                <button
                  key={node.key}
                  className="cluster"
                  style={{ left: node.x, top: node.y }}
                  onClick={(e) => { e.stopPropagation(); zoomAt(1.9, node.x, node.y) }}
                  aria-label={t('map.clusterLabel', { n: node.members.length })}
                  title={t('map.companiesCount', { n: node.members.length })}
                >
                  <span className="cluster__ring" />
                  <span className="cluster__count">{node.members.length}</span>
                </button>
              )
            }
            return (
              <button
                key={node.key}
                className="marker"
                data-selected={isSelected || undefined}
                data-sync={member?.syncState}
                style={{ left: node.x, top: node.y, ['--marker-color' as string]: color }}
                onClick={(e) => {
                  e.stopPropagation()
                  if (drag.current?.moved) return
                  onSelect(node.members[0].id)
                }}
                onPointerEnter={(e) => {
                  if (e.pointerType === 'touch') return
                  setHover({ id: node.members[0].id, x: node.x, y: node.y })
                }}
                onPointerLeave={() => setHover(null)}
                onFocus={() => setHover({ id: node.members[0].id, x: node.x, y: node.y })}
                onBlur={() => setHover(null)}
                aria-label={`${member?.name ?? t('common.company')}${isSelected ? t('map.selectedSuffix') : ''}`}
                aria-pressed={isSelected}
              >
                <span className="marker__dot">{member ? initialOf(member.name) : ''}</span>
                {labels && member && <span className="marker__label">{member.name}</span>}
              </button>
            )
          })}

          {hover && byId.get(hover.id) && (() => {
            const c = byId.get(hover.id)!
            const cat = catById.get(c.categoryId)
            return (
              <div className="map-tooltip" style={{ left: hover.x, top: hover.y }} role="tooltip">
                <strong>{c.name}</strong>
                <span className="row gap-3">
                  <span className="map-tooltip__swatch" style={{ background: cat?.color }} />
                  {categoryLabel(t, cat)} · {c.city}
                </span>
              </div>
            )
          })()}
        </div>
      )}

      {/* ------------------------------ Location pin ------------------------------ */}
      {pin && (() => {
        const [x, y] = toScreen(pin.lng, pin.lat)
        return (
          <div className="location-pin" style={{ left: x, top: y }} aria-hidden="true">
            <Icon name="pin" size={22} strokeWidth={2} />
          </div>
        )
      })()}

      {/* ------------------------- Device location ------------------------- */}
      {locate && (() => {
        const [x, y] = toScreen(locate.lng, locate.lat)
        return (
          <div className="you-are-here" style={{ left: x, top: y, ['--acc' as string]: `${Math.min(80, Math.max(14, locate.accuracyPx ?? 14))}px` }} role="img" aria-label={t('map.youAreHere', 'You are here')}>
            <span className="you-are-here__halo" />
            <span className="you-are-here__dot" />
          </div>
        )
      })()}

      {/* ------------------------- Control-point pins ------------------------- */}
      <GcpPins points={controlPoints} project={(lng, lat) => toScreen(lng, lat)} />

      {/* -------------------------------- Popup -------------------------------- */}
      {popupAnchor && selected && !suppressPopup && variant !== 'preview' && (
        <MapPopup
          company={selected}
          category={catById.get(selected.categoryId)}
          status={statusById.get(selected.statusId)}
          anchor={{ x: popupAnchor[0], y: popupAnchor[1] }}
          bounds={{ w: size.w, h: size.h }}
          canEdit={canEdit}
          onClose={() => onSelect(null)}
          onDetails={() => onDetails?.(selected.id)}
          onEdit={() => onEdit?.(selected)}
          onCenter={() => selected.lng !== null && selected.lat !== null && centerOn(selected.lng, selected.lat, layer.maxZoom)}
        />
      )}

      {/* ------------------------------- Controls ------------------------------ */}
      {variant !== 'preview' && (
        <>
          <div className="map-controls" role="group" aria-label={t('map.navigation')}>
            <button className="map-ctrl" onClick={() => zoomBy(1)} aria-label={t('map.zoomIn')} title={t('map.zoomIn')}>
              <Icon name="plus" size={15} />
            </button>
            <button className="map-ctrl" onClick={() => zoomBy(-1)} aria-label={t('map.zoomOut')} title={t('map.zoomOut')}>
              <Icon name="minus" size={15} />
            </button>
            {variant === 'full' && (
              <button className="map-ctrl" onClick={reset} aria-label={t('map.resetView')} title={t('map.resetView')}>
                <Icon name="target" size={15} />
              </button>
            )}
            {variant === 'full' && controls}
          </div>

          {variant === 'full' && (<>
          <div className="map-compass" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
              <circle cx="12" cy="12" r="9.5" opacity="0.35" />
              <path d="M12 5.5 14.2 12 12 10.6 9.8 12 12 5.5Z" fill="currentColor" stroke="none" />
              <path d="M12 18.5 9.8 12 12 13.4l2.2-1.4-2.2 6.5Z" fill="currentColor" opacity="0.35" stroke="none" />
            </svg>
            <span className="t-2xs">N</span>
          </div>

          <div className="map-scale" aria-hidden="true">
            <div className="map-scale__bar" style={{ width: bar.width }} />
            <span className="t-2xs t-num">{bar.label}</span>
          </div>

          {cursor && (() => {
            const [e3857, n3857] = lngLatToWebMercator(cursor.lng, cursor.lat)
            return (
              <div className="map-readout map-readout--en" aria-live="off" dir="ltr">
                <span className="t-2xs t-subtle">EPSG:3857</span>
                <span className="t-num t-2xs">E {Math.round(e3857).toLocaleString('en-US')} · N {Math.round(n3857).toLocaleString('en-US')}</span>
              </div>
            )
          })()}

          <div className="map-readout" aria-live="off" dir="ltr">
            <span className="t-2xs t-subtle">{t('map.zoomLabel', 'Zoom')}</span>
            <span className="t-num fw-600">{view.zoom.toFixed(1)}</span>
            <span className="t-2xs t-subtle">
              {' '}· {cursor
                ? `${t('map.lat', 'Lat')} ${cursor.lat.toFixed(4)} | ${t('map.lng', 'Lng')} ${cursor.lng.toFixed(4)}`
                : t('map.markersCount', '{n} markers').replace('{n}', String(nodes.length))}
            </span>
          </div>

          <div className="map-basemap-badge" role="note">
            <Icon name="layers" size={12} />
            <span className="t-xs">{layer.name}{overlays.length > 0 ? ` +${overlays.length}` : ''}</span>
            <button type="button" className="map-basemap-badge__clear"
              aria-label={t('map.useBundled', 'Use the built-in map')}
              title={t('map.useBundled', 'Use the built-in map')}
              onClick={() => setActiveRasterId(null)}>
              <Icon name="x" size={11} />
            </button>
          </div>

          </>)}
          <div className="map-attribution" aria-hidden="true">{activeAttribution}</div>
        </>
      )}
    </div>
  )
}
