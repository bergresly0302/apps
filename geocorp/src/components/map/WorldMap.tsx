import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useDevicePrefs } from '../../lib/devicePrefs'
import clsx from 'clsx'
import { geoGraticule10, geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import type { FeatureCollection, Geometry } from 'geojson'
import world from 'world-atlas/countries-50m.json'
import { Icon } from '../ui/Icon'
import { MapPopup } from './MapPopup'
import {
  BASE, MAX_K, MIN_K, clusterPoints, defaultView, fittedProjection, initialOf, markerColor,
  metresPerPixel, project, projectionFor, scaleBar, setBaseProjection, unproject, zoomLevel, type Frame, type View,
} from './geo'
import { BASEMAP_EVENT, getActiveBasemap, setActiveBasemapId } from '../../lib/basemap'
import { GcpPins } from './GcpPins'
import { lngLatToWebMercator, type ControlPoint } from '../../lib/georef'
import type { Category, Company, StatusDef } from '../../lib/types'
import { useT } from '../../lib/i18n'
import { categoryLabel } from '../../lib/categoryLabels'
import { parseOverlayText, hexToRgba, isPolygonType, isLineType, isPointType } from '../../lib/vectorRender'

type TopoObject = Parameters<typeof feature>[1]

/**
 * Offline vector map.
 *
 * Geography ships in the bundle (world-atlas TopoJSON), so nothing hits the
 * network. Markers, clusters and the popup are absolutely-positioned HTML over
 * one SVG basemap, which keeps marker sizes in real CSS pixels and lets the
 * popup host a live image gallery.
 */

interface Props {
  companies: Company[]
  categories: Category[]
  statuses: StatusDef[]
  selectedId: string | null
  onSelect: (id: string | null) => void
  labels: boolean
  showMarkers?: boolean
  height?: number
  /** Preview mode hides the popup, controls and interaction chrome. */
  variant?: 'full' | 'preview'
  /** Recentre whenever this token changes (used by the synced list and Center). */
  focusToken?: number
  onDetails?: (id: string) => void
  onEdit?: (company: Company) => void
  canEdit?: boolean
  suppressPopup?: boolean
  /** Extra in-map controls rendered in the top-right stack, after the reset/target button. */
  controls?: React.ReactNode
  /** Control points captured on the canvas (persisted by the caller). */
  controlPoints?: ControlPoint[]
  /** When true, a canvas click drops a control point instead of clearing selection. */
  captureMode?: boolean
  onCapture?: (lng: number, lat: number) => void
  /** Country borders — matches the vector reference overlay toggle. */
  boundaries?: boolean
  /** Country name labels — matches the vector reference overlay toggle. */
  placeLabels?: boolean
  /** Stackable vector overlays (GeoJSON-family), drawn above the basemap in order. */
  vectorOverlays?: { layer: { id: string; name: string; color: string; text: string }; opacity: number }[]
  /** The device position (Locate me): drawn as a blue dot; the map recentres when `token` changes. */
  locate?: { lat: number; lng: number; token: number; accuracyPx?: number } | null
}

export function WorldMap({
  companies, categories, statuses, selectedId, onSelect, labels,
  showMarkers = true, height = 560, variant = 'full', focusToken = 0,
  onDetails, onEdit, canEdit = true, suppressPopup = false,
  controlPoints = [], captureMode = false, onCapture, controls,
  boundaries = true, placeLabels = true, vectorOverlays = [], locate = null,
}: Props) {
  const t = useT()
  const hostRef = useRef<HTMLDivElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const [frame, setFrame] = useState<Frame>({ w: BASE.width, h: BASE.height, scale: 1, ox: 0, oy: 0 })
  const [view, setView] = useState<View>(defaultView)
  const [hover, setHover] = useState<{ id: string; x: number; y: number } | null>(null)
  const [cursor, setCursor] = useState<{ lat: number; lng: number } | null>(null)
  const [fullscreen, setFullscreen] = useState(false)
  const [showHint, setShowHint] = useState(true)
  const drag = useRef<{ x: number; y: number; vx: number; vy: number; moved: boolean } | null>(null)

  /* Custom basemap (offline, uploaded by the user). Null = bundled Natural Earth. */
  const [customFc, setCustomFc] = useState<FeatureCollection<Geometry> | null>(null)
  const [customName, setCustomName] = useState<string | null>(null)
  useEffect(() => {
    let alive = true
    const load = () => {
      void getActiveBasemap().then((record) => {
        if (!alive) return
        try {
          setCustomFc(record ? (JSON.parse(record.text) as FeatureCollection<Geometry>) : null)
          setCustomName(record?.name ?? null)
        } catch {
          setCustomFc(null)
          setCustomName(null)
        }
      })
    }
    load()
    window.addEventListener(BASEMAP_EVENT, load)
    return () => {
      alive = false
      window.removeEventListener(BASEMAP_EVENT, load)
    }
  }, [])

  /* One projection for basemap AND markers — set during render, before any memo
     that reads `project`, so both always agree on coordinates. */
  const basemapProjection = useMemo(
    () => (customFc ? fittedProjection(customFc) : projectionFor(BASE.width, BASE.height)),
    [customFc],
  )
  useMemo(() => setBaseProjection(customFc ? basemapProjection : null), [basemapProjection, customFc])

  /* ------------------------------ Basemap paths ----------------------------- */
  const { land, borders, graticule, labelCandidates } = useMemo(() => {
    const topo = world as unknown as { objects: { countries: TopoObject } }
    const bundled = feature(topo as never, topo.objects.countries as never) as unknown as FeatureCollection<Geometry & { properties?: { name?: string } }>
    const fc = (customFc ?? bundled) as FeatureCollection<Geometry & { properties?: { name?: string } }>
    const path = geoPath(basemapProjection)
    const labelCandidates: { name: string; x: number; y: number; w: number; h: number; area: number }[] = []
    for (const f of fc.features) {
      const name = f.properties?.name
      if (!name) continue
      const b = path.bounds(f)
      const w = b[1][0] - b[0][0]
      const h = b[1][1] - b[0][1]
      if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) continue
      const [x, y] = path.centroid(f)
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue
      labelCandidates.push({ name, x, y, w, h, area: w * h })
    }
    labelCandidates.sort((a, b) => b.area - a.area)
    return {
      land: path(fc) ?? '',
      borders: fc.features.map((f) => path(f) ?? '').join(' '),
      graticule: path(geoGraticule10()) ?? '',
      labelCandidates,
    }
  }, [customFc, basemapProjection])

  /* Country labels: only those wide enough to read at the current zoom — an
     atlas-style hierarchy that scales from world view (only big countries) to
     street level (everything labelled). */
  const countryLabels = useMemo(
    () => labelCandidates.filter((l) => l.w * view.k >= 78 && l.h * view.k >= 26).slice(0, 130),
    [labelCandidates, view.k],
  )

  /* Vector overlays — paths in basemap space, scaled by the parent <g> */
  const overlayShapes = useMemo(
    () =>
      vectorOverlays
        .map((item) => {
          const fc = parseOverlayText(item.layer.id, item.layer.text)
          if (!fc) return null
          const color = item.layer.color || '#f97316'
          const path = geoPath(basemapProjection)
          const polygons = fc.features.filter((f) => isPolygonType(f.geometry?.type))
          const lines = fc.features.filter((f) => isLineType(f.geometry?.type))
          const points = fc.features.filter((f) => isPointType(f.geometry?.type))
          const project = (c: number[]): [number, number] | null => {
            const p = basemapProjection(c as [number, number])
            return p && Number.isFinite(p[0]) && Number.isFinite(p[1]) ? [p[0], p[1]] : null
          }
          return {
            id: item.layer.id,
            color,
            opacity: item.opacity,
            polyPath: polygons.length ? path({ type: 'FeatureCollection', features: polygons } as never) ?? '' : '',
            linePath: lines.length ? path({ type: 'FeatureCollection', features: lines } as never) ?? '' : '',
            points: points.flatMap((f) => {
              const g = f.geometry as { type: string; coordinates: number[] | number[][] } | null
              const coords = g?.type === 'MultiPoint' ? (g.coordinates as number[][]) : [g?.coordinates as number[]]
              return coords.map(project).filter((p): p is [number, number] => p !== null)
            }),
          }
        })
        .filter((v): v is NonNullable<typeof v> => v !== null),
    [vectorOverlays, basemapProjection],
  )

  /* --------------------------- Container measurement ------------------------ */
  useEffect(() => {
    const el = hostRef.current
    if (!el) return
    const measure = () => {
      const { width, height: h } = el.getBoundingClientRect()
      if (!width || !h) return
      const scale = Math.max(width / BASE.width, h / BASE.height)
      setFrame({
        w: width,
        h,
        scale,
        ox: (width - BASE.width * scale) / 2,
        oy: (h - BASE.height * scale) / 2,
      })
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [height])

  /* ------------------------------- Projection ------------------------------- */
  const toScreen = useCallback(
    (x: number, y: number, v: View = view) => {
      const sx = (x * v.k + v.x) * frame.scale + frame.ox
      const sy = (y * v.k + v.y) * frame.scale + frame.oy
      return [sx, sy] as const
    },
    [view, frame],
  )

  const placed = useMemo(
    () =>
      companies
        .filter((c): c is Company & { lat: number; lng: number } => c.lat !== null && c.lng !== null)
        .map((c) => {
          const [x, y] = project(c.lat, c.lng)
          return { id: c.id, lat: c.lat, lng: c.lng, x, y }
        }),
    [companies],
  )

  const { clustering } = useDevicePrefs()
  const nodes = useMemo(
    () => (variant === 'preview' ? [] : clusterPoints(placed, view, frame.scale, clustering ? undefined : 1)),
    [placed, view, frame.scale, variant, clustering],
  )

  /* Preview mode renders one node per company for a calm, uncluttered map */
  const previewNodes = useMemo(
    () => placed.map((p) => ({ key: p.id, x: p.x, y: p.y, members: [p] })),
    [placed],
  )
  const renderNodes = variant === 'preview' ? previewNodes : nodes

  const byId = useMemo(() => new Map(companies.map((c) => [c.id, c])), [companies])
  const catById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories])
  const statusById = useMemo(() => new Map(statuses.map((s) => [s.id, s])), [statuses])

  const selected = selectedId ? byId.get(selectedId) ?? null : null

  /* --------------------------------- Zooming -------------------------------- */
  const zoomAt = useCallback((factor: number, clientX?: number, clientY?: number) => {
    const host = hostRef.current
    if (!host) return
    const rect = host.getBoundingClientRect()
    const px = clientX !== undefined ? clientX - rect.left : rect.width / 2
    const py = clientY !== undefined ? clientY - rect.top : rect.height / 2
    setView((v) => {
      const k = Math.min(MAX_K, Math.max(MIN_K, v.k * factor))
      const ratio = k / v.k
      // Screen → viewBox, scale about the pointer so the geography stays put
      const bx = (px - frame.ox) / frame.scale
      const by = (py - frame.oy) / frame.scale
      return { k, x: bx - (bx - v.x) * ratio, y: by - (by - v.y) * ratio }
    })
  }, [frame])

  const centerOn = useCallback((lat: number, lng: number, k = Math.max(view.k, 14)) => {
    const [x, y] = project(lat, lng)
    setView({ k, x: BASE.width / 2 - x * k, y: BASE.height / 2 - y * k })
  }, [view.k])

  const reset = () => setView(defaultView())

  /* Centre on the selection when the parent asks (list click, Center button) */
  /* useRef(0): a mount-time focusToken must not be swallowed */
  const lastFocus = useRef(0)
  useEffect(() => {
    if (focusToken === lastFocus.current) return
    lastFocus.current = focusToken
    const c = selectedId ? byId.get(selectedId) : undefined
    if (c && c.lat !== null && c.lng !== null) centerOn(c.lat, c.lng)
  }, [focusToken, selectedId, byId, centerOn])

  const lastLocate = useRef(0)
  useEffect(() => {
    if (!locate || locate.token === lastLocate.current) return
    lastLocate.current = locate.token
    centerOn(locate.lat, locate.lng, Math.max(view.k, 24))
  }, [locate, centerOn, view.k])

  /* -------------------------------- Panning -------------------------------- */
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 || variant === 'preview') return
    drag.current = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y, moved: false }
  }

  const clientToLngLat = (clientX: number, clientY: number) => {
    const host = hostRef.current
    if (!host) return null
    const rect = host.getBoundingClientRect()
    const bx = (clientX - rect.left - frame.ox) / frame.scale
    const by = (clientY - rect.top - frame.oy) / frame.scale
    const [lat, lng] = unproject((bx - view.x) / view.k, (by - view.y) / view.k)
    return { lat, lng }
  }

  const onPointerMove = (e: React.PointerEvent) => {
    const ll = clientToLngLat(e.clientX, e.clientY)
    if (ll) setCursor(ll)
    const d = drag.current
    if (!d) return
    const dx = e.clientX - d.x
    const dy = e.clientY - d.y
    if (!d.moved) {
      if (Math.hypot(dx, dy) < 4) return
      d.moved = true
      ;(e.currentTarget as Element).setPointerCapture(e.pointerId)
    }
    setView((v) => ({ ...v, x: d.vx + dx / frame.scale, y: d.vy + dy / frame.scale }))
  }

  const endDrag = () => {
    window.setTimeout(() => { drag.current = null }, 0)
  }

  /* Native non-passive wheel listener — React registers wheel handlers as
     passive, where preventDefault() is ignored and the page would scroll. */
  useEffect(() => {
    const el = hostRef.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      if (variant === 'preview') return /* inert previews let the page scroll */
      e.preventDefault()
      zoomAt(e.deltaY < 0 ? 1.2 : 1 / 1.2, e.clientX, e.clientY)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [variant, zoomAt])

  const onSvgClick = (e: React.MouseEvent) => {
    if (drag.current?.moved) return
    if (captureMode && onCapture) {
      const ll = clientToLngLat(e.clientX, e.clientY)
      if (ll) onCapture(ll.lng, ll.lat)
      return
    }
    onSelect(null)
  }

  /* Keyboard pan/zoom for the map surface */
  const onKeyDown = (e: React.KeyboardEvent) => {
    const step = 60 / view.k
    switch (e.key) {
      case '+': case '=': e.preventDefault(); zoomAt(1.3); break
      case '-': e.preventDefault(); zoomAt(1 / 1.3); break
      case 'ArrowLeft': e.preventDefault(); setView((v) => ({ ...v, x: v.x + step })); break
      case 'ArrowRight': e.preventDefault(); setView((v) => ({ ...v, x: v.x - step })); break
      case 'ArrowUp': e.preventDefault(); setView((v) => ({ ...v, y: v.y + step })); break
      case 'ArrowDown': e.preventDefault(); setView((v) => ({ ...v, y: v.y - step })); break
      default: break
    }
  }

  const markersVisible = showMarkers
  const selectedPlaced = selected && selected.lat !== null && selected.lng !== null ? selected : null
  const popupAnchor = selectedPlaced && !suppressPopup ? toScreen(...project(selectedPlaced.lat!, selectedPlaced.lng!)) : null

  const bar = scaleBar(view.k, frame.scale, 48)
  const mpp = metresPerPixel(view.k, frame.scale, 48)

  return (
    <div
      ref={hostRef}
      className={clsx('map-shell', variant === 'preview' && 'map-shell--preview', fullscreen && 'map-shell--fullscreen')}
      style={{ height: fullscreen ? undefined : height }}
      data-markers={markersVisible ? 'on' : 'off'}
    >
      <svg
        ref={svgRef}
        className={clsx('map-canvas', captureMode && 'map-canvas--capturing')}
        viewBox={`0 0 ${BASE.width} ${BASE.height}`}
        preserveAspectRatio="xMidYMid slice"
        role="application"
        aria-label={t('map.canvasLabel')}
        aria-describedby="map-help"
        tabIndex={variant === 'preview' ? -1 : 0}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerLeave={() => { endDrag(); setCursor(null); setHover(null) }}
        onClick={onSvgClick}
        onKeyDown={onKeyDown}
      >
        <defs>
          <radialGradient id="map-glow" cx="50%" cy="42%" r="62%">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.09" />
            <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect width={BASE.width} height={BASE.height} fill="var(--bg-sunken)" />
        <rect width={BASE.width} height={BASE.height} fill="url(#map-glow)" />

        <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
          <path d={graticule} fill="none" stroke="var(--line-subtle)" strokeWidth={0.5 / view.k} />
          <path className="map-land" d={land} strokeWidth={0.7 / view.k} strokeLinejoin="round" />
          {boundaries && <path className="map-borders" d={borders} strokeWidth={0.4 / view.k} />}
          {placeLabels && (
          <g className="map-country-labels" pointerEvents="none">
            {countryLabels.map((l) => (
              <text
                key={l.name}
                x={l.x}
                y={l.y}
                fontSize={10.5 / view.k}
                strokeWidth={2.6 / view.k}
                textAnchor="middle"
                dominantBaseline="middle"
              >
                {l.name}
              </text>
            ))}
          </g>
          )}
          {/* --------- Vector overlays — above basemap, below markers --------- */}
          {overlayShapes.map((o) => (
            <g key={o.id} className="map-vector-overlay" opacity={o.opacity} pointerEvents="none">
              {o.polyPath && (
                <path d={o.polyPath} fill={hexToRgba(o.color, 0.24)} stroke={o.color} strokeWidth={1.3 / view.k} strokeLinejoin="round" />
              )}
              {o.linePath && (
                <>
                  <path d={o.linePath} fill="none" stroke="rgba(10,16,24,0.55)" strokeWidth={3.1 / view.k} strokeLinejoin="round" strokeLinecap="round" />
                  <path d={o.linePath} fill="none" stroke={o.color} strokeWidth={1.6 / view.k} strokeLinejoin="round" strokeLinecap="round" />
                </>
              )}
              {o.points.map(([x, y], i) => (
                <circle key={i} cx={x} cy={y} r={3.6 / view.k} fill={o.color} stroke="rgba(255,255,255,0.92)" strokeWidth={1.3 / view.k} />
              ))}
            </g>
          ))}
        </g>
      </svg>

      {/* ------------------------------ Markers ------------------------------ */}
      {markersVisible && (
        <div className={clsx('marker-layer', captureMode && 'marker-layer--capturing')} aria-hidden={variant === 'preview'}>
          {renderNodes.map((node) => {
            const [sx, sy] = toScreen(node.x, node.y)
            const single = node.members.length === 1
            const member = single ? byId.get(node.members[0].id) : undefined
            const isSelected = single && node.members[0].id === selectedId
            const color = single && member ? markerColor(member.categoryId) : 'var(--accent)'

            if (!single) {
              return (
                <button
                  key={node.key}
                  className="cluster"
                  style={{ left: sx, top: sy }}
                  onClick={(e) => {
                    e.stopPropagation()
                    zoomAt(1.9, e.clientX, e.clientY)
                  }}
                  aria-label={t('map.clusterLabel', { n: node.members.length })}
                  title={t('map.companiesCount', { n: node.members.length })}
                >
                  <span className="cluster__ring" />
                  <span className="cluster__count">{node.members.length}</span>
                </button>
              )
            }

            return (
              <button
                key={node.key}
                className="marker"
                data-selected={isSelected || undefined}
                data-sync={member?.syncState}
                style={{ left: sx, top: sy, ['--marker-color' as string]: color }}
                onClick={(e) => {
                  e.stopPropagation()
                  if (drag.current?.moved) return
                  onSelect(node.members[0].id)
                }}
                onPointerEnter={(e) => {
                  if (e.pointerType === 'touch') return
                  setHover({ id: node.members[0].id, x: sx, y: sy })
                }}
                onPointerLeave={() => setHover(null)}
                onFocus={() => setHover({ id: node.members[0].id, x: sx, y: sy })}
                onBlur={() => setHover(null)}
                aria-label={`${member?.name ?? t('common.company')}${isSelected ? t('map.selectedSuffix') : ''}`}
                aria-pressed={isSelected}
              >
                <span className="marker__dot">{member ? initialOf(member.name) : ''}</span>
                {labels && member && (
                  <span className="marker__label">{member.name}</span>
                )}
              </button>
            )
          })}

          {/* Hover tooltip: Name / Category / City */}
          {hover && byId.get(hover.id) && (() => {
            const c = byId.get(hover.id)!
            const cat = catById.get(c.categoryId)
            return (
              <div className="map-tooltip" style={{ left: hover.x, top: hover.y }} role="tooltip">
                <strong>{c.name}</strong>
                <span className="row gap-3">
                  <span className="map-tooltip__swatch" style={{ background: cat?.color }} />
                  {categoryLabel(t, cat)} · {c.city}
                </span>
              </div>
            )
          })()}
        </div>
      )}

      {/* ------------------------- Device location ------------------------- */}
      {locate && (() => {
        const [x, y] = toScreen(...project(locate.lat, locate.lng))
        return (
          <div className="you-are-here" style={{ left: x, top: y, ['--acc' as string]: `${Math.min(80, Math.max(14, locate.accuracyPx ?? 14))}px` }} role="img" aria-label={t('map.youAreHere', 'You are here')}>
            <span className="you-are-here__halo" />
            <span className="you-are-here__dot" />
          </div>
        )
      })()}

      {/* ------------------------- Control-point pins ------------------------- */}
      <GcpPins
        points={controlPoints}
        project={(lng, lat) => {
          const [px, py] = project(lat, lng)
          const [sx, sy] = toScreen(px, py)
          return [sx, sy]
        }}
      />


      {/* -------------------------------- Popup -------------------------------- */}
      {popupAnchor && selected && !suppressPopup && variant !== 'preview' && (
        <MapPopup
          company={selected}
          category={catById.get(selected.categoryId)}
          status={statusById.get(selected.statusId)}
          anchor={{ x: popupAnchor[0], y: popupAnchor[1] }}
          bounds={{ w: frame.w, h: frame.h }}
          canEdit={canEdit}
          onClose={() => onSelect(null)}
          onDetails={() => onDetails?.(selected.id)}
          onEdit={() => onEdit?.(selected)}
          onCenter={() => selected.lat !== null && selected.lng !== null && centerOn(selected.lat, selected.lng, 18)}
        />
      )}

      {/* ------------------------------- Controls ------------------------------ */}
      {variant !== 'preview' && (
        <>
          <div className="map-controls" role="group" aria-label={t('map.navigation')}>
            <button className="map-ctrl" onClick={() => zoomAt(1.45)} aria-label={t('map.zoomIn')} title={t('map.zoomIn')}>
              <Icon name="plus" size={15} />
            </button>
            <button className="map-ctrl" onClick={() => zoomAt(1 / 1.45)} aria-label={t('map.zoomOut')} title={t('map.zoomOut')}>
              <Icon name="minus" size={15} />
            </button>
            <button className="map-ctrl" onClick={reset} aria-label={t('map.resetView')} title={t('map.resetView')}>
              <Icon name="target" size={15} />
            </button>
            {controls}
            <button
              className="map-ctrl"
              onClick={() => setFullscreen((f) => !f)}
              aria-label={fullscreen ? t('map.exitFullscreen') : t('map.fullscreen')}
              title={fullscreen ? t('map.exitFullscreen') : t('map.fullscreen')}
            >
              {fullscreen ? <Icon name="x" size={15} /> : <Icon name="expand" size={15} />}
            </button>
          </div>

          <div className="map-compass" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
              <circle cx="12" cy="12" r="9.5" opacity="0.35" />
              <path d="M12 5.5 14.2 12 12 10.6 9.8 12 12 5.5Z" fill="currentColor" stroke="none" />
              <path d="M12 18.5 9.8 12 12 13.4l2.2-1.4-2.2 6.5Z" fill="currentColor" opacity="0.35" stroke="none" />
            </svg>
            <span className="t-2xs">N</span>
          </div>

          <div className="map-scale" aria-hidden="true">
            <div className="map-scale__bar" style={{ width: bar.width }} />
            <span className="t-2xs t-num">{bar.label}</span>
          </div>

          {cursor && (() => {
            const [e3857, n3857] = lngLatToWebMercator(cursor.lng, cursor.lat)
            return (
              <div className="map-readout map-readout--en" aria-live="off" dir="ltr">
                <span className="t-2xs t-subtle">EPSG:3857</span>
                <span className="t-num t-2xs">E {Math.round(e3857).toLocaleString('en-US')} · N {Math.round(n3857).toLocaleString('en-US')}</span>
              </div>
            )
          })()}

          <div className="map-readout" aria-live="off" dir="ltr">
            <span className="t-2xs t-subtle">{t('map.zoomLabel', 'Zoom')}</span>
            <span className="t-num fw-600">{zoomLevel(view.k)}</span>
            <span className="dot-sep">·</span>
            <span className="t-num">{view.k.toFixed(1)}×</span>
            <span className="dot-sep">·</span>
            <span className="t-2xs t-subtle">
              {cursor
                ? `${t('map.lat', 'Lat')} ${cursor.lat.toFixed(4)} | ${t('map.lng', 'Lng')} ${cursor.lng.toFixed(4)}`
                : t('map.markersCount', '{n} markers').replace('{n}', String(renderNodes.length))}
            </span>
          </div>

          {customName && (
            <div className="map-basemap-badge" role="note">
              <Icon name="layers" size={12} />
              <span className="t-xs">{t('map.customBasemap', 'Custom map: {name}').replace('{name}', customName)}</span>
              <button type="button" className="map-basemap-badge__clear"
                aria-label={t('map.useBundled', 'Use the built-in map')}
                title={t('map.useBundled', 'Use the built-in map')}
                onClick={() => { setActiveBasemapId(null) }}>
                <Icon name="x" size={11} />
              </button>
            </div>
          )}

          {showHint && variant === 'full' && !selectedId && (
            <div className="map-hint" role="status">
              <Icon name="image" size={13} />
              {t('map.hintInline', 'Click a marker to browse its photographs —')} <span className="kbd">←</span><span className="kbd">→</span> {t('map.hintKeys', 'steps through them')}
              <button className="map-hint__close" onClick={() => setShowHint(false)} aria-label={t('map.dismissHint', 'Dismiss map hint')}>
                <Icon name="x" size={11} />
              </button>
            </div>
          )}
        </>
      )}

      <p id="map-help" className="sr-only">
        {t('map.keyboardHint')}
        {` ${t('map.scaleNote', 'Scale: one pixel is approximately {n}.').replace('{n}', mpp < 1000 ? `${Math.round(mpp)} m` : `${(mpp / 1000).toFixed(1)} km`)}`}
      </p>
    </div>
  )
}
