import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Badge, Button, Card, EmptyState, IconButton, PageHeader, Segmented, Skeleton, Stat, ToggleRow, useToast } from '../components/ui/primitives'
import { BarRow, HealthRing, Sparkline } from '../components/ui/charts'
import { Icon } from '../components/ui/Icon'
import { lazy, Suspense } from 'react'
const WorldMap = lazy(() => import('../components/map/WorldMap').then((m) => ({ default: m.WorldMap })))
const TileMap = lazy(() => import('../components/map/TileMap').then((m) => ({ default: m.TileMap })))
import { BasemapToggle } from '../components/map/BasemapToggle'
import { useRasterLayers } from '../components/map/useRasterLayers'
import { useStore } from '../lib/store'
import { compact, money, num, relative } from '../lib/format'
import { statuses } from '../lib/seed'
import { useDevicePrefs, setDevicePrefs } from '../lib/devicePrefs'
import { downloadTable } from '../lib/recordActions'
import { ExportMenu } from '../components/ExportMenu'
import { growthSeries } from '../lib/dashboardStats'
import { liveStatusDefinitions, fieldOptionLabel } from '../lib/customFields'
import { useGuardedAction } from '../components/ui/PermissionGate'
import { useT, currentLang } from '../lib/i18n'
import { localizeMessage } from '../lib/messages'
import { categoryLabel } from '../lib/categoryLabels'

const HUE_FALLBACK = ['#94a3b8', '#f472b6', '#38bdf8', '#fbbf24', '#34d399']
const hashHue = (s: string) => {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0
  return HUE_FALLBACK[Math.abs(h) % HUE_FALLBACK.length]
}


export function Dashboard() {
  const { activeLayer } = useRasterLayers()
  const t = useT()
  const navigate = useNavigate()
  const toast = useToast()
  const guard = useGuardedAction()
  const { companies, categories, fieldDefs, online, pendingCount, conflictCount, conflicts, lastSyncAt, syncNow, syncing, audit, can } = useStore()
  const liveStatuses = useMemo(() => liveStatusDefinitions(fieldDefs, statuses, t), [fieldDefs, t])
  const devicePrefs = useDevicePrefs()
  const [range, setRange] = useState<'30d' | '90d' | '12m'>('90d')
  const [selected, setSelected] = useState<string | null>(null)
  const [mapMode, setMapMode] = useState<'markers' | 'heat'>('markers')

  const active = companies.filter((c) => !c.archived)
  const stats = useMemo(() => {
    const byStatus = liveStatuses.map((s) => ({
      ...s, count: active.filter((c) => c.statusId === s.id).length,
    }))
    const revenue = active.reduce((s, c) => s + (c.revenue ?? 0), 0)
    const employees = active.reduce((s, c) => s + (c.employees ?? 0), 0)
    const avgHealth = Math.round(active.reduce((s, c) => s + c.healthScore, 0) / (active.length || 1))
    return { byStatus, revenue, employees, avgHealth }
  }, [active, liveStatuses])

  /* Live distribution of the classification fields — explanatory charts for each */
  const importanceRows = useMemo(() => {
    const ORDER = ['Critical', 'High', 'Medium', 'Low']
    const COLORS: Record<string, string> = { Critical: '#f87171', High: '#fbbf24', Medium: '#38bdf8', Low: '#64748b' }
    const counts = new Map<string, number>()
    for (const c of active) {
      const k = (c.importance ?? '').trim()
      if (k) counts.set(k, (counts.get(k) ?? 0) + 1)
    }
    return [...counts.entries()]
      .map(([k, n]) => ({ key: k, value: n, label: fieldOptionLabel(fieldDefs, 'importance', k, t), color: COLORS[k] ?? hashHue(k) }))
      .sort((a, b) => {
        const ia = ORDER.indexOf(a.key)
        const ib = ORDER.indexOf(b.key)
        return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib) || b.value - a.value
      })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, fieldDefs, t])

  const typeRows = useMemo(() => {
    const COLORS: Record<string, string> = { Customer: '#2dd4bf', Partner: '#60a5fa', Supplier: '#a78bfa' }
    const counts = new Map<string, number>()
    for (const c of active) {
      const k = (c.type ?? '').trim()
      if (k) counts.set(k, (counts.get(k) ?? 0) + 1)
    }
    return [...counts.entries()]
      .map(([k, n]) => ({ key: k, value: n, label: fieldOptionLabel(fieldDefs, 'type', k, t), color: COLORS[k] ?? hashHue(k) }))
      .sort((a, b) => b.value - a.value)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, fieldDefs, t])

  const statusRows = useMemo(
    () => stats.byStatus.map((s, i) => ({
      key: s.id,
      value: s.count,
      label: s.name,
      color: ['#34d399', '#fbbf24', '#38bdf8', '#64748b', '#f87171'][i % 5],
    })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [stats.byStatus],
  )

  const recent = [...active].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 6)
  const growth = useMemo(() => growthSeries(active, range), [active, range])
  const added30 = useMemo(() => { const since = Date.now() - 30 * 86_400_000; return active.filter((c) => Date.parse(c.createdAt) >= since).length }, [active])
  const lowHealth = active.filter((c) => c.healthScore < 60)
  const unlocated = active.filter((c) => c.lat === null || c.lng === null)
  const openConflicts = conflicts.filter((c) => !c.resolved)
  const firstConflict = openConflicts[0]
  const conflictName = firstConflict ? companies.find((c) => c.id === firstConflict.companyId)?.name ?? firstConflict.companyId : ''
  const rangeLabel = range === '30d' ? t('dash.range30', 'last 30 days') : range === '90d' ? t('dash.range90', 'last 90 days') : t('dash.range12', 'last 12 months')

  const exportSummary = async (format: 'csv' | 'xlsx') => {
    const rows: (string | number)[][] = [
      [t('dash.registered'), active.length],
      [t('dash.revenue'), stats.revenue],
      [t('dash.employeesSuffix', 'employees'), stats.employees],
      [t('field.healthScore'), stats.avgHealth],
      [t('dash.openConflicts'), conflictCount],
      [t('dash.queued', 'queued'), pendingCount],
      [t('dash.recordsAdded') + ` (${rangeLabel})`, growth.added],
      [],
      ...categories.map((c) => [`${t('dash.byCategoryTitle')}: ${categoryLabel(t, c)}`, active.filter((x) => x.categoryId === c.id).length]),
      ...statusRows.map((r) => [`${t('dash.statusBreakdown')}: ${r.label}`, r.value]),
      ...importanceRows.map((r) => [`${t('dash.byImportanceTitle')}: ${r.label}`, r.value]),
      ...typeRows.map((r) => [`${t('dash.byTypeTitle')}: ${r.label}`, r.value]),
    ]
    await downloadTable([t('dash.metric', 'Metric'), t('dash.value', 'Value')], rows, 'geocorp-summary', format, t('dash.operations'))
    toast(t('dash.summaryExported', 'Summary exported'))
  }

  return (
    <main className="page">
      <PageHeader
        eyebrow={t('nav.overview')}
        title={t('dash.operations')}
        description={t('dash.operationsDesc')}
        actions={
          <>
            <Segmented
              ariaLabel={t('dash.timeRange')}
              value={range}
              onChange={setRange}
              options={[{ value: '30d', label: '30d' }, { value: '90d', label: '90d' }, { value: '12m', label: '12m' }]}
            />
            {can('data.export') && <ExportMenu label={t('action.export')} onExport={exportSummary} />}
            <Button variant="primary" icon="plus" onClick={() => guard('companies.create', () => navigate('/companies?new=1'))}>
              {t('action.newCompany')}
            </Button>
          </>
        }
      />

      {pendingCount > 0 && (
        <div className="banner" data-tone="warning">
          <Icon name="sync" size={15} />
          <div className="flex-1">
            <strong>{t(pendingCount === 1 ? 'dash.changeWaiting' : 'dash.changesWaiting', { n: pendingCount })}</strong>{' '}
            {online ? t('dash.deviceOnline') : t('dash.deviceOffline')}
            {lastSyncAt && <span className="t-subtle"> {t('dash.lastSync', { when: relative(lastSyncAt) })}</span>}
          </div>
          <Button size="sm" variant="secondary" icon="sync" loading={syncing} onClick={syncNow}>{t('header.syncNow')}</Button>
        </div>
      )}

      <div className="grid-4">
        <Stat
          label={t('dash.registered')}
          value={num(active.length)}
          icon="building"
          accent="var(--accent)"
          meta={<span className={added30 ? 't-xs c-success' : 't-xs t-subtle'}>{t('dash.added30', '+{n} in the last 30 days').replace('{n}', String(added30))}</span>}
        />
        <Stat
          label={t('dash.revenue')}
          value={money(stats.revenue)}
          icon="trend"
          accent="#60a5fa"
          meta={<span className="t-xs t-subtle">{compact(stats.employees)} {t('dash.employeesSuffix')}</span>}
        />
        <Stat
          label={t('field.healthScore')}
          value={`${stats.avgHealth}/100`}
          icon="shield"
          accent="#a78bfa"
          meta={<span className="t-xs t-subtle">{active.filter((c) => c.healthScore < 60).length} {t('dash.belowThreshold')}</span>}
        />
        <Stat
          label={t('dash.openConflicts')}
          value={num(conflictCount)}
          icon="warning"
          accent="var(--danger)"
          meta={<span className="t-xs t-subtle">{pendingCount} {t('dash.queued')}</span>}
        />
      </div>

      <div className="grid-dash">
        <Card
          title={t('dash.geo')}
          actions={
            <>
              <Segmented
                ariaLabel={t('dash.mapLayers', 'Map layers')}
                value={mapMode}
                onChange={setMapMode}
                options={[{ value: 'markers', label: t('map.markers', { n: '' }).replace(/[()]/g, '').trim() }, { value: 'heat', label: t('settings.density') }]}
              />
              <IconButton name="expand" label={t('dash.openFullMap')} onClick={() => navigate('/map')} />
            </>
          }
          flush
        >
          <div className="map-overlay-host">
            <Suspense fallback={<Skeleton w="100%" h={330} />}>
            {activeLayer ? (
              <TileMap
                layer={activeLayer}
                companies={mapMode === 'markers' ? active : active.filter((c) => c.statusId === 'active')}
                categories={categories}
                statuses={liveStatuses}
                selectedId={selected}
                onSelect={setSelected}
                labels={false}
                height={330}
                variant="preview"
              />
            ) : (
              <WorldMap
                companies={mapMode === 'markers' ? active : active.filter((c) => c.statusId === 'active')}
                categories={categories}
                statuses={liveStatuses}
                selectedId={selected}
                onSelect={setSelected}
                labels={false}
                height={330}
                variant="preview"
              />
            )}
            </Suspense>
            <BasemapToggle className="basemap-toggle--overlay" />
          </div>
        </Card>

      </div>

      {/* -------------- Record distribution — one explanatory chart per field -------------- */}
      <div className="grid-4">
        <Card title={t('dash.byCategoryTitle')} actions={<Button size="sm" variant="ghost" iconRight="arrowRight" onClick={() => navigate('/categories')}>{t('dash.manage')}</Button>}>
          {categories.map((cat) => (
            <BarRow
              key={cat.id}
              label={categoryLabel(t, cat)}
              value={cat.count}
              total={active.length}
              color={cat.color}
            />
          ))}
          <div className="divider" style={{ margin: 'var(--sp-3) 0' }} />
          <div className="row-between">
            <span className="t-xs t-subtle">{t('dash.catRecords', { cats: categories.length, recs: active.length })}</span>
            <Link to="/categories" className="t-xs c-accent">{t('dash.editCategories')}</Link>
          </div>
        </Card>

        <Card title={t('dash.byImportanceTitle')}>
          {importanceRows.length === 0
            ? <p className="t-xs t-subtle">{t('dash.noData', 'No data yet')}</p>
            : importanceRows.map((r) => (
              <BarRow key={r.key} label={r.label} value={r.value} total={active.length} color={r.color} />
            ))}
        </Card>

        <Card title={t('dash.byTypeTitle')}>
          {typeRows.length === 0
            ? <p className="t-xs t-subtle">{t('dash.noData', 'No data yet')}</p>
            : typeRows.map((r) => (
              <BarRow key={r.key} label={r.label} value={r.value} total={active.length} color={r.color} />
            ))}
        </Card>

        <Card title={t('dash.statusBreakdown')}>
          {statusRows.map((r) => (
            <BarRow key={r.key} label={r.label} value={r.value} total={active.length} color={r.color} />
          ))}
        </Card>
      </div>

      <div className="grid-dash-3">
        <Card
          title={t('dash.growth')}
          actions={growth.change !== null
            ? <Badge tone={growth.change >= 0 ? 'success' : 'warning'} dot>{t('dash.periodChange', '{pct} vs previous period').replace('{pct}', `${growth.change >= 0 ? '+' : ''}${growth.change.toFixed(1)}%`)}</Badge>
            : undefined}
        >
          <div className="stack-2">
            <div>
              <div className="row-between">
                <span className="t-xs t-subtle">{t('dash.recordsAdded')} · {rangeLabel}</span>
                <span className="t-xs t-num fw-600">{num(growth.added)}</span>
              </div>
              <Sparkline data={growth.addedSeries} height={54} />
            </div>
            <div>
              <div className="row-between">
                <span className="t-xs t-subtle">{t('dash.recordsUpdated', 'Records changed')} · {rangeLabel}</span>
                <span className="t-xs t-num fw-600">{num(growth.updated)}</span>
              </div>
              <Sparkline data={growth.updatedSeries} height={54} color="#60a5fa" />
            </div>
          </div>
        </Card>

        <Card title={t('dash.actionRequired')}>
          <div className="stack-2">
            {openConflicts.length > 0 && (
              <button className="action-row" onClick={() => navigate('/sync')}>
                <span className="action-row__icon" data-tone="danger"><Icon name="warning" size={14} /></span>
                <span style={{ flex: 1, textAlign: 'start' }}>
                  <span className="t-sm" style={{ fontWeight: 550, display: 'block', color: 'var(--fg)' }}>{t('dash.resolveConflict')}</span>
                  <span className="t-xs t-subtle">{conflictName} · {t('dash.fieldsDiffer', { n: openConflicts.filter((c) => c.companyId === firstConflict?.companyId).length })}{openConflicts.length > 1 ? ` · ${t('dash.moreConflicts', '{n} in total').replace('{n}', String(openConflicts.length))}` : ''}</span>
                </span>
                <Icon name="chevronRight" size={14} style={{ color: 'var(--fg-subtle)' }} />
              </button>
            )}
            {lowHealth.length > 0 && (
              <button className="action-row" onClick={() => navigate('/companies?health=low')}>
                <span className="action-row__icon" data-tone="warning"><Icon name="shield" size={14} /></span>
                <span style={{ flex: 1, textAlign: 'start' }}>
                  <span className="t-sm" style={{ fontWeight: 550, display: 'block', color: 'var(--fg)' }}>{t('dash.incomplete')}</span>
                  <span className="t-xs t-subtle">{t('dash.incompleteN', '{n} records below 60/100').replace('{n}', String(lowHealth.length))}</span>
                </span>
                <Icon name="chevronRight" size={14} style={{ color: 'var(--fg-subtle)' }} />
              </button>
            )}
            {unlocated.length > 0 && (
              <button className="action-row" onClick={() => navigate('/map')}>
                <span className="action-row__icon" data-tone="info"><Icon name="pin" size={14} /></span>
                <span style={{ flex: 1, textAlign: 'start' }}>
                  <span className="t-sm" style={{ fontWeight: 550, display: 'block', color: 'var(--fg)' }}>{t('dash.unlocated', 'Companies without a location')}</span>
                  <span className="t-xs t-subtle">{t('dash.unlocatedN', '{n} records cannot be shown on the map').replace('{n}', String(unlocated.length))}</span>
                </span>
                <Icon name="chevronRight" size={14} style={{ color: 'var(--fg-subtle)' }} />
              </button>
            )}
            {pendingCount > 0 && (
              <button className="action-row" onClick={() => navigate('/sync')}>
                <span className="action-row__icon" data-tone="info"><Icon name="sync" size={14} /></span>
                <span style={{ flex: 1, textAlign: 'start' }}>
                  <span className="t-sm" style={{ fontWeight: 550, display: 'block', color: 'var(--fg)' }}>{t('dash.pendingSync')}</span>
                  <span className="t-xs t-subtle">{t(pendingCount === 1 ? 'dash.changeWaiting' : 'dash.changesWaiting', { n: pendingCount })}</span>
                </span>
                <Icon name="chevronRight" size={14} style={{ color: 'var(--fg-subtle)' }} />
              </button>
            )}
            {!openConflicts.length && !lowHealth.length && !unlocated.length && !pendingCount && (
              <p className="t-sm t-subtle" style={{ padding: 'var(--sp-3) 0' }}><Icon name="check" size={13} /> {t('dash.allClear', 'Nothing needs your attention.')}</p>
            )}
          </div>
        </Card>
      </div>

      <div className="grid-dash-2">
        <Card
          title={t('dash.recentlyUpdated')}
          actions={<Button size="sm" variant="ghost" iconRight="arrowRight" onClick={() => navigate('/companies')}>{t('dash.allCompanies')}</Button>}
          flush
        >
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>{t('list.columnCompany')}</th>
                  <th>{t('list.columnLocation')}</th>
                  <th>{t('list.columnStatus')}</th>
                  <th className="num">{t('list.columnHealth')}</th>
                  <th>{t('list.columnUpdated')}</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((c) => {
                  const cat = categories.find((x) => x.id === c.categoryId)
                  const st = liveStatuses.find((s) => s.id === c.statusId)
                  return (
                    <tr key={c.id} className="is-clickable" onClick={() => navigate(`/companies/${c.id}`)}>
                      <td>
                        <div className="row" style={{ gap: 9 }}>
                          <span style={{ width: 7, height: 7, borderRadius: 999, background: cat?.color, flex: '0 0 auto' }} />
                          <span className="fw-550">{c.name}</span>
                        </div>
                      </td>
                      <td className="t-muted">{c.city}, {c.country}</td>
                      <td>
                        <Badge tone={(st?.tone ?? 'neutral') as 'success'} dot>{st?.name ?? ''}</Badge>
                      </td>
                      <td className="num"><HealthRing score={c.healthScore} size={30} /></td>
                      <td className="t-muted t-xs">{relative(c.updatedAt)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Card>

        <Card title={t('dash.activity')} actions={<Button size="sm" variant="ghost" onClick={() => navigate('/audit')}>{t('dash.history')}</Button>} flush>
          <div className="timeline">
            {audit.length === 0 && <p className="t-sm t-subtle p-5">{t('dash.noActivity', 'No activity yet — changes made on any device appear here.')}</p>}
            {audit.slice(0, 6).map((a) => (
              <div key={a.id} className="timeline__item">
                <span className="timeline__dot" data-tone={a.tone} />
                <div className="flex-1">
                  <div className="t-sm">
                    <strong style={{ fontWeight: 550, color: 'var(--fg)' }}>{a.actor}</strong>{' '}
                    <span className="t-muted">{localizeMessage(a.action, currentLang())}</span>{' '}
                    <span style={{ color: 'var(--fg)' }}>{localizeMessage(a.target, currentLang())}</span>
                  </div>
                  <div className="t-xs t-subtle" style={{ marginTop: 1 }}>{relative(a.at)}</div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card title={t('dash.quickSettings')} actions={<Button size="sm" variant="ghost" iconRight="arrowRight" onClick={() => navigate('/settings')}>{t('dash.allSettings')}</Button>}>
        <div className="grid-2" style={{ gap: '0 var(--sp-8)' }}>
          <ToggleRow
            title={t('dash.autoSync')}
            description={t('dash.autoSyncDesc')}
            checked={devicePrefs.autoSync}
            onChange={(v) => {
              setDevicePrefs({ autoSync: v })
              toast(v ? t('dash.autoSyncOn', 'Automatic sync is on') : t('dash.autoSyncOff', 'Automatic sync paused on this device — changes are kept and sent when you press Sync now'), v ? 'success' : 'warning')
            }}
          />
          <ToggleRow
            title={t('dash.clusterMarkers')}
            description={t('dash.clusterMarkersDesc')}
            checked={devicePrefs.clustering}
            onChange={(v) => { setDevicePrefs({ clustering: v }); toast(t('dash.clusteringSaved', 'Map clustering preference saved')) }}
          />
        </div>
      </Card>

      {active.length === 0 && (
        <EmptyState
          icon="building"
          title={t('dash.noCompaniesYet')}
          text={t('dash.noCompaniesText', 'Create your first record or import an existing spreadsheet to get started.')}
          action={<Button variant="primary" icon="plus" onClick={() => guard('companies.create', () => navigate('/companies?new=1'))}>{t('dash.createCompany')}</Button>}
        />
      )}
    </main>
  )
}
