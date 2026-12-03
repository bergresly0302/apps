import clsx from 'clsx'
import { Icon } from '../ui/Icon'
import { useT } from '../../lib/i18n'
import { useRasterLayers } from './useRasterLayers'
import { useVectorLayers } from './useVectorLayers'
import { useLayerStack } from './useLayerStack'
import { getDisplayedSide, getEnabledRasterIds, showSide, type ImagerySide } from './displaySide'

/**
 * SATELLITE / TERRAIN — the view selector of the map viewer.
 *
 *   • Radio-style VIEW selection, not show/hide: clicking a button selects
 *     that side as the displayed view (persisted
 *     `geocorp.raster.displaySide.v1`) and lights its own icon; the other
 *     side deselects. Clicking the selected side re-affirms it — the
 *     explicit vector basemap lives in the layer panel, not here;
 *   • the camera is NEVER touched — only the view selection changes, so
 *     switching sides keeps the user's pan/zoom exactly;
 *   • STRICT: only packs the user enabled («Use this map» / panel switch)
 *     are ever displayed — a side with no enabled pack is disabled with an
 *     explanatory hint, never the bundled demo on its own.
 *
 * State is device-local (enabled ids + displayed side + stack) and shared
 * with the Offline maps page and the Manage Layers panel.
 */
export function BasemapToggle({ className }: { className?: string }) {
  const t = useT()
  const { layers, activeLayer } = useRasterLayers()
  const { layers: vectorLayers } = useVectorLayers()
  /* Keep this HUD in sync with stack edits made elsewhere (subscription). */
  useLayerStack(layers, vectorLayers, activeLayer?.id ?? null)

  const side = getDisplayedSide(layers)
  const enabled = new Set(getEnabledRasterIds())
  const packExists = (kind: ImagerySide) => layers.some((l) => l.kind === kind)
  const enabledOf = (kind: ImagerySide) =>
    layers.some((l) => l.kind === kind && enabled.has(l.id) && !l.partial)
  const lit = (kind: ImagerySide) => side === kind && enabledOf(kind)

  /* View selection only — persists the side, re-gates the stack, keeps the
     camera (showSide never touches the view state). Idempotent, so clicking
     the selected side simply re-affirms the selection. */
  const select = (target: ImagerySide) => showSide(target, layers)

  const btn = (target: ImagerySide, label: string) => {
    const on = lit(target)
    const hasPack = packExists(target)
    const hasEnabled = enabledOf(target)
    const title = !hasPack
      ? t('imagery.unavailable', 'No offline pack installed — import one from Offline maps')
      : !hasEnabled
        ? t('imagery.noEnabled', 'No enabled {side} layer — turn one on with «Use this map»').replace('{side}', label)
        : on
          ? target === 'satellite'
            ? t('imagery.selectedSatellite', 'Satellite view selected')
            : t('imagery.selectedTerrain', 'Terrain view selected')
          : target === 'satellite'
            ? t('imagery.selectSatellite', 'Switch to the satellite view')
            : t('imagery.selectTerrain', 'Switch to the terrain view')
    return (
      <button
        type="button"
        className={clsx('basemap-toggle__btn', on && 'basemap-toggle__btn--on')}
        data-on={on || undefined}
        aria-pressed={on}
        disabled={!hasPack || !hasEnabled}
        title={title}
        aria-label={title}
        onClick={() => select(target)}
      >
        {/* The button's own view glyph — its rendering toggles with the
            selection (gold pill + dark icon + dot), never an eye/visibility
            symbol: this control picks WHICH view is displayed. */}
        <Icon name={target} size={13} />
        <span>{label}</span>
        {on && <span className="basemap-toggle__dot" aria-hidden="true" />}
      </button>
    )
  }

  return (
    <div className={clsx('basemap-toggle', className)} role="group" aria-label={t('imagery.toggleLabel', 'Imagery layers')}>
      {btn('satellite', t('imagery.satellite', 'SATELLITE'))}
      {btn('terrain', t('imagery.terrain', 'TERRAIN'))}
    </div>
  )
}
