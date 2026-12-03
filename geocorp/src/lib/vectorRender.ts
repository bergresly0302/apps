import type { FeatureCollection, Geometry } from 'geojson'

/** Colour + parse helpers shared by the canvas (TileMap) and SVG (WorldMap) overlay renderers. */

export const hexToRgba = (hex: string, alpha: number): string => {
  const m = hex.trim().replace('#', '')
  const full = m.length === 3 ? m.split('').map((c) => c + c).join('') : m.padEnd(6, '0').slice(0, 6)
  const r = parseInt(full.slice(0, 2), 16)
  const g = parseInt(full.slice(2, 4), 16)
  const b = parseInt(full.slice(4, 6), 16)
  if ([r, g, b].some(Number.isNaN)) return `rgba(249, 115, 22, ${alpha})`
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

/**
 * Parsed FeatureCollection cache — parsing a large overlay on every paint frame
 * would be wasteful; keyed by overlay id + payload size (text is immutable
 * after import — color edits don't touch it). Bounded FIFO.
 */
const cache = new Map<string, FeatureCollection<Geometry> | null>()
const CACHE_LIMIT = 24

export const parseOverlayText = (id: string, text: string): FeatureCollection<Geometry> | null => {
  const key = `${id}:${text.length}`
  const hit = cache.get(key)
  if (hit !== undefined) {
    /* LRU touch */
    cache.delete(key)
    cache.set(key, hit)
    return hit
  }
  let parsed: FeatureCollection<Geometry> | null = null
  try {
    const fc = JSON.parse(text) as FeatureCollection<Geometry>
    if (fc?.type === 'FeatureCollection' && Array.isArray(fc.features)) {
      parsed = { type: 'FeatureCollection', features: fc.features.filter((f) => f && f.geometry) }
    }
  } catch {
    parsed = null
  }
  cache.set(key, parsed)
  if (cache.size > CACHE_LIMIT) cache.delete(cache.keys().next().value as string)
  return parsed
}

export const isPolygonType = (t?: string) => t === 'Polygon' || t === 'MultiPolygon'
export const isLineType = (t?: string) =>
  t === 'LineString' || t === 'MultiLineString' || t === 'LinearRing'
export const isPointType = (t?: string) => t === 'Point' || t === 'MultiPoint'
