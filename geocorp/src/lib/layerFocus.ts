/**
 * "Show me this layer" requests (spec §1.5 step 6).
 *
 * Enabling a layer — «Use this map» on the Offline maps page or the switch
 * in the Manage Layers panel — records a focus request. The main map viewer
 * consumes it when the layer is in its stack and flies to the layer's
 * bounds, so a freshly opened MBTiles is on screen immediately instead of
 * somewhere off-camera. Kept in sessionStorage so the request survives the
 * route change to /map; requests expire after a few minutes so a stale one
 * never yanks the camera later.
 */
export const LAYER_FOCUS_EVENT = 'geocorp:layer-focus'
const KEY = 'geocorp.map.focus.v1'
const TTL_MS = 5 * 60 * 1000

export const requestLayerFocus = (layerId: string): void => {
  try { sessionStorage.setItem(KEY, JSON.stringify({ id: layerId, at: Date.now() })) } catch { /* private mode */ }
  try { window.dispatchEvent(new Event(LAYER_FOCUS_EVENT)) } catch { /* non-DOM */ }
}

/** The pending focus layer id, or null (expired/absent). */
export const peekLayerFocus = (): string | null => {
  try {
    const raw = sessionStorage.getItem(KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as { id?: unknown; at?: unknown }
    if (typeof parsed.id !== 'string' || typeof parsed.at !== 'number') return null
    if (Date.now() - parsed.at > TTL_MS) {
      sessionStorage.removeItem(KEY)
      return null
    }
    return parsed.id
  } catch {
    return null
  }
}

export const clearLayerFocus = (): void => {
  try { sessionStorage.removeItem(KEY) } catch { /* private mode */ }
}

/* ------------------------- Remembered camera ---------------------------- */
/** The main map's last camera (lng/lat/zoom) — restored when the user comes
 *  back to the map in the same session instead of re-fitting the layer. */
const CAMERA_KEY = 'geocorp.map.camera.v1'

export interface SavedCamera { lng: number; lat: number; zoom: number }

export const loadCamera = (): SavedCamera | null => {
  try {
    const raw = sessionStorage.getItem(CAMERA_KEY)
    if (!raw) return null
    const c = JSON.parse(raw) as Partial<SavedCamera>
    if ([c.lng, c.lat, c.zoom].every((v) => typeof v === 'number' && Number.isFinite(v))) return c as SavedCamera
  } catch { /* corrupt — ignore */ }
  return null
}

export const saveCamera = (c: SavedCamera): void => {
  try { sessionStorage.setItem(CAMERA_KEY, JSON.stringify(c)) } catch { /* private mode */ }
}
