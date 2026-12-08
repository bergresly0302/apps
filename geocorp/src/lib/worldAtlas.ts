/**
 * Bundled world geography (Natural Earth via world-atlas), offline.
 *
 * The 1:110m outline (≈100 KB) ships with the map code, so a map paints at
 * once. The detailed 1:50m file (≈720 KB) is its own chunk, fetched in the
 * background the first time a map opens; when it arrives every map switches
 * to it. Once fetched it is cached by the service worker like any build file.
 */
import { useEffect, useState } from 'react'
import world110 from 'world-atlas/countries-110m.json'

export interface WorldTopo { type: string; objects: { countries: object }; arcs: unknown; transform?: unknown }

let detailed: WorldTopo | null = null
let loading: Promise<WorldTopo> | null = null
const listeners = new Set<() => void>()

/** The best geography available right now. */
export const worldTopo = (): WorldTopo => detailed ?? (world110 as unknown as WorldTopo)
export const detailedWorldLoaded = (): boolean => detailed !== null

/** Fetch the 1:50m geography (once); maps repaint when it lands. */
export function loadDetailedWorld(): Promise<WorldTopo> {
  if (detailed) return Promise.resolve(detailed)
  loading ??= import('world-atlas/countries-50m.json')
    .then((m) => {
      detailed = ((m as { default?: unknown }).default ?? m) as WorldTopo
      listeners.forEach((l) => l())
      return detailed
    })
    .catch((err) => { loading = null; throw err })
  return loading
}

export function subscribeWorld(listener: () => void): () => void {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

/** React: the current geography, upgrading to 1:50m when it arrives. */
export function useWorldTopo(): WorldTopo {
  const [topo, setTopo] = useState<WorldTopo>(worldTopo)
  useEffect(() => {
    const update = () => setTopo(worldTopo())
    const off = subscribeWorld(update)
    if (!detailed) loadDetailedWorld().catch(() => { /* offline, never cached: 1:110m stays */ })
    else update()
    return off
  }, [])
  return topo
}
