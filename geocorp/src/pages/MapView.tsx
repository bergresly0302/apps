import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  Badge, Button, Card, EmptyState, IconButton, PageHeader, useDebounced, useToast,
} from '../components/ui/primitives'
import { Icon } from '../components/ui/Icon'
import { WorldMap } from '../components/map/WorldMap'
import { TileMap } from '../components/map/TileMap'
import { useRasterLayers } from '../components/map/useRasterLayers'
import { BasemapToggle } from '../components/map/BasemapToggle'
import { useLayerStack, type ResolvedOverlay } from '../components/map/useLayerStack'
import { useVectorLayers } from '../components/map/useVectorLayers'
import type { MapExporter, MapOverlay } from '../components/map/TileMap'
import { rasterizeSvgMap } from '../lib/mapExport'
import { downloadBlob } from '../lib/dataExchange'
import { DetailsPanel } from '../components/map/DetailsPanel'
import { CompanyForm } from '../components/CompanyForm'
import { markerColor } from '../components/map/geo'
import { useStore } from '../lib/store'
import { useT } from '../lib/i18n'
import { categoryLabel } from '../lib/categoryLabels'
import { money, relative } from '../lib/format'
import { statuses } from '../lib/seed'
import { statusChoices, selectOptionsFor } from '../lib/customFields'
import type { Company } from '../lib/types'
import { useGuardedAction } from '../components/ui/PermissionGate'
import { ErrorBoundary } from '../components/ui/ErrorBoundary'
import { GcpPanel } from '../components/map/GcpPanel'
import {
  loadControlPoints, saveControlPoints, loadControlPointCrs, saveControlPointCrs,
  transformPoint, type ControlPoint,
} from '../lib/georef'

/**
 * Interactive map screen.
 *
 * Layout follows the map specification: floating toolbar and synced company list
 * on the left, details panel on the right, markers + popup in the middle.
 */
export function MapView() {
  const navigate = useNavigate()
  const toast = useToast()
  const t = useT()
  const guard = useGuardedAction()
  const { companies, categories, fieldDefs, can } = useStore()
  const [params] = useSearchParams()

  const [selectedId, setSelectedId] = useState<string | null>(params.get('focus'))
  const [detailsOpen, setDetailsOpen] = useState(Boolean(params.get('focus')))
  const [listOpen, setListOpen] = useState(true)
  const [labels, setLabels] = useState(false)
  const [markersOn, setMarkersOn] = useState(true)
  const [search, setSearch] = useState('')
  const q = useDebounced(search, 160)
  const [category, setCategory] = useState('all')
  const [importance, setImportance] = useState('all')
  const [type, setType] = useState('all')
  const [status, setStatus] = useState('all')
  const [focusToken, setFocusToken] = useState(0)
  /* Locate me / Add company here (mobile-first, works on desktop too). */
  const [here, setHere] = useState<{ lat: number; lng: number; accuracy: number; token: number } | null>(null)
  const [locating, setLocating] = useState(false)
  const [addAt, setAddAt] = useState<{ lat: number; lng: number } | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Company | null>(null)
  const [gcpOpen, setGcpOpen] = useState(false)
  const [gcps, setGcps] = useState<ControlPoint[]>(() => loadControlPoints())
  const [gcpCrs, setGcpCrs] = useState<string>(() => loadControlPointCrs())
  const [captureMode, setCaptureMode] = useState(false)
  const [exporting, setExporting] = useState(false)
  const exportRef = useRef<MapExporter | null>(null)
  const stageRef = useRef<HTMLDivElement>(null)

  /* «Export image» — the current view (imagery/vector map, overlays and
     markers) as a PNG download. */
  const exportImage = async () => {
    if (exporting) return
    setExporting(true)
    try {
      const blob = activeLayer
        ? await exportRef.current?.() ?? null
        : stageRef.current ? await rasterizeSvgMap(stageRef.current) : null
      if (!blob) throw new Error('empty')
      downloadBlob(blob, `geocorp-map-${new Date().toISOString().slice(0, 10)}.png`)
      toast(t('map.exported', 'Map image saved'))
    } catch {
      toast(t('map.exportFailed', 'The map image could not be created — try again'), 'error')
    } finally {
      setExporting(false)
    }
  }

  /* Control points are device-local — persist on every change. */
  useEffect(() => { saveControlPoints(gcps) }, [gcps])

  const addGcp = (lng: number, lat: number) => {
    const src = transformPoint('EPSG:4326', gcpCrs, lng, lat)
    setGcps((pts) => [...pts, { id: crypto.randomUUID(), lng, lat, srcE: src?.[0] ?? null, srcN: src?.[1] ?? null }])
  }

  const gcpUpdatePoint = (id: string, patch: Partial<Pick<ControlPoint, 'srcE' | 'srcN'>>) =>
    setGcps((pts) => pts.map((pt) => (pt.id === id ? { ...pt, ...patch } : pt)))

  const gcpRemovePoint = (id: string) => {
    setGcps((pts) => pts.filter((pt) => pt.id !== id))
  }

  const gcpReprojectAll = (crs: string) =>
    setGcps((pts) => pts.map((pt) => {
      const src = transformPoint('EPSG:4326', crs, pt.lng, pt.lat)
      return { ...pt, srcE: src?.[0] ?? null, srcN: src?.[1] ?? null }
    }))

  const gcpChangeCrs = (crs: string) => {
    setGcpCrs(crs)
    saveControlPointCrs(crs)
    gcpReprojectAll(crs)
  }

  const { layers: rasterLayers, activeLayer } = useRasterLayers()
  const { layers: vectorLayers } = useVectorLayers()
  /* Layer stack: which overlays draw above the base, in what order, at what opacity */
  const stack = useLayerStack(rasterLayers, vectorLayers, activeLayer?.id ?? null)
  /* Unified overlay items (raster + vector) in stack order, for both renderers */
  const overlayItems = useMemo(
    (): MapOverlay[] => stack.overlays.map((o: ResolvedOverlay) =>
      o.kind === 'raster' ? { kind: 'raster', layer: o.layer, opacity: o.opacity } : { kind: 'vector', layer: o.layer, opacity: o.opacity }),
    [stack.overlays],
  )
  const vectorOverlayItems = useMemo(() => overlayItems.filter((o): o is Extract<MapOverlay, { kind: 'vector' }> => o.kind === 'vector'), [overlayItems])

  const selected = companies.find((c) => c.id === selectedId) ?? null

  /* Live from the field definitions — an option edit in the field editor
     propagates here immediately, in the definition's order. */
  const importanceOptions = useMemo(
    () => selectOptionsFor(fieldDefs, 'importance')
      ?? [...new Set(companies.map((c) => c.importance).filter(Boolean))].sort(),
    [fieldDefs, companies],
  )
  const typeOptions = useMemo(
    () => selectOptionsFor(fieldDefs, 'type')
      ?? [...new Set(companies.map((c) => c.type).filter(Boolean))].sort(),
    [fieldDefs, companies],
  )
  const clearAllFilters = () => { setSearch(''); setCategory('all'); setImportance('all'); setType('all'); setStatus('all') }

  /* Search + attribute filters drive both markers and the synced list */
  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return companies.filter((c) => {
      if (c.archived) return false
      if (category !== 'all' && c.categoryId !== category) return false
      if (importance !== 'all' && c.importance !== importance) return false
      if (type !== 'all' && c.type !== type) return false
      if (status !== 'all' && c.statusId !== status) return false
      if (!needle) return true
      return [c.name, c.city, c.address].join(' ').toLowerCase().includes(needle)
    })
  }, [companies, q, category, importance, type, status])

  const located = filtered.filter((c) => c.lat !== null && c.lng !== null)
  const unlocated = filtered.filter((c) => c.lat === null || c.lng === null)

  const focusCompany = (id: string) => {
    setSelectedId(id)
    setDetailsOpen(true)
    setFocusToken((t) => t + 1)
  }

  const locateMe = () => {
    if (!('geolocation' in navigator)) { toast(t('map.locateUnsupported', 'This browser cannot share its location.'), 'error'); return }
    if (!window.isSecureContext) { toast(t('map.locateInsecure', 'Location needs a secure (https) connection.'), 'error'); return }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false)
        const { latitude: lat, longitude: lng, accuracy } = pos.coords
        setHere((prev) => ({ lat, lng, accuracy, token: (prev?.token ?? 0) + 1 }))
      },
      (err) => {
        setLocating(false)
        const msg = err.code === err.PERMISSION_DENIED
          ? t('map.locateDenied', 'Location permission is off. Allow it for this site in the browser settings, then try again.')
          : err.code === err.TIMEOUT
            ? t('map.locateTimeout', 'Finding your location took too long. Move to open sky and try again.')
            : t('map.locateFailed', 'Your location is not available right now.')
        toast(msg, 'error', { action: { label: t('action.retry', 'Retry'), onClick: () => locateMe() } })
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 },
    )
  }
  const addHere = () => guard('companies.create', () => {
    if (!here) return
    setEditing(null)
    setAddAt({ lat: here.lat, lng: here.lng })
    setFormOpen(true)
  })

  const openEdit = (company: Company) => {
    setEditing(company)
    setFormOpen(true)
  }

  /* Keep the details panel in step with markers removed from the map */
  useEffect(() => {
    if (selectedId && !companies.some((c) => c.id === selectedId && !c.archived)) {
      setSelectedId(null)
      setDetailsOpen(false)
    }
  }, [companies, selectedId])

  /* In-map display controls, rendered inside the engines' top-right control stack
     right after the reset-view target button: Satellite ⇄ Terrain, Markers, Labels. */
  const viewerControls = (
    <div className="map-hud" role="toolbar" aria-label={t('map.displayControls', 'Map display controls')}>
      <BasemapToggle />
      <button
        className="map-hud__pill"
        data-on={Boolean(here)}
        onClick={locateMe}
        disabled={locating}
        aria-label={t('map.locateMe', 'Locate me')}
        title={t('map.locateMe', 'Locate me')}
      >
        <Icon name="target" size={14} className={locating ? 'spin' : undefined} />
        <span className="map-hud__label">{locating ? t('map.locating', 'Locating…') : t('map.locateMe', 'Locate me')}</span>
      </button>
      <button
        className="map-hud__pill"
        data-on={markersOn}
        onClick={() => setMarkersOn((v) => !v)}
        aria-pressed={markersOn}
        aria-label={t('map.markers', { n: located.length })}
        title={t('map.markers', { n: located.length })}
      >
        <Icon name={markersOn ? 'pin' : 'eyeOff'} size={14} />
        <span className="map-hud__label">{t('map.markersShort', 'Markers')}</span>
        <span className="map-hud__count" aria-hidden="true">{located.length}</span>
      </button>
      <button
        className="map-hud__pill"
        data-on={labels}
        onClick={() => setLabels((v) => !v)}
        aria-pressed={labels}
        aria-label={labels ? t('map.labelsOff') : t('map.labelsOn')}
        title={labels ? t('map.labelsOff') : t('map.labelsOn')}
      >
        <Icon name="list" size={14} />
        <span className="map-hud__label">{t('map.labelsShort', 'Labels')}</span>
      </button>
    </div>
  )

  return (
    <main className="page page--map">
      <PageHeader
        eyebrow={t('nav.map')}
        title={t('map.title')}
        description={t('map.description')}
        actions={
          <>
            <Badge tone="neutral">{t('map.onMap', { n: located.length })}</Badge>
            {unlocated.length > 0 && <Badge tone="warning">{t('map.unlocatedCount', { n: unlocated.length })}</Badge>}
            <Button variant="secondary" icon="download" loading={exporting} onClick={() => guard('data.export', () => { void exportImage() })}>{t('map.exportImage')}</Button>
            <Button variant="primary" icon="plus" onClick={() => guard('companies.create', () => { setEditing(null); setAddAt(null); setFormOpen(true) })}>{t('action.addCompany')}</Button>
          </>
        }
      />

      <div className="map-workspace" data-list={listOpen}>
        {/* ------------------------------ Toolbar ------------------------------ */}
        <Card flush className="map-toolbar-card">
          <div className="map-toolbar">
            <div className="search-field">
              <Icon name="search" size={13} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('map.findPlaceholder')}
                aria-label={t('action.search')}
              />
              {search && <IconButton name="x" label={t('action.clear')} size={12} onClick={() => setSearch('')} />}
            </div>
            <select
              className="select select--sm"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-label={t('common.category')}
            >
              <option value="all">{t('map.allCategories')}</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{categoryLabel(t, c)}</option>)}
            </select>
            <select
              className="select select--sm"
              value={importance}
              onChange={(e) => setImportance(e.target.value)}
              aria-label={t('io.attrImportance', 'Importance')}
            >
              <option value="all">{t('filter.allImportance', 'All importance')}</option>
              {importanceOptions.map((v) => <option key={v} value={v}>{t(`importance.${v}`, v)}</option>)}
            </select>
            <select
              className="select select--sm"
              value={type}
              onChange={(e) => setType(e.target.value)}
              aria-label={t('io.attrType', 'Type')}
            >
              <option value="all">{t('filter.allType', 'All types')}</option>
              {typeOptions.map((v) => <option key={v} value={v}>{t(`type.${v}`, v)}</option>)}
            </select>
            <select
              className="select select--sm"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              aria-label={t('common.status')}
            >
              <option value="all">{t('common.all', 'All')}</option>
              {statusChoices(fieldDefs, statuses, t).map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
            <div className="map-toolbar__row">
              <button
                className="map-toggle"
                onClick={() => navigate('/map-data')}
                title={t('raster.manageLayersTitle', 'Manage layers')}
                aria-label={t('raster.manageLayersTitle', 'Manage layers')}
              >
                <Icon name="layers" size={13} />
                <span style={{ maxWidth: 150, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {activeLayer ? activeLayer.name : t('raster.vector', 'Vector — Natural Earth')}
                  {stack.overlays.length > 0 ? ` +${stack.overlays.length}` : ''}
                </span>
                <Icon name="chevronRight" size={12} />
              </button>
              <button
                className="map-toggle"
                data-on={gcpOpen}
                aria-pressed={gcpOpen}
                onClick={() => setGcpOpen((v) => !v)}
                title={t('gcp.title', 'Control points & re-projection')}
              >
                <Icon name="target" size={13} />
                {t('gcp.toggle', 'Control points')}{gcps.length > 0 ? ` (${gcps.length})` : ''}
              </button>
              <button
                className="map-toggle"
                data-on={listOpen}
                onClick={() => setListOpen((v) => !v)}
                aria-pressed={listOpen}
                title={t('map.showList')}
              >
                <Icon name="layers" size={13} />
                {listOpen ? t('map.hideList') : t('map.showList')}
              </button>
            </div>
          </div>
        </Card>

        {/* --------------------------- Company list --------------------------- */}
        {listOpen && (
          <Card flush className="map-list">
            <div className="map-list__head">
              <span className="t-xs" style={{ fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.07em' }}>
                {t('nav.companies')}
              </span>
              <Badge tone="neutral">{filtered.length}</Badge>
            </div>
            {filtered.length === 0 ? (
              <div style={{ padding: 'var(--sp-4)' }}>
                <EmptyState
                  icon="search"
                  title={t('map.noResults')}
                  text={t('map.noResults')}
                  action={<Button size="sm" variant="secondary" onClick={clearAllFilters}>{t('action.clearFilters')}</Button>}
                />
              </div>
            ) : (
              <div className="map-list__scroll">
                {filtered.map((c) => {
                  const cat = categories.find((x) => x.id === c.categoryId)
                  const unlocatedRow = c.lat === null || c.lng === null
                  return (
                    <button
                      key={c.id}
                      className="map-list__item"
                      data-active={c.id === selectedId}
                      onClick={() => (unlocatedRow ? navigate(`/companies/${c.id}`) : focusCompany(c.id))}
                    >
                      <span className="map-list__dot" style={{ background: markerColor(c.categoryId) }} />
                      <span style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
                        <span className="map-list__name t-truncate">{c.name}</span>
                        <span className="map-list__meta t-truncate">
                          {unlocatedRow ? t('common.unlocated') : `${c.city} · ${categoryLabel(t, cat)}`}
                        </span>
                      </span>
                      <Icon name={unlocatedRow ? 'warning' : 'chevronRight'} size={12} style={{ color: 'var(--fg-subtle)' }} />
                    </button>
                  )
                })}
              </div>
            )}
          </Card>
        )}

        {/* -------------------------------- Map ------------------------------- */}
        <div className="map-stage" ref={stageRef} data-details={detailsOpen && Boolean(selected)}>
          {/* The map is contained on its own: if a record breaks rendering, the
              toolbar, list and details panel stay usable around it. */}
          <ErrorBoundary scope="The map" onReset={() => setSelectedId(null)}>
          {activeLayer ? (
            <TileMap
              layer={activeLayer}
              companies={filtered}
              categories={categories}
              statuses={statuses}
              selectedId={selectedId}
              onSelect={(id) => setSelectedId(id)}
              labels={labels}
              showMarkers={markersOn}
              height={620}
              focusToken={focusToken}
              suppressPopup={detailsOpen}
              onDetails={(id) => focusCompany(id)}
              onEdit={openEdit}
              canEdit={false}
              controlPoints={gcps}
              captureMode={captureMode && gcpOpen}
              onCapture={addGcp}
              controls={viewerControls}
              overlays={overlayItems}
              vectorBoundaries={stack.boundaries}
              vectorLabels={stack.labels}
              exportRef={exportRef}
              locate={here}
            />
          ) : (
          <WorldMap
            companies={filtered}
            categories={categories}
            statuses={statuses}
            selectedId={selectedId}
            /* Marker click opens the popup only — the panel opens from
               "View full details", the synced list, or the reopen bar. */
            onSelect={(id) => setSelectedId(id)}
            labels={labels}
            showMarkers={markersOn}
            height={620}
            focusToken={focusToken}
            /* The details panel supersedes the popup; showing both overlaps them */
            suppressPopup={detailsOpen}
            onDetails={(id) => focusCompany(id)}
            onEdit={openEdit}
            canEdit={false}
            controlPoints={gcps}
            captureMode={captureMode && gcpOpen}
            onCapture={addGcp}
            controls={viewerControls}
            boundaries={stack.boundaries}
            placeLabels={stack.labels}
            vectorOverlays={vectorOverlayItems}
            locate={here}
          />
          )}
          </ErrorBoundary>

          {here && (
            <div className="map-here-card" role="status">
              <Icon name="target" size={14} style={{ color: '#2563eb' }} />
              <span className="t-xs" style={{ flex: 1, minWidth: 0 }}>
                <span className="fw-600" style={{ display: 'block' }}>{t('map.youAreHere', 'You are here')}</span>
                <span className="t-subtle t-num">{here.lat.toFixed(5)}, {here.lng.toFixed(5)} · ±{Math.round(here.accuracy)} m</span>
              </span>
              {can('companies.create') && (
                <Button size="sm" variant="primary" icon="plus" onClick={addHere}>{t('map.addHere', 'Add company here')}</Button>
              )}
              <IconButton name="x" label={t('action.close')} size={13} onClick={() => setHere(null)} />
            </div>
          )}

          {/* ------------------ Control points workbench ------------------- */}
          {gcpOpen && (
            <GcpPanel
              points={gcps}
              crs={gcpCrs}
              captureMode={captureMode}
              onToggleCapture={() => setCaptureMode((v) => !v)}
              onCrsChange={gcpChangeCrs}
              onRecomputeAll={() => gcpReprojectAll(gcpCrs)}
              onUpdatePoint={gcpUpdatePoint}
              onRemovePoint={gcpRemovePoint}
              onClearAll={() => { setGcps([]); toast(t('gcp.cleared', 'Control points cleared')) }}
              onClose={() => { setGcpOpen(false); setCaptureMode(false) }}
            />
          )}

          {/* ------------------------- Details panel ------------------------- */}
          {detailsOpen && selected && (
            <ErrorBoundary scope="The details panel" onReset={() => setDetailsOpen(false)}>
            <DetailsPanel
              company={selected}
              category={categories.find((c) => c.id === selected.categoryId)}
              status={statuses.find((s) => s.id === selected.statusId)}
              onClose={() => setDetailsOpen(false)}
              onCenter={() => setFocusToken((t) => t + 1)}
              onEdit={() => openEdit(selected)}
              readOnly
            />
            </ErrorBoundary>
          )}
        </div>
      </div>

      {!detailsOpen && selected && (
        <Card className="map-reopen">
          <div className="row-between">
            <div className="row gap-3">
              <span className="map-popup__mark" style={{ background: markerColor(selected.categoryId) }}>
                {selected.name.charAt(0)}
              </span>
              <div>
                <div className="t-sm fw-550">{selected.name}</div>
                <div className="t-xs t-subtle">{selected.city} · {money(selected.revenue)} · updated {relative(selected.updatedAt)}</div>
              </div>
            </div>
            <div className="row gap-2">
              <Button size="sm" variant="secondary" icon="expand" onClick={() => setDetailsOpen(true)}>{t('action.open')}</Button>
            </div>
          </div>
        </Card>
      )}

      <CompanyForm
        open={formOpen}
        company={editing}
        at={editing ? null : addAt}
        onClose={() => { setFormOpen(false); setEditing(null); setAddAt(null) }}
        onSaved={(saved) => {
          setSelectedId(saved.id)
          setDetailsOpen(true)
          setFocusToken((t) => t + 1)
        }}
      />
    </main>
  )
}
