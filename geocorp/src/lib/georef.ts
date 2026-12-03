import proj4 from 'proj4'

/**
 * Georeferencing + control-point engine.
 *
 * The map is drawn in Web Mercator (EPSG:3857) — the same reference grid every
 * consumer web map uses — with WGS 84 (EPSG:4326) lng/lat as the user-facing
 * angular system. This module adds two things on top of that:
 *
 *  1. A small offline CRS catalogue (proj4 definitions, no network) so any
 *     coordinate typed in another reference system can be re-projected.
 *  2. Control points: user-placed check pairs (source E/N ↔ map position, i.e.
 *     WGS 84 lng/lat re-projected to EPSG:3857) and a 2-D Helmert/affine
 *     least-squares fit between the two systems, with per-point residuals and
 *     an RMS error — the classic "do my rasters still line up with the
 *     cadastre?" question, answered numerically on the canvas.
 */

/* ------------------------------- CRS catalogue ------------------------------ */

export interface CrsEntry {
  /** EPSG code as a proj4-friendly string. */
  code: string
  /** Short label shown in dropdowns, e.g. "ETRS89 / LAEA — Europe". */
  label: string
  /** Unit suffix for typed values ("m" or "°"). */
  unit: 'm' | 'deg'
  /** True when X is longitude-like (typed as lon/lat, axis order lat on output). */
  angular?: boolean
}

const DEFS: Record<string, string> = {
  'EPSG:4326': '+proj=longlat +datum=WGS84 +no_defs +type=crs',
  'EPSG:3857': '+proj=merc +a=6378137 +b=6378137 +lat_ts=0 +lon_0=0 +x_0=0 +y_0=0 +k=1 +units=m +nadgrids=@null +no_defs +type=crs',
  'EPSG:3035':
    '+proj=laea +lat_0=52 +lon_0=10 +x_0=4321000 +y_0=3210000 +ellps=GRS80 +units=m +no_defs +type=crs',
  'EPSG:2154':
    '+proj=lcc +lat_0=46.5 +lon_0=3 +lat_1=49 +lat_2=44 +x_0=700000 +y_0=6600000 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs +type=crs',
  'EPSG:25832':
    '+proj=utm +zone=32 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs +type=crs',
  'EPSG:25833':
    '+proj=utm +zone=33 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs +type=crs',
  'EPSG:25834':
    '+proj=utm +zone=34 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs +type=crs',
  'EPSG:32633': '+proj=utm +zone=33 +datum=WGS84 +units=m +no_defs +type=crs',
}

for (const [code, def] of Object.entries(DEFS)) {
  try {
    proj4.defs(code, def)
  } catch {
    /* already registered */
  }
}

export const CRS_CATALOG: CrsEntry[] = [
  { code: 'EPSG:4326', label: 'WGS 84 — lon/lat (°)', unit: 'deg', angular: true },
  { code: 'EPSG:3857', label: 'Web Mercator (Google / OSM)', unit: 'm' },
  { code: 'EPSG:3035', label: 'ETRS89 / LAEA — Europe', unit: 'm' },
  { code: 'EPSG:2154', label: 'RGF93 / Lambert-93 — France', unit: 'm' },
  { code: 'EPSG:25832', label: 'ETRS89 / UTM zone 32N', unit: 'm' },
  { code: 'EPSG:25833', label: 'ETRS89 / UTM zone 33N', unit: 'm' },
  { code: 'EPSG:25834', label: 'ETRS89 / UTM zone 34N', unit: 'm' },
  { code: 'EPSG:32633', label: 'WGS 84 / UTM zone 33N', unit: 'm' },
]

/** Re-project a single point between catalogue CRSs. Returns null on invalid input/CRS. */
export function transformPoint(from: string, to: string, x: number, y: number): [number, number] | null {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null
  try {
    const out = proj4(from, to, [x, y])
    if (!Number.isFinite(out[0]) || !Number.isFinite(out[1])) return null
    return [out[0], out[1]]
  } catch {
    return null
  }
}

/** Web Mercator metres for a WGS 84 lng/lat — the map's internal grid. */
export function lngLatToWebMercator(lng: number, lat: number): [number, number] {
  const R = 6378137
  const clamped = Math.min(85.05112878, Math.max(-85.05112878, lat))
  const x = (R * lng * Math.PI) / 180
  const y = R * Math.log(Math.tan(Math.PI / 4 + (clamped * Math.PI) / 360))
  return [x, y]
}

/* ------------------------------ Control points ------------------------------ */

export interface ControlPoint {
  id: string
  /** Map position captured from the canvas (WGS 84). */
  lng: number
  lat: number
  /** Source-system easting/northing typed by the user (prefilled on capture). */
  srcE: number | null
  srcN: number | null
}

export type FitOrder = 1 | 2

export interface TransformFit {
  /** Polynomial order: 1 = 6-parameter affine, 2 = 12-parameter quadratic. */
  order: FitOrder
  /** Coefficients for the X axis, descending basis order (see `basis`). */
  coeffsX: number[]
  /** Coefficients for the Y axis. */
  coeffsY: number[]
  /** Per-point residual magnitude in metres (input order). */
  residuals: number[]
  /** Root-mean-square residual in metres. */
  rms: number
  /** Mean residual — bias indicator. */
  mean: number
  /** Max residual. */
  max: number
}

/** Backwards-compatible alias — affine fits used to be the only model. */
export type AffineFit = TransformFit

const basisFor = (order: FitOrder, e: number, n: number): number[] =>
  order === 1 ? [e, n, 1] : [e * e, e * n, n * n, e, n, 1]

const solveNormalEquations = (ata: number[][], vec: number[]): number[] | null => {
  const n = vec.length
  const a = ata.map((row) => row.slice())
  const b = vec.slice()
  for (let col = 0; col < n; col++) {
    let piv = col
    for (let r = col + 1; r < n; r++) if (Math.abs(a[r][col]) > Math.abs(a[piv][col])) piv = r
    if (Math.abs(a[piv][col]) < 1e-9) return null /* singular — degenerate geometry */
    ;[a[col], a[piv]] = [a[piv], a[col]]
    ;[b[col], b[piv]] = [b[piv], b[col]]
    for (let r = 0; r < n; r++) {
      if (r === col) continue
      const f = a[r][col] / a[col][col]
      for (let c = 0; c < n; c++) a[r][c] -= f * a[col][c]
      b[r] -= f * b[col]
    }
  }
  return b.map((v, i) => v / a[i][i])
}

/**
 * Least-squares fit of a polynomial transform from source (E, N) to Web
 * Mercator metres, one axis at a time (linear in the unknowns). Order 1 is the
 * classic 6-parameter affine/Helmert-style fit; order 2 adds quadratic+cross
 * terms, which absorbs the curvature of LAEA/Lambert-style source systems over
 * regional extents. Returns null when there are too few complete points or the
 * design matrix is singular (e.g. collinear control points).
 *
 * Order 2 requires at least 6 complete points.
 */
export function fitTransform(
  points: { srcE: number; srcN: number; wx: number; wy: number }[],
  order: FitOrder = 1,
): TransformFit | null {
  const min = order === 1 ? 3 : 6
  if (points.length < min) return null
  const rows = points.map((p) => basisFor(order, p.srcE, p.srcN))
  const n = rows[0].length
  const ata = Array.from({ length: n }, () => new Array<number>(n).fill(0))
  const atx = new Array<number>(n).fill(0)
  const aty = new Array<number>(n).fill(0)
  for (let i = 0; i < points.length; i++) {
    const row = rows[i]
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) ata[r][c] += row[r] * row[c]
      atx[r] += row[r] * points[i].wx
      aty[r] += row[r] * points[i].wy
    }
  }
  const coeffsX = solveNormalEquations(ata, atx)
  const coeffsY = solveNormalEquations(ata, aty)
  if (!coeffsX || !coeffsY) return null
  const apply = (coeffs: number[], e: number, n2: number) => {
    const b = basisFor(order, e, n2)
    let s = 0
    for (let k = 0; k < b.length; k++) s += coeffs[k] * b[k]
    return s
  }
  const residuals = points.map((p) =>
    Math.hypot(apply(coeffsX, p.srcE, p.srcN) - p.wx, apply(coeffsY, p.srcE, p.srcN) - p.wy),
  )
  const sum = residuals.reduce((s, r) => s + r, 0)
  const sq = residuals.reduce((s, r) => s + r * r, 0)
  return {
    order, coeffsX, coeffsY, residuals,
    rms: Math.sqrt(sq / residuals.length),
    mean: sum / residuals.length,
    max: Math.max(...residuals),
  }
}

/** Affine (order 1) convenience wrapper. */
export function fitAffine(points: { srcE: number; srcN: number; wx: number; wy: number }[]): TransformFit | null {
  return fitTransform(points, 1)
}

/** Apply a fitted transform back to typed source coordinates (display use). */
export function applyFit(fit: TransformFit, srcE: number, srcN: number): [number, number] {
  const b = basisFor(fit.order, srcE, srcN)
  let x = 0, y = 0
  for (let k = 0; k < b.length; k++) {
    x += fit.coeffsX[k] * b[k]
    y += fit.coeffsY[k] * b[k]
  }
  return [x, y]
}

/* ----------------------------- Local persistence ---------------------------- */

const GCP_KEY = 'geocorp.gcp.v1'
const GCP_CRS_KEY = 'geocorp.gcp.crs.v1'

export function loadControlPoints(): ControlPoint[] {
  try {
    const raw = localStorage.getItem(GCP_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as ControlPoint[]
    if (!Array.isArray(parsed)) return []
    return parsed.filter((p) => Number.isFinite(p.lng) && Number.isFinite(p.lat))
  } catch {
    return []
  }
}

export function saveControlPoints(points: ControlPoint[]): void {
  try {
    localStorage.setItem(GCP_KEY, JSON.stringify(points))
  } catch {
    /* storage full/blocked — non-fatal */
  }
}

export function loadControlPointCrs(): string {
  try {
    const raw = localStorage.getItem(GCP_CRS_KEY)
    return raw && DEFS[raw] ? raw : 'EPSG:3035'
  } catch {
    return 'EPSG:3035'
  }
}

export function saveControlPointCrs(code: string): void {
  try {
    localStorage.setItem(GCP_CRS_KEY, code)
  } catch {
    /* ignore */
  }
}
