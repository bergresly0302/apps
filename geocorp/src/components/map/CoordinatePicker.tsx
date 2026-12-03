import { useEffect, useMemo, useRef, useState } from 'react'
import { geoGraticule10, geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import type { FeatureCollection, Geometry } from 'geojson'
import world from 'world-atlas/countries-110m.json'
import { Icon } from '../ui/Icon'
import { useT } from '../../lib/i18n'
import { BASE, MAX_K, MIN_K, defaultView, project, projectionFor, unproject, type Frame, type View } from './geo'

/**
 * Mini-map coordinate picker used by the registration/edit modal.
 *
 * Clicking the map writes a WGS84 pair to six decimal places. The pin can also be
 * dragged, and the whole surface pans/zooms so a city-level location is
 * reachable without typing numbers.
 */
export function CoordinatePicker({
  lat, lng, onChange, height = 260,
}: {
  lat: number | null
  lng: number | null
  onChange: (lat: number, lng: number) => void
  height?: number
}) {
  const t = useT()
  const [view, setView] = useState<View>(() => {
    if (lat !== null && lng !== null) {
      const [x, y] = project(lat, lng)
      const k = 22
      return { k, x: BASE.width / 2 - x * k, y: BASE.height / 2 - y * k }
    }
    return defaultView()
  })
  const [frame, setFrame] = useState<Frame>({ w: BASE.width, h: BASE.height, scale: 1, ox: 0, oy: 0 })
  const drag = useRef<{ x: number; y: number; vx: number; vy: number; moved: boolean } | null>(null)
  const measured = useRef<HTMLDivElement | null>(null)

  /* Native non-passive wheel listener — zoom toward the pointer, never scroll the page. */
  useEffect(() => {
    const el = measured.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const rect = el.getBoundingClientRect()
      const px = e.clientX - rect.left
      const py = e.clientY - rect.top
      setView((v) => {
        const k = Math.min(MAX_K, Math.max(MIN_K, v.k * (e.deltaY < 0 ? 1.3 : 1 / 1.3)))
        const ratio = k / v.k
        const bx = (px - frame.ox) / frame.scale
        const by = (py - frame.oy) / frame.scale
        return { k, x: bx - (bx - v.x) * ratio, y: by - (by - v.y) * ratio }
      })
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [frame])

  const { land, graticule } = useMemo(() => {
    const topo = world as unknown as { objects: { countries: Parameters<typeof feature>[1] } }
    const fc = feature(topo as never, topo.objects.countries as never) as unknown as FeatureCollection<Geometry>
    const path = geoPath(projectionFor(BASE.width, BASE.height))
    return { land: path(fc) ?? '', graticule: path(geoGraticule10()) ?? '' }
  }, [])

  const measure = (el: HTMLDivElement | null) => {
    if (!el || el === measured.current) return
    measured.current = el
    const { width, height: h } = el.getBoundingClientRect()
    const scale = Math.max(width / BASE.width, h / BASE.height)
    setFrame({ w: width, h, scale, ox: (width - BASE.width * scale) / 2, oy: (h - BASE.height * scale) / 2 })
  }

  const toScreen = (x: number, y: number) => [
    (x * view.k + view.x) * frame.scale + frame.ox,
    (y * view.k + view.y) * frame.scale + frame.oy,
  ] as const

  const pick = (clientX: number, clientY: number) => {
    const el = measured.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const bx = (clientX - rect.left - frame.ox) / frame.scale
    const by = (clientY - rect.top - frame.oy) / frame.scale
    const [newLat, newLng] = unproject((bx - view.x) / view.k, (by - view.y) / view.k)
    onChange(
      Math.max(-90, Math.min(90, Number(newLat.toFixed(6)))),
      Math.max(-180, Math.min(180, Number(newLng.toFixed(6)))),
    )
  }

  const pin = lat !== null && lng !== null ? toScreen(...project(lat, lng)) : null

  return (
    <div className="picker">
      <div
        className="picker__map"
        ref={measure}
        style={{ height }}
        onPointerDown={(e) => { drag.current = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y, moved: false } }}
        onPointerMove={(e) => {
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
        }}
        onPointerUp={(e) => {
          const moved = drag.current?.moved
          drag.current = null
          if (!moved) pick(e.clientX, e.clientY)
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <svg viewBox={`0 0 ${BASE.width} ${BASE.height}`} preserveAspectRatio="xMidYMid slice" className="picker__svg" aria-hidden="true">
          <rect width={BASE.width} height={BASE.height} fill="var(--bg-sunken)" />
          <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
            <path d={graticule} fill="none" stroke="var(--line-subtle)" strokeWidth={0.5 / view.k} />
            <path d={land} fill="var(--bg-raised)" stroke="var(--line)" strokeWidth={0.8 / view.k} strokeLinejoin="round" />
          </g>
        </svg>

        {pin && (
          <span className="picker__pin" style={{ left: pin[0], top: pin[1] }} aria-hidden="true">
            <Icon name="pin" size={20} strokeWidth={2} />
          </span>
        )}

        <div className="picker__controls">
          <button type="button" className="map-ctrl" onClick={() => setView((v) => ({ ...v, k: Math.min(MAX_K, v.k * 1.4) }))} aria-label={t('picker.zoomIn')}>
            <Icon name="plus" size={13} />
          </button>
          <button type="button" className="map-ctrl" onClick={() => setView((v) => ({ ...v, k: Math.max(MIN_K, v.k / 1.4) }))} aria-label={t('picker.zoomOut')}>
            <Icon name="minus" size={13} />
          </button>
        </div>

        <div className="picker__hint">
          <Icon name="pin" size={11} />
          {lat !== null && lng !== null ? `${lat.toFixed(6)}, ${lng.toFixed(6)}` : 'Click the map to place the pin'}
        </div>
      </div>
    </div>
  )
}
