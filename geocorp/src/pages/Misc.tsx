import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Badge, Button, Card, ConfirmDialog, Field, IconButton, Modal, PageHeader, Tabs, ToggleRow, useToast } from '../components/ui/primitives'
import { Icon } from '../components/ui/Icon'
import { useStore } from '../lib/store'
import { relative } from '../lib/format'
import { useGuardedAction } from '../components/ui/PermissionGate'
import { ApprovalButtons } from '../components/ApprovalButtons'
import { useT } from '../lib/i18n'
import { feature } from 'topojson-client'
import world from 'world-atlas/countries-110m.json'
import type { FeatureCollection, Geometry } from 'geojson'
import {
  BASEMAP_EVENT, getActiveBasemapId, loadBasemaps, removeBasemap,
  saveBasemap, setActiveBasemapId, type StoredBasemap,
} from '../lib/basemap'
import {
  DOWNLOAD_SOURCES, RASTER_EVENT, countRegionTiles, downloadRegion, estimateRegionBytes,
  getActiveRasterId, hiddenBundledCount, listLayers, importMbtiles, importMbtilesByReference, pickDeviceLayer, reconnectLayerFile, removeLayer, restoreBundledLayers, resumeDownload, saveMapDurable,
  storageInfo, importToDeviceDisk, deviceDiskInfo, requestPersistentStorage, shareLayerOnServer,
  type RasterLayer,
} from '../lib/rasterLayers'
import {
  VECTOR_LAYERS_EVENT, importVectorOverlayFile, listVectorLayers, removeVectorLayer,
  type VectorOverlayLayer,
} from '../lib/vectorLayers'
import { LayerPanel } from '../components/map/LayerPanel'
import { KindSeg } from '../components/map/KindSeg'
import { activateRaster, deactivateRaster, isRasterEnabled } from '../components/map/displaySide'
import { useLayerStack } from '../components/map/useLayerStack'
import { downloadBlob } from '../lib/dataExchange'
import {
  BACKUP_EVENT, BACKUP_RETENTION, backupFileBlob, backupsOnServer, createBackup, deleteBackup, getBackupSettings, importBackupFile, listBackups, restoreBackup, setBackupSettings,
  type BackupEntry,
} from '../lib/backup'

/* ------------------------------- Offline maps ------------------------------ */

const formatBytes = (bytes: number) =>
  bytes >= 1024 * 1024 * 1024
    ? `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`
    : bytes >= 1024 * 1024
      ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
      : `${Math.max(1, Math.round(bytes / 1024))} KB`

/**
 * Offline maps — a real, working manager.
 *
 * The built-in world map ships inside the app (vector data, no network).
 * The user can also import any WGS84 GeoJSON / TopoJSON basemap of their
 * choice; it is stored on this device and swapped into the interactive map.
 */
export function OfflineMaps() {
  const navigate = useNavigate()
  const t = useT()
  const toast = useToast()
  const guard = useGuardedAction()
  const fileRef = useRef<HTMLInputElement>(null)
  const [basemaps, setBasemaps] = useState<StoredBasemap[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [removing, setRemoving] = useState<StoredBasemap | null>(null)
  const rasterFileRef = useRef<HTMLInputElement>(null)
  const [rasterLayers, setRasterLayers] = useState<RasterLayer[]>([])
  const [rasterActiveId, setRasterActiveId] = useState<string | null>(() => getActiveRasterId())
  const [rasterBusy, setRasterBusy] = useState(false)
  const [removingRaster, setRemovingRaster] = useState<RasterLayer | null>(null)
  const [removingVector, setRemovingVector] = useState<VectorOverlayLayer | null>(null)
  const [downloadOpen, setDownloadOpen] = useState(false)
  /* Quota failure on import: the message plus (for picked files) the file
     itself, so the dialog can offer "import by reference" — stream the
     archive from disk instead of copying it into browser storage. */
  const [storageBlocked, setStorageBlocked] = useState<{ msg: string; file: File | null } | null>(null)
  /* Layer id waiting for its source file to be re-picked (reconnect flow). */
  const reconnectIdRef = useRef<string | null>(null)
  const reconnectRef = useRef<HTMLInputElement>(null)
  const [dl, setDl] = useState({ name: '', sourceId: DOWNLOAD_SOURCES[0].id, preset: 'israel', west: -12, south: 36, east: 33, north: 71, zMin: 0, zMax: 9 })
  const [downloading, setDownloading] = useState<{ done: number; total: number } | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const resumeRef = useRef<AbortController | null>(null)
  const [resuming, setResuming] = useState<{ id: string; done: number; total: number } | null>(null)
  const [importing, setImporting] = useState<{ done: number; total: number; bytes?: number; bytesTotal?: number } | null>(null)
  const [storage, setStorage] = useState<{ usage: number | null; quota: number | null; persisted?: boolean | null } | null>(null)
  /* Device disk behind the local GeoCorp server (null = no server, e.g. a static deploy). */
  const [disk, setDisk] = useState<{ total: number; free: number; mapBytes: number; mapCount: number } | null>(null)
  const diskFileRef = useRef<HTMLInputElement>(null)
  const [vectorLayers, setVectorLayers] = useState<VectorOverlayLayer[]>([])
  const [vectorBusy, setVectorBusy] = useState(false)
  const vectorFileRef = useRef<HTMLInputElement>(null)
  const [layersOpen, setLayersOpen] = useState(false)

  const reload = useCallback(() => {
    void loadBasemaps().then(setBasemaps).catch(() => setBasemaps([]))
    setActiveId(getActiveBasemapId())
  }, [])

  useEffect(() => {
    reload()
    window.addEventListener(BASEMAP_EVENT, reload)
    return () => window.removeEventListener(BASEMAP_EVENT, reload)
  }, [reload])

  useEffect(() => {
    let alive = true
    const sync = () => {
      void listLayers().then((l) => { if (alive) setRasterLayers(l) }).catch(() => { if (alive) setRasterLayers([]) })
      setRasterActiveId(getActiveRasterId())
      void storageInfo().then((s) => { if (alive) setStorage(s) }).catch(() => {})
      void deviceDiskInfo().then((d) => { if (alive) setDisk(d) }).catch(() => {})
    }
    const syncVector = () => {
      void listVectorLayers().then((l) => { if (alive) setVectorLayers(l) }).catch(() => { if (alive) setVectorLayers([]) })
    }
    sync()
    syncVector()
    window.addEventListener(RASTER_EVENT, sync)
    window.addEventListener(VECTOR_LAYERS_EVENT, syncVector)
    return () => {
      alive = false
      window.removeEventListener(RASTER_EVENT, sync)
      window.removeEventListener(VECTOR_LAYERS_EVENT, syncVector)
    }
  }, [])

  const importVectorOverlay = async (file: File) => {
    setVectorBusy(true)
    try {
      const record = await importVectorOverlayFile(file)
      toast(t('maps.overlayImported', 'Overlay “{name}” added ({n} features)').replace('{name}', record.name).replace('{n}', String(record.features)))
    } catch (error) {
      toast(error instanceof Error ? error.message : t('maps.overlayFailed', 'The overlay could not be imported'), 'error')
    } finally {
      setVectorBusy(false)
      if (vectorFileRef.current) vectorFileRef.current.value = ''
    }
  }
  const vectorBytes = vectorLayers.reduce((acc, l) => acc + l.size, 0)

  /* One unified draw stack (raster packs + vector overlays) — same state the
     interactive map renders from, managed here on the Offline maps page. */
  const stack = useLayerStack(rasterLayers, vectorLayers, rasterActiveId)
  const stackedEntry = (kind: 'raster' | 'vector', id: string) =>
    stack.overlayEntries.find((e) => e.entry.kind === kind && e.entry.id === id)
  /* Enable / display lives in displaySide.ts: «Use this map» toggles THIS
     layer only (never deactivates another), and the displayed side is
     decided exclusively by the row SATELLITE/TERRAIN segments — one side
     at a time, strictly limited to enabled layers. */
  const isStackOn = (kind: 'raster' | 'vector', id: string) => Boolean(stackedEntry(kind, id)?.entry.visible)

  const customActive = activeId ? basemaps.find((b) => b.id === activeId) ?? null : null

  /* The active BASE MAP can be either a vector basemap (built-in / custom GeoJSON) or a raster pack */
  const activeRaster = rasterActiveId ? rasterLayers.find((l) => l.id === rasterActiveId) ?? null : null
  const activeBaseName = activeRaster
    ? activeRaster.name
    : customActive
      ? customActive.name
      : t('maps.worldVector', 'World · Natural Earth')
  const activeBaseBadge = activeRaster
    ? { tone: 'info' as const, label: t('raster.kind.' + activeRaster.kind, activeRaster.kind) }
    : customActive
      ? { tone: 'info' as const, label: t('maps.custom', 'Custom map') }
      : { tone: 'success' as const, label: t('maps.builtin', 'Built-in') }

  const importMap = async (file: File) => {
    if (!/\.(geojson|topojson|json)$/i.test(file.name)) {
      toast(t('maps.unsupportedType', 'Use a GeoJSON or TopoJSON file (.geojson, .topojson, .json)'), 'error')
      return
    }
    /* Basemaps are parsed as one JSON text in memory — same hard ceiling as
       overlays; refuse early with guidance rather than an OOM crash. */
    const VECTOR_PARSE_LIMIT = 512 * 1024 * 1024
    if (file.size > VECTOR_PARSE_LIMIT) {
      toast(
        `This basemap file is ${(file.size / 1024 ** 3).toFixed(1)} GB — browsers cannot parse files this large in one piece. Simplify it first (e.g. mapshaper -simplify 2%) or split it, then import the result.`,
        'error',
      )
      if (fileRef.current) fileRef.current.value = ''
      return
    }
    setBusy(true)
    try {
      const text = await file.text()
      const record = await saveBasemap(file.name.replace(/\.[^.]+$/, ''), text)
      setActiveBasemapId(record.id)
      toast(t('maps.imported', 'Map imported and set as the active basemap'))
    } catch (error) {
      toast(error instanceof Error ? error.message : t('maps.importFailed', 'The map could not be read'), 'error')
    } finally {
      setBusy(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const downloadBundled = () => {
    void (async () => {
      const topo = world as unknown as { objects: { countries: { type: string } } }
      const fc = feature(topo as never, topo.objects.countries as never) as unknown as FeatureCollection<Geometry>
      const blob = new Blob([JSON.stringify(fc)], { type: 'application/geo+json' })
      downloadBlob(blob, 'geocorp-world-basemap.geojson')
      toast(t('maps.bundledDownloaded', 'Built-in map downloaded as GeoJSON'))
    })()
  }

  const importRaster = async (file: File) => {
    if (!/\.(mbtiles|pmtiles|gpkg|sqlite|db)$/i.test(file.name) && !/sqlite|octet-stream/i.test(file.type)) {
      toast(t('raster.unsupportedType', 'Use an MBTiles, PMTiles or GeoPackage archive (.mbtiles / .pmtiles / .gpkg)'), 'error')
      return
    }
    /* With the GeoCorp server reachable, imported maps go to its disk: shared
       with every device on the network and kept across reloads. Only
       without a server is the pack stored in this browser alone. */
    if (disk) {
      if (rasterFileRef.current) rasterFileRef.current.value = ''
      await diskImport(file)
      return
    }
    setRasterBusy(true)
    setImporting({ done: 0, total: 0 })
    try {
      const layer = await importMbtiles(file, (done, total, bytes, bytesTotal) => setImporting({ done, total, bytes, bytesTotal }))
      activateRaster(layer, rasterLayers)
      /* PMTiles (and any layer opened by reference) stores nothing — say so. */
      if (layer.source === 'file' && layer.stored === 0) {
        toast(
          t('raster.referencedImported', 'Layer referenced from the file — {n} tiles indexed, nothing copied to browser storage')
            .replace('{n}', (layer.tileCount ?? 0).toLocaleString()),
        )
      } else {
        toast(t('raster.importedOnce', 'Raster layer imported — the archive was stored once and set active'))
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : t('raster.importFailed', 'The MBTiles archive could not be read')
      /* A storage-quota failure means a *copy* of the pack will not fit.
         Rather than a dead-end toast, offer the realistic paths forward:
         import by reference (stream from the file — no copy), download a
         smaller region, or free up storage. */
      if (/browser storage/i.test(msg)) {
        setStorageBlocked({ msg, file })
      } else {
        toast(msg, 'error')
      }
    } finally {
      setRasterBusy(false)
      setImporting(null)
      if (rasterFileRef.current) rasterFileRef.current.value = ''
    }
  }

  /* Import the pending archive without copying it: validate (a handful of
     page reads) and publish the metadata row only — the file stays on disk
     and tiles stream from it through point queries for this session. This
     is the path that makes a pack larger than the origin quota (e.g.
     100 GB) openable at all; Save map promotes it later if wanted. */
  const referenceImport = async (file: File) => {
    setStorageBlocked(null)
    setRasterBusy(true)
    setImporting({ done: 0, total: 0 })
    try {
      const layer = await importMbtilesByReference(file, (done, total, bytes, bytesTotal) => setImporting({ done, total, bytes, bytesTotal }))
      activateRaster(layer, rasterLayers)
      toast(t('raster.directOpened', 'Map opened directly for this session. Reopen it after reloading.'))
    } catch (error) {
      toast(error instanceof Error ? error.message : t('raster.importFailed', 'The MBTiles archive could not be read'), 'error')
    } finally {
      setRasterBusy(false)
      setImporting(null)
    }
  }

  /* Save the pack on the DEVICE DISK through the local server: no browser
     quota (only the disk's free space limits it) and every device on the
     network gets the map at once. */
  const diskImport = async (file: File) => {
    setStorageBlocked(null)
    setRasterBusy(true)
    setImporting({ done: 0, total: 0, bytes: 0, bytesTotal: file.size })
    try {
      const layer = await importToDeviceDisk(file, (done, total, bytes, bytesTotal) => setImporting({ done, total, bytes, bytesTotal }))
      activateRaster(layer, rasterLayers)
      toast(t('raster.diskSaved', 'Map saved on the device disk — available on every device connected to this server'))
    } catch (error) {
      toast(error instanceof Error ? error.message : t('raster.importFailed', 'The MBTiles archive could not be read'), 'error')
    } finally {
      setRasterBusy(false)
      setImporting(null)
      if (diskFileRef.current) diskFileRef.current.value = ''
    }
  }

  const makePersistent = async () => {
    const granted = await requestPersistentStorage().catch(() => false)
    const s = await storageInfo().catch(() => null)
    if (s) setStorage(s)
    toast(granted
      ? t('raster.persistGranted', 'Storage is now permanent — the browser will not clear it, and it may allow more space')
      : t('raster.persistDenied', 'The browser declined permanent storage. Install the app or bookmark it, then try again — or save large maps on the device disk.'), granted ? 'success' : 'warning')
  }

  /* Re-bind a referenced layer to its source file (after a restart, a moved
     file, or a revoked permission). Name + size are verified by the lib. */
  const startReconnect = (layer: RasterLayer) => {
    reconnectIdRef.current = layer.id
    reconnectRef.current?.click()
  }

  /* Save map — promote a no-copy layer to durable: the file's bytes are
     stored once (quota-checked), so the layer opens after a reload with no
     file present. No re-validation, no tile-by-tile copy. */
  const saveMap = async (layer: RasterLayer) => {
    if (disk) {
      /* Server reachable → keep it on the server's disk (shared + permanent). */
      const wasOn = isRasterEnabled(layer.id)
      setRasterBusy(true)
      setImporting({ done: 0, total: 0, bytes: 0, bytesTotal: layer.size })
      try {
        const shared = await shareLayerOnServer(layer.id, (done, total, bytes, bytesTotal) => setImporting({ done, total, bytes, bytesTotal }))
        if (wasOn) activateRaster(shared, rasterLayers)
        toast(t('raster.diskSaved', 'Map saved on the device disk — available on every device connected to this server'))
      } catch (error) {
        toast(error instanceof Error ? error.message : t('raster.saveMapFailed', 'The map could not be saved'), 'error')
      } finally {
        setRasterBusy(false)
        setImporting(null)
      }
      return
    }
    try {
      await saveMapDurable(layer.id)
      toast(t('raster.savedMap', 'Map saved — stored in this browser, opens after a reload with no file'))
    } catch (error) {
      toast(error instanceof Error ? error.message : t('raster.saveMapFailed', 'The map could not be saved'), 'error')
    }
  }

  /* "Open MBTiles without copying" — the device-file path: validate the
     archive (metadata + one tile, a handful of page reads) and publish its
     metadata row; tiles stream from the file through point queries for this
     session. Cancelling the picker resolves to null, quietly. */
  const selectDeviceLayer = async () => {
    setRasterBusy(true)
    setImporting({ done: 0, total: 0 })
    try {
      const layer = await pickDeviceLayer((done, total, bytes, bytesTotal) => setImporting({ done, total, bytes, bytesTotal }))
      if (!layer) return
      activateRaster(layer, rasterLayers)
      toast(t('raster.directOpened', 'Map opened directly for this session. Reopen it after reloading.'))
    } catch (error) {
      const msg = error instanceof Error ? error.message : t('raster.importFailed', 'The MBTiles archive could not be read')
      if (/browser storage/i.test(msg)) {
        setStorageBlocked({ msg, file: (error as { file?: File }).file ?? null })
      } else {
        toast(msg, 'error')
      }
    } finally {
      setRasterBusy(false)
      setImporting(null)
    }
  }
  const doReconnect = async (file: File) => {
    const id = reconnectIdRef.current
    if (!id) return
    try {
      await reconnectLayerFile(id, file)
      toast(t('raster.reconnected', 'File reconnected — the layer is available again'))
    } catch (error) {
      toast(error instanceof Error ? error.message : t('raster.reconnectFailed', 'That file could not be used'), 'error')
    } finally {
      reconnectIdRef.current = null
      if (reconnectRef.current) reconnectRef.current.value = ''
    }
  }

  const cancelDownload = () => {
    abortRef.current?.abort()
  }

  const startResume = async (layer: RasterLayer) => {
    const controller = new AbortController()
    resumeRef.current = controller
    setResuming({ id: layer.id, done: 0, total: 0 })
    try {
      const done = await resumeDownload(layer.id, (done, total) => setResuming({ id: layer.id, done, total }), controller.signal)
      activateRaster(done, rasterLayers)
      toast(t('raster.downloadComplete', '{n} tiles saved for offline use').replace('{n}', String(done.tileCount ?? 0)))
    } catch (error) {
      toast(error instanceof Error ? error.message : t('raster.downloadFailed', 'Download failed'), 'warning')
    } finally {
      setResuming(null)
      resumeRef.current = null
    }
  }

  const presetBounds = (preset: string): [number, number, number, number] =>
    preset === 'world' ? [-180, -60, 180, 84]
      : preset === 'israel' ? [32.5195, 28.8832, 36.8042, 33.6329]
      : preset === 'israelCore' ? [34.268009, 29.497084, 35.900936, 33.364033]
      : preset === 'custom'
        ? [Math.min(dl.west, dl.east), Math.min(dl.south, dl.north), Math.max(dl.west, dl.east), Math.max(dl.south, dl.north)]
        : [-12, 36, 33, 71]

  const source = DOWNLOAD_SOURCES.find((s) => s.id === dl.sourceId) ?? DOWNLOAD_SOURCES[0]
  const zMaxLimit = source.maxNativeZoom
  const estimate = downloadOpen
    ? countRegionTiles({ bounds: presetBounds(dl.preset), zMin: dl.zMin, zMax: Math.min(dl.zMax, zMaxLimit) })
    : 0
  const estimateBytes = estimateRegionBytes(dl.sourceId, estimate)

  const startDownload = async () => {
    const bounds = presetBounds(dl.preset)
    const zMax = Math.min(dl.zMax, zMaxLimit)
    const count = countRegionTiles({ bounds, zMin: dl.zMin, zMax })
    const source = DOWNLOAD_SOURCES.find((s) => s.id === dl.sourceId)!
    const controller = new AbortController()
    abortRef.current = controller
    setDownloading({ done: 0, total: count })
    try {
      const sourceLabel = t(`raster.source.${source.id}`, source.label)
      const name = dl.name.trim() || `${sourceLabel.split('—')[0].trim()} · ${dl.preset === 'custom' ? t('raster.customArea', 'custom area') : t('raster.preset.' + dl.preset, dl.preset)}`
      const layer = await downloadRegion(
        { sourceId: dl.sourceId, name, kind: source.kind, attribution: source.attribution, bounds, zMin: dl.zMin, zMax },
        (done, total) => setDownloading({ done, total }),
        controller.signal,
      )
      if (layer.partial) return /* cancelled mid-way — the resumable pack stays in the list */
      activateRaster(layer, rasterLayers)
      toast(t('raster.downloadComplete', '{n} tiles saved for offline use').replace('{n}', String(count)))
      setDownloadOpen(false)
    } catch (error) {
      toast(error instanceof Error ? error.message : t('raster.downloadFailed', 'Download failed'), 'error')
    } finally {
      setDownloading(null)
      abortRef.current = null
    }
  }

  return (
    <main className="page">
      <PageHeader
        eyebrow={t('nav.build')}
        title={t('nav.offlineMaps')}
        description={t('maps.descriptionReal', 'The built-in vector map works fully offline. Import any GeoJSON / TopoJSON basemap to swap it in — stored on this device, active immediately.')}
        actions={
          <>
            <Button variant="secondary" icon="download" onClick={downloadBundled}>{t('maps.downloadBundled', 'Download built-in map')}</Button>
            <Button variant="primary" icon="upload" loading={busy} onClick={() => guard('maps.download', () => fileRef.current?.click())}>
              {t('maps.importMap', 'Import map…')}
            </Button>
            <input
              ref={fileRef}
              type="file"
              hidden
              accept=".geojson,.topojson,.json,application/geo+json,application/json"
              aria-label={t('maps.importMap', 'Import map…')}
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) void importMap(file)
              }}
            />
          </>
        }
      />

      {/* Toolbar — the name of the base map currently shown on the interactive map */}
      <div className="map-active-strip" role="status" aria-label={t('maps.activeBaseMap', 'Active base map')}>
        <span className="map-active-strip__icon"><Icon name="layers" size={16} /></span>
        <div className="map-active-strip__meta">
          <span className="t-2xs t-subtle" style={{ textTransform: 'uppercase', letterSpacing: '0.07em', fontWeight: 700 }}>{t('maps.activeBaseMap', 'Active base map')}</span>
          <span className="t-sm map-active-strip__name">{activeBaseName}{vectorLayers.length > 0 ? <span className="t-2xs t-subtle" style={{ fontWeight: 500 }}>  + {vectorLayers.length}</span> : null}</span>
        </div>
        <span className="t-2xs t-subtle map-active-strip__note">{t('maps.overlaysInstalled', '{n} overlays installed').replace('{n}', String(vectorLayers.length))}</span>
        <Button size="sm" variant="secondary" icon="map" onClick={() => navigate('/map')}>{t('maps.openMap', 'Open map')}</Button>
        <Button size="sm" variant="primary" icon="layers" onClick={() => setLayersOpen(true)} title={t('raster.manageLayersTitle', 'Manage layers')} aria-label={t('raster.manageLayersTitle', 'Manage layers')}>{t('raster.manageLayers', 'Layers')}</Button>
      </div>

      <div className="grid-dash-3">
        <Card title={t('maps.activeMap', 'Active basemap')}>
          <div className="row-between">
            <span className="t-xs t-subtle">{t('maps.source', 'Source')}</span>
            <Badge tone={activeBaseBadge.tone}>{activeBaseBadge.label}</Badge>
          </div>
          <div className="divider" style={{ margin: 'var(--sp-3) 0' }} />
          <div className="row-between">
            <span className="t-xs t-subtle">{t('maps.mapName', 'Map')}</span>
            <span className="t-sm" style={{ fontWeight: 600, textAlign: 'end' }}>{activeBaseName}</span>
          </div>
          {activeRaster && (
            <>
              <div className="divider" style={{ margin: 'var(--sp-3) 0' }} />
              <div className="row-between">
                <span className="t-xs t-subtle">{t('raster.zoomRange', 'Zoom range')}</span>
                <span className="t-sm t-num fw-600">z{activeRaster.minZoom}–{activeRaster.maxZoom}</span>
              </div>
            </>
          )}
        </Card>
        <Card title={t('maps.details', 'Map details')}>
          <div className="row-between">
            <span className="t-xs t-subtle">{activeRaster ? t('maps.tilesStored', 'Tiles stored') : t('maps.features', 'Features')}</span>
            <span className="t-sm t-num fw-600">{activeRaster ? (activeRaster.tileCount?.toLocaleString() ?? '—') : customActive ? customActive.features.toLocaleString() : 177}</span>
          </div>
          <div className="divider" style={{ margin: 'var(--sp-3) 0' }} />
          <div className="row-between">
            <span className="t-xs t-subtle">{t('maps.size', 'Size')}</span>
            <span className="t-sm t-num fw-600">{activeRaster ? formatBytes(activeRaster.size) : customActive ? formatBytes(customActive.size) : '≈ 100 KB'}</span>
          </div>
          <div className="divider" style={{ margin: 'var(--sp-3) 0' }} />
          <div className="row-between">
            <span className="t-xs t-subtle">{t('maps.crs', 'Projection')}</span>
            <span className="t-sm t-num fw-600">{activeRaster ? 'EPSG:3857 · Web Mercator' : 'WGS84 · EPSG:4326'}</span>
          </div>
        </Card>
        <Card title={t('maps.howItWorks', 'How it works')}>
          <ul className="t-xs t-muted" style={{ lineHeight: 1.7, paddingInlineStart: '1.1em', display: 'grid', gap: 4 }}>
            <li>{t('maps.how1', 'The built-in map is bundled with the app — no download, works with no connection.')}</li>
            <li>{t('maps.how2', 'Import any GeoJSON / TopoJSON file (countries, regions, administrative boundaries).')}</li>
            <li>{t('maps.how3', 'Imported maps stay on this device and can be activated or removed at any time.')}</li>
          </ul>
        </Card>
      </div>

      <Card title={t('maps.myMaps', 'My maps')} flush>
        {basemaps.length === 0 ? (
          <div style={{ padding: 'var(--sp-6) var(--sp-5)' }}>
            <div className="stack-2" style={{ alignItems: 'flex-start' }}>
              <Icon name="map" size={20} style={{ color: 'var(--fg-subtle)' }} />
              <p className="t-sm fw-600">{t('maps.noneYet', 'No custom maps yet')}</p>
              <p className="t-xs t-muted" style={{ maxWidth: 520, lineHeight: 1.65 }}>
                {t('maps.noneYetText', 'Download open data such as Natural Earth (naturalearthdata.com) or an OpenStreetMap extract (geofabrik.de), then import the .geojson / .json file here. It becomes your basemap immediately — markers and the scale bar stay aligned because both are fitted to the same extent.')}
              </p>
            </div>
          </div>
        ) : (
          <div>
            {basemaps.map((b) => {
              const active = activeId === b.id
              return (
                <div key={b.id} className="basemap-row">
                  <span className="basemap-row__icon"><Icon name="map" size={18} /></span>
                  <div className="basemap-row__meta">
                    <div className="t-sm fw-600">{b.name} {active && <Badge tone="success" dot>{t('maps.active', 'active')}</Badge>}</div>
                    <div className="t-2xs t-subtle">
                      {b.features.toLocaleString()} {t('maps.featuresLower', 'features')} · {formatBytes(b.size)} · {new Date(b.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                  <div className="basemap-row__actions">
                    {!active && (
                      <Button size="sm" variant="secondary" icon="check" onClick={() => setActiveBasemapId(b.id)}>
                        {t('maps.activate', 'Use this map')}
                      </Button>
                    )}
                    {active && (
                      <Button size="sm" variant="ghost" icon="check" onClick={() => setActiveBasemapId(null)}>
                        {t('maps.useBundled', 'Use the built-in map')}
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" icon="trash" aria-label={t('maps.removeMap', 'Remove map')} onClick={() => setRemoving(b)}>
                      {t('action.remove')}
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </Card>

      <Card
        title={t('raster.title', 'Raster layers — satellite & terrain')}
        actions={
          <>
            <Button
              size="sm"
              variant="secondary"
              icon="file"
              loading={rasterBusy}
              onClick={() => void selectDeviceLayer()}
              title={t('raster.noCopyHint', 'Reads the selected raster file directly for the current session — tiles are never copied into browser storage, so packs of 200 GB and larger open too. Keep the file where it is; you will be asked to reconnect it after a browser restart.')}
            >
              {t('raster.selectDevice', 'Open MBTiles without copying')}
            </Button>
            <Button size="sm" variant="secondary" icon="download" onClick={() => setDownloadOpen(true)}>{t('raster.downloadRegion', 'Download region…')}</Button>
            <Button
              size="sm"
              variant="primary"
              icon="upload"
              loading={rasterBusy}
              onClick={() => rasterFileRef.current?.click()}
              title={disk
                ? t('raster.diskSaveHint', 'Stores the map file on this computer’s disk through the GeoCorp server — limited only by free disk space ({free} free), and shared with every device on the network.').replace('{free}', formatBytes(disk.free))
                : t('raster.browserOnlyHint', 'No GeoCorp server reachable — the map is stored in this browser only')}
            >
              {t('raster.import', 'Import from Device')}
            </Button>
          </>
        }
        flush
      >
        {importing && (
          <div className="raster-import-note" role="status">
            <div className="raster-progress"><span style={{ width: importing.total ? `${Math.round((importing.done / importing.total) * 100)}%` : importing.bytesTotal ? `${Math.min(100, Math.round(((importing.bytes ?? 0) / importing.bytesTotal) * 100))}%` : '4%' }} /></div>
            <span className="t-2xs t-subtle">
              {importing.total
                ? t('raster.importIndexing', 'Indexing tiles… {n} / {total}').replace('{n}', String(importing.done)).replace('{total}', String(importing.total))
                : importing.bytesTotal
                  ? t('raster.importReadingBytes', 'Reading archive… {read} / {size}')
                    .replace('{read}', formatBytes(importing.bytes ?? 0))
                    .replace('{size}', formatBytes(importing.bytesTotal))
                  : t('raster.importReading', 'Reading archive…')}
            </span>
          </div>
        )}
        {rasterLayers.map((l) => {
          const rowResuming = resuming?.id === l.id
          /* "On the map" = the user enabled this layer («Use this map» /
             panel switch) — side-hidden layers stay enabled and badged. */
          const onMap = isRasterEnabled(l.id)
          /* «Use this map» toggles THIS layer only, independently: turning
             Satellite on never switches Terrain off. Which enabled side is
             DISPLAYED is decided separately by the row SATELLITE/TERRAIN
             segments (one side at a time). */
          const useMap = () => {
            if (onMap) deactivateRaster(l.id, rasterLayers)
            else activateRaster(l, rasterLayers)
          }
          return (
            <div key={l.id} className="basemap-row">
              <span className="basemap-row__icon"><Icon name={l.kind === 'terrain' ? 'layers' : 'image'} size={18} /></span>
              <div className="basemap-row__meta">
                <div className="t-sm fw-600">
                  {l.name}{' '}
                  {onMap && <Badge tone="success" dot>{t('maps.active', 'active')}</Badge>}{' '}
                  {l.source === 'streaming' && <Badge tone="info" dot>{t('raster.streaming', 'Online · streaming')}</Badge>}{' '}
                  {l.source === 'server' && <Badge tone="success" dot>{t('raster.onDisk', 'Device disk · shared')}</Badge>}{' '}
                  {l.source === 'file' && (
                    <Badge tone={l.needsFile ? 'warning' : 'info'} dot>
                      {l.needsFile
                        ? t('raster.fileNeeded', 'File needed')
                        : l.durable
                          ? t('raster.storedHere', 'Stored in this browser')
                          : (l.stored ?? 0) > 0
                            ? t('raster.referenced', 'Referenced · on disk')
                            : t('raster.temporary', 'Temporary — lost on reload')}
                    </Badge>
                  )}{' '}
                  {l.builtin && <Badge tone="info">{t('raster.bundled', 'Bundled demo')}</Badge>}
                  {l.partial && <Badge tone="warning" dot>{t('raster.interrupted', 'Interrupted')} · {(l.tileCount ?? 0).toLocaleString()}</Badge>}
                </div>
                <div className="t-2xs t-subtle">
                  {t('raster.kind.' + l.kind, l.kind)} · z{l.minZoom}–{l.maxZoom}
                  {l.source === 'streaming'
                    ? <> · {t('raster.streamingNothing', 'nothing stored — streamed on demand')}</>
                    : (l.tileCount != null && !l.partial ? <> · {l.tileCount.toLocaleString()} {t('raster.tilesLower', 'tiles')}</> : null)}
                  {l.source !== 'streaming' && <> · {formatBytes(l.size)}</>}
                  {l.source === 'file' && l.durable && <> · {t('raster.storedWhole', 'archive stored once')}</>}
                  {l.source === 'file' && !l.durable && (l.stored ?? 0) > 0 && <> · {formatBytes(l.stored ?? 0)} {t('raster.indexInBrowser', 'index in browser')}</>}
                  {l.source === 'file' && !l.durable && (l.stored ?? 0) === 0 && <> · {t('raster.readsOnDemand', 'reads the original file on demand')}</>}
                </div>
                {rowResuming ? (
                  <>
                    <div className="raster-progress" style={{ marginTop: 6, maxWidth: 320 }}><span style={{ width: resuming && resuming.total ? `${Math.round((resuming.done / resuming.total) * 100)}%` : '4%' }} /></div>
                    <span className="t-2xs t-subtle">{t('raster.resuming', 'Downloading… {n} / {total}').replace('{n}', String(resuming?.done ?? 0)).replace('{total}', String(resuming?.total ?? 0))}</span>
                  </>
                ) : (
                  <div className="t-2xs t-subtle mt-1">{l.attribution}</div>
                )}
                {isRasterEnabled(l.id) && (
                  <label className="row-opacity">
                    <Icon name="layers" size={11} />
                    <input
                      type="range"
                      min={5}
                      max={100}
                      step={5}
                      value={Math.round((stackedEntry('raster', l.id)?.entry.opacity ?? 0.85) * 100)}
                      onChange={(ev) => stack.setOverlayOpacity('raster', l.id, Number(ev.target.value) / 100)}
                      aria-label={t('layers.opacity', 'Opacity')}
                      title={t('layers.opacity', 'Opacity')}
                    />
                    <span className="t-2xs t-num t-subtle">{Math.round((stackedEntry('raster', l.id)?.entry.opacity ?? 0.85) * 100)}%</span>
                  </label>
                )}
              </div>
              <div className="basemap-row__actions">
                {l.source === 'file' && l.needsFile && (
                  <Button size="sm" variant="secondary" icon="link" onClick={() => startReconnect(l)}>{t('raster.reconnect', 'Reconnect file…')}</Button>
                )}
                {l.source === 'file' && !l.needsFile && (disk || !l.durable) && (
                  <Button
                    size="sm"
                    variant="secondary"
                    icon="backup"
                    onClick={() => void saveMap(l)}
                    title={disk ? t('raster.shareHint', 'Copies this map to the GeoCorp server so every device on the network sees it and it is kept after a reload') : undefined}
                  >
                    {disk ? t('raster.shareOnNetwork', 'Share on network') : t('raster.saveMap', 'Save map')}
                  </Button>
                )}
                {!l.partial && (
                  <>
                    <KindSeg
                      layer={l}
                      layers={rasterLayers}
                      onStrictFail={(side) => toast(
                        t('imagery.noEnabled', 'No enabled {side} layer — turn one on with «Use this map»')
                          .replace('{side}', t(side === 'satellite' ? 'imagery.satellite' : 'imagery.terrain', side === 'satellite' ? 'SATELLITE' : 'TERRAIN')),
                        'error',
                      )}
                    />
                  </>
                )}
                {l.partial ? (
                  rowResuming ? (
                    <Button size="sm" variant="ghost" icon="x" onClick={() => resumeRef.current?.abort()}>{t('raster.cancelDownload', 'Cancel download')}</Button>
                  ) : (
                    <Button size="sm" variant="primary" icon="download" onClick={() => void startResume(l)}>{t('raster.resume', 'Resume')}</Button>
                  )
                ) : (
                  <Button
                    size="sm"
                    variant={onMap ? 'secondary' : 'primary'}
                    icon="check"
                    onClick={useMap}
                    aria-pressed={onMap}
                    title={onMap ? t('maps.deactivate', 'Hide this layer') : t('maps.activate', 'Use this map')}
                  >
                    {t('maps.activate', 'Use this map')}
                  </Button>
                )}
                <Button size="sm" variant="ghost" icon="trash" aria-label={t('action.delete')} onClick={() => setRemovingRaster(l)}>{t('action.delete')}</Button>
              </div>
            </div>
          )
        })}
        <p className="t-2xs t-subtle" style={{ padding: 'var(--sp-3) var(--sp-4)', borderTop: '1px solid var(--line-subtle)', margin: 0, lineHeight: 1.6 }}>
          {t('raster.note', 'Raster layers use Web Mercator (EPSG:3857) — the same reference grid as Google Maps. Bundled demo packs cover Europe at z0–6; import your own MBTiles or download a region to cover an area offline.')}{' '}
          {hiddenBundledCount() > 0 && (
            <button type="button" className="linkish" onClick={() => { restoreBundledLayers(); toast(t('raster.restored', 'Bundled demo layers restored')) }}>
              {t('raster.restoreBundled', 'Restore bundled demos')}
            </button>
          )}
        </p>
        <input
          ref={rasterFileRef}
          type="file"
          hidden
          accept=".mbtiles,.pmtiles,.gpkg,.sqlite,.db,application/x-sqlite3"
          aria-label={t('raster.import', 'Import from Device')}
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) void importRaster(file)
          }}
        />
        <input
          ref={diskFileRef}
          type="file"
          hidden
          accept=".mbtiles,.pmtiles,.gpkg,.sqlite,.db,application/x-sqlite3"
          aria-label={t('raster.diskSave', 'Save to device disk')}
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) void diskImport(file)
          }}
        />
        {/* Re-pick the source file of a referenced ('file') layer — the lib
            verifies the name + size match the stored record. */}
        <input
          ref={reconnectRef}
          type="file"
          hidden
          accept=".mbtiles,.pmtiles,.gpkg,.sqlite,.db,application/x-sqlite3"
          aria-label={t('raster.reconnect', 'Reconnect file…')}
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) void doReconnect(file)
          }}
        />
      </Card>

      <Card
        title={t('maps.overlayTitle', 'Map overlays — vectors')}
        actions={
          <Button size="sm" variant="primary" icon="upload" loading={vectorBusy} onClick={() => vectorFileRef.current?.click()}>
            {t('maps.overlayImport', 'Import overlay…')}
          </Button>
        }
        flush
      >
        {vectorLayers.length === 0 ? (
          <div style={{ padding: 'var(--sp-5) var(--sp-4)' }}>
            <p className="t-xs t-muted" style={{ lineHeight: 1.65, margin: 0 }}>{t('maps.overlayEmpty', 'No vector overlays yet — they render on every base map (satellite, terrain, vector), drawn above the imagery.')}</p>
          </div>
        ) : (
          <div>
            {vectorLayers.map((l) => (
              <div key={l.id} className="basemap-row">
                <span className="basemap-row__icon" style={{ color: l.color }}><Icon name="map" size={17} /></span>
                <div className="basemap-row__meta">
                  <div className="t-sm fw-600">
                    <span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 3, background: l.color, marginInlineEnd: 6 }} />
                    {l.name}
                  </div>
                  <div className="t-2xs t-subtle">
                    {l.format.toUpperCase()} · {l.features.toLocaleString()} {t('layers.featuresLower', 'features')} · {formatBytes(l.size)}
                  </div>
                  {isStackOn('vector', l.id) && (
                    <label className="row-opacity">
                      <Icon name="layers" size={11} />
                      <input
                        type="range"
                        min={5}
                        max={100}
                        step={5}
                        value={Math.round((stackedEntry('vector', l.id)?.entry.opacity ?? 0.85) * 100)}
                        onChange={(ev) => stack.setOverlayOpacity('vector', l.id, Number(ev.target.value) / 100)}
                        aria-label={t('layers.opacity', 'Opacity')}
                        title={t('layers.opacity', 'Opacity')}
                      />
                      <span className="t-2xs t-num t-subtle">{Math.round((stackedEntry('vector', l.id)?.entry.opacity ?? 0.85) * 100)}%</span>
                    </label>
                  )}
                </div>
                <div className="basemap-row__actions">
                  <Button size="sm" variant="ghost" icon="trash" aria-label={t('action.delete')} onClick={() => setRemovingVector(l)}>{t('action.delete')}</Button>
                </div>
              </div>
            ))}
          </div>
        )}
        <p className="t-2xs t-subtle" style={{ padding: 'var(--sp-3) var(--sp-4)', borderTop: '1px solid var(--line-subtle)', margin: 0, lineHeight: 1.6 }}>
          {t('maps.overlayNote', 'Toggle them individually from the Layers panel on the map — visibility, colour, opacity and draw order.')}
        </p>
        <input
          ref={vectorFileRef}
          type="file"
          hidden
          accept=".geojson,.json,.topojson,.kml,.gpx,.shp,.zip,application/geo+json,application/json"
          aria-label={t('maps.overlayImport', 'Import overlay…')}
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) void importVectorOverlay(file)
          }}
        />
      </Card>

      <Card title={t('maps.storageNoteTitle', 'Storage')}>
        <div className="stack-3">
          <div className="row-between">
            <span className="t-xs t-subtle">{t('raster.storageUsed', 'Browser storage in use')}</span>
            <span className="t-sm t-num fw-600">
              {storage?.usage != null ? formatBytes(storage.usage) : '—'}
              {storage?.quota ? <span className="t-2xs t-subtle"> {t('raster.storageOf', 'of {q} available').replace('{q}', formatBytes(storage.quota))}</span> : null}
            </span>
          </div>
          {storage?.usage != null && storage.quota ? (
            <div className="usage-bar" role="img" aria-label={t('raster.storageUsed', 'Browser storage in use')}>
              <span style={{ width: `${Math.min(100, (storage.usage / storage.quota) * 100)}%` }} />
            </div>
          ) : null}
          <p className="t-2xs t-subtle" style={{ lineHeight: 1.6, margin: 0 }}>
            {t('raster.quotaExplain', 'The browser decides this limit itself from the free space on the disk — a website cannot raise it. Making storage permanent can raise it; for bigger maps use “Save to device disk” (no browser limit) or “Open MBTiles without copying”.')}
          </p>
          {storage?.persisted === false && (
            <div>
              <Button size="sm" variant="secondary" icon="check" onClick={() => void makePersistent()}>{t('raster.persist', 'Make storage permanent')}</Button>
            </div>
          )}
          {storage?.persisted === true && (
            <span className="t-2xs t-subtle">✓ {t('raster.persisted', 'Permanent storage granted — the browser will not evict this data')}</span>
          )}
          {disk && (
            <>
              <div className="row-between" style={{ borderTop: '1px solid var(--line-subtle)', paddingTop: 'var(--sp-3)' }}>
                <span className="t-xs t-subtle">{t('raster.diskTitle', 'Device disk (GeoCorp server)')}</span>
                <span className="t-sm t-num fw-600">
                  {formatBytes(disk.free)} <span className="t-2xs t-subtle">{t('raster.diskFreeOf', 'free of {total}').replace('{total}', formatBytes(disk.total))}</span>
                </span>
              </div>
              <div className="usage-bar" role="img" aria-label={t('raster.diskTitle', 'Device disk (GeoCorp server)')}>
                <span style={{ width: `${Math.min(100, ((disk.total - disk.free) / Math.max(1, disk.total)) * 100)}%` }} />
              </div>
              <div className="row-between">
                <span className="t-xs t-subtle">{t('raster.diskMaps', 'Maps on the device disk')}</span>
                <span className="t-sm t-num fw-600">{disk.mapCount} · {formatBytes(disk.mapBytes)}</span>
              </div>
            </>
          )}
          <div className="row-between">
            <span className="t-xs t-subtle">{t('raster.storagePacks', 'Offline map packs')}</span>
            <span className="t-sm t-num fw-600">
              {rasterLayers.filter((l) => !l.builtin).reduce((acc, l) => acc + (l.stored ?? l.size), 0) > 0
                ? formatBytes(rasterLayers.filter((l) => !l.builtin).reduce((acc, l) => acc + (l.stored ?? l.size), 0))
                : '0 KB'}
            </span>
          </div>
          <div className="row-between">
            <span className="t-xs t-subtle">{t('maps.overlayStorage', 'Vector overlays')}</span>
            <span className="t-sm t-num fw-600">{vectorBytes > 0 ? formatBytes(vectorBytes) : '0 KB'}</span>
          </div>
          <p className="t-xs t-muted" style={{ lineHeight: 1.65, margin: 0 }}>
            {t('maps.storageNote', 'Basemaps are stored on this device only (browser storage) and can be removed at any time. Nothing is uploaded anywhere.')}
          </p>
        </div>
      </Card>

      {removing && (
        <ConfirmDialog
          open
          title={t('maps.removeTitle', 'Remove this map?')}
          body={t('maps.removeBody', '“{name}” will be deleted from this device. The built-in map stays available.').replace('{name}', removing.name)}
          confirmLabel={t('action.remove')}
          tone="danger"
          onConfirm={() => {
            void removeBasemap(removing.id)
            setRemoving(null)
            toast(t('maps.removedMap', 'Map removed'), 'warning')
          }}
          onCancel={() => setRemoving(null)}
        />
      )}
      {removingVector && (
        <ConfirmDialog
          open
          title={t('maps.deleteOverlayTitle', 'Delete this overlay?')}
          body={t('maps.deleteOverlayBody', '“{name}” and its stored data will be permanently deleted from this device. This cannot be undone.').replace('{name}', removingVector.name)}
          confirmLabel={t('action.delete')}
          tone="danger"
          onConfirm={() => {
            const id = removingVector.id
            stack.removeOverlay('vector', id)
            void removeVectorLayer(id)
            setRemovingVector(null)
            toast(t('maps.overlayRemoved', 'Overlay removed'), 'warning')
          }}
          onCancel={() => setRemovingVector(null)}
        />
      )}
      {removingRaster && (
        <ConfirmDialog
          open
          title={t('raster.removeTitle', 'Remove this layer?')}
          body={removingRaster.builtin
            ? t('raster.removeBundledBody', '“{name}” is a bundled demo. It will leave your layer list on this device and its stored tiles will be reclaimed. You can restore bundled demos at any time with «Restore bundled demos».').replace('{name}', removingRaster.name)
            : t('raster.removeBody', '“{name}” will be deleted from this device along with its tiles. This cannot be undone.').replace('{name}', removingRaster.name)}
          confirmLabel={t('action.remove')}
          tone="danger"
          onConfirm={() => {
            const id = removingRaster.id
            deactivateRaster(id, rasterLayers) /* only THIS layer goes — every other enabled layer stays on */
            void removeLayer(id)
            setRemovingRaster(null)
            toast(t('raster.removed', 'Layer removed'), 'warning')
          }}
          onCancel={() => setRemovingRaster(null)}
        />
      )}

      {/* Manage layers — the full layer manager lives here, not on the map */}
      {layersOpen && (
        <LayerPanel
          layers={rasterLayers}
          vectorLayers={vectorLayers}
          baseId={rasterActiveId}
          stack={stack}
          overlaysEnabled={Boolean(activeRaster)}
          onManage={() => setLayersOpen(false)}
          onClose={() => setLayersOpen(false)}
          onRequestDeletePack={(l) => { setLayersOpen(false); setRemovingRaster(l) }}
          onRequestDeleteVector={(l) => { setLayersOpen(false); setRemovingVector(l) }}
          hideManage
        />
      )}

      {downloadOpen && (
        <Modal
          open
          onClose={() => { if (!downloading) setDownloadOpen(false) }}
          title={t('raster.downloadTitle', 'Download a region for offline use')}
          footer={
            <>
              <Button variant="ghost" onClick={() => { if (downloading) cancelDownload(); else setDownloadOpen(false) }}>
                {downloading ? t('raster.cancelDownload', 'Cancel download') : t('action.cancel')}
              </Button>
              <Button variant="primary" icon="download" loading={Boolean(downloading)} onClick={() => void startDownload()} disabled={estimate === 0 || Boolean(downloading)}>
                {downloading ? t('raster.downloading', 'Downloading…') : t('raster.downloadStart', 'Download tiles')}
              </Button>
            </>
          }
        >
          <div className="stack-4">
            <Field label={t('raster.source', 'Tile source')} htmlFor="dl-source">
              <select id="dl-source" className="select" value={dl.sourceId} onChange={(e) => {
                const next = DOWNLOAD_SOURCES.find((s) => s.id === e.target.value) ?? DOWNLOAD_SOURCES[0]
                setDl({ ...dl, sourceId: next.id, zMax: Math.min(dl.zMax, next.maxNativeZoom) })
              }} disabled={Boolean(downloading)}>
                {DOWNLOAD_SOURCES.map((s) => <option key={s.id} value={s.id}>{t(`raster.source.${s.id}`, s.label)}</option>)}
              </select>
            </Field>
            <Field label={t('raster.packName', 'Pack name')} htmlFor="dl-name">
              <input id="dl-name" className="input" value={dl.name} placeholder={t('raster.packNameHint', 'e.g. Client site survey — Q3')} onChange={(e) => setDl({ ...dl, name: e.target.value })} disabled={Boolean(downloading)} />
            </Field>
            <Field label={t('raster.region', 'Region')} htmlFor="dl-region">
              <select id="dl-region" className="select" value={dl.preset} onChange={(e) => setDl({ ...dl, preset: e.target.value })} disabled={Boolean(downloading)}>
                <option value="israel">{t('raster.israel', 'Israel region — 32.5…36.8°E, 28.9…33.6°N')}</option>
                <option value="israelCore">{t('raster.israelCore', 'Israel — 34.3…35.9°E, 29.5…33.4°N')}</option>
                <option value="europe">{t('raster.europe', 'Europe (12°W…33°E, 36…71°N)')}</option>
                <option value="world">{t('raster.world', 'Whole world (zoom ≤ 5)')}</option>
                <option value="custom">{t('raster.custom', 'Custom bounds…')}</option>
              </select>
            </Field>
            {dl.preset === 'custom' && (
              <div className="form-grid-2">
                {(['west', 'south', 'east', 'north'] as const).map((k) => (
                  <Field key={k} label={t('raster.bound.' + k, k.charAt(0).toUpperCase() + k.slice(1))} htmlFor={`dl-${k}`}>
                    <input id={`dl-${k}`} type="number" step="0.5" className="input" value={dl[k]} onChange={(e) => setDl({ ...dl, [k]: Number(e.target.value) || 0 })} disabled={Boolean(downloading)} />
                  </Field>
                ))}
              </div>
            )}
            <div className="form-grid-2">
              <Field label={t('raster.zMin', 'Min zoom')} htmlFor="dl-z0">
                <select id="dl-z0" className="select" value={dl.zMin} onChange={(e) => setDl({ ...dl, zMin: Number(e.target.value) })} disabled={Boolean(downloading)}>
                  {Array.from({ length: zMaxLimit + 1 }, (_, z) => <option key={z} value={z}>{z}</option>)}
                </select>
              </Field>
              <Field label={t('raster.zMax', 'Max zoom')} htmlFor="dl-z1">
                <select id="dl-z1" className="select" value={dl.zMax} onChange={(e) => setDl({ ...dl, zMax: Math.max(Number(e.target.value), dl.zMin) })} disabled={Boolean(downloading)}>
                  {Array.from({ length: zMaxLimit + 1 }, (_, z) => <option key={z} value={z} disabled={z < dl.zMin}>{z}</option>)}
                </select>
              </Field>
            </div>
            <div className="row-between">
              <span className="t-xs t-subtle">{t('raster.estimate', 'Tiles to download')}</span>
              <span className="t-sm t-num fw-600">{estimate.toLocaleString()} {t('raster.tilesLower', 'tiles')} · ≈ {formatBytes(estimateBytes)}</span>
            </div>
            <p className="t-2xs t-subtle" style={{ margin: 0, lineHeight: 1.6 }}>
              {t('raster.providerMax', 'Provider maximum for this source: z{n}. Interruptions are resumable — saved tiles are kept.').replace('{n}', String(zMaxLimit))}
            </p>
            {downloading && (
              <div className="stack-2">
                <div className="raster-progress"><span style={{ width: `${Math.round((downloading.done / Math.max(1, downloading.total)) * 100)}%` }} /></div>
                <span className="t-xs t-subtle">{downloading.done} / {downloading.total} {t('raster.tilesLower', 'tiles')} · {Math.round((downloading.done / Math.max(1, downloading.total)) * 100)}%</span>
              </div>
            )}
            <p className="t-2xs t-subtle" style={{ lineHeight: 1.6, margin: 0 }}>
              {t('raster.optInNote', 'Tiles are fetched once from the provider and stored on this device only — after that the layer works with no connection. Satellite: public-domain NASA GIBS. Terrain: OpenTopoMap (CC-BY-SA — attribution shown on the map).')}
            </p>
          </div>
        </Modal>
      )}



      {storageBlocked && (
        <Modal
          open
          onClose={() => setStorageBlocked(null)}
          title={t('raster.storageBlockedTitle', 'This map is too large for current storage')}
          description={storageBlocked.msg}
        >
          <div className="stack gap-3">
            <p className="t-sm" style={{ margin: 0, lineHeight: 1.6 }}>
              {storageBlocked.file
                ? t('raster.storageBlockedBodyRef', 'Copying a pack this size needs more free browser storage than is currently available. You can still import it — keep the file on disk and stream tiles from it, or use one of these instead:')
                : t('raster.storageBlockedBody', 'A whole MBTiles pack of this size needs more free browser storage than is currently available. Use one of these instead:')}
            </p>
            <div className="stack gap-2">
              {storageBlocked.file && disk && (
                <button
                  className="stack"
                  style={{ gap: 0, textAlign: 'start', padding: 'var(--sp-3)', border: '1px solid var(--accent, var(--line))', borderRadius: 'var(--r-md)', background: 'var(--bg-inset)' }}
                  onClick={() => void diskImport(storageBlocked.file as File)}
                >
                  <strong className="t-sm">{t('raster.diskSave', 'Save to device disk')}</strong>
                  <span className="t-2xs t-subtle" style={{ display: 'block', marginTop: 2 }}>
                    {t('raster.diskSaveHint', 'Stores the map file on this computer’s disk through the GeoCorp server — limited only by free disk space ({free} free), and shared with every device on the network.').replace('{free}', formatBytes(disk.free))}
                  </span>
                </button>
              )}
              {storageBlocked.file && (
                <button
                  className="stack"
                  style={{ gap: 0, textAlign: 'start', padding: 'var(--sp-3)', border: '1px solid var(--line)', borderRadius: 'var(--r-md)', background: 'var(--bg-inset)' }}
                  onClick={() => void referenceImport(storageBlocked.file as File)}
                >
                  <strong className="t-sm">{t('raster.noCopy', 'Open MBTiles without copying')}</strong>
                  <span className="t-2xs t-subtle" style={{ display: 'block', marginTop: 2 }}>
                    {t('raster.noCopyHint', 'Reads the selected raster file directly for the current session — tiles are never copied into browser storage, so packs of 200 GB and larger open too. Keep the file where it is; you will be asked to reconnect it after a browser restart.')}
                  </span>
                </button>
              )}
              <button
                className="stack"
                style={{ gap: 0, textAlign: 'start', padding: 'var(--sp-3)', border: '1px solid var(--line)', borderRadius: 'var(--r-md)', background: 'var(--bg-inset)' }}
                onClick={() => { setStorageBlocked(null); setDownloadOpen(true) }}
              >
                <strong className="t-sm">{t('raster.storageDownloadRegion', 'Download a smaller region instead')}</strong>
                <span className="t-2xs t-subtle" style={{ display: 'block', marginTop: 2 }}>
                  {t('raster.storageDownloadRegionHint', 'Stream only the tiles for a bounds + zoom range you choose. Much smaller than a whole pack and stored tile-by-tile.')}
                </span>
              </button>
              <button
                className="stack"
                style={{ gap: 0, textAlign: 'start', padding: 'var(--sp-3)', border: '1px solid var(--line)', borderRadius: 'var(--r-md)', background: 'var(--bg-inset)' }}
                onClick={() => { setStorageBlocked(null); window.scrollTo({ top: 0, behavior: 'smooth' }) }}
              >
                <strong className="t-sm">{t('raster.storageFreeUp', 'Free up storage')}</strong>
                <span className="t-2xs t-subtle" style={{ display: 'block', marginTop: 2 }}>
                  {t('raster.storageFreeUpHint', 'Remove unused raster/vector layers below to reclaim space, then retry.')}
                </span>
              </button>
            </div>
          </div>
          <div className="modal__foot" style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 'var(--sp-4)' }}>
            <Button size="sm" variant="ghost" onClick={() => setStorageBlocked(null)}>{t('action.close', 'Close')}</Button>
          </div>
        </Modal>
      )}

    </main>
  )
}

/* ---------------------------------- Backup -------------------------------- */
export function Backup() {
  const t = useT()
  const toast = useToast()
  const guard = useGuardedAction()
  const { actor } = useStore()
  const onServer = backupsOnServer()
  const isAdmin = actor.roleId === 'admin'
  const [settings, setSettings] = useState(getBackupSettings)
  const [backups, setBackups] = useState<BackupEntry[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [running, setRunning] = useState(false)
  const [restoreId, setRestoreId] = useState<string | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [restoring, setRestoring] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const reload = useCallback(() => {
    void listBackups()
      .then((list) => { setBackups(list); setLoadError(null); setSettings(getBackupSettings()) })
      .catch((e: unknown) => { setLoadError(e instanceof Error ? e.message : String(e)); setBackups((prev) => prev ?? []) })
  }, [])
  useEffect(() => {
    reload()
    window.addEventListener(BACKUP_EVENT, reload)
    return () => window.removeEventListener(BACKUP_EVENT, reload)
  }, [reload])

  const fail = (e: unknown) => toast(e instanceof Error ? e.message : String(e), 'error')

  const runBackup = async () => {
    if (running) return
    setRunning(true)
    try {
      const packs = await listLayers().then((l) => l.filter((x) => !x.builtin).map((x) => x.name)).catch(() => undefined)
      await createBackup('Manual', packs)
      toast(t('backup.created'))
    } catch (e) {
      fail(e)
    } finally {
      setRunning(false)
      reload()
    }
  }

  const download = async (b: BackupEntry) => {
    try {
      downloadBlob(await backupFileBlob(b), b.name.endsWith('.json') ? b.name : `${b.name}.json`)
    } catch (e) { fail(e) }
  }

  const onImport = async (file: File | undefined) => {
    if (!file) return
    try {
      const entry = await importBackupFile(file)
      toast(t('backup.imported', { name: entry.name }, 'Backup file verified and added — {name}'))
    } catch (e) {
      fail(e)
    } finally {
      reload()
    }
  }

  const doRestore = async () => {
    if (!restoreId || restoring) return
    setRestoring(true)
    try {
      const { safety } = await restoreBackup(restoreId)
      toast(t('backup.restored', { name: safety?.name ?? '—' }, 'Backup restored — previous state kept as {name}. Reloading…'))
      window.setTimeout(() => window.location.reload(), 1200)
    } catch (e) {
      fail(e)
      setRestoring(false)
    }
    setRestoreId(null)
  }

  const doDelete = async () => {
    const id = deleteId
    setDeleteId(null)
    if (!id) return
    try { await deleteBackup(id); toast(t('backup.deleted', 'Backup deleted'), 'warning') } catch (e) { fail(e) } finally { reload() }
  }

  const saveSettings = async (next: { auto: boolean; keep?: number }) => {
    const prev = settings
    setSettings(next)
    try { setSettings(await setBackupSettings(next)) } catch (e) { setSettings(prev); fail(e) }
  }

  const latest = backups?.[0]
  const restoreTarget = backups?.find((b) => b.id === restoreId)
  const deleteTarget = backups?.find((b) => b.id === deleteId)
  const kb = (n: number) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`)
  const canChangeSettings = !onServer || isAdmin

  return (
    <main className="page">
      <PageHeader
        eyebrow={t('nav.operations')}
        title={t('nav.backup')}
        description={onServer
          ? t('backup.descriptionServer', 'Verified snapshots of all records, form fields, categories and settings, kept on the GeoCorp server and shared by every device. Map packages are listed by name.')
          : t('backup.descriptionLocal', 'Verified snapshots of records, form fields, categories and preferences, kept on this device. Map packages are listed by name — re-import their files after a restore on a new device.')}
        actions={
          <div className="row gap-2" style={{ flexWrap: 'wrap' }}>
            <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={(e) => { void onImport(e.target.files?.[0]); e.target.value = '' }} />
            <Button variant="secondary" icon="upload" onClick={() => guard('backup.restore', () => fileRef.current?.click())}>{t('backup.importFile', 'Import backup file')}</Button>
            <Button variant="primary" icon="backup" loading={running} onClick={() => guard('backup.create', () => { void runBackup() })}>{t('backup.create')}</Button>
          </div>
        }
      />
      {loadError && (
        <div className="banner" data-tone="danger" role="alert">
          <Icon name="warning" size={15} />
          <div className="flex-1">{loadError}</div>
          <Button size="sm" variant="secondary" icon="refresh" onClick={reload}>{t('save.retryNow', 'Retry now')}</Button>
        </div>
      )}
      <div className="grid-dash-3">
        <Card title={t('backup.schedule')}>
          <div className="stack-2">
            <ToggleRow
              title={t('backup.daily', 'Daily automatic backup')}
              description={onServer
                ? t('backup.dailyDescServer', 'Taken by the server once a day, whether or not any device is open')
                : t('backup.dailyDesc', 'Taken when the app starts, at most once a day, only if something changed')}
              checked={settings.auto}
              disabled={!canChangeSettings}
              onChange={(auto) => { void saveSettings({ ...settings, auto }) }}
            />
            {!canChangeSettings && <div className="t-2xs t-subtle">{t('backup.adminOnly', 'Only an administrator can change backup settings.')}</div>}
          </div>
        </Card>
        <Card title={t('backup.retention')}>
          <div className="stack-3">
            <div className="row-between t-xs">
              <span className="t-subtle">{onServer ? t('backup.keptOnServer', 'Automatic copies kept on the server') : t('backup.keptOnDevice', 'Kept on this device')}</span>
              <span className="fw-550">{t('backup.copies', { n: onServer ? settings.keep ?? 14 : BACKUP_RETENTION })}</span>
            </div>
            <div className="t-xs t-subtle">{onServer
              ? t('backup.retentionDescServer', 'Older automatic and safety copies are removed automatically. Manual and imported backups are kept until deleted.')
              : t('backup.retentionDesc', 'Older snapshots are removed automatically. Download a copy to keep one permanently.')}</div>
          </div>
        </Card>
        <Card title={t('backup.lastResult')}>
          <div className="stack-3">
            {latest ? (
              <>
                <div className="row gap-4">
                  <Icon name={latest.verified ? 'check' : 'warning'} size={14} style={{ color: latest.verified ? 'var(--success)' : 'var(--danger)' }} />
                  <span className="t-sm fw-550">{latest.verified ? t('backup.verifiedWhen', { when: relative(latest.at) }) : t('backup.unverified', 'Not verified')}</span>
                </div>
                <div className="t-xs t-subtle">{t('backup.summary', { size: kb(latest.size), n: latest.records }, '{size} · {n} records')}</div>
              </>
            ) : (
              <div className="t-xs t-subtle">{backups ? t('backup.none', 'No backups yet — create one now.') : '…'}</div>
            )}
          </div>
        </Card>
      </div>
      <Card
        title={t('backup.history')}
        actions={<Button size="sm" variant="ghost" icon="download" disabled={!latest} onClick={() => { if (latest) void download(latest) }}>{t('backup.downloadLatest')}</Button>}
        flush
      >
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>{t('backup.archive')}</th><th>{t('backup.type')}</th><th>{t('maps.size')}</th><th>{t('backup.createdCol')}</th><th>{t('backup.verified')}</th><th style={{ width: 220 }} /></tr></thead>
            <tbody>
              {(backups ?? []).length === 0 && (
                <tr><td colSpan={6} className="t-xs t-subtle" style={{ textAlign: 'center', padding: 'var(--sp-6)' }}>{backups ? t('backup.none', 'No backups yet — create one now.') : '…'}</td></tr>
              )}
              {(backups ?? []).map((b) => (
                <tr key={b.id}>
                  <td>
                    <code className="t-xs">{b.name}</code>
                    {b.createdBy && <div className="t-2xs t-subtle">{b.createdBy === 'server' ? t('backup.byServer', 'by the server') : b.createdBy}</div>}
                  </td>
                  <td><Badge tone={b.kind === 'Safety' ? 'warning' : 'neutral'}>{t(`backup.kind.${b.kind}`, b.kind === 'Safety' ? 'Before restore' : b.kind)}</Badge></td>
                  <td className="t-xs t-num">{kb(b.size)} · {b.records}</td>
                  <td className="t-xs t-muted">{relative(b.at)}</td>
                  <td>
                    {b.verified
                      ? <span className="row t-xs c-success" title={b.checksum}><Icon name="check" size={12} />{t('backup.verified')}</span>
                      : <span className="t-xs c-danger">{t('backup.unverified', 'Not verified')}</span>}
                  </td>
                  <td>
                    <div className="row gap-1">
                      <Button size="sm" variant="ghost" icon="download" onClick={() => { void download(b) }} aria-label={t('backup.download', 'Download')}>{t('backup.download', 'Download')}</Button>
                      <Button size="sm" variant="ghost" onClick={() => guard('backup.restore', () => setRestoreId(b.id))}>{t('archive.restore')}</Button>
                      {(isAdmin || !onServer) && (
                        <IconButton name="trash" size={14} label={t('backup.deleteOne', { name: b.name }, 'Delete {name}')} onClick={() => setDeleteId(b.id)} />
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <ConfirmDialog
        open={restoreId != null}
        title={t('backup.restoreTitle')}
        body={`${onServer ? t('backup.restoreBodyServer', 'A safety copy of the current data is taken first. Then this backup replaces the data on EVERY device — they reload it automatically. Unsent edits on other devices are kept as conflicts to choose from.') : t('backup.restoreBody')}${restoreTarget ? `\n\n${restoreTarget.name} · ${restoreTarget.records}` : ''}`}
        confirmLabel={t('backup.restoreConfirm')}
        onConfirm={() => { void doRestore() }}
        onCancel={() => setRestoreId(null)}
      />
      <ConfirmDialog
        open={deleteId != null}
        title={t('backup.deleteTitle', 'Delete this backup?')}
        body={`${t('backup.deleteBody', 'The archive is removed for every device. This cannot be undone.')}${deleteTarget ? `\n\n${deleteTarget.name}` : ''}`}
        confirmLabel={t('common.delete', 'Delete')}
        onConfirm={() => { void doDelete() }}
        onCancel={() => setDeleteId(null)}
      />
    </main>
  )
}

/* ------------------------------ Notifications ----------------------------- */
export function Notifications() {
  const t = useT()
  const toast = useToast()
  const navigate = useNavigate()
  const { notifications, markAllRead, actor } = useStore()
  const [tab, setTab] = useState<'all' | 'unread'>('all')
  /* Administrator-addressed records stay invisible to other roles. */
  const visible = notifications.filter((n) => !n.audience || actor.roleId === 'admin')
  const list = tab === 'unread' ? visible.filter((n) => !n.read) : visible

  return (
    <main className="page">
      <PageHeader
        eyebrow={t('nav.system')}
        title={t('nav.notifications')}
        description={t('notif.description')}
        actions={<Button variant="secondary" icon="check" onClick={() => { markAllRead(); toast(t('notif.allRead')) }}>{t('notif.markAllRead')}</Button>}
      />
      <Card flush>
        <div style={{ padding: 'var(--sp-4) var(--sp-5) 0' }}>
          <Tabs value={tab} onChange={setTab} items={[{ value: 'all', label: t('notif.all'), count: visible.length }, { value: 'unread', label: t('notif.unread'), count: visible.filter((n) => !n.read).length }]} />
        </div>
        {list.length === 0 ? (
          <div style={{ padding: 'var(--sp-8)', textAlign: 'center' }}>
            <Icon name="check" size={22} style={{ color: 'var(--success)' }} />
            <div className="t-sm" style={{ marginTop: 8, fontWeight: 550 }}>{t('notif.caughtUp')}</div>
            <div className="t-xs t-subtle">{t('notif.none')}</div>
          </div>
        ) : (
          <div>
            {list.map((n) => (
              <div key={n.id} className="notif-row" data-unread={!n.read}>
                <span className="notif-row__dot" />
                <div className="flex-1">
                  <div className="t-sm fw-550">{t(`notifItem.${n.id}.title`, n.title)}</div>
                  <div className="t-xs t-subtle mt-1">{t(`notifItem.${n.id}.body`, n.body)}</div>
                  {n.action?.kind === 'account-approval' && (
                    <div style={{ marginTop: 'var(--sp-2)' }}>
                      <ApprovalButtons accountId={n.action.accountId} name={n.action.name} size="sm" />
                    </div>
                  )}
                  {n.action?.kind === 'company-added' && (
                    <div style={{ marginTop: 'var(--sp-2)' }}>
                      <Button size="sm" variant="secondary" icon="building" onClick={() => navigate(`/companies/${(n.action as { companyId: string }).companyId}`)}>{t('notif.viewRecord')}</Button>
                    </div>
                  )}
                </div>
                <span className="t-2xs t-subtle">{relative(n.at)}</span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </main>
  )
}

/* ----------------------------------- Help --------------------------------- */
export function Help() {
  const t = useT()
  const navigate = useNavigate()
  const [open, setOpen] = useState<string | null>(null)
  const faqs = [
    { q: t('help.q1'), a: t('help.a1') },
    { q: t('help.q2'), a: t('help.a2') },
    { q: t('help.q3'), a: t('help.a3') },
    { q: t('help.q4'), a: t('help.a4') },
    { q: t('help.q5'), a: t('help.a5') },
  ]

  return (
    <main className="page">
      <PageHeader
        eyebrow={t('nav.system')}
        title={t('help.title')}
        description={t('help.description')}
      />
      <div className="help-hero">
        <div>
          <div className="t-h2">{t('help.start')}</div>
          <p className="t-sm t-muted" style={{ marginTop: 6, maxWidth: 520, lineHeight: 1.6 }}>
            {t('help.intro')}
          </p>
        </div>
        <div className="row gap-3 flex-wrap">
          <Button variant="primary" icon="building" onClick={() => navigate('/companies')}>{t('help.addCompany')}</Button>
          <Button variant="secondary" icon="map" onClick={() => navigate('/map')}>{t('help.exploreMap')}</Button>
        </div>
      </div>

      <div className="grid-dash-3">
        {[
          { icon: 'map' as const, title: t('help.mapping'), text: t('help.mappingText'), to: '/map' },
          { icon: 'list' as const, title: t('help.designing'), text: t('help.designingText'), to: '/form-builder' },
          { icon: 'sync' as const, title: t('help.offline'), text: t('help.offlineText'), to: '/sync' },
        ].map((c) => (
          <Card key={c.title} interactive>
            <span className="company-card__mark" style={{ background: 'color-mix(in oklab, var(--accent) 14%, transparent)', color: 'var(--accent)', marginBottom: 'var(--sp-3)' }}>
              <Icon name={c.icon} size={15} />
            </span>
            <div className="t-sm fw-600">{c.title}</div>
            <p className="t-xs t-subtle" style={{ marginTop: 3, lineHeight: 1.55 }}>{c.text}</p>
            <div style={{ marginTop: 'var(--sp-4)' }}>
              <Button size="sm" variant="secondary" iconRight="arrowRight" onClick={() => navigate(c.to)}>{t('help.open')}</Button>
            </div>
          </Card>
        ))}
      </div>

      <Card title={t('help.faq')} flush>
        <div>
          {faqs.map((f) => (
            <div key={f.q} className="faq" data-open={open === f.q}>
              <button className="faq__q" onClick={() => setOpen(open === f.q ? null : f.q)} aria-expanded={open === f.q}>
                <span>{f.q}</span>
                <Icon name={open === f.q ? 'chevronUp' : 'chevronDown'} size={14} />
              </button>
              {open === f.q && <div className="faq__a t-sm t-muted">{f.a}</div>}
            </div>
          ))}
        </div>
      </Card>

      <Card title={t('help.shortcuts')}>
        <div className="shortcut-grid">
          {[
            ['/', t('help.focusSearch')], ['n', t('action.newCompany')], ['Esc', t('help.closeDialog')],
            [t('help.keysThen', 'g then {k}').replace('{k}', 'd'), t('nav.dashboard')], [t('help.keysThen', 'g then {k}').replace('{k}', 'm'), t('nav.map')], ['?', t('help.showShortcuts')],
          ].map(([k, v]) => (
            <div key={k} className="row-between">
              <span className="t-xs t-muted">{v}</span>
              <span className="kbd">{k}</span>
            </div>
          ))}
        </div>
      </Card>
    </main>
  )
}
