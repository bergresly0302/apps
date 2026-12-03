/**
 * Offline basemap store.
 *
 * The app ships with a bundled world vector map (Natural Earth, via
 * world-atlas) that always works offline. On top of it the user can import
 * their own basemap — any WGS84 GeoJSON / TopoJSON file — which is kept on
 * this device (IndexedDB; small maps fall back to localStorage) and rendered
 * by the interactive map instead of the bundled one. Swapping, activating and
 * removing maps needs no network access.
 */
import { feature } from 'topojson-client'
import type { FeatureCollection, Geometry } from 'geojson'

export interface StoredBasemap {
  id: string
  name: string
  /** Normalised GeoJSON FeatureCollection as text. */
  text: string
  features: number
  /** Bytes of the (normalised) payload. */
  size: number
  createdAt: string
}

const DB_NAME = 'geocorp-maps'
const DB_STORE = 'basemaps'
const LS_FALLBACK = 'geocorp.basemap.custom.v1'
export const ACTIVE_KEY = 'geocorp.basemap.active.v1'
export const BASEMAP_EVENT = 'geocorp:basemap'
/* No fixed size cap — the only limit is the device's real storage. JSON text
   must still be parsed in memory, so absurdly large files may be slow, but the
   app never refuses a basemap solely for being «too many bytes». */
const LS_FALLBACK_BYTES = 3.5 * 1024 * 1024

export const isIdbAvailable = () => {
  try { return typeof indexedDB !== 'undefined' } catch { return false }
}

type TopoLike = { type: 'Topology'; objects: Record<string, unknown> }

/** Parse any supported map file into a GeoJSON FeatureCollection. */
export function normalizeMapText(raw: string): FeatureCollection<Geometry> {
  const parsed = JSON.parse(raw) as
    | { type?: string; features?: unknown[]; objects?: Record<string, unknown>; geometry?: Geometry }
    | Geometry
    | { type: 'Feature'; geometry: Geometry | null; properties?: Record<string, unknown> }
    | { type: 'Topology' }

  const asFc = (input: FeatureCollection<Geometry>): FeatureCollection<Geometry> => {
    const features = input.features.filter((f) => f && f.geometry)
    if (!features.length) throw new Error('The file contains no drawable features')
    return { ...input, features }
  }

  /* TopoJSON: convert the largest object (usually countries/land). */
  if ((parsed as TopoLike).type === 'Topology') {
    const topo = parsed as unknown as TopoLike
    const entries = Object.entries(topo.objects ?? {})
    if (!entries.length) throw new Error('TopoJSON contains no objects')
    const converted = entries
      .map(([key, object]) => {
        try {
          const out = feature(topo as never, object as never) as unknown as FeatureCollection<Geometry> | { type: 'Feature'; geometry: Geometry; properties?: Record<string, unknown> }
          const fc = out.type === 'FeatureCollection' ? out : { type: 'FeatureCollection' as const, features: [out as FeatureCollection<Geometry>['features'][number]] }
          return { key, fc, count: fc.features.length }
        } catch {
          return null
        }
      })
      .filter((v): v is { key: string; fc: FeatureCollection<Geometry>; count: number } => Boolean(v))
      .sort((a, b) => b.count - a.count)
    if (!converted.length) throw new Error('TopoJSON objects could not be decoded')
    return asFc(converted[0].fc)
  }

  const t = (parsed as { type?: string }).type
  if (t === 'FeatureCollection') {
    return asFc(parsed as unknown as FeatureCollection<Geometry>)
  }
  if (t === 'Feature') {
    const f = parsed as unknown as FeatureCollection<Geometry>['features'][number]
    if (!f.geometry) throw new Error('The feature has no geometry')
    return asFc({ type: 'FeatureCollection', features: [f] })
  }
  /* A bare geometry (Polygon, MultiPolygon…) is accepted too. */
  if (t && /^(Point|MultiPoint|LineString|MultiLineString|Polygon|MultiPolygon|GeometryCollection)$/.test(t)) {
    return asFc({
      type: 'FeatureCollection',
      features: [{ type: 'Feature', geometry: parsed as unknown as Geometry, properties: {} }],
    })
  }
  throw new Error('Unsupported map format. Use GeoJSON or TopoJSON in WGS84 (EPSG:4326).')
}

/* ------------------------------ Storage ------------------------------ */

async function idb<T>(op: (db: IDBDatabase) => Promise<T>): Promise<T> {
  const db = await new Promise<IDBDatabase | null>((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, 1)
      req.onupgradeneeded = () => req.result.createObjectStore(DB_STORE, { keyPath: 'id' })
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => resolve(null)
      req.onblocked = () => resolve(null)
    } catch {
      resolve(null)
    }
  })
  if (!db) throw new Error('idb-unavailable')
  try {
    return await op(db)
  } finally {
    db.close()
  }
}

const idbAll = (): Promise<StoredBasemap[]> =>
  idb((db) => new Promise((resolve, reject) => {
    const store = db.transaction(DB_STORE, 'readonly').objectStore(DB_STORE)
    const req = store.getAll()
    req.onsuccess = () => resolve((req.result as StoredBasemap[]).sort((a, b) => b.createdAt.localeCompare(a.createdAt)))
    req.onerror = () => reject(new Error('read failed'))
  }))

const idbPut = (record: StoredBasemap): Promise<void> =>
  idb((db) => new Promise((resolve, reject) => {
    const store = db.transaction(DB_STORE, 'readwrite').objectStore(DB_STORE)
    const req = store.put(record)
    req.onsuccess = () => resolve()
    req.onerror = () => reject(new Error('write failed'))
  }))

const idbDelete = (id: string): Promise<void> =>
  idb((db) => new Promise((resolve, reject) => {
    const store = db.transaction(DB_STORE, 'readwrite').objectStore(DB_STORE)
    const req = store.delete(id)
    req.onsuccess = () => resolve()
    req.onerror = () => reject(new Error('delete failed'))
  }))

const lsRead = (): StoredBasemap[] => {
  try {
    const raw = localStorage.getItem(LS_FALLBACK)
    return raw ? (JSON.parse(raw) as StoredBasemap[]) : []
  } catch {
    return []
  }
}
const lsWrite = (list: StoredBasemap[]) => {
  localStorage.setItem(LS_FALLBACK, JSON.stringify(list))
}

export async function loadBasemaps(): Promise<StoredBasemap[]> {
  try {
    return await idbAll()
  } catch {
    return lsRead()
  }
}

export async function saveBasemap(name: string, rawText: string): Promise<StoredBasemap> {
  const fc = normalizeMapText(rawText)
  const text = JSON.stringify(fc)
  const record: StoredBasemap = {
    id: `bm-${Date.now()}`,
    name: name.trim() || 'My map',
    text,
    features: fc.features.length,
    size: text.length,
    createdAt: new Date().toISOString(),
  }
  try {
    await idbPut(record)
  } catch {
    /* localStorage fallback only for small maps */
    if (text.length > LS_FALLBACK_BYTES) throw new Error('The map is too large for browser storage')
    lsWrite([...lsRead().filter((r) => r.id !== record.id), record])
  }
  window.dispatchEvent(new Event(BASEMAP_EVENT))
  return record
}

export async function removeBasemap(id: string): Promise<void> {
  try {
    await idbDelete(id)
  } catch {
    lsWrite(lsRead().filter((r) => r.id !== id))
  }
  if (getActiveBasemapId() === id) setActiveBasemapId(null)
  window.dispatchEvent(new Event(BASEMAP_EVENT))
}

export const getActiveBasemapId = (): string | null => {
  try {
    return localStorage.getItem(ACTIVE_KEY)
  } catch {
    return null
  }
}

export const setActiveBasemapId = (id: string | null): void => {
  try {
    if (id) localStorage.setItem(ACTIVE_KEY, id)
    else localStorage.removeItem(ACTIVE_KEY)
  } catch { /* session keeps it in memory via the event */ }
  window.dispatchEvent(new Event(BASEMAP_EVENT))
}

export async function getActiveBasemap(): Promise<StoredBasemap | null> {
  const id = getActiveBasemapId()
  if (!id) return null
  const all = await loadBasemaps()
  return all.find((r) => r.id === id) ?? null
}
