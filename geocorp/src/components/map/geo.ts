import { geoMercator, geoPath, type GeoProjection } from 'd3-geo'

/**
 * Map geometry helpers.
 *
 * The basemap is a plain SVG with a `translate/scale` transform, so every
 * interaction (cluster radius, popup anchoring, scale bar, cursor read-out) is
 * derived from the same projection — there is only one source of truth for
 * where a coordinate lands on screen.
 */

export const BASE = { width: 1000, height: 620 }

/** Default view required by the map specification: Sofia, zoom level 11. */
export const DEFAULT_CENTER: [number, number] = [42.6977, 23.3219]
export const DEFAULT_K = 8
export const MIN_K = 0.9
export const MAX_K = 64

/** Cluster radius in screen pixels (mirrors Leaflet's maxClusterRadius). */
export const CLUSTER_RADIUS = 45

export const projectionFor = (width: number, height: number): GeoProjection =>
  geoMercator()
    .scale(width / (2 * Math.PI))
    .translate([width / 2, height / 2])
    .center([16, 52])

/**
 * The active projection is swappable at runtime so a user-supplied basemap and
 * the company markers always share one source of truth. `WorldMap` fits a
 * Mercator projection to the custom map's extent and calls
 * `setBaseProjection`; every marker/cluster lookup below reads it lazily.
 */
const bundledProjection = projectionFor(BASE.width, BASE.height)
let activeProjection = bundledProjection
export const setBaseProjection = (projection: GeoProjection | null) => {
  activeProjection = projection ?? bundledProjection
}

/** Mercator fitted to an arbitrary WGS84 GeoJSON extent (custom basemaps). */
export const fittedProjection = (fc: GeoJSON.FeatureCollection): GeoProjection =>
  geoMercator().fitExtent(
    [
      [6, 6],
      [BASE.width - 6, BASE.height - 6],
    ],
    fc as never,
  )

export const project = (lat: number, lng: number): [number, number] => {
  const p = activeProjection([lng, lat])
  return p ? [p[0], p[1]] : [0, 0]
}

export const unproject = (x: number, y: number): [number, number] => {
  const p = activeProjection.invert?.([x, y])
  return p ? [p[1], p[0]] : [0, 0]
}

export interface Frame {
  w: number
  h: number
  /** CSS pixels per viewBox unit. */
  scale: number
  ox: number
  oy: number
}

export interface View {
  /** viewBox translation. */
  x: number
  y: number
  /** viewBox scale. */
  k: number
}

export const defaultView = (): View => {
  const [cx, cy] = project(DEFAULT_CENTER[0], DEFAULT_CENTER[1])
  return { k: DEFAULT_K, x: BASE.width / 2 - cx * DEFAULT_K, y: BASE.height / 2 - cy * DEFAULT_K }
}

/** Zoom level shown in the UI; k = 8 is the specified default level 11. */
export const zoomLevel = (k: number) => Math.max(1, Math.min(18, Math.round(8 + Math.log2(k))))

/** Metres represented by one screen pixel at the current view. */
export function metresPerPixel(k: number, scaleX: number, centreLat: number) {
  const metresPerViewBoxUnit = (Math.cos((centreLat * Math.PI) / 180) * 40075017) / (BASE.width * k)
  return metresPerViewBoxUnit / scaleX
}

const NICE_STEPS = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000]

/** Chooses a round distance (in metres) close to `targetPx` pixels wide. */
export function scaleBar(k: number, scaleX: number, centreLat: number, targetPx = 96) {
  const mpp = metresPerPixel(k, scaleX, centreLat)
  const metres = mpp * targetPx
  let chosen = NICE_STEPS[NICE_STEPS.length - 1]
  for (const step of NICE_STEPS) {
    if (step >= metres) { chosen = step; break }
  }
  const px = chosen / mpp
  const label = chosen >= 1000 ? `${chosen / 1000} km` : `${chosen} m`
  return { width: Math.max(28, Math.min(220, px)), label }
}

/* --------------------------------- Clusters -------------------------------- */

export interface Placed {
  id: string
  lat: number
  lng: number
  x: number
  y: number
}

export interface ClusterNode {
  key: string
  x: number
  y: number
  members: Placed[]
}

/**
 * Screen-space grid clustering.
 *
 * Markers are bucketed into cells of `radius` screen pixels, then each cell with
 * more than one member becomes a cluster placed at the mean position. At the
 * maximum zoom clusters are replaced by spiderfied individual markers, so two
 * companies at exactly the same coordinates stay individually selectable.
 */
export function clusterPoints(
  points: Placed[],
  view: View,
  scaleX: number,
  radius = CLUSTER_RADIUS,
): ClusterNode[] {
  const screen = points.map((p) => ({
    p,
    sx: (p.x * view.k + view.x) * scaleX,
    sy: (p.y * view.k + view.y) * scaleX,
  }))

  if (view.k >= 28) {
    // At street-level zoom, always expose individual companies instead of
    // requiring another click to drill into a cluster. Spiderfy co-located
    // records so every company still has its own one-click target.
    const groups = new Map<string, Placed[]>()
    for (const { p } of screen) {
      /* Coordinates are numbers by the time they reach here (the store normalises
         records on read), but the guard keeps a bad row from breaking clustering. */
      const lat = Number(p.lat)
      const lng = Number(p.lng)
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue
      const key = `${lat.toFixed(5)},${lng.toFixed(5)}`
      const g = groups.get(key)
      if (g) g.push(p); else groups.set(key, [p])
    }
    const out: ClusterNode[] = []
    groups.forEach((members, key) => {
      const base = project(members[0].lat, members[0].lng)
      if (members.length === 1) {
        out.push({ key, x: base[0], y: base[1], members })
        return
      }
      const r = 18 / view.k
      members.forEach((m, i) => {
        const angle = (i / members.length) * Math.PI * 2 - Math.PI / 2
        out.push({
          key: `${key}#${i}`,
          x: base[0] + Math.cos(angle) * r,
          y: base[1] + Math.sin(angle) * r,
          members: [m],
        })
      })
    })
    return out
  }

  const buckets = new Map<string, Placed[]>()
  for (const { p, sx, sy } of screen) {
    const key = `${Math.floor(sx / radius)}:${Math.floor(sy / radius)}`
    /* push in place — copying the bucket per point was quadratic (5,000 markers ≈ 12 M copies per frame) */
    const b = buckets.get(key)
    if (b) b.push(p); else buckets.set(key, [p])
  }

  const out: ClusterNode[] = []
  buckets.forEach((members, key) => {
    if (members.length === 1) {
      out.push({ key, x: members[0].x, y: members[0].y, members })
      return
    }
    out.push({
      key,
      x: members.reduce((s, m) => s + m.x, 0) / members.length,
      y: members.reduce((s, m) => s + m.y, 0) / members.length,
      members,
    })
  })
  return out
}

/** Bounding box of a set of placed markers, with padding, as a target view. */
export function fitView(points: Placed[], padding = 60): View | null {
  if (points.length === 0) return null
  if (points.length === 1) {
    return { k: 26, x: BASE.width / 2 - points[0].x * 26, y: BASE.height / 2 - points[0].y * 26 }
  }
  const xs = points.map((p) => p.x)
  const ys = points.map((p) => p.y)
  const minX = Math.min(...xs)
  const maxX = Math.max(...xs)
  const minY = Math.min(...ys)
  const maxY = Math.max(...ys)
  const k = Math.max(
    MIN_K,
    Math.min(MAX_K, Math.min((BASE.width - padding * 2) / Math.max(maxX - minX, 1), (BASE.height - padding * 2) / Math.max(maxY - minY, 1))),
  )
  return {
    k,
    x: BASE.width / 2 - ((minX + maxX) / 2) * k,
    y: BASE.height / 2 - ((minY + maxY) / 2) * k,
  }
}

/* -------------------------------- Categories ------------------------------- */

/** Marker colours mandated by the map specification. */
export const MARKER_COLORS: Record<string, string> = {
  technology: '#2563eb',
  logistics: '#0d9488',
  energy: '#d97706',
  manufacturing: '#7c3aed',
  healthcare: '#dc2626',
  retail: '#be185d',
}

export const markerColor = (categoryId: string) => MARKER_COLORS[categoryId] ?? '#475569'

export const initialOf = (name: string) => name.trim().charAt(0).toUpperCase() || '?'

export { geoPath }
