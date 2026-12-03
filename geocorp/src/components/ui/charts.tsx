import { useId } from 'react'
import { useT } from '../../lib/i18n'

/** Dependency-free SVG charts sized by their container. */

export function Sparkline({
  data, height = 44, color = 'var(--accent)', area = true,
}: { data: number[]; height?: number; color?: string; area?: boolean }) {
  const id = useId().replace(/:/g, '')
  const w = 200
  const max = Math.max(...data)
  const min = Math.min(...data)
  const span = max - min || 1
  const pts = data.map((d, i) => {
    const x = (i / (data.length - 1)) * w
    const y = height - ((d - min) / span) * (height - 6) - 3
    return [x, y] as const
  })
  const line = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
  const fill = `${line} L${w},${height} L0,${height} Z`
  return (
    <svg viewBox={`0 0 ${w} ${height}`} preserveAspectRatio="none" style={{ width: '100%', height }} aria-hidden="true">
      <defs>
        <linearGradient id={`sg-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.28" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {area && <path d={fill} fill={`url(#sg-${id})`} />}
      <path d={line} fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function BarRow({
  label, value, total, color, suffix,
}: { label: string; value: number; total: number; color: string; suffix?: string }) {
  const pct = total ? Math.round((value / total) * 100) : 0
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '7px 0' }}>
      <span style={{ width: 7, height: 7, borderRadius: 999, background: color, flex: '0 0 auto' }} />
      <span className="t-sm t-truncate" style={{ flex: '0 0 34%', color: 'var(--fg-muted)' }}>{label}</span>
      <span style={{ flex: 1, height: 6, borderRadius: 999, background: 'var(--bg-active)', overflow: 'hidden' }}>
        <span
          style={{
            display: 'block', height: '100%', width: `${pct}%`, borderRadius: 999,
            background: color, transition: 'width 600ms var(--ease-out)',
          }}
        />
      </span>
      <span className="t-sm t-num" style={{ width: 44, textAlign: 'right', color: 'var(--fg)' }}>
        {value}{suffix}
      </span>
    </div>
  )
}

export function Donut({
  segments, size = 132, thickness = 12, centerLabel, centerValue,
}: {
  segments: { value: number; color: string; label: string }[]
  size?: number
  thickness?: number
  centerLabel?: string
  centerValue?: string
}) {
  const total = segments.reduce((s, x) => s + x.value, 0) || 1
  const r = (size - thickness) / 2
  const c = 2 * Math.PI * r
  let offset = 0
  return (
    <div style={{ position: 'relative', width: size, height: size, flex: '0 0 auto' }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: 'rotate(-90deg)' }} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--bg-active)" strokeWidth={thickness} />
        {segments.map((s) => {
          const len = (s.value / total) * c
          const el = (
            <circle
              key={s.label}
              cx={size / 2} cy={size / 2} r={r} fill="none"
              stroke={s.color} strokeWidth={thickness}
              strokeDasharray={`${len} ${c - len}`}
              strokeDashoffset={-offset}
              strokeLinecap="butt"
              style={{ transition: 'stroke-dasharray 600ms var(--ease-out)' }}
            />
          )
          offset += len
          return el
        })}
      </svg>
      <div style={{
        position: 'absolute', inset: 0, display: 'grid', placeContent: 'center', textAlign: 'center',
      }}>
        <div className="t-num" style={{ fontSize: 'var(--fs-xl)', fontWeight: 600, letterSpacing: '-0.03em' }}>{centerValue}</div>
        <div className="t-2xs t-subtle">{centerLabel}</div>
      </div>
    </div>
  )
}

export function HealthRing({ score, size = 40 }: { score: number; size?: number }) {
  const t = useT()
  const r = (size - 5) / 2
  const c = 2 * Math.PI * r
  const tone = score >= 80 ? 'var(--success)' : score >= 60 ? 'var(--warning)' : 'var(--danger)'
  return (
    <div style={{ position: 'relative', width: size, height: size, flex: '0 0 auto' }} title={`${t('dash.dataHealth')} ${score}/100`}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: 'rotate(-90deg)' }} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--bg-active)" strokeWidth={3.5} />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none" stroke={tone} strokeWidth={3.5}
          strokeLinecap="round" strokeDasharray={`${(score / 100) * c} ${c}`}
        />
      </svg>
      <span style={{
        position: 'absolute', inset: 0, display: 'grid', placeItems: 'center',
        fontSize: 10, fontWeight: 700, color: 'var(--fg-muted)', fontVariantNumeric: 'tabular-nums',
      }}>{score}</span>
    </div>
  )
}
