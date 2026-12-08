import { useEffect, useState } from 'react'
import {
  RASTER_EVENT, bundledLayers, getActiveRasterId, listLayers, setActiveRasterId, type RasterLayer,
} from '../../lib/rasterLayers'
import { adoptNewRasterLayers } from '../../lib/deviceView'

/**
 * Shared subscription for the offline raster (MBTiles) layers.
 *
 * Every map viewer reads its active layer through this hook, so switching the
 * basemap anywhere (map toolbar, imagery toggle, pack import) is reflected
 * everywhere else instantly via RASTER_EVENT. A stale active id (pack deleted
 * on another device/tab) is cleared back to the vector basemap.
 */
export function useRasterLayers() {
  /* Seed with the bundled packs so the toggles render usable on first paint —
     IndexedDB imports merge in when they resolve. */
  const [layers, setLayers] = useState<RasterLayer[]>(() => bundledLayers())
  const [activeId, setActiveId] = useState<string | null>(() => getActiveRasterId())

  useEffect(() => {
    let alive = true
    const sync = () => {
      void listLayers()
        .then((ls) => {
          if (!alive) return
          setLayers(ls)
          adoptNewRasterLayers(ls)
          const active = getActiveRasterId()
          if (active && !ls.some((l) => l.id === active)) setActiveRasterId(null)
          else setActiveId(active)
        })
        .catch(() => { if (alive) setLayers(bundledLayers()) })
    }
    sync()
    window.addEventListener(RASTER_EVENT, sync)
    return () => {
      alive = false
      window.removeEventListener(RASTER_EVENT, sync)
    }
  }, [])

  const activeLayer = layers.find((l) => l.id === activeId) ?? null
  return { layers, activeLayer }
}
