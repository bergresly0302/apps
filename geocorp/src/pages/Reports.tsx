import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button, Card, EmptyState, PageHeader, Segmented, Stat } from '../components/ui/primitives'
import { Icon } from '../components/ui/Icon'
import { useStore } from '../lib/store'
import { dateTime, num, relative } from '../lib/format'
import { currentLang, useT } from '../lib/i18n'
import { downloadBlob } from '../lib/dataExchange'

type Timeframe = 'hour' | 'day' | 'week' | 'month'

const PALETTE = [
  '#2dd4bf', '#60a5fa', '#fbbf24', '#a78bfa', '#f87171',
  '#34d399', '#fb923c', '#e879f9', '#38bdf8', '#94a3b8',
]

const HOUR_MS = 3600_000
const DAY_MS = 24 * HOUR_MS
const WEEK_MS = 7 * DAY_MS

interface Bucket {
  label: string
  start: number
  end: number
}

const startOfHour = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours())
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())

/** Rolling display windows: 24 hours · 14 days · 12 weeks · 12 months. */
function buildBuckets(tf: Timeframe, locale: string): Bucket[] {
  const now = new Date()
  const buckets: Bucket[] = []
  if (tf === 'hour') {
    const base = startOfHour(now)
    for (let i = 23; i >= 0; i--) {
      const s = new Date(base.getTime() - i * HOUR_MS)
      buckets.push({ label: s.toLocaleString(locale, { hour: '2-digit', minute: '2-digit' }), start: s.getTime(), end: s.getTime() + HOUR_MS })
    }
  } else if (tf === 'day') {
    const base = startOfDay(now)
    for (let i = 13; i >= 0; i--) {
      const s = new Date(base.getTime() - i * DAY_MS)
      buckets.push({ label: s.toLocaleString(locale, { day: '2-digit', month: '2-digit' }), start: s.getTime(), end: s.getTime() + DAY_MS })
    }
  } else if (tf === 'week') {
    const base = startOfDay(now)
    /* Weeks start on Monday. */
    const thisWeek = new Date(base.getTime() - ((base.getDay() + 6) % 7) * DAY_MS)
    for (let i = 11; i >= 0; i--) {
      const s = thisWeek.getTime() - i * WEEK_MS
      buckets.push({ label: new Date(s).toLocaleString(locale, { day: '2-digit', month: '2-digit' }), start: s, end: s + WEEK_MS })
    }
  } else {
    for (let i = 11; i >= 0; i--) {
      const s = new Date(now.getFullYear(), now.getMonth() - i, 1)
      buckets.push({ label: s.toLocaleString(locale, { month: 'short' }), start: s.getTime(), end: new Date(s.getFullYear(), s.getMonth() + 1, 1).getTime() })
    }
  }
  return buckets
}

const csvEscape = (value: string) => (/[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value)

export function Reports() {
  const t = useT()
  const navigate = useNavigate()
  const { companies } = useStore()
  const locale = currentLang() === 'ar' ? 'ar' : 'en-GB'
  const [timeframe, setTimeframe] = useState<Timeframe>('day')
  const unknownUser = t('reports.unknownUser')

  const model = useMemo(() => {
    const buckets = buildBuckets(timeframe, locale)
    const windowStart = buckets[0]?.start ?? 0

    const allTime = new Map<string, number>()
    const lastAt = new Map<string, number>()
    for (const c of companies) {
      const user = c.createdBy?.trim() || unknownUser
      allTime.set(user, (allTime.get(user) ?? 0) + 1)
      const ts = new Date(c.createdAt).getTime()
      if (Number.isFinite(ts) && ts > (lastAt.get(user) ?? 0)) lastAt.set(user, ts)
    }

    const windowTotals = new Map<string, number>()
    const matrix = new Map<string, number[]>()
    let windowTotal = 0
    for (const c of companies) {
      const ts = new Date(c.createdAt).getTime()
      if (!Number.isFinite(ts) || ts < windowStart) continue
      const user = c.createdBy?.trim() || unknownUser
      windowTotals.set(user, (windowTotals.get(user) ?? 0) + 1)
      windowTotal += 1
      let idx = -1
      for (let i = 0; i < buckets.length; i++) {
        if (ts >= buckets[i].start && ts < buckets[i].end) { idx = i; break }
      }
      if (idx === -1) continue
      const row = matrix.get(user) ?? new Array<number>(buckets.length).fill(0)
      row[idx] += 1
      matrix.set(user, row)
    }

    const users = [...windowTotals.entries()]
      .map(([name, added], i) => ({
        name,
        added,
        color: PALETTE[i % PALETTE.length],
        row: matrix.get(name) ?? new Array<number>(buckets.length).fill(0),
        allTime: allTime.get(name) ?? 0,
        last: lastAt.get(name),
      }))
      .sort((a, b) => b.added - a.added || b.allTime - a.allTime)
      /* Stable colors regardless of sort changes across timeframes. */
      .map((u, i) => ({ ...u, color: PALETTE[i % PALETTE.length] }))

    const recent = [...companies]
      .filter((c) => Number.isFinite(new Date(c.createdAt).getTime()))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 8)

    const bucketMax = Math.max(1, ...buckets.map((_, i) => users.reduce((sum, u) => sum + u.row[i], 0)))
    return { buckets, users, windowTotal, allTimeTotal: companies.length, recent, bucketMax }
  }, [companies, timeframe, locale, unknownUser])

  const exportCsv = () => {
    const lines = ['timeframe,bucket_start,user,added']
    for (const user of model.users) {
      model.buckets.forEach((bucket, i) => {
        if (user.row[i] > 0) lines.push([timeframe, new Date(bucket.start).toISOString(), csvEscape(user.name), user.row[i]].join(','))
      })
    }
    const total = model.users.reduce((s, u) => s + u.added, 0)
    lines.push([timeframe, 'TOTAL', 'ALL', total].join(','))
    downloadBlob(new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' }), `geocorp-additions-${timeframe}.csv`)
  }

  if (companies.length === 0) {
    return (
      <main className="page">
        <PageHeader eyebrow={t('nav.operations')} title={t('nav.reports')} description={t('reports.description')} />
        <EmptyState icon="history" title={t('reports.emptyTitle')} text={t('reports.emptyText')} />
      </main>
    )
  }

  const chartWidth = Math.max(560, model.buckets.length * (timeframe === 'hour' ? 28 : 46))
  const chartHeight = 210
  const innerTop = 12
  const innerBottom = 28
  const plotHeight = chartHeight - innerTop - innerBottom
  const top = model.buckets.length ? Math.max(...model.buckets.map((_, i) => model.users.reduce((s, u) => s + u.row[i], 0))) : 0
  const yTicks = [0, Math.ceil(top / 2), top].filter((v, i, arr) => arr.indexOf(v) === i)

  return (
    <main className="page">
      <PageHeader
        eyebrow={t('nav.operations')}
        title={t('nav.reports')}
        description={t('reports.description')}
        actions={
          <>
            <Segmented
              ariaLabel={t('reports.timeframe')}
              value={timeframe}
              onChange={(v) => setTimeframe(v as Timeframe)}
              options={[
                { value: 'hour', label: t('reports.hour') },
                { value: 'day', label: t('reports.day') },
                { value: 'week', label: t('reports.week') },
                { value: 'month', label: t('reports.month') },
              ]}
            />
            <Button variant="secondary" icon="download" onClick={exportCsv}>{t('reports.exportCsv')}</Button>
          </>
        }
      />

      <div className="grid-4">
        <Stat
          label={t('reports.addedInWindow')}
          value={num(model.windowTotal)}
          icon="building"
          accent="var(--accent)"
          meta={<span className="t-xs t-subtle">{t(`reports.${timeframe}`)}</span>}
        />
        <Stat
          label={t('reports.totalAdded')}
          value={num(model.allTimeTotal)}
          icon="trend"
          accent="#60a5fa"
        />
        <Stat
          label={t('reports.topContributor')}
          value={model.users[0]?.name ?? '—'}
          icon="users"
          accent="#fbbf24"
          meta={model.users[0] ? <span className="t-xs t-subtle">{model.users[0].added} · {t(`reports.${timeframe}`)}</span> : undefined}
        />
        <Stat
          label={t('reports.perUser')}
          value={num(model.users.length)}
          icon="check"
          accent="#a78bfa"
        />
      </div>

      <Card title={t('reports.chartTitle')}>
        <div className="chart-scroll" style={{ overflowX: 'auto', marginInline: -4, paddingInline: 4 }}>
          <svg
            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
            width="100%"
            height={chartHeight}
            role="img"
            aria-label={t('reports.chartTitle')}
            style={{ display: 'block', minWidth: timeframe === 'hour' ? 720 : 480 }}
          >
            {/* gridlines + y labels */}
            {yTicks.map((tick) => {
              const y = innerTop + plotHeight - (top ? (tick / top) * plotHeight : 0)
              return (
                <g key={tick}>
                  <line x1={28} x2={chartWidth - 4} y1={y} y2={y} stroke="var(--line)" strokeDasharray={tick === 0 ? '0' : '3 4'} strokeWidth={1} />
                  <text x={22} y={y + 3.5} textAnchor="end" fontSize={10} fill="var(--fg-subtle)" className="t-num">{tick}</text>
                </g>
              )
            })}
            {/* stacked columns */}
            {model.buckets.map((bucket, i) => {
              const slot = (chartWidth - 34) / model.buckets.length
              const barWidth = Math.min(30, slot * 0.62)
              const x = 34 + i * slot + (slot - barWidth) / 2
              let cursor = innerTop + plotHeight
              const showLabel = model.buckets.length <= 14 || i % 2 === 0
              return (
                <g key={`${bucket.start}-${i}`}>
                  {model.users.map((user) => {
                    const value = user.row[i]
                    if (!value) return null
                    const h = top ? (value / top) * plotHeight : 0
                    cursor -= h
                    return (
                      <rect key={user.name} x={x} y={cursor} width={barWidth} height={Math.max(1.5, h)} rx={1.5} fill={user.color}>
                        <title>{`${user.name} — ${bucket.label}: ${value}`}</title>
                      </rect>
                    )
                  })}
                  {showLabel && (
                    <text x={x + barWidth / 2} y={chartHeight - 10} textAnchor="middle" fontSize={9.5} fill="var(--fg-subtle)" className="t-num">{bucket.label}</text>
                  )}
                </g>
              )
            })}
          </svg>
        </div>
        {/* legend */}
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', marginTop: 'var(--sp-3)' }}>
          {model.users.map((user) => (
            <span key={user.name} className="row t-xs t-muted gap-3">
              <span style={{ width: 9, height: 9, borderRadius: 999, background: user.color, display: 'inline-block' }} />
              {user.name} <span className="t-num t-subtle">{user.added}</span>
            </span>
          ))}
          {model.users.length === 0 && <span className="t-xs t-subtle">{t('reports.emptyText')}</span>}
        </div>
      </Card>

      <div className="detail-layout" style={{ marginTop: 'var(--sp-5)' }}>
        <Card title={t('reports.perUser')} flush>
          {model.users.length === 0 ? (
            <div className="p-5"><p className="t-xs t-subtle">{t('reports.emptyText')}</p></div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>{t('reports.user')}</th>
                    <th className="num">{t('reports.added')}</th>
                    <th style={{ width: '34%' }}>{t('reports.share')}</th>
                    <th className="num">{t('reports.totalAdded')}</th>
                    <th>{t('reports.lastAdded')}</th>
                  </tr>
                </thead>
                <tbody>
                  {model.users.map((user) => (
                    <tr key={user.name}>
                      <td>
                        <span className="row gap-4">
                          <span style={{ width: 9, height: 9, borderRadius: 999, background: user.color, flex: '0 0 auto' }} />
                          <span className="fw-550">{user.name}</span>
                        </span>
                      </td>
                      <td className="num t-num">{user.added}</td>
                      <td>
                        <div className="row gap-4">
                          <span style={{ flex: 1, height: 6, borderRadius: 999, background: 'var(--bg-active)', overflow: 'hidden' }}>
                            <span style={{ display: 'block', height: '100%', width: `${Math.round((user.added / (model.windowTotal || 1)) * 100)}%`, background: user.color, borderRadius: 999 }} />
                          </span>
                          <span className="t-xs t-num t-subtle" style={{ width: 38, textAlign: 'end' }}>
                            {Math.round((user.added / (model.windowTotal || 1)) * 100)}%
                          </span>
                        </div>
                      </td>
                      <td className="num t-num t-muted">{user.allTime}</td>
                      <td className="t-xs t-muted">{user.last ? relative(new Date(user.last).toISOString()) : t('reports.never')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <aside className="detail-aside" style={{ position: 'static' }}>
          <Card title={t('reports.recentTitle')} flush>
            <div>
              {model.recent.map((c) => (
                <button
                  key={c.id}
                  className="menu__item"
                  style={{ width: '100%', gap: 10 }}
                  onClick={() => navigate(`/companies/${c.id}`)}
                >
                  <Icon name="building" size={14} style={{ color: 'var(--fg-subtle)', flex: '0 0 auto' }} />
                  <span style={{ flex: 1, minWidth: 0, textAlign: 'inherit' }}>
                    <span className="t-truncate" style={{ display: 'block' }}>{c.name}</span>
                    <span className="t-2xs t-subtle">{c.createdBy?.trim() || unknownUser} · {dateTime(c.createdAt)}</span>
                  </span>
                </button>
              ))}
            </div>
          </Card>
        </aside>
      </div>

      <p className="t-2xs t-subtle" style={{ marginTop: 'var(--sp-4)' }}>
        <Link to="/import-export" style={{ color: 'var(--accent)' }}>{t('nav.importExport')}</Link>
      </p>
    </main>
  )
}
