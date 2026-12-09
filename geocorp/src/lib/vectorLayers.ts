/**
 * Vector overlay layers — stackable GeoJSON-family layers drawn on top of any
 * base map (raster imagery or the vector basemap).
 *
 * Accepted files (all treated as WGS84 / EPSG:4326 — no reprojection):
 *   .geojson / .json / .topojson  — parsed with the basemap normaliser
 *   .kml                          — @tmcw/togeojson (Placemark geometry + name)
 *   .gpx                          — @tmcw/togeojson (waypoints, routes, tracks)
 *   .shp                          — shpjs (geometry only; bundle .dbf in a .zip for attributes)
 *   .zip                          — shpjs when it contains a shapefile (.shp [+ .dbf, .shx])
 *
 * Everything is normalised to a GeoJSON FeatureCollection. When the GeoCorp
 * server is reachable (npm run dev / preview) the layer is saved on the
 * server's disk (`data/shared/overlays/`), so every device on the same
 * network sees it and a reload never loses it; this browser keeps a copy in
 * IndexedDB (same database as the raster engine, `vectorLayers` store) so
 * the layer also works offline. See sharedLayers.ts for the reconciliation.
 */
import type { FeatureCollection, Geometry } from 'geojson'
import { normalizeMapText } from './basemap'
import { reconcile, uploadRecord, deleteRecord, patchRecord, type LocalCopy } from './sharedLayers'
import { RASTER_IDB_NAME, RASTER_IDB_VERSION, VECTOR_LAYERS_STORE, storageInfo, requestPersistentStorage } from './rasterLayers'


/* Parsers are loaded on demand — these libraries (shpjs pulls in jszip) are
   large and only needed at import time. */
const loadShp = () => import('shpjs')
const loadTogeojson = () => import('@tmcw/togeojson')

export type VectorOverlayFormat = 'geojson' | 'kml' | 'gpx' | 'shapefile'

export interface VectorOverlayLayer {
  id: string
  name: string
  /** Original file name, for display. */
  source: string
  format: VectorOverlayFormat
  attribution?: string
  features: number
  /** Bytes of the stored (normalised) payload. */
  size: number
  createdAt: string
  /** Render colour — user-editable from the layer panel. */
  color: string
  /** Normalised FeatureCollection as JSON text. */
  text: string
  /** Saved on the GeoCorp server (shared with every device on the network). */
  shared?: boolean
  updatedAt?: string
}

export const VECTOR_LAYERS_EVENT = 'geocorp:vector-layers'

const PALETTE = ['#f97316', '#38bdf8', '#a3e635', '#e879f9', '#facc15', '#34d399', '#fb7185', '#c084fc', '#fda4af', '#5eead4']
const colorFor = (seed: number) => PALETTE[seed % PALETTE.length]

const openDb = (): Promise<IDBDatabase | null> =>
  new Promise((resolve) => {
    try {
      const req = indexedDB.open(RASTER_IDB_NAME, RASTER_IDB_VERSION)
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => resolve(null)
      req.onblocked = () => resolve(null)
    } catch { resolve(null) }
  })

const idbAll = async (): Promise<VectorOverlayLayer[]> => {
  const db = await openDb()
  if (!db) return []
  return new Promise((resolve) => {
    const req = db.transaction(VECTOR_LAYERS_STORE, 'readonly').objectStore(VECTOR_LAYERS_STORE).getAll()
    req.onsuccess = () => resolve((req.result as VectorOverlayLayer[]) ?? [])
    req.onerror = () => resolve([])
  })
}
const idbPut = async (record: VectorOverlayLayer): Promise<void> => {
  const db = await openDb()
  if (!db) throw new Error('Storage unavailable')
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(VECTOR_LAYERS_STORE, 'readwrite')
    tx.objectStore(VECTOR_LAYERS_STORE).put(record)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(new Error('Could not store the overlay'))
    tx.onabort = () => reject(new Error('Could not store the overlay'))
  })
}
const idbDelete = async (id: string): Promise<void> => {
  const db = await openDb()
  if (!db) return
  await new Promise<void>((resolve) => {
    const tx = db.transaction(VECTOR_LAYERS_STORE, 'readwrite')
    tx.objectStore(VECTOR_LAYERS_STORE).delete(id)
    tx.oncomplete = () => resolve()
    tx.onerror = () => resolve()
    tx.onabort = () => resolve()
  })
}

const localCopy: LocalCopy<VectorOverlayLayer> = { all: idbAll, put: idbPut, remove: idbDelete }

export const listVectorLayers = async (): Promise<VectorOverlayLayer[]> => {
  const merged = await reconcile('overlays', localCopy).catch(() => idbAll())
  return merged.sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}

export const removeVectorLayer = async (id: string): Promise<void> => {
  /* Commit deletion to SQLite first so a failed request never hides the layer. */
  await deleteRecord('overlays', id)
  await idbDelete(id)
  window.dispatchEvent(new Event(VECTOR_LAYERS_EVENT))
}

export const setVectorLayerColor = async (id: string, color: string): Promise<void> => {
  const db = await openDb()
  if (!db) return
  const record = await new Promise<VectorOverlayLayer | null>((resolve) => {
    const req = db.transaction(VECTOR_LAYERS_STORE, 'readonly').objectStore(VECTOR_LAYERS_STORE).get(id)
    req.onsuccess = () => resolve((req.result as VectorOverlayLayer) ?? null)
    req.onerror = () => resolve(null)
  })
  if (record) {
    /* every device gets the new colour (live, via /api/events) */
    if (record.shared) await patchRecord('overlays', id, { color })
    await idbPut({ ...record, color })
  }
  window.dispatchEvent(new Event(VECTOR_LAYERS_EVENT))
}

/** Parse & normalise whatever file the user picked into a drawable FeatureCollection. */
const parseToFeatureCollection = async (file: File): Promise<{ fc: FeatureCollection<Geometry>; format: VectorOverlayFormat }> => {
  const name = file.name.toLowerCase()

  if (/\.(geojson|topojson|json)$/i.test(name)) {
    const text = await file.text()
    return { fc: normalizeMapText(text), format: 'geojson' }
  }
  if (/\.kml$/i.test(name)) {
    const xml = new DOMParser().parseFromString(await file.text(), 'application/xml')
    if (xml.querySelector('parsererror')) throw new Error('The KML file is not valid XML')
    const { kml } = await loadTogeojson()
    return { fc: kml(xml) as FeatureCollection<Geometry>, format: 'kml' }
  }
  if (/\.gpx$/i.test(name)) {
    const xml = new DOMParser().parseFromString(await file.text(), 'application/xml')
    if (xml.querySelector('parsererror')) throw new Error('The GPX file is not valid XML')
    const { gpx } = await loadTogeojson()
    return { fc: gpx(xml) as FeatureCollection<Geometry>, format: 'gpx' }
  }
  if (/\.shp$/i.test(name)) {
    const buffer = await file.arrayBuffer()
    const { default: shp } = await loadShp()
    const out = await shp({ shp: buffer })
    const fc = (Array.isArray(out) ? mergeCollections(out) : out) as FeatureCollection<Geometry>
    return { fc, format: 'shapefile' }
  }
  if (/\.zip$/i.test(name)) {
    const buffer = await file.arrayBuffer()
    const { default: shp } = await loadShp()
    const out = await shp(buffer)
    const fc = (Array.isArray(out) ? mergeCollections(out) : out) as FeatureCollection<Geometry>
    return { fc, format: 'shapefile' }
  }
  throw new Error('Unsupported file — use GeoJSON, TopoJSON, KML, GPX, or a Shapefile (.shp / .zip)')
}

const mergeCollections = (collections: FeatureCollection<Geometry>[]): FeatureCollection<Geometry> => ({
  type: 'FeatureCollection',
  features: collections.flatMap((c) => c?.features ?? []),
})

/** Vector overlays are parsed as one JSON/XML text in memory — browsers hold
 *  at most ~1 GB of string, so refuse early with guidance instead of
 *  crashing the tab on a multi-GB file. */
const VECTOR_PARSE_LIMIT = 512 * 1024 * 1024

export const importVectorOverlayFile = async (file: File): Promise<VectorOverlayLayer> => {
  if (file.size > VECTOR_PARSE_LIMIT) {
    const gb = (file.size / 1024 ** 3).toFixed(1)
    throw new Error(
      `This vector file is ${gb} GB — browsers cannot parse files this large in one piece. ` +
      `Split or simplify it first (e.g. mapshaper -simplify 10%, or ogr2ogr to clip a region), then import the parts.`,
    )
  }
  const { fc, format } = await parseToFeatureCollection(file)
  const features = (fc.features ?? []).filter((f) => f && f.geometry)
  if (!features.length) throw new Error('The file contains no drawable features')
  const normalised: FeatureCollection<Geometry> = { type: 'FeatureCollection', features }
  const text = JSON.stringify(normalised)

  const existing = await idbAll()
  const record: VectorOverlayLayer = {
    id: `vov-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    name: file.name.replace(/\.(geojson|topojson|json|kml|gpx|shp|zip)$/i, ''),
    source: file.name,
    format,
    features: features.length,
    size: text.length,
    createdAt: new Date().toISOString(),
    color: colorFor(existing.length),
    text,
  }
  /* Server first (shared with every device, survives any reload); the
     browser copy is written either way so the layer also works offline.
     Without a reachable server it is uploaded automatically later. */
  try {
    await uploadRecord('overlays', record)
    record.shared = true
  } catch { /* no server right now — reconcile uploads it later */ }
  if (!record.shared) {
    /* No fixed size cap — only the device's real storage quota is enforced
       for the browser copy (the server copy is limited by its disk only). */
    let est = await storageInfo()
    if (est.quota != null && est.usage != null && text.length > est.quota - est.usage) {
      /* Request persistent storage (can raise/reserve the quota) and re-check. */
      await requestPersistentStorage()
      est = await storageInfo()
    }
    if (est.quota != null && est.usage != null && text.length > est.quota - est.usage) {
      throw new Error('Not enough browser storage for this overlay. Free up space and try again.')
    }
  }
  /* The browser copy is a cache when the server holds the layer — a full
     browser quota then only costs offline access, never the layer. */
  await idbPut(record).catch((e) => { if (!record.shared) throw e })
  window.dispatchEvent(new Event(VECTOR_LAYERS_EVENT))
  return record
}
