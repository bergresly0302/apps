/**
 * D4 — marker clustering for the tile map, built for thousands of records.
 *
 *  1. Every company is projected once to zoom-0 world pixels (256-px world).
 *  2. Clusters are formed on a world-space grid whose cell is `cellPx` screen
 *     pixels at the current zoom, so they only change when the zoom changes —
 *     panning moves them without re-clustering, and their keys stay stable
 *     (the DOM nodes are reused instead of rebuilt every frame).
 *  3. Per frame only the clusters inside the viewport (plus a margin) are
 *     turned into screen positions and rendered.
 */
import { latToWorldY, lngToWorldX } from './tileEngine'

export interface WorldPoint { id: string; lat: number; lng: number; x: number; y: number }
export interface WorldCluster { key: string; x: number; y: number; members: WorldPoint[] }
export interface ScreenNode { key: string; x: number; y: number; members: WorldPoint[] }

export function projectPoints(items: { id: string; lat: number; lng: number }[]): WorldPoint[] {
  return items.map((c) => ({ id: c.id, lat: c.lat, lng: c.lng, x: lngToWorldX(c.lng, 0), y: latToWorldY(c.lat, 0) }))
}

/** Zoom quantised to quarter levels: pinch-zoom does not re-cluster every frame. */
export const clusterZoom = (zoom: number) => Math.round(zoom * 4) / 4

export function clusterWorld(points: WorldPoint[], zoom: number, opts: { cellPx?: number; enabled?: boolean } = {}): WorldCluster[] {
  const { cellPx = 56, enabled = true } = opts
  if (!enabled) return points.map((p) => ({ key: p.id, x: p.x, y: p.y, members: [p] }))
  const cell = cellPx / 2 ** zoom
  const grid = new Map<string, { sx: number; sy: number; members: WorldPoint[] }>()
  for (const p of points) {
    const k = `${Math.floor(p.x / cell)}:${Math.floor(p.y / cell)}`
    const g = grid.get(k)
    if (g) { g.sx += p.x; g.sy += p.y; g.members.push(p) } else grid.set(k, { sx: p.x, sy: p.y, members: [p] })
  }
  const out: WorldCluster[] = []
  for (const [k, g] of grid) {
    const n = g.members.length
    /* A lone marker keeps its record id as key (stable across zoom levels). */
    out.push({ key: n === 1 ? g.members[0].id : `c${zoom}:${k}`, x: g.sx / n, y: g.sy / n, members: g.members })
  }
  return out
}

/** Clusters inside the viewport, in screen pixels. `camX/camY` are world pixels at `zoom` (viewport centre). */
export function screenNodes(clusters: WorldCluster[], view: { zoom: number; camX: number; camY: number }, size: { w: number; h: number }, margin = 80): ScreenNode[] {
  const scale = 2 ** view.zoom
  const ox = size.w / 2 - view.camX
  const oy = size.h / 2 - view.camY
  const out: ScreenNode[] = []
  for (const c of clusters) {
    const x = c.x * scale + ox
    const y = c.y * scale + oy
    if (x < -margin || y < -margin || x > size.w + margin || y > size.h + margin) continue
    out.push({ key: c.key, x, y, members: c.members })
  }
  return out
}
