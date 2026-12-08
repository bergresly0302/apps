import {
  RASTER_EVENT, getActiveRasterId, setActiveRasterId,
  type RasterKind, type RasterLayer,
} from '../../lib/rasterLayers'
import { patchStackState, readState } from './useLayerStack'
import { requestLayerFocus } from '../../lib/layerFocus'
import { readStringPref, scheduleProfileSave } from '../../lib/profileFile'

/**
 * Enabled vs displayed — the two independent layer states.
 *
 *  • ENABLED («Use this map», panel switch): the user's explicit choice.
 *    Persisted in `geocorp.raster.enabled.v1`. Enabling never disables any
 *    other layer, and a layer that was never enabled is never displayed.
 *  • DISPLAYED SIDE (`geocorp.raster.displaySide.v1`): `satellite` |
 *    `terrain` | `none` — one imagery side at a time, switched exclusively
 *    by the row SATELLITE/TERRAIN segments («Display under») and the map
 *    HUD buttons. A side that was not chosen does not render, but stays
 *    enabled.
 *
 * Render rule: an enabled layer draws iff it is non-sided (kind
 * `standard`/`custom` — always available while enabled) or its side is the
 * displayed side. The imagery base is always picked among displayable
 * layers (vector basemap when none remain), so raster overlays never lose
 * their drawing surface.
 */
export type DisplaySide = 'satellite' | 'terrain' | 'none'
export type ImagerySide = 'satellite' | 'terrain'

const SIDE_KEY = 'geocorp.raster.displaySide.v1'
const ENABLED_KEY = 'geocorp.raster.enabled.v1'

const isSidedKind = (kind: RasterKind): kind is ImagerySide =>
  kind === 'satellite' || kind === 'terrain'

const dispatch = () => {
  try { window.dispatchEvent(new Event(RASTER_EVENT)) } catch { /* non-DOM */ }
}

/* ------------------------------- side ---------------------------------- */

export const getStoredSide = (): DisplaySide | null => {
  const v = readStringPref(SIDE_KEY)
  return v === 'satellite' || v === 'terrain' || v === 'none' ? v : null
}

const setStoredSide = (side: DisplaySide): boolean => {
  if (getStoredSide() === side) return false
  try { localStorage.setItem(SIDE_KEY, side) } catch { /* private mode */ }
  scheduleProfileSave()
  return true
}

/** Stored side, else derived from the current base / enabled packs (legacy sessions). */
export const getDisplayedSide = (layers: RasterLayer[]): DisplaySide => {
  const stored = getStoredSide()
  if (stored) return stored
  try {
    const base = getActiveRasterId()
    const bl = base ? layers.find((l) => l.id === base) : null
    if (bl && isSidedKind(bl.kind)) return bl.kind
  } catch { /* storage unavailable */ }
  const enabled = new Set(getEnabledRasterIds())
  if (layers.some((l) => enabled.has(l.id) && !l.partial && l.kind === 'satellite')) return 'satellite'
  if (layers.some((l) => enabled.has(l.id) && !l.partial && l.kind === 'terrain')) return 'terrain'
  return 'none'
}

/* ------------------------------ enabled -------------------------------- */

/** Enabled raster ids. First read migrates legacy state (base + visible raster overlays). */
export const getEnabledRasterIds = (): string[] => {
  try {
    const raw = localStorage.getItem(ENABLED_KEY)
    if (raw != null) {
      const parsed = JSON.parse(raw) as unknown
      return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : []
    }
  } catch { /* fall through to migration */ }
  const ids = new Set<string>()
  try { const base = getActiveRasterId(); if (base) ids.add(base) } catch { /* ignore */ }
  try {
    for (const e of readState().overlays) if (e.kind === 'raster' && e.visible) ids.add(e.id)
  } catch { /* ignore */ }
  const list = [...ids]
  try { localStorage.setItem(ENABLED_KEY, JSON.stringify(list)) } catch { /* private mode */ }
  return list
}

export const setEnabledRasterIds = (ids: string[]): void => {
  const next = JSON.stringify([...new Set(ids)])
  let before: string | null = null
  try { before = localStorage.getItem(ENABLED_KEY) } catch { /* private mode */ }
  if (before === next) return
  try { localStorage.setItem(ENABLED_KEY, next) } catch { /* private mode */ }
  scheduleProfileSave()
}

export const isRasterEnabled = (id: string): boolean => getEnabledRasterIds().includes(id)

export const enableRaster = (id: string): void => {
  const s = new Set(getEnabledRasterIds())
  s.add(id)
  setEnabledRasterIds([...s])
}

export const disableRaster = (id: string): void => {
  setEnabledRasterIds(getEnabledRasterIds().filter((x) => x !== id))
}

/** Strict gate: does this side have at least one enabled, displayable pack? */
export const hasEnabledOfSide = (side: ImagerySide, layers: RasterLayer[]): boolean => {
  const enabled = new Set(getEnabledRasterIds())
  return layers.some((l) => enabled.has(l.id) && !l.partial && l.kind === side)
}

/* ----------------------------- show side ------------------------------- */

export interface ShowSideOptions {
  /** Preferred base when the current one is not displayable (side switch). */
  preferredBase?: string
  /** Force this layer to become the base (Manage-Layers base radio). */
  forceBase?: string
  /** Pure vector basemap: hide every raster display without un-enabling it. */
  forceVector?: boolean
}

/**
 * Display `side` (one side at a time): re-gate every raster entry in the
 * shared stack, keep non-sided packs visible, and pick a displayable base
 * (vector when none remain). Nothing is ever enabled or un-enabled here.
 */
export const showSide = (side: DisplaySide, layers: RasterLayer[], opts: ShowSideOptions = {}): void => {
  const enabled = new Set(getEnabledRasterIds())
  const byId = new Map(layers.map((l) => [l.id, l]))
  const renderable = (id: string): boolean => {
    if (!enabled.has(id)) return false
    const l = byId.get(id)
    if (!l || l.partial) return false
    if (!isSidedKind(l.kind)) return true /* standard/custom: draws on any side, incl. vector mode */
    return side !== 'none' && l.kind === side
  }

  const sideChanged = setStoredSide(side)

  if (opts.forceVector) {
    /* Explicit vector basemap: pause every raster display, keep them enabled. */
    patchStackState((s) => ({
      ...s,
      overlays: s.overlays.map((e) => (e.kind === 'raster' ? { ...e, visible: false } : e)),
    }))
    if (getActiveRasterId() !== null) setActiveRasterId(null)
    if (sideChanged) dispatch()
    else dispatch() /* keep every viewer in sync regardless */
    return
  }

  patchStackState((s) => {
    const overlays = s.overlays.map((e) => (e.kind === 'raster' ? { ...e, visible: renderable(e.id) } : e))
    /* Enabled layers always have an entry so opacity/order survive side switches. */
    for (const id of enabled) {
      const l = byId.get(id)
      if (!l || l.partial) continue
      if (!overlays.some((e) => e.kind === 'raster' && e.id === id)) {
        overlays.push({ kind: 'raster', id, opacity: 0.85, visible: renderable(id) })
      }
    }
    return { ...s, overlays }
  })

  const base = getActiveRasterId()
  const pick = (): string | null => {
    if (opts.forceBase && renderable(opts.forceBase)) return opts.forceBase
    if (base && renderable(base)) return base
    if (opts.preferredBase && renderable(opts.preferredBase)) return opts.preferredBase
    const cands = [...enabled].filter((id) => renderable(id))
    return (
      cands.find((id) => { const l = byId.get(id)!; return !l.builtin && isSidedKind(l.kind) && l.kind === side }) ??
      cands.find((id) => { const l = byId.get(id)!; return isSidedKind(l.kind) && l.kind === side }) ??
      cands.find((id) => !byId.get(id)!.builtin) ??
      cands[0] ??
      null
    )
  }
  const next = pick()
  if (next !== base) setActiveRasterId(next)
  dispatch() /* side + gating changed (or base did) — refresh every viewer */
}

/* ------------------------- enable / disable ---------------------------- */

/** Turn a layer ON (never turns anything else off) and display its side. */
export const activateRaster = (layer: RasterLayer, layers: RasterLayer[]): void => {
  if (isRasterEnabled(layer.id)) return /* already on — the row button toggles off instead */
  const merged = layers.some((l) => l.id === layer.id) ? layers : [...layers, layer]
  enableRaster(layer.id)
  const side: DisplaySide = isSidedKind(layer.kind) ? layer.kind : getDisplayedSide(merged)
  /* Ask the map to fly to the layer's coverage once it is on screen. */
  requestLayerFocus(layer.id)
  showSide(side, merged, { preferredBase: layer.id })
}

/** Turn ONE layer off; every other enabled layer keeps its state and display. */
export const deactivateRaster = (id: string, layers: RasterLayer[]): void => {
  disableRaster(id)
  showSide(getDisplayedSide(layers), layers)
}
