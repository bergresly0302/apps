/**
 * Offline raster layer store — satellite & terrain tiles, fully offline.
 *
 * The map engine is a Google-Maps-style Web Mercator (EPSG:3857) slippy grid:
 * every tile source is an addressable `{z}/{x}/{y}` pyramid. Bundled demo
 * packs ship with the app (Europe z0–6, and the wider Israel region z9/z10):
 * NASA GIBS true-colour satellite and the OpenTopoMap physically-shaded
 * style — public-domain / CC-BY-SA data.
 *
 * Storage engine (v2): imported archives and region downloads are **materialised
 * tile-by-tile into IndexedDB** instead of being kept as one SQLite blob that
 * must be buffered into memory wholesale. Each 256² tile becomes its own
 * record keyed `${layerId}|${z}|${x}|${y}`, so:
 *
 *   - viewing a map never loads the whole dataset into RAM (O(1) tile lookups),
 *   - imports run in chunked pages with live progress,
 *   - downloads write incrementally and can **resume** after an interruption
 *     (the partial pack remembers its recipe; already-stored tiles are skipped),
 *   - there is no fixed archive-size cap — only the device's own storage quota,
 *     which imports/downloads check up front.
 *
 * Legacy packs imported before this change (whole `.mbtiles` Blob in the
 * `layers` record) still read transparently through sql.js; new imports never
 * retain the SQLite database after the indexing pass completes.
 *
 * Bundled packs stay as MBTiles files fetched with the app — sql.js opens them
 * on demand and caches the handle (they are a few MB).
 */
import { currentLang, translate } from './i18n'
import type { Database, SqlJsStatic } from 'sql.js'
import {
  SqliteReader, blobSource, openUrlSource, readLocatedBlob,
  type BlobLocation, type ByteSource, type TableInfo, type TileRow,
} from './sqliteFile'
import { isPmtilesBytes, openPmtiles, type PmtilesArchive } from './pmtiles'
import { RASTER_EVENT } from './events'
import { sessionHeaders } from './auth'
import { scheduleProfileSave, readStringPref } from './profileFile'

/* ------------------------------- Types -------------------------------- */
export type RasterKind = 'satellite' | 'terrain' | 'standard' | 'custom'

export interface RasterLayer {
  id: string
  name: string
  kind: RasterKind
  /** Where the bytes live: bundled file in the app, an indexed pack in IndexedDB,
   *  a file referenced in place on disk ('file' — tiles read on demand, almost
   *  no browser storage), or streamed on demand from a URL template. */
  source: 'bundled' | 'mbtiles' | 'streaming' | 'file' | 'server'
  attribution: string
  minZoom: number
  maxZoom: number
  /** lon0,lat0,lon1,lat1 when the pack carries bounds metadata. */
  bounds?: [number, number, number, number]
  center?: [number, number, number]
  /** Bytes actually stored on this device (bundled packs: approximate, for display;
   *  streaming layers store nothing, so this is 0). */
  size: number
  createdAt: string
  builtin: boolean
  tileCount?: number
  /** True while an interrupted import/download left the pack partially stored. */
  partial?: boolean
  /** Download recipe, present while a pack is partial — enables resuming. */
  download?: RegionDownloadSnapshot
  /** Streaming layers only: URL template with {z}/{x}/{y}. Tiles are fetched
   *  on demand over the network and never persisted. */
  template?: string
  /** Referenced layers ('file'): the original file name on disk — used to
   *  verify a reconnect pick is the same file. */
  fileName?: string
  /** Bytes this layer actually occupies in *browser* storage. Copy-imports
   *  equal `size`; referenced layers store only the tile-offset index. */
  stored?: number
  /** Computed when listing: a 'file' layer whose source file cannot currently
   *  be read (browser restarted, permission revoked, file moved). */
  needsFile?: boolean
  /** Referenced layers: page geometry recorded at import for on-demand reads. */
  pageSize?: number
  usable?: number
  /** Archive container — drives on-demand reads for 'file' layers. Absent or
   *  'mbtiles'/'gpkg' = SQLite point query against the stored/session file;
   *  'pmtiles' = the archive's own directory, with no index at all. */
  container?: 'mbtiles' | 'gpkg' | 'pmtiles'
  /** How tile_row is stored in the archive: 'tms' (MBTiles convention) or
   *  'xyz'. Point queries flip XYZ↔TMS with it. */
  scheme?: string
  /** The archive's bytes are in IndexedDB (single-write import or Save map)
   *  — opens after a reload with no file present, never needs reconnecting. */
  durable?: boolean
}

export interface RegionDownloadSnapshot {
  sourceId: string
  bounds: [number, number, number, number]
  zMin: number
  zMax: number
}

export const RASTER_IDB_NAME = 'geocorp-raster'
export const RASTER_IDB_VERSION = 4
const IDB_NAME = RASTER_IDB_NAME
const IDB_STORE = 'layers'
const TILES_STORE = 'tiles'
/** Tile-offset index for referenced ('file') layers: key → where the tile's
 *  bytes live inside the source archive (never the bytes themselves). */
const OFFSETS_STORE = 'tileOffsets'
/** Persisted FileSystemFileHandle per referenced layer, for reconnects. */
const FILES_STORE = 'layerFiles'
export const VECTOR_LAYERS_STORE = 'vectorLayers'
const ACTIVE_KEY = 'geocorp.raster.active.v1'
/** Set the first time the active raster id is set/cleared explicitly — stops the imagery default from re-applying. */
export { RASTER_EVENT }

/* ------------------------- Bundled packs ------------------------------ */
const BUNDLED: (RasterLayer & { url: string })[] = [
  {
    id: 'bundled-satellite-israel', name: 'Satellite — Israel region (z0–9)', kind: 'satellite',
    source: 'bundled', builtin: true, minZoom: 0, maxZoom: 9,
    attribution: 'NASA GIBS · VIIRS SNPP CorrectedReflectance TrueColor (public domain)',
    bounds: [32.5195, 28.8832, 36.8042, 33.6329], center: [34.66, 31.26, 8],
    size: 800_000, createdAt: '2026-11-27T00:00:00Z', tileCount: 105,
    url: '/offline-demo/satellite-israel.mbtiles',
  },
  {
    id: 'bundled-terrain-israel', name: 'Terrain — Israel region (z0–10)', kind: 'terrain',
    source: 'bundled', builtin: true, minZoom: 0, maxZoom: 10,
    attribution: '© OpenTopoMap (CC-BY-SA) · © OpenStreetMap contributors',
    bounds: [32.5195, 28.8832, 36.8042, 33.6329], center: [34.66, 31.26, 8],
    size: 10_500_000, createdAt: '2026-11-27T00:00:00Z', tileCount: 326,
    url: '/offline-demo/terrain-israel.mbtiles',
  },
  {
    id: 'bundled-satellite-europe', name: 'Satellite — Europe (z0–6)', kind: 'satellite',
    source: 'bundled', builtin: true, minZoom: 0, maxZoom: 6,
    attribution: 'NASA GIBS · VIIRS SNPP (public domain)',
    bounds: [-12, 36, 33, 71], center: [10.5, 53.5, 4],
    size: 2_293_000, createdAt: '2026-11-25T00:00:00Z', tileCount: 177,
    url: '/offline-demo/satellite-europe.mbtiles',
  },
  {
    id: 'bundled-terrain-europe', name: 'Terrain — Europe (z0–6)', kind: 'terrain',
    source: 'bundled', builtin: true, minZoom: 0, maxZoom: 6,
    attribution: '© OpenTopoMap (CC-BY-SA) · © OpenStreetMap contributors',
    bounds: [-12, 36, 33, 71], center: [10.5, 53.5, 4],
    size: 2_469_888, createdAt: '2026-11-25T00:00:00Z', tileCount: 177,
    url: '/offline-demo/terrain-europe.mbtiles',
  },
]

/** Synchronous snapshot of the bundled packs — always available, no IndexedDB. */
export const bundledLayers = (): RasterLayer[] => BUNDLED.map(({ url: _u, ...meta }) => meta)

/* Bundled demos ship with the app, so they cannot be removed from disk —
 * deleting them instead tombstones them on this device, hides them from the
 * layer lists and reclaims their materialised tiles. Restore clears the list. */
const HIDDEN_KEY = 'geocorp.raster.hidden.v1'

export const getHiddenBundled = (): string[] => {
  try {
    const raw = localStorage.getItem(HIDDEN_KEY)
    const parsed = raw ? (JSON.parse(raw) as unknown) : []
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : []
  } catch { return [] }
}

export const isBundledId = (id: string) => BUNDLED.some((b) => b.id === id)

/* Imagery-kind overrides for ALL packs (imported and bundled) — decides
 * whether a layer is offered through the SATELLITE or TERRAIN action. */
const KIND_OVR_KEY = 'geocorp.raster.kindOverrides.v1'

export const getKindOverrides = (): Record<string, RasterKind> => {
  try {
    const raw = localStorage.getItem(KIND_OVR_KEY)
    const parsed = raw ? (JSON.parse(raw) as unknown) : {}
    if (!parsed || typeof parsed !== 'object') return {}
    const out: Record<string, RasterKind> = {}
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (v === 'satellite' || v === 'terrain' || v === 'standard' || v === 'custom') out[k] = v
    }
    return out
  } catch { return {} }
}

const writeKindOverride = (id: string, kind: RasterKind) => {
  try {
    const map = getKindOverrides()
    map[id] = kind
    localStorage.setItem(KIND_OVR_KEY, JSON.stringify(map))
    scheduleProfileSave()
  } catch { /* private mode */ }
}

const applyKindOverrides = <T extends { id: string; kind: RasterKind }>(layers: T[]): T[] => {
  const ovr = getKindOverrides()
  return layers.map((l) => (ovr[l.id] ? { ...l, kind: ovr[l.id] } : l))
}
export const hiddenBundledCount = () => getHiddenBundled().length
export const restoreBundledLayers = () => {
  try { localStorage.removeItem(HIDDEN_KEY) } catch { /* private mode */ }
  scheduleProfileSave()
  try { window.dispatchEvent(new Event(RASTER_EVENT)) } catch { /* non-DOM */ }
}

/* Streaming layers are discovered from manifest files on every list, so
 * deleting one needs its own tombstone (separate from the bundled demos —
 * "Restore bundled demos" must not resurrect them). */
const HIDDEN_STREAMING_KEY = 'geocorp.raster.hiddenStreaming.v1'

export const getHiddenStreaming = (): string[] => {
  try {
    const raw = localStorage.getItem(HIDDEN_STREAMING_KEY)
    const parsed = raw ? (JSON.parse(raw) as unknown) : []
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : []
  } catch { return [] }
}

/* --------------------- Open download sources (opt-in) ------------------ */
export interface TileSource {
  id: string
  label: string
  kind: RasterKind
  attribution: string
  /** URL template with {z}/{x}/{y} — must be fetchable with CORS (both are ACAO:*). */
  template: string
  /** Provider's maximum usable zoom — the UI clamps the zoom range to this. */
  maxNativeZoom: number
  /** Rough average tile size, used for the download-size estimate shown before starting. */
  avgTileBytes: number
}
export const DOWNLOAD_SOURCES: TileSource[] = [
  {
    id: 'gibs-satellite', label: 'NASA GIBS — Satellite true colour (VIIRS)',
    kind: 'satellite', attribution: 'NASA GIBS · VIIRS SNPP (public domain)',
    template: 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_SNPP_CorrectedReflectance_TrueColor/default/default/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg',
    maxNativeZoom: 9, avgTileBytes: 8000,
  },
  {
    id: 'opentopo', label: 'OpenTopoMap — Terrain & landforms',
    kind: 'terrain', attribution: '© OpenTopoMap (CC-BY-SA) · © OpenStreetMap contributors',
    template: 'https://tile.opentopomap.org/{z}/{x}/{y}.png',
    maxNativeZoom: 12, avgTileBytes: 32000,
  },
]

/* --------------------------- Active layer ------------------------------- */
export const getActiveRasterId = (): string | null => readStringPref(ACTIVE_KEY)
export const setActiveRasterId = (id: string | null) => {
  const changed = getActiveRasterId() !== id
  try {
    if (id) localStorage.setItem(ACTIVE_KEY, id)
    else localStorage.setItem(ACTIVE_KEY, 'null')
  } catch { /* private mode */ }
  /* shared with every device + restored after a reload (profile envelope) */
  if (changed) scheduleProfileSave()
  window.dispatchEvent(new Event(RASTER_EVENT))
}
/* No first-run imagery default: a layer only ever displays when the user
 * activates it («Use this map», panel switch/radio, SATELLITE/TERRAIN). */

/** Best installed layer for a kind — prefers bundled packs, then any import. */
export const pickLayerForKind = (layers: RasterLayer[], kind: RasterKind): RasterLayer | null =>
  layers.find((l) => l.kind === kind && l.builtin) ?? layers.find((l) => l.kind === kind) ?? null

/* --------------------------- IndexedDB --------------------------------- */
interface StoredLayer extends RasterLayer {
  /** The archive bytes: written ONCE by the single-write import and by
   *  Save map; legacy whole-archive imports carried the same field. */
  data?: Blob
}

const openDb = (): Promise<IDBDatabase | null> =>
  new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, RASTER_IDB_VERSION)
      req.onupgradeneeded = () => {
        const db = req.result
        if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE, { keyPath: 'id' })
        if (!db.objectStoreNames.contains(TILES_STORE)) db.createObjectStore(TILES_STORE)
        if (!db.objectStoreNames.contains(OFFSETS_STORE)) db.createObjectStore(OFFSETS_STORE)
        if (!db.objectStoreNames.contains(FILES_STORE)) db.createObjectStore(FILES_STORE)
        if (!db.objectStoreNames.contains(VECTOR_LAYERS_STORE)) db.createObjectStore(VECTOR_LAYERS_STORE, { keyPath: 'id' })
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => resolve(null)
      req.onblocked = () => resolve(null)
    } catch { resolve(null) }
  })

const idbAll = async (): Promise<StoredLayer[]> => {
  const db = await openDb()
  if (!db) return []
  return new Promise((resolve) => {
    const req = db.transaction(IDB_STORE, 'readonly').objectStore(IDB_STORE).getAll()
    req.onsuccess = () => resolve((req.result as StoredLayer[]) ?? [])
    req.onerror = () => resolve([])
  })
}
const idbGet = async (id: string): Promise<StoredLayer | null> => {
  const db = await openDb()
  if (!db) return null
  return new Promise((resolve) => {
    const req = db.transaction(IDB_STORE, 'readonly').objectStore(IDB_STORE).get(id)
    req.onsuccess = () => resolve((req.result as StoredLayer) ?? null)
    req.onerror = () => resolve(null)
  })
}
const idbPut = async (record: StoredLayer): Promise<void> => {
  const db = await openDb()
  if (!db) throw new Error('Storage unavailable')
  await new Promise<void>((resolve, reject) => {
    const req = db.transaction(IDB_STORE, 'readwrite').objectStore(IDB_STORE).put(record)
    req.onsuccess = () => resolve()
    req.onerror = () => reject(new Error('Could not store the map'))
  })
}
const idbDelete = async (id: string): Promise<void> => {
  const db = await openDb()
  if (!db) return
  await new Promise<void>((resolve) => {
    const req = db.transaction(IDB_STORE, 'readwrite').objectStore(IDB_STORE).delete(id)
    req.onsuccess = () => resolve()
    req.onerror = () => resolve()
  })
}

/* --------------------- Individual tile records ------------------------- */
const tileKey = (layerId: string, z: number, x: number, y: number) => `${layerId}|${z}|${x}|${y}`
const tilePrefix = (layerId: string) => `${layerId}|`
const tileRange = (layerId: string) => IDBKeyRange.bound(tilePrefix(layerId), `${layerId}|￿`)

const tileGet = async (layerId: string, z: number, x: number, y: number): Promise<Blob | null> => {
  const db = await openDb()
  if (!db) return null
  return new Promise((resolve) => {
    const req = db.transaction(TILES_STORE, 'readonly').objectStore(TILES_STORE).get(tileKey(layerId, z, x, y))
    req.onsuccess = () => resolve((req.result as Blob) ?? null)
    req.onerror = () => resolve(null)
  })
}
const tilePutMany = async (entries: { key: string; blob: Blob }[]): Promise<void> => {
  if (!entries.length) return
  const db = await openDb()
  if (!db) throw new Error('Storage unavailable')
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(TILES_STORE, 'readwrite')
    const store = tx.objectStore(TILES_STORE)
    for (const { key, blob } of entries) store.put(blob, key)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(new Error('Could not store tiles'))
    tx.onabort = () => reject(new Error('Could not store tiles'))
  })
}
export const tileKeysFor = async (layerId: string): Promise<Set<string>> => {
  const db = await openDb()
  const set = new Set<string>()
  if (!db) return set
  return new Promise((resolve) => {
    const req = db.transaction(TILES_STORE, 'readonly').objectStore(TILES_STORE).getAllKeys(tileRange(layerId))
    req.onsuccess = () => {
      for (const k of req.result ?? []) set.add(String(k))
      resolve(set)
    }
    req.onerror = () => resolve(set)
  })
}
const tileDeletePrefix = async (layerId: string): Promise<void> => {
  const db = await openDb()
  if (!db) return
  const keys = await new Promise<string[]>((resolve) => {
    const req = db.transaction(TILES_STORE, 'readonly').objectStore(TILES_STORE).getAllKeys(tileRange(layerId))
    req.onsuccess = () => resolve((req.result ?? []).map(String))
    req.onerror = () => resolve([])
  })
  for (let i = 0; i < keys.length; i += 500) {
    const chunk = keys.slice(i, i + 500)
    await new Promise<void>((resolve) => {
      const tx = db.transaction(TILES_STORE, 'readwrite')
      const store = tx.objectStore(TILES_STORE)
      for (const k of chunk) store.delete(k)
      tx.oncomplete = () => resolve()
      tx.onerror = () => resolve()
      tx.onabort = () => resolve()
    })
  }
}

/* ------------------- Referenced ('file') layers ------------------------- *
 * A referenced layer never copies the archive into browser storage: import
 * walks the file once to build a compact tile-offset index (~10² bytes per
 * tile), and every later tile read goes back to the file through
 * Blob.slice(). This is what makes a 100 GB pack importable when the
 * browser's origin quota is far smaller than the file.
 * ------------------------------------------------------------------------ */

/** Where one tile lives inside the source archive (see sqliteFile.BlobLocation,
 *  flattened for compact IndexedDB storage). */
export interface TileOffset {
  /** Leaf page number. */
  p: number
  /** Byte offset of the tile payload inside that page. */
  o: number
  /** Payload bytes stored locally on the page. */
  l: number
  /** First overflow page (0 = none). */
  ov: number
  /** Payload bytes living in the overflow chain. */
  r: number
}

const offsetGet = async (layerId: string, z: number, x: number, y: number): Promise<TileOffset | null> => {
  const db = await openDb()
  if (!db) return null
  return new Promise((resolve) => {
    const req = db.transaction(OFFSETS_STORE, 'readonly').objectStore(OFFSETS_STORE).get(tileKey(layerId, z, x, y))
    req.onsuccess = () => resolve((req.result as TileOffset) ?? null)
    req.onerror = () => resolve(null)
  })
}
const offsetDeletePrefix = async (layerId: string): Promise<void> => {
  const db = await openDb()
  if (!db) return
  const keys = await new Promise<string[]>((resolve) => {
    const req = db.transaction(OFFSETS_STORE, 'readonly').objectStore(OFFSETS_STORE).getAllKeys(tileRange(layerId))
    req.onsuccess = () => resolve((req.result ?? []).map(String))
    req.onerror = () => resolve([])
  })
  for (let i = 0; i < keys.length; i += 500) {
    const chunk = keys.slice(i, i + 500)
    await new Promise<void>((resolve) => {
      const tx = db.transaction(OFFSETS_STORE, 'readwrite')
      const store = tx.objectStore(OFFSETS_STORE)
      for (const k of chunk) store.delete(k)
      tx.oncomplete = () => resolve()
      tx.onerror = () => resolve()
      tx.onabort = () => resolve()
    })
  }
}

/** Files kept readable for referenced layers, keyed by layer id. */
const fileHandlePut = async (layerId: string, handle: FileSystemFileHandle): Promise<void> => {
  const db = await openDb()
  if (!db) return
  await new Promise<void>((resolve) => {
    const tx = db.transaction(FILES_STORE, 'readwrite')
    tx.objectStore(FILES_STORE).put(handle, layerId)
    tx.oncomplete = () => resolve()
    tx.onerror = () => resolve()
    tx.onabort = () => resolve()
  })
}
const fileHandleGet = async (layerId: string): Promise<FileSystemFileHandle | null> => {
  const db = await openDb()
  if (!db) return null
  return new Promise((resolve) => {
    const req = db.transaction(FILES_STORE, 'readonly').objectStore(FILES_STORE).get(layerId)
    req.onsuccess = () => resolve((req.result as FileSystemFileHandle) ?? null)
    req.onerror = () => resolve(null)
  })
}
const fileHandleDelete = async (layerId: string): Promise<void> => {
  const db = await openDb()
  if (!db) return
  await new Promise<void>((resolve) => {
    const tx = db.transaction(FILES_STORE, 'readwrite')
    tx.objectStore(FILES_STORE).delete(layerId)
    tx.oncomplete = () => resolve()
    tx.onerror = () => resolve()
    tx.onabort = () => resolve()
  })
}

/** Resolved source files for referenced layers in this session. A picked
 *  `File` is a lazy handle (not buffered bytes), so keeping it costs ~nothing. */
const sessionFiles = new Map<string, File>()

/** The file backing a referenced layer, or null when it must be reconnected. */
export const resolveLayerFile = async (layer: RasterLayer): Promise<File | null> => {
  const cached = sessionFiles.get(layer.id)
  if (cached) return cached
  const handle = await fileHandleGet(layer.id)
  if (!handle) return null
  try {
    const probe = handle as FileSystemFileHandle & {
      queryPermission?: (d: { mode?: 'read' | 'readwrite' }) => Promise<PermissionState>
    }
    if (typeof probe.queryPermission === 'function') {
      const state = await probe.queryPermission({ mode: 'read' })
      if (state !== 'granted') return null
    }
    const file = await handle.getFile()
    sessionFiles.set(layer.id, file)
    return file
  } catch {
    return null
  }
}

/** Re-bind a referenced layer to a freshly picked file (after a restart, a
 *  moved file, or a revoked permission). Name + size must match the record
 *  so a different archive cannot silently take its place. */
export const reconnectLayerFile = async (layerId: string, file: File, handle?: FileSystemFileHandle | null): Promise<void> => {
  const record = await idbGet(layerId)
  if (!record || record.source !== 'file') throw new Error('Layer not found')
  if (record.durable) throw new Error('This map is stored in the browser — it does not need its file')
  if (record.fileName && file.name !== record.fileName) {
    throw new Error(`That is not the same file — this layer needs “${record.fileName}”.`)
  }
  if (record.size && file.size !== record.size) {
    throw new Error(`That is not the same file — “${record.fileName}” should be ${record.size.toLocaleString()} bytes.`)
  }
  sessionFiles.set(layerId, file)
  if (handle) await fileHandlePut(layerId, handle)
  try { window.dispatchEvent(new Event(RASTER_EVENT)) } catch { /* non-DOM */ }
}

/** Used bytes per layer (tile store + record), and overall device estimate. */
export const storageInfo = async (): Promise<{ usage: number | null; quota: number | null; persisted: boolean | null }> => {
  try {
    if (!navigator.storage?.estimate) return { usage: null, quota: null, persisted: null }
    const { usage, quota } = await navigator.storage.estimate()
    let persisted: boolean | null = null
    try {
      persisted = navigator.storage.persisted ? await navigator.storage.persisted() : null
    } catch {
      persisted = null
    }
    return { usage: usage ?? null, quota: quota ?? null, persisted }
  } catch {
    return { usage: null, quota: null, persisted: null }
  }
}

/**
 * Best-effort request for persistent (non-evictable) storage.
 *
 * Browsers cap ephemeral storage aggressively; requesting persistent storage
 * asks the origin to be granted a larger, reserved quota. This is the standard
 * PWA remedy for "not enough browser storage" when a large map pack would
 * otherwise exceed the current headroom. The call is best-effort: if the
 * browser denies it (no permission UI, unsupported, or user declines) it
 * resolves to false and the caller falls back to the existing quota check.
 */
export const requestPersistentStorage = async (): Promise<boolean> => {
  try {
    if (typeof navigator.storage?.persist !== 'function') return false
    const ok = await navigator.storage.persist()
    return Boolean(ok)
  } catch {
    return false
  }
}

/** Target allocation for large offline maps (500 GB). */
export const ALLOCATE_TARGET_GB = 500
const GB = 1024 * 1024 * 1024

export interface AllocateResult {
  /** Whether persistent storage was granted. */
  granted: boolean
  /** Total quota the browser reports (bytes), or null if unknown. */
  quota: number | null
  /** Bytes currently in use, or null if unknown. */
  usage: number | null
  /** Free headroom after the request (bytes), or null if unknown. */
  headroom: number | null
  /** The requested target in bytes. */
  target: number
}

/**
 * Allocate storage space within the browser for large offline maps.
 *
 * The browser caps ephemeral storage aggressively; requesting persistent
 * storage via the Storage API is the standard mechanism for granting an
 * origin a larger, reserved quota. This targets a 500 GB allocation: it
 * requests persistent storage, then reports the quota/headroom the browser
 * actually granted, so the user can see what was reserved before adding a
 * large map. The map is then stored in this browser storage (IndexedDB) —
 * no file picker, no device-file access, nothing stored outside the browser.
 *
 * Returns the resulting estimate. If the browser grants less than the
 * target, the actual granted amount is reported so the user can free space
 * or proceed with what is available.
 */
export const allocateStorage = async (targetGB: number = ALLOCATE_TARGET_GB): Promise<AllocateResult> => {
  const target = Math.max(0, Math.floor(targetGB)) * GB
  const granted = await requestPersistentStorage()
  const est = await storageInfo()
  const quota = est.quota
  const usage = est.usage
  const headroom = quota != null && usage != null ? quota - usage : null
  return { granted, quota, usage, headroom, target }
}

/* --------------------- MBTiles access via sql.js ---------------------- */
let sqlPromise: Promise<SqlJsStatic> | null = null
const getSql = () => {
  /* sql.js (~600 KB with the wasm wrapper) is needed only to *read* SQLite —
     load on demand rather than in the main bundle. */
  if (!sqlPromise) {
    sqlPromise = import('sql.js').then((mod) => mod.default({ locateFile: () => '/sql-wasm.wasm' }))
  }
  return sqlPromise
}

const dbCache = new Map<string, Promise<Database>>()
/* D5: an opened pack is a full in-memory copy of the file. Packs nobody has
   read for DB_IDLE_MS are closed (they reopen on the next tile request), and
   no more than DB_MAX_OPEN stay open. Callers use the database synchronously
   right after awaiting it, so a close from this timer can never cut a query. */
const DB_IDLE_MS = 3 * 60_000
const DB_MAX_OPEN = 2
const dbUsed = new Map<string, number>()
let dbSweepTimer: ReturnType<typeof setTimeout> | null = null
const closePack = (id: string) => {
  dbCache.get(id)?.then((db) => { try { db.close() } catch { /* already closed */ } }).catch(() => {})
  dbCache.delete(id)
  dbUsed.delete(id)
}
/** Which open packs to close, given when each was last read (pure — tested). */
export const packsToClose = (lastUsed: Iterable<[string, number]>, now: number, idleMs = DB_IDLE_MS, maxOpen = DB_MAX_OPEN): string[] => {
  const closed: string[] = []
  const remaining: [string, number][] = []
  for (const [id, at] of lastUsed) {
    if (now - at > idleMs) closed.push(id)
    else remaining.push([id, at])
  }
  /* Too many open: close the least recently used, never one read in the last 30 s. */
  remaining.sort((a, b) => a[1] - b[1])
  while (remaining.length > maxOpen && now - remaining[0][1] > 30_000) closed.push(remaining.shift()![0])
  return closed
}
export const sweepOpenPacks = (now = Date.now()): string[] => {
  const closed = packsToClose([...dbUsed.entries()], now)
  for (const id of closed) closePack(id)
  return closed
}
export const openPackCount = (): number => dbCache.size
const scheduleSweep = () => {
  if (dbSweepTimer || typeof setTimeout === 'undefined') return
  dbSweepTimer = setTimeout(() => {
    dbSweepTimer = null
    sweepOpenPacks()
    if (dbUsed.size) scheduleSweep()
  }, 60_000)
}
const openMbtiles = (id: string, bytes: () => Promise<Uint8Array>): Promise<Database> => {
  dbUsed.set(id, Date.now())
  scheduleSweep()
  let cached = dbCache.get(id)
  if (!cached) {
    cached = (async () => {
      const SQL = await getSql()
      return new SQL.Database(await bytes())
    })()
    cached.catch(() => dbCache.delete(id))
    dbCache.set(id, cached)
  }
  return cached
}

const bundledBytes = (url: string) => async () => new Uint8Array(await (await fetch(url)).arrayBuffer())

const layerDb = (layer: RasterLayer) => {
  if (layer.source !== 'bundled') return Promise.reject(new Error('Layer not found'))
  const url = BUNDLED.find((b) => b.id === layer.id)?.url
  if (!url) return Promise.reject(new Error('Bundled layer is missing'))
  return openMbtiles(layer.id, bundledBytes(url))
}

/* --------------------------- Public API -------------------------------- */
export const listLayers = async (): Promise<RasterLayer[]> => {
  const stored = await idbAll()
  const hidden = new Set(getHiddenBundled())
  const imported: RasterLayer[] = stored.map(({ data: _d, ...meta }) => meta)
  /* Referenced layers resolve their source file here: a stored
     FileSystemFileHandle that still has read permission is opened silently;
     anything else is flagged so the row can offer "Reconnect file…".
     Durable packs (single-write import / Save map) read their own stored
     bytes and never need the file. */
  for (const layer of imported) {
    if (layer.source === 'file' && !layer.durable) layer.needsFile = !(await resolveLayerFile(layer))
  }
  /* File-discovered streaming layers (read from /layers/*.json by file path,
     never stored) sit between the bundled demos and the imported packs —
     minus the ones the user deleted on this device. */
  const hiddenStreaming = new Set(getHiddenStreaming())
  const streaming = (await listStreamingLayers()).filter((l) => !hiddenStreaming.has(l.id))
  /* Packs stored on the device disk by the local server — shared with every
     device on the network, limited only by free disk space. */
  const onDisk = await listServerLayers()
  /* Built-in layer names render in the interface language (`layer.name.<id>`);
     names of packs the user imported stay exactly as given. */
  const localName = <T extends RasterLayer>(l: T): T => ({ ...l, name: translate(currentLang(), `layer.name.${l.id}`, undefined, l.name) })
  return applyKindOverrides([
    ...BUNDLED.filter((b) => !hidden.has(b.id)).map(({ url: _u, ...meta }) => localName(meta as RasterLayer)),
    ...streaming.map(localName),
    ...[...imported, ...onDisk].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  ])
}

export const getLayer = async (id: string): Promise<RasterLayer | null> =>
  (await listLayers()).find((l) => l.id === id) ?? null

export const removeLayer = async (id: string) => {
  if (isServerId(id)) {
    const res = await fetch(`/api/maps/${encodeURIComponent(id)}`, { method: 'DELETE', headers: sessionHeaders() }).catch(() => null)
    if (!res?.ok) throw new Error('The map could not be removed from the device disk — is the GeoCorp server running?')
    openedFiles.delete(id)
    pmtilesUrlOpen.delete(id)
    serverListCache = null
    try { window.dispatchEvent(new Event(RASTER_EVENT)) } catch { /* non-DOM */ }
    return
  }
  if (isBundledId(id)) {
    /* Built-in demo: tombstone it on this device + reclaim its tiles */
    try {
      const next = Array.from(new Set([...getHiddenBundled(), id]))
      localStorage.setItem(HIDDEN_KEY, JSON.stringify(next))
      scheduleProfileSave()
    } catch { /* private mode */ }
    await tileDeletePrefix(id)
  } else {
    const existing = await idbGet(id)
    await idbDelete(id)
    /* Also drop any materialised tiles so storage is actually reclaimed. */
    await tileDeletePrefix(id)
    /* Referenced layers: drop the offset index and the stored file handle —
       the source file on disk is never touched. */
    await offsetDeletePrefix(id)
    await fileHandleDelete(id)
    sessionFiles.delete(id)
    openedFiles.delete(id)
    pmtilesOpen.delete(id)
    closePack(id)
    if (!existing) {
      /* No IndexedDB record and not bundled → a manifest streaming layer
         (GIBS / OpenTopoMap …). Tombstone it so the manifest list stops
         offering it on this device. */
      try {
        const next = Array.from(new Set([...getHiddenStreaming(), id]))
        localStorage.setItem(HIDDEN_STREAMING_KEY, JSON.stringify(next))
        scheduleProfileSave()
      } catch { /* private mode */ }
    }
  }
  /* Notify every subscriber (Offline maps rows, storage meter, map HUD) so the
     deletion is reflected immediately — no manual reload required. */
  try { window.dispatchEvent(new Event(RASTER_EVENT)) } catch { /* non-DOM */ }
}

/**
 * Discover online streaming tile layers from layer manifest FILES.
 *
 * Layers are not added via a button — they are displayed based on their
 * file path. A manifest index (`/layers/index.json`) lists the manifest
 * files; each manifest file describes one streaming layer (name, template,
 * kind, zoom, attribution). The app fetches the index, then each manifest
 * by its file path, and displays the layers.
 *
 * The manifest files live in the project (`public/layers/`) and are served
 * (and cached on the device) as part of the app — so the same mechanism
 * covers layers shipped with the project and layers present locally on the
 * device. Nothing is stored in browser storage: the manifests are read on
 * demand and the tiles stream from the provider's URL template, never
 * written to IndexedDB.
 *
 * Each manifest must include id, name, template (with {z}/{x}/{y}), kind,
 * and may include maxZoom + attribution.
 */
export const listStreamingLayers = async (): Promise<RasterLayer[]> => {
  try {
    const res = await fetch('/layers/index.json', { credentials: 'omit' })
    if (!res.ok) return []
    const index = (await res.json()) as Array<{ file?: string }>
    if (!Array.isArray(index)) return []
    const layers: RasterLayer[] = []
    for (const entry of index) {
      const file = entry?.file
      if (!file) continue
      try {
        const mres = await fetch(`/layers/${file}`, { credentials: 'omit' })
        if (!mres.ok) continue
        const m = (await mres.json()) as Partial<RasterLayer>
        if (!m.id || !m.template || !/{z}/.test(m.template) || !/{x}/.test(m.template) || !/{y}/.test(m.template)) continue
        layers.push({
          id: m.id,
          name: m.name?.trim() || file,
          kind: m.kind ?? 'satellite',
          source: 'streaming',
          attribution: m.attribution?.trim() || 'Streaming tile layer',
          minZoom: m.minZoom ?? 0,
          maxZoom: m.maxZoom ?? 9,
          size: 0,
          createdAt: m.createdAt ?? new Date().toISOString(),
          builtin: false,
          template: m.template,
        })
      } catch { /* skip a single bad manifest */ }
    }
    return layers
  } catch {
    return []
  }
}

export type ImportProgress = (indexed: number, total: number, bytesRead?: number, bytesReadTotal?: number) => void

/** Throttled byte-progress reporter for the counting pass — fires at most
 *  every 16 MB so walking a 100 GB archive doesn't spam the UI thread. */
const byteReporter = (reader: SqliteReader, totalBytes: number, onProgress?: ImportProgress) => {
  let last = 0
  return () => {
    if (reader.bytesRead - last >= 16 * 1024 * 1024) {
      last = reader.bytesRead
      onProgress?.(0, 0, reader.bytesRead, totalBytes)
    }
  }
}

const fmtBytesRough = (n: number) =>
  n >= 1024 ** 3 ? `${(n / 1024 ** 3).toFixed(1)} GB` : n >= 1024 ** 2 ? `${Math.round(n / 1024 ** 2)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`

/** Quota failure that remembers which file was being imported, so the UI can
 *  offer "import by reference" against that exact file afterwards. */
export interface StorageQuotaError extends Error {
  file?: File
}

/* Storage headroom check shared by file-picker import, reference import and
 * path-based import. Requests persistent storage (can raise/reserve the
 * quota) and re-checks before throwing if the bytes still won't fit. When a
 * picked file is supplied, the thrown error carries it (`error.file`). */
const checkStorageHeadroom = async (needed: number, file?: File): Promise<void> => {
  let est = await storageInfo()
  if (est.quota != null && est.usage != null && needed > est.quota - est.usage) {
    /* The pack would exceed current headroom. Ask the browser for
       persistent storage first — granting it can raise the quota and
       reserve the space, which is the standard PWA remedy for large
       offline maps. Re-check the estimate after the request. */
    await requestPersistentStorage()
    est = await storageInfo()
  }
  if (est.quota != null && est.usage != null) {
    const headroom = est.quota - est.usage
    if (needed > headroom) {
      const error: StorageQuotaError = new Error(
        `Not enough browser storage for this map — needs ≈ ${fmtBytesRough(needed)}, ≈ ${fmtBytesRough(Math.max(0, headroom))} free ` +
        `(quota ${fmtBytesRough(est.quota)}, in use ${fmtBytesRough(est.usage)}). Free up space or choose a smaller pack.`,
      )
      if (file) error.file = file
      throw error
    }
  }
}

/** Infer the imagery kind from a pack's metadata name + filename so imports
 *  are reachable through the SATELLITE / TERRAIN actions on the map exactly
 *  like built-in demos are. Anything unrecognisable stays 'custom'. */
export const inferRasterKind = (name: string): RasterKind => {
  const m = name.toLowerCase()
  if (/satellite|viirs|true[\s-]?colou?r|gibs|imagery|landsat|sentinel/.test(m)) return 'satellite'
  if (/terrain|topograph|topo|opentopomap|srtm|opendem|hillshade|contour|relief|height/.test(m)) return 'terrain'
  return 'custom'
}

/** Shared metadata → record fields for both copy and reference imports. */
const archiveMeta = (meta: Record<string, string>, fallbackName: string) => {
  const minZoom = Number(meta.minzoom ?? 0)
  const maxZoom = Number(meta.maxzoom ?? 18)
  const bounds = meta.bounds?.split(',').map(Number) as [number, number, number, number] | undefined
  const center = meta.center?.split(',').map(Number) as [number, number, number] | undefined
  const name = meta.name || fallbackName
  return {
    name,
    kind: inferRasterKind(name),
    attribution: meta.attribution || 'Imported offline map',
    minZoom: Number.isFinite(minZoom) ? minZoom : 0,
    maxZoom: Number.isFinite(maxZoom) ? maxZoom : 18,
    bounds: bounds && bounds.length === 4 && bounds.every(Number.isFinite) ? bounds : undefined,
    center: center && center.length === 3 && center.every(Number.isFinite) ? center : undefined,
  }
}

const newLayerId = () => `raster-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`

interface OpenedTiles {
  info: TableInfo
  container: 'mbtiles' | 'gpkg'
  /** MBTiles `metadata` rows, or the GeoPackage-derived equivalent. */
  meta: Record<string, string>
}

/** GeoPackage bounds → WGS84 degrees (the two SRS values met in the wild). */
const gpkgBoundsToDegrees = (
  minX: number, minY: number, maxX: number, maxY: number, srsId: number,
): [number, number, number, number] | undefined => {
  if (![minX, minY, maxX, maxY].every(Number.isFinite)) return undefined
  if (srsId === 4326 || srsId === 0) return [minX, minY, maxX, maxY]
  if (srsId === 3857) {
    const lon = (m: number) => (m / 20037508.342789244) * 180
    const lat = (m: number) => (Math.atan(Math.exp(m / 6378137)) * 360) / Math.PI - 90
    return [lon(minX), lat(minY), lon(maxX), lat(maxY)]
  }
  return undefined
}

/** Open the tile table of an MBTiles or GeoPackage archive, with the errors the UI expects. */
const openTilesTable = async (reader: SqliteReader): Promise<OpenedTiles> => {
  /* GeoPackage: the tile layer's table name lives in gpkg_contents. */
  const contents = await reader.findTable('gpkg_contents')
  if (contents) {
    const cols = contents.columns
    const rows = await reader.readRows(contents)
    const idx = (name: string) => cols.indexOf(name)
    const iT = idx('table_name')
    const iD = idx('data_type')
    const iI = idx('identifier')
    const iDesc = idx('description')
    const iMinX = idx('min_x')
    const iMinY = idx('min_y')
    const iMaxX = idx('max_x')
    const iMaxY = idx('max_y')
    const iSrs = idx('srs_id')
    const row = rows.find((r) => String(r[iD] ?? '') === 'tiles') ?? rows[0]
    if (!row || iT < 0) throw new Error('The GeoPackage has no tile layers')
    const info = await reader.findTable(String(row[iT]))
    if (!info) throw new Error(`The GeoPackage tile table "${String(row[iT])}" is missing`)
    /* GPKG tile_row 0 is the top row — the XYZ scheme, no flip needed. */
    const meta: Record<string, string> = { scheme: 'xyz' }
    const name = String((iI >= 0 ? row[iI] : '') || (iDesc >= 0 ? row[iDesc] : '') || '')
    if (name) meta.name = name
    if (iMinX >= 0 && iSrs >= 0) {
      const bounds = gpkgBoundsToDegrees(Number(row[iMinX]), Number(row[iMinY]), Number(row[iMaxX]), Number(row[iMaxY]), Number(row[iSrs]))
      if (bounds) meta.bounds = bounds.join(',')
    }
    /* Zoom range from the (small) tile matrix table. */
    const matrix = await reader.findTable('gpkg_tile_matrix')
    if (matrix) {
      const zIdx = matrix.columns.indexOf('zoom_level')
      if (zIdx >= 0) {
        let minZ = Infinity
        let maxZ = -Infinity
        for (const r of await reader.readRows(matrix)) {
          const z = Number(r[zIdx])
          if (Number.isFinite(z)) {
            if (z < minZ) minZ = z
            if (z > maxZ) maxZ = z
          }
        }
        if (Number.isFinite(minZ)) meta.minzoom = String(minZ)
        if (Number.isFinite(maxZ)) meta.maxzoom = String(maxZ)
      }
    }
    return { info, container: 'gpkg', meta }
  }
  const info = await reader.findTilesTable()
  if (!info) throw new Error('The archive has no tiles table')
  return { info, container: 'mbtiles', meta: await reader.readMetadata() }
}

/**
 * Copy-import: stream the archive tile-by-tile into IndexedDB.
 *
 * The archive is read **in place** through random-access reads
 * (`Blob.slice()` for picked files, HTTP `Range` for URLs) — it is never
 * buffered whole, so the only ceilings are the device's storage quota and
 * time, not the tab's memory. Interrupted imports roll back cleanly.
 */
const importFromSource = async (source: ByteSource, opts: { fileName?: string; name?: string }, onProgress?: ImportProgress): Promise<RasterLayer> => {
  const reader = await SqliteReader.open(source)
  const opened = await openTilesTable(reader)
  const { info, container } = opened
  onProgress?.(0, 0, 0, source.size)
  const total = await reader.countRows(info, byteReporter(reader, source.size, onProgress))
  if (!total) throw new Error('The archive contains no tiles')
  onProgress?.(0, total, reader.bytesRead, source.size)
  const meta = opened.meta
  const scheme = String(meta.scheme ?? 'tms').toLowerCase()
  const id = newLayerId()
  const batchSize = 250
  let indexed = 0
  let storedBytes = 0
  let batch: { key: string; blob: Blob }[] = []
  const flush = async () => {
    if (!batch.length) return
    await tilePutMany(batch)
    indexed += batch.length
    batch = []
    onProgress?.(indexed, total, reader.bytesRead, source.size)
  }
  try {
    for await (const row of reader.locateTiles(info)) {
      const data = await reader.readBlob(row.loc)
      storedBytes += data.byteLength
      const y = scheme === 'xyz' ? row.y : 2 ** row.z - 1 - row.y
      /* readBlob returns a freshly allocated, exactly-sized buffer. */
      batch.push({ key: tileKey(id, row.z, row.x, y), blob: new Blob([data.buffer as ArrayBuffer]) })
      if (batch.length >= batchSize) await flush()
    }
    await flush()
  } catch (error) {
    await tileDeletePrefix(id).catch(() => {})
    throw error instanceof Error ? error : new Error('The archive could not be indexed')
  }
  if (!indexed) throw new Error('The archive contains no tiles')
  const fallbackName = opts.name ?? opts.fileName?.replace(/\.(mbtiles|gpkg|pmtiles)$/i, '') ?? 'Imported map'
  const fields = archiveMeta(meta, fallbackName)
  const record: StoredLayer = {
    id,
    ...fields,
    source: 'mbtiles',
    container,
    builtin: false,
    size: storedBytes,
    stored: storedBytes,
    createdAt: new Date().toISOString(),
    tileCount: indexed,
    fileName: opts.fileName,
  }
  await idbPut(record)
  window.dispatchEvent(new Event(RASTER_EVENT))
  const { data: _d, ...publicMeta } = record
  return publicMeta
}

/**
 * Import an MBTiles archive picked from disk.
 *
 * No fixed size cap: the file is streamed in place and only the tiles are
 * written to IndexedDB, so a 100 GB pack is limited by device storage —
 * not by RAM. When the browser's origin quota cannot hold a copy of the
 * archive, the quota error points the caller at
 * {@link importMbtilesByReference}.
 */
/** Peek at the leading bytes to tell PMTiles from SQLite containers. */
const looksLikePmtiles = async (file: File): Promise<boolean> => {
  if (file.size < 8) return false
  return isPmtilesBytes(new Uint8Array(await file.slice(0, 8).arrayBuffer()))
}

/**
 * **Import MBTiles** (§1 of the map-pack spec) — single storage write of the
 * original file. Validation is metadata + ONE real tile (a handful of page
 * reads, well under a second even for 1 GiB — no counting pre-pass, no
 * tile-by-tile copy), then the file's bytes reach IndexedDB exactly once as
 * a single blob. Storage cost ≈ the original file; every later read is an
 * indexed point query against those stored bytes. Quota failures keep the
 * existing dialog (free up space / import by reference instead).
 */
export const importMbtiles = async (file: File, onProgress?: ImportProgress): Promise<RasterLayer> => {
  /* PMTiles is a no-copy container by design — open it by reference even
     when the user came through the copy flow (no headroom check needed). */
  if (await looksLikePmtiles(file)) return importPmtilesByReference(file, onProgress)
  const reader = await SqliteReader.open(blobSource(file))
  const { info, container, meta } = await openTilesTable(reader)
  const first = await (async (): Promise<TileRow | null> => {
    for await (const row of reader.locateTiles(info)) return row
    return null
  })()
  if (!first) throw new Error('The archive contains no tiles')
  const sample = await reader.readBlob(first.loc)
  if (!isRasterBytes(sample)) {
    throw new Error('This pack holds vector or unreadable tiles — raster imagery only (PNG/JPEG/WebP/GIF)')
  }
  onProgress?.(1, 1, reader.bytesRead, file.size)
  await checkStorageHeadroom(file.size, file)
  const scheme = String(meta.scheme ?? 'tms').toLowerCase()
  const id = newLayerId()
  const fallbackName = file.name.replace(/\.(mbtiles|gpkg|pmtiles)$/i, '') || 'Imported map'
  const fields = archiveMeta(meta, fallbackName)
  const record: StoredLayer = {
    id,
    ...fields,
    source: 'file',
    container,
    builtin: false,
    size: file.size,
    stored: file.size, /* the stored copy IS the file */
    createdAt: new Date().toISOString(),
    fileName: file.name,
    pageSize: reader.pageSize,
    usable: reader.usable,
    scheme,
    data: file, /* ← THE single write */
    durable: true,
  }
  await idbPut(record)
  try { window.dispatchEvent(new Event(RASTER_EVENT)) } catch { /* non-DOM */ }
  const { data: _d, ...publicMeta } = record
  return publicMeta
}

/* ------------------- Device file picker ("Open MBTiles without copying") --- */

interface FilePickerWindow {
  showOpenFilePicker?: (opts: {
    multiple?: boolean
    types?: { description: string; accept: Record<string, string[]> }[]
  }) => Promise<FileSystemFileHandle[]>
}

export interface PickedDeviceFile {
  file: File
  /** Persistent handle (File System Access API) — lets the layer reconnect
   *  with a permission prompt instead of a full re-pick after a restart. */
  handle: FileSystemFileHandle | null
}

/**
 * Open a device file picker for an MBTiles archive.
 *
 * Prefers the File System Access API (`showOpenFilePicker`) so the handle can
 * be stored for later reconnects; falls back to a programmatic
 * `<input type="file">` everywhere else (and when the API is unavailable —
 * non-secure contexts, Firefox, Safari). Resolves `null` when the user
 * cancels.
 */
export const pickDeviceFile = (): Promise<PickedDeviceFile | null> => {
  const w = window as unknown as FilePickerWindow
  if (typeof w.showOpenFilePicker === 'function') {
    return w
      .showOpenFilePicker({
        multiple: false,
        types: [
          {
            description: 'Map archives',
            accept: {
              'application/x-sqlite3': ['.mbtiles', '.gpkg', '.sqlite', '.db'],
              'application/octet-stream': ['.pmtiles'],
            },
          },
        ],
      })
      .then(async ([handle]) => ({ file: await handle.getFile(), handle }))
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') return null
        /* Anything else (SecurityError, no user activation, …) — fall back. */
        return inputPickDeviceFile()
      })
  }
  return inputPickDeviceFile()
}

/** `<input type="file">` fallback — resolves null on cancel. */
const inputPickDeviceFile = (): Promise<PickedDeviceFile | null> =>
  new Promise((resolve) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.mbtiles,.pmtiles,.gpkg,.sqlite,.db,application/x-sqlite3'
    input.style.position = 'fixed'
    input.style.left = '-9999px'
    let settled = false
    const done = (value: PickedDeviceFile | null) => {
      if (settled) return
      settled = true
      window.removeEventListener('focus', onFocus)
      input.remove()
      resolve(value)
    }
    const onFocus = () => {
      /* Dialog closed without a selection (engines without the `cancel`
         event): treat a focus return with no file as a cancel. */
      window.setTimeout(() => {
        if (!settled && !input.files?.length) done(null)
      }, 600)
    }
    input.addEventListener('change', () => {
      const file = input.files?.[0]
      done(file ? { file, handle: null } : null)
    })
    input.addEventListener('cancel', () => done(null))
    window.addEventListener('focus', onFocus)
    input.click()
  })

/**
 * "Open MBTiles without copying" — pick a map archive from local storage and
 * open it **by reference**: the archive stays on disk (MBTiles/GeoPackage
 * keep only a tile-offset index in browser storage; PMTiles keeps nothing),
 * and tiles stream from the file on demand. This is the device-file path
 * that makes packs of 200 GB and larger importable. Returns `null` when the
 * picker is cancelled.
 */
export const pickDeviceLayer = async (onProgress?: ImportProgress): Promise<RasterLayer | null> => {
  const picked = await pickDeviceFile()
  if (!picked) return null
  return importMbtilesByReference(picked.file, onProgress, picked.handle)
}

/**
 * **Open without copying** (§2 of the map-pack spec) — validation is a
 * handful of page reads (header + metadata + ONE real tile, well under a
 * second even for 1 GiB) and then a SINGLE small write: the layer's
 * metadata row. The archive itself stays on disk untouched — no table walk,
 * no index pass, no tile records. Tile reads are indexed point queries
 * against the original file for the rest of the session; **Save map**
 * promotes the layer to durable later without re-copying tile by tile.
 */
export const importMbtilesByReference = async (
  file: File,
  onProgress?: ImportProgress,
  handle?: FileSystemFileHandle | null,
): Promise<RasterLayer> => {
  /* PMTiles needs no index at all — its directory IS the index. */
  if (await looksLikePmtiles(file)) return importPmtilesByReference(file, onProgress, handle)
  /* Validation only (cheap, no storage consumed on failure): the header +
     metadata tables plus ONE decoded tile prove SQLite, tiles, and raster
     imagery (PNG/JPEG/WebP/GIF — vector packs are rejected here). */
  const reader = await SqliteReader.open(blobSource(file))
  const { info, container, meta } = await openTilesTable(reader)
  const first = await (async (): Promise<TileRow | null> => {
    for await (const row of reader.locateTiles(info)) return row
    return null
  })()
  if (!first) throw new Error('The archive contains no tiles')
  const sample = await reader.readBlob(first.loc)
  if (!isRasterBytes(sample)) {
    throw new Error('This pack holds vector or unreadable tiles — raster imagery only (PNG/JPEG/WebP/GIF)')
  }
  onProgress?.(1, 1, reader.bytesRead, file.size)
  const scheme = String(meta.scheme ?? 'tms').toLowerCase()
  const id = newLayerId()
  const fallbackName = file.name.replace(/\.(mbtiles|gpkg|pmtiles)$/i, '') || 'Imported map'
  const fields = archiveMeta(meta, fallbackName)
  const record: StoredLayer = {
    id,
    ...fields,
    source: 'file',
    container,
    builtin: false,
    size: file.size,
    stored: 0, /* nothing but this row reaches IndexedDB */
    createdAt: new Date().toISOString(),
    fileName: file.name,
    pageSize: reader.pageSize,
    usable: reader.usable,
    scheme,
  }
  sessionFiles.set(id, file)
  if (handle) await fileHandlePut(id, handle)
  await idbPut(record) /* THE single write — metadata only */
  try { window.dispatchEvent(new Event(RASTER_EVENT)) } catch { /* non-DOM */ }
  const { data: _d, ...publicMeta } = record
  return publicMeta
}

/** Magic-number sniff: does this blob start with a raster image? */
const isRasterBytes = (b: Uint8Array): boolean => {
  if (b.length >= 4 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return true /* PNG */
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return true /* JPEG */
  if (b.length >= 12 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46
    && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return true /* WebP */
  if (b.length >= 4 && b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x38) return true /* GIF */
  if (b.length >= 8 && b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70) return true /* ISOBMFF (HEIC/AVIF) */
  return false
}

/**
 * **Save map** — promote a no-copy layer (direct-open session file) to
 * durable by storing the file's bytes in IndexedDB once (quota-checked).
 * No re-validation, no tile copy: the same bytes become readable after a
 * reload with no handle present.
 */
export const saveMapDurable = async (layerId: string): Promise<RasterLayer> => {
  const record = await idbGet(layerId)
  if (!record || record.source !== 'file') throw new Error('Layer not found')
  if (record.durable) return publicMetaOf(record)
  const file = await resolveLayerFile(record)
  if (!file) throw new Error('Reconnect the file once before saving it')
  await checkStorageHeadroom(file.size)
  const promoted: StoredLayer = { ...record, data: file, stored: file.size, durable: true }
  delete promoted.needsFile
  await idbPut(promoted)
  sessionFiles.set(layerId, file)
  openedFiles.delete(layerId) /* rebuild the reader from the stored copy */
  try { window.dispatchEvent(new Event(RASTER_EVENT)) } catch { /* non-DOM */ }
  return publicMetaOf(promoted)
}
const publicMetaOf = (record: StoredLayer): RasterLayer => {
  const { data: _d, ...meta } = record
  return meta
}

/**
 * Open a PMTiles archive **by reference** — the container is read in place
 * and nothing beyond the layer record reaches IndexedDB: no tile data, no
 * offset index (the archive's Hilbert directory answers every lookup). A
 * 200 GB+ archive works the same way as a 2 MB one; the file must stay
 * reachable for tiles to load.
 */
export const importPmtilesByReference = async (
  file: File,
  onProgress?: ImportProgress,
  handle?: FileSystemFileHandle | null,
): Promise<RasterLayer> => {
  onProgress?.(0, 0, 0, file.size)
  const archive = await openPmtiles(blobSource(file))
  const { header } = archive
  if (header.tileType === 1 || header.tileType === 6) {
    throw new Error('This PMTiles archive holds vector tiles — raster imagery packs only (vector data belongs in the vector overlay import)')
  }
  const meta = await archive.getMetadata()
  onProgress?.(1, 1, file.size, file.size)
  const id = newLayerId()
  const metaStrings: Record<string, string> = {
    scheme: 'xyz',
    minzoom: String(header.minZoom),
    maxzoom: String(header.maxZoom),
  }
  const name = typeof meta.name === 'string' ? meta.name : ''
  const attribution = typeof meta.attribution === 'string' ? meta.attribution : ''
  if (name) metaStrings.name = name
  if (attribution) metaStrings.attribution = attribution
  if (header.bounds.every(Number.isFinite)) metaStrings.bounds = header.bounds.join(',')
  if (header.center.every(Number.isFinite)) metaStrings.center = header.center.join(',')
  const fallbackName = file.name.replace(/\.pmtiles$/i, '') || 'Imported map'
  const fields = archiveMeta(metaStrings, fallbackName)
  const record: StoredLayer = {
    id,
    ...fields,
    source: 'file',
    container: 'pmtiles',
    builtin: false,
    size: file.size,
    stored: 0,
    createdAt: new Date().toISOString(),
    tileCount: header.numAddressedTiles || undefined,
    fileName: file.name,
  }
  await idbPut(record)
  if (handle) await fileHandlePut(id, handle)
  sessionFiles.set(id, file)
  window.dispatchEvent(new Event(RASTER_EVENT))
  const { data: _d, ...publicMeta } = record
  return publicMeta
}

/**
 * Add an offline map layer from its FILE PATH — a URL to an .mbtiles file.
 *
 * The archive is read through HTTP byte-range requests and indexed
 * tile-by-tile, exactly like a picked file — it is never downloaded whole
 * (servers without Range support fall back to a full fetch only for small
 * files; bigger ones fail with a clear message instead of an out-of-memory
 * crash). The path may point at a file served from the project
 * (e.g. /offline-demo/…) or hosted on the device.
 */
export const importMbtilesFromUrl = async (url: string, name?: string, onProgress?: ImportProgress): Promise<RasterLayer> => {
  const trimmed = url.trim()
  if (!trimmed) throw new Error('Enter the file path to the .mbtiles file')
  /* Resolve relative paths against the app origin. */
  const abs = /^https?:\/\//i.test(trimmed) ? trimmed : trimmed.replace(/^\/+/, '/')
  const source = await openUrlSource(abs)
  await checkStorageHeadroom(source.size)
  const layerName = name?.trim() || abs.split('/').pop()?.replace(/\.mbtiles$/i, '') || 'Imported map'
  return importFromSource(source, { name: layerName, fileName: `${layerName}.mbtiles` }, onProgress)
}

/* Open PMTiles archives keep their decoded root directory; keyed by layer id
   and re-opened whenever the backing File changes (reconnect). */
const pmtilesOpen = new Map<string, { file: File; archive: PmtilesArchive }>()
const pmtilesArchiveFor = async (id: string, file: File): Promise<PmtilesArchive> => {
  const cached = pmtilesOpen.get(id)
  if (cached && cached.file === file) return cached.archive
  const archive = await openPmtiles(blobSource(file))
  if (pmtilesOpen.size > 8) pmtilesOpen.clear()
  pmtilesOpen.set(id, { file, archive })
  return archive
}

/* --------- open SQLite archives for point queries (locateTile) ---------- */
interface OpenedArchive {
  file: Blob
  reader: SqliteReader
  info: TableInfo
  scheme: string
}
/** Per-layer reader cache: schema + index metadata + an 8 MB page LRU are
 *  built once, then every tile is O(depth) page reads. */
const openedFiles = new Map<string, Promise<OpenedArchive | null>>()
/* The PROMISE is cached, not the result: the first paint asks for dozens of
   tiles at once, and every one of them used to build its own reader (schema
   walk + metadata) before the first finished. Now they all await one. */
const cacheOpened = (
  id: string,
  load: () => Promise<OpenedArchive | null>,
): Promise<OpenedArchive | null> => {
  const hit = openedFiles.get(id)
  if (hit) return hit
  const pending = load().then((built) => {
    /* A failed open (file not reachable yet) must not stick — retry later. */
    if (!built && openedFiles.get(id) === pending) openedFiles.delete(id)
    return built
  }, () => {
    if (openedFiles.get(id) === pending) openedFiles.delete(id)
    return null
  })
  if (openedFiles.size >= 6) {
    const oldest = openedFiles.keys().next().value
    if (oldest !== undefined) openedFiles.delete(oldest)
  }
  openedFiles.set(id, pending)
  return pending
}
const buildOpened = async (blob: Blob, meta: { scheme?: string }): Promise<OpenedArchive | null> => {
  try {
    const reader = await SqliteReader.open(blobSource(blob))
    const opened = await openTilesTable(reader)
    return {
      file: blob,
      reader,
      info: opened.info,
      scheme: String(opened.meta.scheme ?? meta.scheme ?? 'tms').toLowerCase(),
    }
  } catch {
    return null
  }
}
/** Durable pack: bytes live in IndexedDB (single-write import / Save map). */
const durableArchiveFor = (layer: RasterLayer): Promise<OpenedArchive | null> =>
  cacheOpened(layer.id, async () => {
    const record = await idbGet(layer.id)
    if (!record?.data) return null
    return buildOpened(record.data, record)
  })
/** No-copy layer: the original file on disk (session handle). */
const sessionArchiveFor = (layer: RasterLayer): Promise<OpenedArchive | null> =>
  cacheOpened(layer.id, async () => {
    const file = await resolveLayerFile(layer)
    if (!file) return null
    return buildOpened(file, layer)
  })

/* ----------------- map packs on the DEVICE DISK (local server) ----------------- */
const SERVER_PREFIX = 'disk-'
const isServerId = (id: string) => id.startsWith(SERVER_PREFIX)
const serverFileUrl = (id: string) => `/api/maps/${encodeURIComponent(id)}/file`
let serverListCache: { at: number; layers: RasterLayer[] } | null = null

/** Disk + map-store figures from the local server; null when there is none. */
export const deviceDiskInfo = async (): Promise<{ total: number; free: number; mapBytes: number; mapCount: number } | null> => {
  try {
    const res = await fetch('/api/storage', { headers: { accept: 'application/json', ...sessionHeaders() } })
    if (!res.ok) return null
    const body = (await res.json()) as { ok?: boolean; disk?: { total: number; free: number } | null; maps?: { bytes: number; count: number } }
    if (!body.ok || !body.disk) return null
    return { total: body.disk.total, free: body.disk.free, mapBytes: body.maps?.bytes ?? 0, mapCount: body.maps?.count ?? 0 }
  } catch {
    return null
  }
}

const listServerLayers = async (): Promise<RasterLayer[]> => {
  if (serverListCache && Date.now() - serverListCache.at < 1500) return serverListCache.layers
  try {
    const res = await fetch('/api/maps', { headers: { accept: 'application/json', ...sessionHeaders() } })
    if (!res.ok) return []
    const body = (await res.json()) as { ok?: boolean; maps?: Record<string, unknown>[] }
    const layers = (body.maps ?? [])
      .filter((m) => typeof m.id === 'string' && isServerId(m.id as string))
      .map((m) => ({ ...(m as unknown as RasterLayer), source: 'server' as const, builtin: false, stored: 0, size: Number(m.size ?? 0) }))
    serverListCache = { at: Date.now(), layers }
    return layers
  } catch {
    return []
  }
}

const serverArchiveFor = (layer: RasterLayer): Promise<OpenedArchive | null> =>
  cacheOpened(layer.id, async () => {
    try {
      const reader = await SqliteReader.open(await openUrlSource(serverFileUrl(layer.id), sessionHeaders()))
      const opened = await openTilesTable(reader)
      return {
        file: new Blob(),
        reader,
        info: opened.info,
        scheme: String(opened.meta.scheme ?? (layer as { scheme?: string }).scheme ?? 'tms').toLowerCase(),
      }
    } catch {
      return null
    }
  })

const pmtilesUrlOpen = new Map<string, Promise<PmtilesArchive>>()
const pmtilesForUrl = (id: string): Promise<PmtilesArchive> => {
  let p = pmtilesUrlOpen.get(id)
  if (!p) {
    p = openUrlSource(serverFileUrl(id), sessionHeaders()).then((src) => openPmtiles(src))
    p.catch(() => pmtilesUrlOpen.delete(id))
    pmtilesUrlOpen.set(id, p)
  }
  return p
}

/**
 * Save a map pack on the DEVICE DISK through the local GeoCorp server.
 *
 * No browser quota applies — only the disk's free space — and the pack is
 * immediately available on every device connected to this server. The file
 * is validated locally first (raster tiles, readable index) so nothing
 * useless is uploaded; the upload streams (multi-GB safe) and the server
 * writes it atomically. Progress reports bytes sent.
 */
export const importToDeviceDisk = async (file: File, onProgress?: ImportProgress): Promise<RasterLayer> => {
  const disk = await deviceDiskInfo()
  if (!disk) throw new Error('Saving to the device disk needs the GeoCorp server (npm run dev / preview) — it is not reachable from this page.')
  if (file.size > disk.free - 256 * 1024 * 1024) {
    throw new Error(`Not enough free disk space: the file needs ${formatGb(file.size)}, ${formatGb(Math.max(0, disk.free))} is free.`)
  }
  /* Validate + collect metadata locally — exactly what the no-copy import checks. */
  let fields: ReturnType<typeof archiveMeta>
  let container: RasterLayer['container'] = 'mbtiles'
  let scheme = 'tms'
  let tileCount: number | undefined
  const fallbackName = file.name.replace(/\.(mbtiles|gpkg|pmtiles)$/i, '') || 'Imported map'
  if (await looksLikePmtiles(file)) {
    const archive = await openPmtiles(blobSource(file))
    const { header } = archive
    if (header.tileType === 1 || header.tileType === 6) throw new Error('This PMTiles archive holds vector tiles — raster imagery packs only')
    const meta = await archive.getMetadata()
    const strings: Record<string, string> = { scheme: 'xyz', minzoom: String(header.minZoom), maxzoom: String(header.maxZoom) }
    if (typeof meta.name === 'string') strings.name = meta.name
    if (typeof meta.attribution === 'string') strings.attribution = meta.attribution
    if (header.bounds.every(Number.isFinite)) strings.bounds = header.bounds.join(',')
    if (header.center.every(Number.isFinite)) strings.center = header.center.join(',')
    fields = archiveMeta(strings, fallbackName)
    container = 'pmtiles'
    scheme = 'xyz'
    tileCount = header.numAddressedTiles || undefined
  } else {
    const reader = await SqliteReader.open(blobSource(file))
    const opened = await openTilesTable(reader)
    let first: TileRow | null = null
    for await (const row of reader.locateTiles(opened.info)) { first = row; break }
    if (!first) throw new Error('The archive contains no tiles')
    if (!isRasterBytes(await reader.readBlob(first.loc))) throw new Error('This pack holds vector or unreadable tiles — raster imagery only (PNG/JPEG/WebP/GIF)')
    fields = archiveMeta(opened.meta, fallbackName)
    container = opened.container
    scheme = String(opened.meta.scheme ?? 'tms').toLowerCase()
  }
  const id = `${SERVER_PREFIX}${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
  await uploadWithProgress(serverFileUrl(id), file, (sent) => onProgress?.(sent, file.size, sent, file.size))
  const meta = { ...fields, container, scheme, tileCount, fileName: file.name, createdAt: new Date().toISOString() }
  const res = await fetch(`/api/maps/${id}`, { method: 'PUT', headers: { 'content-type': 'application/json', ...sessionHeaders() }, body: JSON.stringify(meta) })
  const body = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string }
  if (!res.ok || !body.ok) {
    await fetch(`/api/maps/${id}`, { method: 'DELETE', headers: sessionHeaders() }).catch(() => {})
    throw new Error(body.error ?? `The server could not save the map (HTTP ${res.status})`)
  }
  serverListCache = null
  try { window.dispatchEvent(new Event(RASTER_EVENT)) } catch { /* non-DOM */ }
  return { ...(meta as unknown as RasterLayer), id, source: 'server', builtin: false, size: file.size, stored: 0 }
}

/**
 * Move a pack that lives only in this browser (stored copy, or opened from a
 * file) onto the GeoCorp server's disk: it then appears on every device on
 * the network and never needs its file again after a reload. The browser
 * copy is removed once the server has it.
 */
export const shareLayerOnServer = async (layerId: string, onProgress?: ImportProgress): Promise<RasterLayer> => {
  const record = await idbGet(layerId)
  if (!record || record.source !== 'file') throw new Error('Layer not found')
  let file: File | null = null
  if (record.durable && record.data instanceof Blob) {
    file = record.data instanceof File ? record.data : new File([record.data], record.fileName ?? `${record.name}.mbtiles`)
  } else {
    file = await resolveLayerFile(record)
  }
  if (!file) throw new Error('Reconnect the file once before saving it')
  const shared = await importToDeviceDisk(file, onProgress)
  await removeLayer(layerId).catch(() => { /* the shared copy exists either way */ })
  return shared
}

/** PUT a File with upload progress (XHR — fetch has no upload progress). */
const uploadWithProgress = (url: string, file: File, onSent: (bytes: number) => void): Promise<void> =>
  new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('PUT', url)
    xhr.setRequestHeader('content-type', 'application/octet-stream')
    const session = sessionHeaders()['x-geocorp-session']
    if (session) xhr.setRequestHeader('x-geocorp-session', session)
    xhr.upload.onprogress = (e) => onSent(e.loaded)
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) { onSent(file.size); resolve(); return }
      let message = `Upload failed (HTTP ${xhr.status})`
      try { message = (JSON.parse(xhr.responseText) as { error?: string }).error ?? message } catch { /* not JSON */ }
      reject(new Error(message))
    }
    xhr.onerror = () => reject(new Error('The connection to the GeoCorp server was lost during the upload — nothing was saved. Try again.'))
    xhr.onabort = () => reject(new Error('Upload cancelled — nothing was saved.'))
    xhr.send(file)
  })

const formatGb = (bytes: number) =>
  bytes >= 1024 ** 3 ? `${(bytes / 1024 ** 3).toFixed(1)} GB` : `${Math.round(bytes / 1024 ** 2)} MB`

/** One tile as raw bytes (XYZ y orientation; IndexedDB first, legacy SQLite fallback). */
export const getTileBytes = async (layer: RasterLayer, z: number, x: number, y: number): Promise<Uint8Array | null> => {
  try {
    /* Streaming layer: fetch the tile from the URL template on demand and
       return it. The bytes are never written to IndexedDB — this is the
       zero-storage path for online tile layers. */
    if (layer.source === 'streaming' && layer.template) {
      const url = layer.template
        .replace('{z}', String(z))
        .replace('{x}', String(x))
        .replace('{y}', String(y))
      const res = await fetch(url, { credentials: 'omit' })
      if (!res.ok) return null
      const ab = await res.arrayBuffer()
      return new Uint8Array(ab)
    }
    if (layer.source === 'server') {
      if (layer.container === 'pmtiles') return await (await pmtilesForUrl(layer.id)).getTile(z, x, y)
      const opened = await serverArchiveFor(layer)
      if (!opened) return null
      const tmsY = opened.scheme === 'xyz' ? y : 2 ** z - 1 - y
      const row = await opened.reader.locateTile(opened.info, z, x, tmsY)
      return row ? await opened.reader.readBlob(row.loc) : null
    }
    if (layer.source === 'bundled') {
      const db = await layerDb(layer)
      const stmt = db.prepare('SELECT tile_data FROM tiles WHERE zoom_level = ? AND tile_column = ? AND tile_row = ?')
      try {
        const tmsY = 2 ** z - 1 - y
        stmt.bind([z, x, tmsY])
        if (stmt.step()) return (stmt.getAsObject().tile_data as unknown as Uint8Array).slice()
        return null
      } finally {
        stmt.free()
      }
    }
    /* Referenced layer: look the tile up and read its bytes straight from
       the archive — no tile-by-tile copy anywhere. */
    if (layer.source === 'file') {
      /* PMTiles: the archive's own directory answers the lookup — no index. */
      if (layer.container === 'pmtiles') {
        const file = await resolveLayerFile(layer)
        if (!file) return null
        return await (await pmtilesArchiveFor(layer.id, file)).getTile(z, x, y)
      }
      /* Legacy offset-indexed pack (imported before single-write): the
         tile's location is in the index — fastest path, keep it. */
      /* Only legacy referenced packs carry an offset index in the browser
         (stored > 0, not durable). Skipping the probe for every other layer
         saves one IndexedDB transaction PER TILE on the hot path. */
      const hasOffsetIndex = !layer.durable && (layer.stored ?? 0) > 0
      const loc = hasOffsetIndex ? await offsetGet(layer.id, z, x, y) : null
      if (loc) {
        const file = await resolveLayerFile(layer)
        if (!file) return null
        const pageSize = layer.pageSize && layer.pageSize > 0 ? layer.pageSize : 4096
        const usable = layer.usable && layer.usable > 0 ? layer.usable : pageSize
        const blobLoc: BlobLocation = { page: loc.p, offset: loc.o, local: loc.l, overflow: loc.ov, rest: loc.r }
        return await readLocatedBlob(blobSource(file), blobLoc, pageSize, usable)
      }
      /* No index (direct-open / single-write import / Save map): ONE
         indexed point query — O(btree depth) page reads, never a scan. */
      const opened = layer.durable ? await durableArchiveFor(layer) : await sessionArchiveFor(layer)
      if (!opened) return null
      const tmsY = opened.scheme === 'xyz' ? y : 2 ** z - 1 - y
      const row = await opened.reader.locateTile(opened.info, z, x, tmsY)
      return row ? await opened.reader.readBlob(row.loc) : null
    }
    const blob = await tileGet(layer.id, z, x, y)
    if (blob) return new Uint8Array(await blob.arrayBuffer())
    /* Legacy pack (whole archive imported before tile-indexing existed) */
    const record = await idbGet(layer.id)
    if (record?.data) {
      const db = await openMbtiles(layer.id, async () => new Uint8Array(await record.data!.arrayBuffer()))
      const scheme = String((record as unknown as { scheme?: string }).scheme ?? 'tms').toLowerCase()
      const row = scheme === 'xyz' ? y : 2 ** z - 1 - y
      const stmt = db.prepare('SELECT tile_data FROM tiles WHERE zoom_level = ? AND tile_column = ? AND tile_row = ?')
      try {
        stmt.bind([z, x, row])
        if (stmt.step()) return (stmt.getAsObject().tile_data as unknown as Uint8Array).slice()
        return null
      } finally {
        stmt.free()
      }
    }
    return null
  } catch {
    return null
  }
}

/* ------------------- Region download → IndexedDB ----------------------- */
export interface RegionDownload {
  sourceId: string
  name: string
  kind: RasterKind
  attribution: string
  bounds: [number, number, number, number] // lon0,lat0,lon1,lat1
  zMin: number
  zMax: number
}

const yFor = (lat: number, n: number) => {
  const r = (lat * Math.PI) / 180
  return Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n)
}

/** Exact tile list for a region/zoom range (used by the downloader and counts). */
export const regionTileList = (d: Pick<RegionDownload, 'bounds' | 'zMin' | 'zMax'>) => {
  const [lon0, lat0, lon1, lat1] = d.bounds
  const tiles: { z: number; x: number; y: number }[] = []
  for (let z = d.zMin; z <= d.zMax; z++) {
    const n = 2 ** z
    const clampIdx = (v: number) => Math.min(n - 1, Math.max(0, v))
    const x0 = clampIdx(Math.floor(((lon0 + 180) / 360) * n))
    const x1 = clampIdx(Math.floor(((lon1 + 180) / 360) * n))
    const y0 = clampIdx(yFor(lat1, n))
    const y1 = clampIdx(yFor(lat0, n))
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) tiles.push({ z, x, y })
  }
  return tiles
}

/** Tile count for a region/zoom — closed-form per zoom level (cheap estimate). */
export const countRegionTiles = (d: Pick<RegionDownload, 'bounds' | 'zMin' | 'zMax'>): number => {
  const [lon0, lat0, lon1, lat1] = d.bounds
  let total = 0
  for (let z = d.zMin; z <= d.zMax; z++) {
    const n = 2 ** z
    const clampIdx = (v: number) => Math.min(n - 1, Math.max(0, v))
    const x0 = clampIdx(Math.floor(((lon0 + 180) / 360) * n))
    const x1 = clampIdx(Math.floor(((lon1 + 180) / 360) * n))
    const yTop = clampIdx(yFor(lat1, n))
    const yBot = clampIdx(yFor(lat0, n))
    if (x1 >= x0 && yBot >= yTop) total += (x1 - x0 + 1) * (yBot - yTop + 1)
  }
  return total
}

/** Rough byte estimate for a download, from the source's measured average tile size. */
export const estimateRegionBytes = (sourceId: string, tileCount: number): number => {
  const source = DOWNLOAD_SOURCES.find((s) => s.id === sourceId)
  return tileCount * (source?.avgTileBytes ?? 12_000)
}

export const downloadRegion = async (
  d: RegionDownload,
  onProgress: (done: number, total: number) => void,
  signal?: AbortSignal,
): Promise<RasterLayer> => {
  const source = DOWNLOAD_SOURCES.find((s) => s.id === d.sourceId)
  if (!source) throw new Error('Unknown tile source')
  const est = await storageInfo()
  const tiles = regionTileList(d)
  const estimateBytes = tiles.length * source.avgTileBytes
  if (est.quota != null && est.usage != null && estimateBytes > est.quota - est.usage) {
    /* The download would exceed current headroom — request persistent
       storage (can raise/reserve the quota) and re-check before giving up. */
    await requestPersistentStorage()
    const est2 = await storageInfo()
    if (est2.quota != null && est2.usage != null && estimateBytes > est2.quota - est2.usage) {
      throw new Error(`Not enough browser storage for this download (needs ≈ ${Math.ceil(estimateBytes / 1024 / 1024)} MB, ≈ ${Math.max(0, Math.floor((est2.quota - est2.usage) / 1024 / 1024))} MB free). Narrow the area or lower the zoom.`)
    }
  }
  const [lon0, lat0, lon1, lat1] = d.bounds
  const id = `raster-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
  /* The pack is persisted FIRST in its partial state, so an interruption at any
     point leaves a resumable record behind instead of nothing. */
  const record: StoredLayer = {
    id, name: d.name, kind: d.kind, source: 'mbtiles', builtin: false,
    attribution: d.attribution,
    minZoom: d.zMin, maxZoom: d.zMax,
    bounds: [lon0, lat0, lon1, lat1],
    center: [(lon0 + lon1) / 2, (lat0 + lat1) / 2, Math.min(d.zMax, 9)],
    size: 0, createdAt: new Date().toISOString(),
    tileCount: 0,
    partial: true,
    download: { sourceId: d.sourceId, bounds: [lon0, lat0, lon1, lat1], zMin: d.zMin, zMax: d.zMax },
  }
  await idbPut(record)
  return runDownload(record, tiles, source, onProgress, signal, /*resume*/ false)
}

/** Resume an interrupted download — tiles already stored are skipped. */
export const resumeDownload = async (
  layerId: string,
  onProgress: (done: number, total: number) => void,
  signal?: AbortSignal,
): Promise<RasterLayer> => {
  const record = await idbGet(layerId)
  if (!record?.download) throw new Error('This pack has no download to resume')
  const spec = record.download
  const source = DOWNLOAD_SOURCES.find((s) => s.id === spec.sourceId)
  if (!source) throw new Error('Unknown tile source')
  const tiles = regionTileList({ bounds: spec.bounds, zMin: spec.zMin, zMax: spec.zMax })
  return runDownload(record, tiles, source, onProgress, signal, /*resume*/ true)
}

const runDownload = async (
  record: StoredLayer,
  tiles: { z: number; x: number; y: number }[],
  source: TileSource,
  onProgress: (done: number, total: number) => void,
  signal: AbortSignal | undefined,
  resume: boolean,
): Promise<RasterLayer> => {
  const existing = resume ? await tileKeysFor(record.id) : new Set<string>()
  const already = existing.size
  let done = already
  let bytesThisRun = 0
  const sizeBase = record.size ?? 0
  const buffer: { key: string; blob: Blob }[] = []
  const flush = async () => {
    if (!buffer.length) return
    await tilePutMany(buffer.splice(0, buffer.length))
  }
  const persistProgress = async () => {
    await idbPut({ ...record, tileCount: done, size: sizeBase + bytesThisRun, partial: true })
    window.dispatchEvent(new Event(RASTER_EVENT))
  }
  onProgress(done, tiles.length)
  try {
    for (const { z, x, y } of tiles) {
      if (signal?.aborted) {
        await flush()
        await persistProgress()
        throw new Error(`Download cancelled — ${done} of ${tiles.length} tiles kept on this device. Resume it from the Offline maps screen.`)
      }
      if (existing.has(tileKey(record.id, z, x, y))) continue
      const url = source.template.replace('{z}', String(z)).replace('{x}', String(x)).replace('{y}', String(y))
      const res = await fetch(url, { signal })
      if (!res.ok) {
        await flush()
        await persistProgress()
        throw new Error(`Tile ${z}/${x}/${y} failed (${res.status}). The ${done} tiles downloaded so far stay on this device — resume the pack from the Offline maps screen.`)
      }
      const blob = await res.blob()
      bytesThisRun += blob.size
      buffer.push({ key: tileKey(record.id, z, x, y), blob })
      done += 1
      if (buffer.length >= 25) await flush()
      if (done % 25 === 0) await persistProgress()
      onProgress(done, tiles.length)
    }
    await flush()
  } catch (error) {
    if (signal?.aborted && error instanceof DOMException) {
      await flush().catch(() => {})
      await persistProgress().catch(() => {})
      throw new Error(`Download cancelled — ${done} of ${tiles.length} tiles kept on this device. Resume it from the Offline maps screen.`)
    }
    throw error
  }
  const finalRecord: StoredLayer = {
    ...record,
    tileCount: done,
    size: sizeBase + bytesThisRun,
    partial: undefined,
    download: undefined,
  }
  await idbPut(finalRecord)
  window.dispatchEvent(new Event(RASTER_EVENT))
  const { data: _d, ...publicMeta } = finalRecord
  return publicMeta
}

/** Set which action displays a layer (SATELLITE / TERRAIN / …). Persisted both
 *  in the pack record (imported) and in a local override map (bundled). */
export const setLayerKind = async (id: string, kind: RasterKind) => {
  if (isBundledId(id)) {
    writeKindOverride(id, kind)
    try { window.dispatchEvent(new Event(RASTER_EVENT)) } catch { /* non-DOM */ }
    return
  }
  try {
    const db = await openDb()
    if (db) {
      const store = db.transaction(IDB_STORE, 'readwrite').objectStore(IDB_STORE)
      const record = await new Promise<StoredLayer | null>((resolve) => {
        const req = store.get(id)
        req.onsuccess = () => resolve((req.result as StoredLayer | undefined) ?? null)
        req.onerror = () => resolve(null)
      })
      if (record) {
        record.kind = kind
        store.put(record)
      }
    }
  } catch { /* fall back to the override map alone */ }
  writeKindOverride(id, kind)
  try { window.dispatchEvent(new Event(RASTER_EVENT)) } catch { /* non-DOM */ }
}
