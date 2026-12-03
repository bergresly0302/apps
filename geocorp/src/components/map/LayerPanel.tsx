import { useRef, useState } from 'react'
import { Icon } from '../ui/Icon'
import { KindSeg } from './KindSeg'
import { Switch, useToast } from '../ui/primitives'
import { useT } from '../../lib/i18n'
import type { RasterLayer } from '../../lib/rasterLayers'
import { activateRaster, deactivateRaster, enableRaster, getDisplayedSide, getStoredSide, isRasterEnabled, setEnabledRasterIds, showSide } from './displaySide'
import { importVectorOverlayFile, removeVectorLayer, setVectorLayerColor, type VectorOverlayLayer } from '../../lib/vectorLayers'
import type { useLayerStack } from './useLayerStack'

/**
 * Floating layer panel — the map's stack manager.
 *
 * Three sections: the base map (Vector / any installed pack), raster overlays
 * drawn on top of the base in the chosen order (per-pack visibility, opacity
 * and draw position), and vector reference overlays (Natural Earth country
 * boundaries and names). Overlays and reference toggles persist on this device.
 */
export function LayerPanel({
  layers,
  vectorLayers,
  baseId,
  stack,
  overlaysEnabled = true,
  onManage,
  onClose,
  hideManage = false,
  onRequestDeletePack,
  onRequestDeleteVector,
}: {
  layers: RasterLayer[]
  vectorLayers: VectorOverlayLayer[]
  baseId: string | null
  stack: ReturnType<typeof useLayerStack>
  /** Raster overlays composite on a raster base; vector mode shows a hint instead. */
  overlaysEnabled?: boolean
  onManage: () => void
  onClose: () => void
  /** Hide the footer link (e.g. when already embedded in Offline maps). */
  hideManage?: boolean
  /** When provided, non-built-in raster rows show a delete button (permanent). */
  onRequestDeletePack?: (layer: RasterLayer) => void
  /** When provided, vector rows route their delete action here (e.g. a confirm dialog) instead of deleting immediately. */
  onRequestDeleteVector?: (layer: VectorOverlayLayer) => void
}) {
  const t = useT()
  const toast = useToast()
  const fileRef = useRef<HTMLInputElement>(null)
  const [importing, setImporting] = useState(false)
  const ready = layers.filter((l) => !l.partial)
  const partial = layers.filter((l) => l.partial)
  /* Unified draw order — raster and vector overlays share one stack */
  const orderedKeys = stack.overlayEntries.map((e) => `${e.entry.kind}:${e.entry.id}`)
  const rasterEntries = new Map(stack.overlayEntries.filter((e) => e.entry.kind === 'raster').map((e) => [e.entry.id, e]))
  const vectorEntries = new Map(stack.overlayEntries.filter((e) => e.entry.kind === 'vector').map((e) => [e.entry.id, e]))
  /* The panel lists overlays in STACK order — bottom of the list paints on
     top, matching exactly what the map draws. Un-stack-ed items keep install
     order and sit at the end. */
  const byStack = (prefix: 'raster' | 'vector') => (a: { id: string }, b: { id: string }) => {
    const ia = orderedKeys.indexOf(`${prefix}:${a.id}`)
    const ib = orderedKeys.indexOf(`${prefix}:${b.id}`)
    if (ia === -1 && ib === -1) return 0
    if (ia === -1) return 1
    if (ib === -1) return -1
    return ia - ib
  }
  const rasterOverlayIds = ready.filter((l) => l.id !== baseId).map((l) => l.id)
  const vectorOverlayIds = vectorLayers.map((l) => l.id)
  /* How many overlays are currently active — surfaced in the section headers
     so the active layer set is always obvious. */
  const activeRasterCount = ready.filter((l) => isRasterEnabled(l.id)).length
  const activeVectorCount = vectorOverlayIds.filter((id) => vectorEntries.get(id)?.entry.visible).length
  const strictHint = (side: 'satellite' | 'terrain') =>
    t('imagery.noEnabled', 'No enabled {side} layer — turn one on with «Use this map»')
      .replace('{side}', t(side === 'satellite' ? 'imagery.satellite' : 'imagery.terrain', side === 'satellite' ? 'SATELLITE' : 'TERRAIN'))
  const bulk = (kind: 'raster' | 'vector', ids: string[], visible: boolean) => {
    if (kind === 'raster') {
      if (visible) {
        /* Enable every pack; the DISPLAYED side stays the user's choice
           (derived only when none is chosen yet) — one side at a time. */
        setEnabledRasterIds(ready.map((l) => l.id))
        const raw = getStoredSide()
        const side = raw && raw !== 'none'
          ? raw
          : ready.some((l) => l.kind === 'satellite') ? 'satellite'
          : ready.some((l) => l.kind === 'terrain') ? 'terrain'
          : 'none'
        showSide(side, layers)
      } else {
        setEnabledRasterIds([])
        showSide(getDisplayedSide(layers), layers)
      }
      return
    }
    if (ids.length) stack.setOverlaysVisibility(kind, ids, visible)
  }

  const importVector = async (file: File) => {
    setImporting(true)
    try {
      const record = await importVectorOverlayFile(file)
      stack.addOverlay('vector', record.id)
      toast(t('layers.vectorImported', 'Vector layer “{name}” added ({n} features)').replace('{name}', record.name).replace('{n}', String(record.features)))
    } catch (error) {
      toast(error instanceof Error ? error.message : t('layers.vectorImportFailed', 'The overlay could not be imported'), 'error')
    } finally {
      setImporting(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  return (
    <>
      {/* click-outside scrim */}
      <div className="layer-panel__scrim" onClick={onClose} aria-hidden="true" />
      <div className="layer-panel" role="dialog" aria-label={t('layers.title', 'Layers')}>
        <div className="layer-panel__head">
          <span className="t-2xs" style={{ fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--fg-muted)', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Icon name="layers" size={13} /> {t('layers.title', 'Layers')}
          </span>
          <button className="map-ctrl" style={{ width: 24, height: 24 }} onClick={onClose} aria-label={t('action.close', 'Close')} title={t('action.close', 'Close')}>
            <Icon name="x" size={12} />
          </button>
        </div>

        <div className="layer-panel__body">
          {/* ------------------------------ Base map ------------------------------ */}
          <div className="layer-panel__section">{t('layers.base', 'Base map')}</div>
          <button className="layer-row" data-active={baseId === null || undefined} onClick={() => {
            /* Explicit vector basemap: pause every raster display without
               un-enabling anything — re-activating a layer brings it back. */
            showSide('none', layers, { forceVector: true })
          }} aria-pressed={baseId === null}>
            <span className="layer-radio" data-on={baseId === null || undefined} />
            <span className="layer-row__meta">
              <span className="t-xs layer-row__name">{t('raster.vector', 'Vector — Natural Earth')}</span>
              <span className="t-2xs t-subtle">{t('layers.vectorHint', 'Built-in · always available')}</span>
            </span>
            {baseId === null && <Icon name="check" size={13} style={{ color: 'var(--accent)' }} />}
          </button>
          {ready.map((l) => (
            <div key={l.id} className="base-row">
              <button className="layer-row" data-active={baseId === l.id || undefined} onClick={() => {
                if (baseId === l.id) return
                /* Pick this pack as the imagery base: it joins the enabled
                   set (the radio activates — spec §4) and its side becomes
                   the displayed one; every other enabled layer stays on. */
                const side = l.kind === 'satellite' || l.kind === 'terrain' ? l.kind : getDisplayedSide(layers)
                if (!isRasterEnabled(l.id)) enableRaster(l.id)
                showSide(side, layers, { forceBase: l.id })
              }} aria-pressed={baseId === l.id} style={{ flex: 1, minWidth: 0 }}>
                <span className="layer-radio" data-on={baseId === l.id || undefined} />
                <span className="layer-row__meta">
                  <span className="t-xs layer-row__name">{l.name}</span>
                  <span className="t-2xs t-subtle">{t('raster.kind.' + l.kind, l.kind)} · z{l.minZoom}–{l.maxZoom}</span>
                </span>
                {baseId === l.id && <Icon name="check" size={13} style={{ color: 'var(--accent)' }} />}
              </button>
              <KindSeg layer={l} layers={layers} onStrictFail={(side) => toast(strictHint(side), 'error')} />
              {onRequestDeletePack && (
                <button
                  className="layer-mini"
                  onClick={() => onRequestDeletePack(l)}
                  aria-label={t('layers.deletePermanent', 'Delete this layer permanently from this device')}
                  title={t('layers.deletePermanent', 'Delete this layer permanently from this device')}
                >
                  <Icon name="trash" size={12} />
                </button>
              )}
            </div>
          ))}

          {/* ----------------------------- Overlays ------------------------------ */}
          <div className="layer-panel__section">
            <span>{t('layers.overlays', 'Overlays — drawn on top')}</span>
            <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
              {activeRasterCount > 0 && <span className="layer-active-count">{t('layers.activeCount', '{n} active').replace('{n}', String(activeRasterCount))}</span>}
              {rasterOverlayIds.length > 0 && (
                <>
                  <button className="layer-bulk" onClick={() => bulk('raster', rasterOverlayIds, true)}>{t('layers.allOn', 'All on')}</button>
                  <button className="layer-bulk" onClick={() => bulk('raster', rasterOverlayIds, false)}>{t('layers.allOff', 'All off')}</button>
                </>
              )}
            </span>
          </div>
          {!overlaysEnabled && (
            <p className="t-2xs t-subtle" style={{ padding: '2px 10px 6px', lineHeight: 1.6, margin: 0 }}>
              {t('layers.vectorOnlyHint', 'Raster overlays composite on top of a raster base — choose Satellite or Terrain above to activate your overlay stack.')}
            </p>
          )}
          {overlaysEnabled && ready.filter((l) => l.id !== baseId).length === 0 && (
            <p className="t-2xs t-subtle" style={{ padding: '4px 10px 8px', lineHeight: 1.6, margin: 0 }}>
              {t('layers.empty', 'Install another raster pack (import MBTiles or download a region) to stack it here.')}
            </p>
          )}
          {overlaysEnabled && [...ready].filter((l) => l.id !== baseId).sort(byStack('raster')).map((l) => {
            const entry = rasterEntries.get(l.id)
            /* Switch = ENABLED («Use this map» state), not raw visibility —
               a side-hidden pack stays switched on until the user turns it off. */
            const on = isRasterEnabled(l.id)
            const opacity = entry?.entry.opacity ?? 0.85
            return (
              <div key={l.id} className="layer-overlay" data-on={on || undefined}>
                <div className="layer-overlay__line">
                  <Switch
                    checked={on}
                    onChange={() => (on ? deactivateRaster(l.id, layers) : activateRaster(l, layers))}
                    label={l.name}
                  />
                  <span className="layer-row__meta grow">
                    <span className="t-xs layer-row__name">{l.name}</span>
                    <span className="t-2xs t-subtle">{t('raster.kind.' + l.kind, l.kind)}{entry ? ` · ${Math.round(opacity * 100)}%` : ''}</span>
                  </span>
                  <KindSeg layer={l} layers={layers} onStrictFail={(side) => toast(strictHint(side), 'error')} />
                  {entry && (
                    <button className="layer-mini" onClick={() => deactivateRaster(l.id, layers)} aria-label={t('layers.remove', 'Remove from stack')} title={t('layers.remove', 'Remove from stack')}>
                      <Icon name="x" size={12} />
                    </button>
                  )}
                  {onRequestDeletePack && (
                    <button
                      className="layer-mini"
                      onClick={() => onRequestDeletePack(l)}
                      aria-label={t('layers.deletePermanent', 'Delete this layer permanently from this device')}
                      title={t('layers.deletePermanent', 'Delete this layer permanently from this device')}
                    >
                      <Icon name="trash" size={12} />
                    </button>
                  )}
                </div>
                {on && (
                  <input
                    type="range"
                    className="layer-opacity"
                    min={5}
                    max={100}
                    step={5}
                    value={Math.round(opacity * 100)}
                    onChange={(e) => stack.setOverlayOpacity('raster', l.id, Number(e.target.value) / 100)}
                    aria-label={t('layers.opacity', 'Opacity')}
                    title={t('layers.opacity', 'Opacity')}
                  />
                )}
              </div>
            )
          })}
          {overlaysEnabled && partial.length > 0 && (
            <button className="layer-partial" onClick={onManage}>
              <Icon name="info" size={12} />
              <span>{t('layers.partialHint', '{n} interrupted pack(s) — resume to use as overlay').replace('{n}', String(partial.length))}</span>
            </button>
          )}

          {/* ---------------------------- Vector layers ---------------------------- */}
          <div className="layer-panel__section">
            <span>{t('layers.vectorSection', 'Vector layers')}</span>
            <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
              {activeVectorCount > 0 && <span className="layer-active-count">{t('layers.activeCount', '{n} active').replace('{n}', String(activeVectorCount))}</span>}
              {vectorOverlayIds.length > 0 && (
                <>
                  <button className="layer-bulk" onClick={() => bulk('vector', vectorOverlayIds, true)}>{t('layers.allOn', 'All on')}</button>
                  <button className="layer-bulk" onClick={() => bulk('vector', vectorOverlayIds, false)}>{t('layers.allOff', 'All off')}</button>
                </>
              )}
              <button className="layer-add" onClick={() => fileRef.current?.click()} disabled={importing}>
                <Icon name="plus" size={11} /> {importing ? t('layers.vectorImporting', 'Importing…') : t('layers.vectorImport', 'Import…')}
              </button>
            </span>
          </div>
          <p className="t-2xs t-subtle" style={{ padding: '0 10px 6px', lineHeight: 1.55, margin: 0 }}>
            {t('layers.vectorFormats', 'GeoJSON · TopoJSON · KML · GPX · Shapefile — drawn over any base map, merged in this order.')}
          </p>
          {vectorLayers.length === 0 && (
            <p className="t-2xs t-subtle" style={{ padding: '2px 10px 8px', lineHeight: 1.6, margin: 0 }}>
              {t('layers.vectorEmpty', 'No vector overlays yet — import roads, boundaries, parcels or any GeoJSON-family file.')}
            </p>
          )}
          {[...vectorLayers].sort(byStack('vector')).map((l) => {
            const entry = vectorEntries.get(l.id)
            const on = Boolean(entry?.entry.visible)
            const opacity = entry?.entry.opacity ?? 0.85
            return (
              <div key={l.id} className="layer-overlay" data-on={on || undefined}>
                <div className="layer-overlay__line">
                  <Switch checked={on} onChange={() => stack.toggleOverlay('vector', l.id)} label={l.name} />
                  <input
                    type="color"
                    className="layer-color"
                    value={l.color}
                    onChange={(e) => void setVectorLayerColor(l.id, e.target.value)}
                    aria-label={t('layers.color', 'Colour')}
                    title={t('layers.color', 'Colour')}
                  />
                  <span className="layer-row__meta grow">
                    <span className="t-xs layer-row__name">{l.name}</span>
                    <span className="t-2xs t-subtle">{l.format.toUpperCase()} · {l.features.toLocaleString()} {t('layers.featuresLower', 'features')}{entry ? ` · ${Math.round(opacity * 100)}%` : ''}</span>
                  </span>
                  {entry && (
                    <button className="layer-mini" onClick={() => stack.removeOverlay('vector', l.id)} aria-label={t('layers.remove', 'Remove from stack')} title={t('layers.remove', 'Remove from stack')}>
                      <Icon name="x" size={12} />
                    </button>
                  )}
                  <button
                    className="layer-mini"
                    onClick={() => {
                      if (onRequestDeleteVector) onRequestDeleteVector(l)
                      else { stack.removeOverlay('vector', l.id); void removeVectorLayer(l.id) }
                    }}
                    aria-label={t('layers.delete', 'Delete layer')}
                    title={t('layers.delete', 'Delete layer')}
                  >
                    <Icon name="trash" size={12} />
                  </button>
                </div>
                {on && (
                  <input
                    type="range"
                    className="layer-opacity"
                    min={5}
                    max={100}
                    step={5}
                    value={Math.round(opacity * 100)}
                    onChange={(e) => stack.setOverlayOpacity('vector', l.id, Number(e.target.value) / 100)}
                    aria-label={t('layers.opacity', 'Opacity')}
                    title={t('layers.opacity', 'Opacity')}
                  />
                )}
              </div>
            )
          })}
          <input
            ref={fileRef}
            type="file"
            hidden
            data-testid="vector-overlay-input"
            accept=".geojson,.json,.topojson,.kml,.gpx,.shp,.zip,application/geo+json,application/json"
            aria-label={t('layers.vectorImport', 'Import…')}
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) void importVector(file)
            }}
          />

          {/* ----------------------------- Reference ----------------------------- */}
          <div className="layer-panel__section">{t('layers.reference', 'Reference')}</div>
          <div className="layer-check-row">
            <Switch checked={stack.boundaries} onChange={(v) => stack.setBoundaries(v)} label={t('layers.boundaries', 'Country boundaries')} />
            <span className="layer-row__meta">
              <span className="t-xs layer-row__name">{t('layers.boundaries', 'Country boundaries')}</span>
              <span className="t-2xs t-subtle">{t('layers.boundariesHint', 'Natural Earth 50m — drawn over imagery')}</span>
            </span>
          </div>
          <div className="layer-check-row">
            <Switch checked={stack.labels} onChange={(v) => stack.setLabels(v)} label={t('layers.labels', 'Country names')} />
            <span className="layer-row__meta">
              <span className="t-xs layer-row__name">{t('layers.labels', 'Country names')}</span>
              <span className="t-2xs t-subtle">{t('layers.labelsHint', 'Atlas-style — only labels that fit')}</span>
            </span>
          </div>
        </div>

        {!hideManage && (
          <div className="layer-panel__foot">
            <button className="t-xs layer-manage" onClick={onManage}>
              <Icon name="settings" size={12} /> {t('raster.manage', 'Manage offline maps…')}
            </button>
          </div>
        )}
      </div>
    </>
  )
}
