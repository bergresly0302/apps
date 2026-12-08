import { useEffect, useState } from 'react'
import { VECTOR_LAYERS_EVENT, listVectorLayers, type VectorOverlayLayer } from '../../lib/vectorLayers'
import { adoptNewVectorLayers } from '../../lib/deviceView'

/**
 * Shared subscription for the stackable vector overlay layers. The map page and
 * the layer panel both read the list through this hook, so imports/removals/
 * recolours anywhere are reflected everywhere instantly via VECTOR_LAYERS_EVENT.
 */
export function useVectorLayers() {
  const [layers, setLayers] = useState<VectorOverlayLayer[]>([])

  useEffect(() => {
    let alive = true
    const sync = () => {
      void listVectorLayers()
        .then((ls) => { if (alive) { setLayers(ls); adoptNewVectorLayers(ls) } })
        .catch(() => { if (alive) setLayers([]) })
    }
    sync()
    window.addEventListener(VECTOR_LAYERS_EVENT, sync)
    return () => {
      alive = false
      window.removeEventListener(VECTOR_LAYERS_EVENT, sync)
    }
  }, [])

  return { layers }
}
