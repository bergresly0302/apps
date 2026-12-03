import type { ControlPoint } from '../../lib/georef'
import { useT } from '../../lib/i18n'

/**
 * Numbered control-point pins, rendered as an absolutely positioned layer over
 * the canvas. Purely presentational — capture logic lives in the map engines,
 * persistence and math in `lib/georef`.
 */
export function GcpPins({
  points,
  project,
  labels = true,
}: {
  points: ControlPoint[]
  project: (lng: number, lat: number) => [number, number]
  labels?: boolean
}) {
  const t = useT()
  if (points.length === 0) return null
  return (
    <div className="gcp-layer" aria-hidden="false">
      {points.map((p, i) => {
        const [x, y] = project(p.lng, p.lat)
        return (
          <div
            key={p.id}
            className="gcp-pin"
            style={{ left: x, top: y }}
            title={`#${i + 1} — ${p.lng.toFixed(5)}, ${p.lat.toFixed(5)}`}
            aria-label={t('map.controlPoint', { n: i + 1, lng: p.lng.toFixed(5), lat: p.lat.toFixed(5) })}
            role="img"
          >
            <span className="gcp-pin__cross" aria-hidden="true" />
            {labels && <span className="gcp-pin__n">{i + 1}</span>}
          </div>
        )
      })}
    </div>
  )
}
