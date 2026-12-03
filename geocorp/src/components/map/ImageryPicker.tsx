import { Icon } from '../ui/Icon'
import { useT } from '../../lib/i18n'
import { pickLayerForKind } from '../../lib/rasterLayers'
import { CoordinatePicker } from './CoordinatePicker'
import { TileMap } from './TileMap'
import { BasemapToggle } from './BasemapToggle'
import { useRasterLayers } from './useRasterLayers'

/**
 * Imagery location picker for the company form — the same offline Satellite /
 * Terrain map used everywhere else, with click-to-place semantics.
 *
 * Clicking (or dragging) drops the WGS 84 pin; the tile pyramid, projection and
 * the Satellite ⇄ Terrain switch all come from the shared raster engine, so
 * what the user sees here matches /map, the dashboard and the detail page.
 * Falls back to the plain vector picker when no MBTiles/raster pack is
 * installed on this device.
 */
export function ImageryPicker({
  lat, lng, onChange, height = 260,
}: {
  lat: number | null
  lng: number | null
  onChange: (lat: number, lng: number) => void
  height?: number
}) {
  const t = useT()
  const { layers, activeLayer } = useRasterLayers()
  const satellite = pickLayerForKind(layers, 'satellite')
  const terrain = pickLayerForKind(layers, 'terrain')
  const imagery = layers.find((l) => l.id === activeLayer?.id && (l.kind === 'satellite' || l.kind === 'terrain')) ?? satellite ?? terrain

  const pick = (latV: number, lngV: number) =>
    onChange(Number(Math.max(-90, Math.min(90, latV)).toFixed(6)), Number(Math.max(-180, Math.min(180, lngV)).toFixed(6)))

  /* No imagery pack installed — keep the form usable with the vector picker. */
  if (!imagery) return <CoordinatePicker lat={lat} lng={lng} onChange={onChange} height={height} />

  return (
    <div className="picker">
      <div className="picker__map" style={{ height }} onClick={(e) => e.stopPropagation()}>
        <TileMap
          layer={imagery}
          companies={[]}
          categories={[]}
          statuses={[]}
          selectedId={null}
          onSelect={() => {}}
          labels={false}
          showMarkers={false}
          height={height}
          variant="compact"
          captureMode
          onCapture={(lngV, latV) => pick(latV, lngV)}
          pin={lat !== null && lng !== null ? { lat, lng } : null}
        />
        <BasemapToggle className="basemap-toggle--overlay" />
        <div className="picker__hint">
          <Icon name="pin" size={11} />
          {lat !== null && lng !== null
            ? `${lat.toFixed(6)}, ${lng.toFixed(6)}`
            : t('picker.clickToPlace', 'Click the map to place the pin')}
        </div>
      </div>
    </div>
  )
}
