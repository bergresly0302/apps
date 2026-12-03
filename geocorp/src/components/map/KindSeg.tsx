import { useT } from '../../lib/i18n'
import { Icon } from '../ui/Icon'
import { setLayerKind, type RasterLayer } from '../../lib/rasterLayers'
import { getEnabledRasterIds, hasEnabledOfSide, showSide } from './displaySide'

type Side = 'satellite' | 'terrain'

/**
 * «Display under» — SATELLITE / TERRAIN segmented buttons.
 *
 * Assigns the row's layer to that side AND switches the displayed side
 * (one imagery side at a time): clicking TERRAIN shows the enabled
 * terrain packs; enabled satellite packs stay enabled but stop rendering
 * until SATELLITE is clicked.
 *
 * STRICT: a side with no enabled pack («Use this map» / panel switch) is
 * never displayed — the click reports a hint instead of showing anything
 * the user did not enable.
 */
export function KindSeg({
  layer,
  layers,
  onStrictFail,
}: {
  layer: RasterLayer
  /** Full layer list from the parent (avoids one list subscription per row). */
  layers: RasterLayer[]
  /** Called when the clicked side has nothing enabled to display. */
  onStrictFail?: (side: Side) => void
}) {
  const t = useT()
  const title = t('layers.kindToggleTitle', 'Choose which map action displays this layer')

  const click = (side: Side) => {
    const enabled = new Set(getEnabledRasterIds())
    const layerEnabled = enabled.has(layer.id)
    /* Strict: show only what the user enabled — the row's own layer counts
       once it is assigned to this side (the assignment happens below). */
    if (!layerEnabled && !hasEnabledOfSide(side, layers)) {
      onStrictFail?.(side)
      return
    }
    if (layer.kind !== side) {
      void setLayerKind(layer.id, side) /* persists the «Display under» assignment */
    }
    const patched =
      layer.kind === side ? layers : layers.map((l) => (l.id === layer.id ? { ...l, kind: side } : l))
    showSide(side, patched, { preferredBase: layerEnabled ? layer.id : undefined })
  }

  return (
    <div className="kind-seg" role="group" aria-label={title} title={title}>
      <button type="button" className="kind-seg__btn" data-on={layer.kind === 'satellite' || undefined} aria-pressed={layer.kind === 'satellite'} onClick={() => click('satellite')}>
        <Icon name="satellite" size={10} />
        {t('imagery.satellite', 'SATELLITE')}
      </button>
      <button type="button" className="kind-seg__btn" data-on={layer.kind === 'terrain' || undefined} aria-pressed={layer.kind === 'terrain'} onClick={() => click('terrain')}>
        <Icon name="terrain" size={10} />
        {t('imagery.terrain', 'TERRAIN')}
      </button>
    </div>
  )
}
