/**
 * Per-device map view, shared layers.
 *
 * Layers themselves (map packs, overlays, basemaps) live on the GeoCorp
 * server and every device lists all of them. What each device SHOWS — which
 * layers are switched on, Satellite or Terrain, the base pack, the custom
 * basemap — is that device's own choice, so a phone switching to Satellite
 * no longer changes the desktop.
 *
 * A layer that appears on the server and that this device has never seen
 * before (including every server layer on a device's first start) is switched
 * on automatically, so new shared layers are visible everywhere without any
 * step; after that, each device's own on/off choice is kept.
 */
import type { RasterLayer } from './rasterLayers'
import type { VectorOverlayLayer } from './vectorLayers'
import { activateRaster } from '../components/map/displaySide'
import { patchStackState } from '../components/map/useLayerStack'

const KNOWN_RASTER_KEY = 'geocorp.view.knownRaster.v1'
const KNOWN_VECTOR_KEY = 'geocorp.view.knownVector.v1'

/** Map-view keys that belong to ONE device (never synced). */
export const DEVICE_VIEW_KEYS = new Set([
  'geocorp.raster.stack.v1',
  'geocorp.raster.enabled.v1',
  'geocorp.raster.displaySide.v1',
  'geocorp.raster.active.v1',
  'geocorp.basemap.active.v1',
])

const readKnown = (key: string): Set<string> => {
  try {
    const raw = localStorage.getItem(key)
    const v = raw ? (JSON.parse(raw) as unknown) : []
    return new Set(Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [])
  } catch {
    return new Set()
  }
}
const writeKnown = (key: string, ids: Set<string>) => {
  try { localStorage.setItem(key, JSON.stringify([...ids])) } catch { /* private mode */ }
}

/** Switch on server map packs this device has not seen yet. */
export function adoptNewRasterLayers(layers: RasterLayer[]): void {
  const known = readKnown(KNOWN_RASTER_KEY)
  const fresh = layers.filter((l) => l.source === 'server' && !l.partial && !known.has(l.id))
  if (!fresh.length) return
  for (const l of fresh) known.add(l.id)
  writeKnown(KNOWN_RASTER_KEY, known)
  for (const l of fresh) {
    try { activateRaster(l, layers) } catch { /* a layer that cannot display stays listed */ }
  }
}

/** Show shared overlays this device has not seen yet. */
export function adoptNewVectorLayers(layers: VectorOverlayLayer[]): void {
  const known = readKnown(KNOWN_VECTOR_KEY)
  const fresh = layers.filter((l) => l.shared && !known.has(l.id))
  if (!fresh.length) return
  for (const l of fresh) known.add(l.id)
  writeKnown(KNOWN_VECTOR_KEY, known)
  patchStackState((s) => {
    const overlays = [...s.overlays]
    for (const l of fresh) {
      if (!overlays.some((e) => e.kind === 'vector' && e.id === l.id)) overlays.push({ kind: 'vector', id: l.id, opacity: 0.85, visible: true })
    }
    return { ...s, overlays }
  })
}

/** Mark a layer this device created as known (it was switched on by the import itself). */
export function markLayerKnown(kind: 'raster' | 'vector', id: string): void {
  const key = kind === 'raster' ? KNOWN_RASTER_KEY : KNOWN_VECTOR_KEY
  const known = readKnown(key)
  if (known.has(id)) return
  known.add(id)
  writeKnown(key, known)
}
