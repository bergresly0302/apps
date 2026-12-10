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
 * Everything is normalised to a GeoJSON FeatureCollection and saved to the
 * project server (`data/shared/overlays/`). The browser keeps only an
 * in-memory rendering copy. Legacy IndexedDB entries are read once so they
 * can be migrated to the project store; new imports require server confirmation.
 */
import type { FeatureCollection, Geometry } from 'geojson'
import { normalizeMapText } from './basemap'
import { reconcile, uploadRecord, deleteRecord, patchRecord, listServer, type LocalCopy } from './sharedLayers'
import { RASTER_IDB_NAME, RASTER_IDB_VERSION, VECTOR_LAYERS_STORE } from './rasterLayers'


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

const runtimeLayers = new Map<string, VectorOverlayLayer>()

/* Read the old browser store only as a one-time migration source. */
const idbAll = async (): Promise<VectorOverlayLayer[]> => {
  const db = await openDb()
  let legacy: VectorOverlayLayer[] = []
  if (db?.objectStoreNames.contains(VECTOR_LAYERS_STORE)) {
    legacy = await new Promise((resolve) => {
      const req = db.transaction(VECTOR_LAYERS_STORE, 'readonly').objectStore(VECTOR_LAYERS_STORE).getAll()
      req.onsuccess = () => resolve((req.result as VectorOverlayLayer[]) ?? [])
      req.onerror = () => resolve([])
    })
  }
  const byId = new Map(legacy.map((layer) => [layer.id, layer]))
  for (const [id, layer] of runtimeLayers) byId.set(id, layer)
  return [...byId.values()]
}

/* New working copies are memory-only; server confirmation is the save. */
const idbPut = async (record: VectorOverlayLayer): Promise<void> => { runtimeLayers.set(record.id, record) }
const idbDelete = async (id: string): Promise<void> => {
  runtimeLayers.delete(id)
  const db = await openDb()
  if (!db?.objectStoreNames.contains(VECTOR_LAYERS_STORE)) return
  await new Promise<void>((resolve) => {
    const tx = db.transaction(VECTOR_LAYERS_STORE, 'readwrite')
    tx.objectStore(VECTOR_LAYERS_STORE).delete(id)
    tx.oncomplete = () => resolve()
    tx.onerror = () => resolve()
    tx.onabort = () => resolve()
  })
}

const purgeLegacyStore = async (): Promise<void> => {
  const db = await openDb()
  if (!db?.objectStoreNames.contains(VECTOR_LAYERS_STORE)) return
  await new Promise<void>((resolve) => {
    const tx = db.transaction(VECTOR_LAYERS_STORE, 'readwrite')
    tx.objectStore(VECTOR_LAYERS_STORE).clear()
    tx.oncomplete = () => resolve()
    tx.onerror = () => resolve()
    tx.onabort = () => resolve()
  })
}

const localCopy: LocalCopy<VectorOverlayLayer> = { all: idbAll, put: idbPut, remove: idbDelete }

export const listVectorLayers = async (): Promise<VectorOverlayLayer[]> => {
  if (!await listServer('overlays')) throw new Error('The project database could not be reached. Overlay data was not loaded.')
  const merged = await reconcile('overlays', localCopy)
  const confirmed = await listServer('overlays')
  if (!confirmed) throw new Error('The project database could not confirm overlay data.')
  const ids = new Set(confirmed.map((item) => String(item.id ?? '')))
  const result = merged.filter((layer) => ids.has(layer.id))
  if ((await idbAll()).every((layer) => ids.has(layer.id))) await purgeLegacyStore()
  return result.sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}

export const removeVectorLayer = async (id: string): Promise<void> => {
  /* Commit deletion to SQLite first so a failed request never hides the layer. */
  await deleteRecord('overlays', id)
  await idbDelete(id)
  window.dispatchEvent(new Event(VECTOR_LAYERS_EVENT))
}

export const setVectorLayerColor = async (id: string, color: string): Promise<void> => {
  const record = (await listVectorLayers()).find((layer) => layer.id === id)
  if (!record) throw new Error('Overlay not found')
  /* The server commit must succeed before the runtime view is changed. */
  await patchRecord('overlays', id, { color })
  await idbPut({ ...record, color, updatedAt: new Date().toISOString() })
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
  /* This is persistent project data: require a successful server/database
     commit before reporting the layer as imported. */
  await uploadRecord('overlays', record)
  record.shared = true
  await idbPut(record)
  window.dispatchEvent(new Event(VECTOR_LAYERS_EVENT))
  return record
}
