import { useCallback, useEffect, useMemo, useState } from 'react'
import { setActiveRasterId, type RasterLayer } from '../../lib/rasterLayers'
import type { VectorOverlayLayer } from '../../lib/vectorLayers'
import { scheduleProfileSave } from '../../lib/profileFile'

/**
 * Unified layer stack — which overlays draw above the base map, in what order,
 * at what opacity, plus the vector reference overlays (country boundaries /
 * names). Both raster packs and vector overlay layers (GeoJSON-family) live in
 * ONE ordered stack: the array order is the draw order — entries[0] paints
 * first (bottom), the last entry paints on top. The base map always paints
 * underneath everything. Persisted to localStorage.
 *
 * Entries written by earlier versions ({id, opacity, visible} — raster only)
 * are migrated transparently.
 */

export type StackKind = 'raster' | 'vector'
export interface StackEntry { kind: StackKind; id: string; opacity: number; visible: boolean }
export interface LayerStackState { overlays: StackEntry[]; boundaries: boolean; labels: boolean }
export type ResolvedOverlay =
  | { kind: 'raster'; layer: RasterLayer; opacity: number }
  | { kind: 'vector'; layer: VectorOverlayLayer; opacity: number }

export interface ResolvedEntry {
  entry: StackEntry
  layer: RasterLayer | VectorOverlayLayer | null
}

const KEY = 'geocorp.raster.stack.v1'

const DEFAULT_STATE: LayerStackState = { overlays: [], boundaries: true, labels: true }

const clampOpacity = (v: number) => (Number.isFinite(v) ? Math.min(1, Math.max(0.05, v)) : 0.85)
const rawReadState = (): LayerStackState => {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return DEFAULT_STATE
    const parsed = JSON.parse(raw) as Partial<LayerStackState> & { overlays?: Array<Partial<StackEntry> & { id: string }> }
    return {
      overlays: Array.isArray(parsed.overlays)
        ? parsed.overlays
            .filter((e) => e && typeof e.id === 'string')
            .map((e) => ({
              kind: e.kind === 'vector' ? 'vector' : 'raster',
              id: String(e.id),
              opacity: clampOpacity(Number(e.opacity)),
              visible: Boolean(e.visible ?? true),
            }))
        : [],
      boundaries: parsed.boundaries !== false,
      labels: parsed.labels !== false,
    }
  } catch {
    return DEFAULT_STATE
  }
}
/** Sibling hook instances (map HUD, map renderers, the manager) share one stack —
 *  a tiny event bus keeps them all in sync, mirroring the RASTER/BASEMAP pattern. */
export const STACK_EVENT = 'geocorp:raster-stack'

/** Read the persisted stack directly (enable-state migration, display gating). */
export const readState = (): LayerStackState => rawReadState()

/** Atomically patch the persisted stack and notify every hook instance. */
export const patchStackState = (fn: (s: LayerStackState) => LayerStackState): void => {
  writeState(fn(rawReadState()))
}

const writeState = (state: LayerStackState) => {
  const next = JSON.stringify(state)
  let before: string | null = null
  try { before = localStorage.getItem(KEY) } catch { /* private mode */ }
  if (before === next) return
  try { localStorage.setItem(KEY, next) } catch { /* private mode */ }
  /* shared with every device on the network + restored after a reload */
  scheduleProfileSave()
  try { window.dispatchEvent(new Event(STACK_EVENT)) } catch { /* non-DOM env */ }
}

export function useLayerStack(layers: RasterLayer[], vectorLayers: VectorOverlayLayer[], baseId: string | null) {
  const [state, setState] = useState<LayerStackState>(readState)

  /* Keep this instance in sync when ANOTHER instance mutates the shared stack */
  useEffect(() => {
    const sync = () => {
      const fresh = readState()
      setState((cur) => (JSON.stringify(cur) === JSON.stringify(fresh) ? cur : fresh))
    }
    window.addEventListener(STACK_EVENT, sync)
    return () => window.removeEventListener(STACK_EVENT, sync)
  }, [])

  useEffect(() => { writeState(state) }, [state])

  const rasterById = useMemo(() => new Map(layers.map((l) => [l.id, l])), [layers])
  const vectorById = useMemo(() => new Map(vectorLayers.map((l) => [l.id, l])), [vectorLayers])

  /* Invariant: raster overlays only draw above an imagery base, so a VISIBLE
     raster overlay implies a base id. State persisted by earlier builds (or a
     base layer that disappeared) could leave activations with no base —
     promote the bottom-most one so nothing the user activated is lost.
     Nothing new is activated: only existing, listed, non-partial overlays
     are promoted. */
  useEffect(() => {
    if (baseId) return
    const next = state.overlays.find((e) => {
      if (e.kind !== 'raster' || !e.visible) return false
      const l = rasterById.get(e.id)
      return Boolean(l) && !l!.partial
    })
    if (!next) return
    setState((s) => ({ ...s, overlays: s.overlays.filter((e) => !(e.kind === 'raster' && e.id === next.id)) }))
    setActiveRasterId(next.id)
  }, [baseId, state.overlays, rasterById])

  /** Resolved, visible overlays in draw order (base pack can't double-draw itself). */
  const overlays = useMemo(
    (): ResolvedOverlay[] =>
      state.overlays
        .map((entry): ResolvedOverlay | null => {
          if (!entry.visible) return null
          if (entry.kind === 'raster') {
            const layer = rasterById.get(entry.id)
            if (!layer || layer.partial || layer.id === baseId) return null
            return { kind: 'raster', layer, opacity: entry.opacity }
          }
          const layer = vectorById.get(entry.id)
          if (!layer) return null
          return { kind: 'vector', layer, opacity: entry.opacity }
        })
        .filter((v): v is ResolvedOverlay => v !== null),
    [state.overlays, rasterById, vectorById, baseId],
  )

  /** All entries with their layer resolved — for the panel's list (draw order). */
  const overlayEntries = useMemo(
    (): ResolvedEntry[] =>
      state.overlays
        .map((entry): ResolvedEntry => ({
          entry,
          layer: entry.kind === 'raster' ? rasterById.get(entry.id) ?? null : vectorById.get(entry.id) ?? null,
        }))
        .filter((v) => v.layer !== null && !(v.layer as RasterLayer).partial),
    [state.overlays, rasterById, vectorById],
  )

  const toggleOverlay = useCallback((kind: StackKind, id: string) => {
    setState((s) => {
      const existing = s.overlays.find((e) => e.kind === kind && e.id === id)
      if (existing) {
        return { ...s, overlays: s.overlays.map((e) => (e.kind === kind && e.id === id ? { ...e, visible: !e.visible } : e)) }
      }
      return { ...s, overlays: [...s.overlays, { kind, id, opacity: 0.85, visible: true }] }
    })
  }, [])

  const addOverlay = useCallback((kind: StackKind, id: string, opacity = 0.85) => {
    setState((s) => {
      if (s.overlays.some((e) => e.kind === kind && e.id === id)) {
        return { ...s, overlays: s.overlays.map((e) => (e.kind === kind && e.id === id ? { ...e, visible: true } : e)) }
      }
      return { ...s, overlays: [...s.overlays, { kind, id, opacity, visible: true }] }
    })
  }, [])

  const setOverlayOpacity = useCallback((kind: StackKind, id: string, opacity: number) => {
    setState((s) => ({
      ...s,
      overlays: s.overlays.map((e) => (e.kind === kind && e.id === id ? { ...e, opacity: clampOpacity(opacity) } : e)),
    }))
  }, [])

  const moveOverlay = useCallback((kind: StackKind, id: string, delta: -1 | 1) => {
    setState((s) => {
      const index = s.overlays.findIndex((e) => e.kind === kind && e.id === id)
      const target = index + delta
      if (index < 0 || target < 0 || target >= s.overlays.length) return s
      const next = [...s.overlays]
      const [item] = next.splice(index, 1)
      next.splice(target, 0, item)
      return { ...s, overlays: next }
    })
  }, [])

  const removeOverlay = useCallback((kind: StackKind, id: string) => {
    setState((s) => ({ ...s, overlays: s.overlays.filter((e) => !(e.kind === kind && e.id === id)) }))
  }, [])

  /** Bulk visibility — used by the manager's «All on / All off» quick actions. */
  const setOverlaysVisibility = useCallback((kind: StackKind, ids: string[], visible: boolean) => {
    setState((s) => {
      const entries = [...s.overlays]
      for (const id of ids) {
        const idx = entries.findIndex((e) => e.kind === kind && e.id === id)
        if (idx >= 0) entries[idx] = { ...entries[idx], visible }
        else if (visible) entries.push({ kind, id, opacity: 0.85, visible: true })
      }
      return { ...s, overlays: entries }
    })
  }, [])

  const setBoundaries = useCallback((v: boolean) => setState((s) => ({ ...s, boundaries: v })), [])
  const setLabels = useCallback((v: boolean) => setState((s) => ({ ...s, labels: v })), [])

  return {
    overlays,
    overlayEntries,
    boundaries: state.boundaries,
    labels: state.labels,
    toggleOverlay,
    setOverlaysVisibility,
    addOverlay,
    setOverlayOpacity,
    moveOverlay,
    removeOverlay,
    setBoundaries,
    setLabels,
  }
}
