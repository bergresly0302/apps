import { useState } from 'react'
import { Badge, Button, Card, ConfirmDialog, EmptyState, IconButton, PageHeader, Tabs, useToast } from '../components/ui/primitives'
import { Icon } from '../components/ui/Icon'
import { useStore } from '../lib/store'
import { dateTime, relative } from '../lib/format'
import { syncQueue } from '../lib/seed'
import type { SyncOperation } from '../lib/types'
import { useGuardedAction } from '../components/ui/PermissionGate'
import { useT } from '../lib/i18n'

const stateTone: Record<string, 'success' | 'warning' | 'danger' | 'info' | 'neutral'> = {
  synced: 'success', pending: 'warning', conflict: 'danger', syncing: 'info',
}

export function Sync() {
  const t = useT()
  const toast = useToast()
  const guard = useGuardedAction()
  const { online, setOnline, syncing, lastSyncAt, pendingCount, conflictCount, syncNow } = useStore()
  const [tab, setTab] = useState<'queue' | 'conflicts' | 'history'>('queue')
  const [ops, setOps] = useState<SyncOperation[]>(syncQueue)
  const [confirmClear, setConfirmClear] = useState(false)
  const [resolving, setResolving] = useState<string | null>(null)

  const queued = ops.filter((o) => o.state === 'pending' || o.state === 'syncing')
  const conflicts = ops.filter((o) => o.state === 'conflict')
  const history = ops.filter((o) => o.state === 'synced')

  const resolveKeepLocal = (id: string) => {
    setOps((prev) => prev.map((o) => (o.id === id ? { ...o, state: 'pending' } : o)))
    setResolving(null)
    toast(t('sync.keptLocal'))
  }
  const resolveKeepServer = (id: string) => {
    setOps((prev) => prev.map((o) => (o.id === id ? { ...o, state: 'synced' } : o)))
    setResolving(null)
    toast(t('sync.keptServer'), 'info')
  }

  return (
    <main className="page">
      <PageHeader
        eyebrow={t('nav.operations')}
        title={t('nav.sync')}
        description={t('sync.description')}
        actions={
          <>
            <Button
              variant={online ? 'secondary' : 'primary'}
              icon={online ? 'cloudOff' : 'wifi'}
              onClick={() => setOnline(!online)}
            >
              {online ? t('sync.simulateOffline') : t('sync.goOnline')}
            </Button>
            <Button variant="primary" icon="sync" loading={syncing} onClick={() => guard('sync.manage', syncNow)}>{t('sync.syncNow')}</Button>
          </>
        }
      />

      <div className="grid-4">
        <Card><div className="row-between"><span className="t-xs t-subtle">{t('sync.connection')}</span><Badge tone={online ? 'success' : 'warning'} dot>{online ? t('sync.online') : t('sync.offline')}</Badge></div></Card>
        <Card><div className="row-between"><span className="t-xs t-subtle">{t('sync.queuedChanges')}</span><span className="t-sm t-num fw-600">{pendingCount}</span></div></Card>
        <Card><div className="row-between"><span className="t-xs t-subtle">{t('sync.conflicts')}</span><Badge tone={conflictCount > 0 ? 'danger' : 'neutral'}>{conflictCount}</Badge></div></Card>
        <Card><div className="row-between"><span className="t-xs t-subtle">{t('sync.lastSync')}</span><span className="t-xs">{lastSyncAt ? relative(lastSyncAt) : t('sync.never')}</span></div></Card>
      </div>

      <p className="t-2xs t-subtle" style={{ marginTop: -4 }}>
        {t('sync.autoHint')}
      </p>

      {!online && (
        <div className="banner" data-tone="info">
          <Icon name="cloudOff" size={15} />
          <div className="flex-1">
            <strong>{t('sync.workingOffline')}</strong> {t('sync.offlineBody', { n: queued.length })}
          </div>
          <Button size="sm" variant="secondary" icon="wifi" onClick={() => setOnline(true)}>{t('sync.goOnline')}</Button>
        </div>
      )}

      <Card flush>
        <div style={{ padding: 'var(--sp-4) var(--sp-5) 0' }}>
          <Tabs
            value={tab}
            onChange={setTab}
            items={[
              { value: 'queue', label: t('sync.queue'), count: queued.length },
              { value: 'conflicts', label: t('sync.conflicts'), count: conflicts.length },
              { value: 'history', label: t('sync.history'), count: history.length },
            ]}
          />
        </div>

        {tab === 'queue' && (queued.length === 0 ? (
          <EmptyState
            icon="check"
            title={t('sync.allSynced')}
            text={t('sync.allSyncedText')}
          />
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>{t('archive.record')}</th><th>{t('sync.operation')}</th><th>{t('users.devices')}</th><th>{t('sync.queuedCol')}</th><th>{t('common.status')}</th><th style={{ width: 80 }} /></tr></thead>
                <tbody>
                  {queued.map((o) => (
                    <tr key={o.id}>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                          <span className="fw-550">{o.entityName}</span>
                          <span className="t-xs t-subtle">
                            {t(`sync.op.${o.entity}`, o.entity)} {o.attachment ? `· ${t(`sync.op.${o.attachment}`, o.attachment)}` : ''}
                          </span>
                        </div>
                      </td>
                      <td><Badge tone="neutral">{t(`sync.op.${o.op}`, o.op)}</Badge></td>
                      <td className="t-xs t-muted">{o.device}</td>
                      <td className="t-xs t-muted">{relative(o.queuedAt)}</td>
                      <td>
                        <Badge tone={stateTone[o.state]} dot>{t(`sync.state.${o.state}`, o.state)}</Badge>
                      </td>
                      <td>
                        <IconButton
                          name="trash"
                          label={t('sync.discardOne', { name: o.entityName })}
                          size={14}
                          onClick={() => { setOps((p) => p.filter((x) => x.id !== o.id)); toast(t('sync.discarded'), 'warning') }}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="card__foot">
              <div className="row gap-3">
                <Button variant="primary" icon="upload" loading={syncing} onClick={() => guard('sync.manage', syncNow)}>{t('sync.uploadChanges', { n: queued.length })}</Button>
                <Button variant="ghost" onClick={() => setConfirmClear(true)}>{t('sync.discardAll')}</Button>
              </div>
            </div>
          </>
        ))}

        {tab === 'conflicts' && (
          <div className="p-5">
            <div className="conflict-card">
              <div className="row-between" style={{ marginBottom: 'var(--sp-4)' }}>
                <div className="row gap-3">
                  <span className="action-row__icon" data-tone="danger" style={{ width: 34, height: 34 }}><Icon name="warning" size={15} /></span>
                  <div>
                    <div className="t-sm fw-600">MediCore Labs</div>
                    <div className="t-xs t-subtle">{t('sync.conflictLine', { when: dateTime('2026-11-22T09:10:00Z') })}</div>
                  </div>
                </div>
                <Badge tone="danger" dot>{t('sync.unresolved')}</Badge>
              </div>
              <div className="conflict-grid">
                {[
                  { field: t('sync.annualRevenue'), local: '€7,600,000', server: '€8,100,000', device: 'Surface · Zurich' },
                  { field: t('field.employees', 'Employees'), local: '95', server: '104', device: 'Surface · Zurich' },
                ].map((c) => (
                  <div key={c.field} className="conflict-row">
                    <div className="t-xs t-subtle" style={{ marginBottom: 6 }}>{c.field}</div>
                    <div className="conflict-compare">
                      <button className="conflict-choice" data-active={resolving === c.field} onClick={() => setResolving(c.field)}>
                        <span className="t-2xs t-subtle">{t('sync.thisDevice')}</span>
                        <span className="t-sm t-num fw-600">{c.local}</span>
                      </button>
                      <Icon name="chevronLeft" size={13} style={{ color: 'var(--fg-subtle)' }} />
                      <Icon name="chevronRight" size={13} style={{ color: 'var(--fg-subtle)', marginLeft: -8 }} />
                      <button className="conflict-choice" onClick={() => { resolveKeepServer('s3'); }}>
                        <span className="t-2xs t-subtle">{t('sync.server')}</span>
                        <span className="t-sm t-num fw-600">{c.server}</span>
                      </button>
                    </div>
                    <div className="t-2xs t-subtle" style={{ marginTop: 6 }}>{t('sync.serverEditFrom', { device: c.device })}</div>
                  </div>
                ))}
              </div>
              <div className="row" style={{ gap: 'var(--sp-3)', marginTop: 'var(--sp-4)', flexWrap: 'wrap' }}>
                <Button variant="primary" icon="check" onClick={() => guard('sync.manage', () => resolveKeepLocal('s3'))}>{t('sync.keepLocal')}</Button>
                <Button variant="secondary" onClick={() => guard('sync.manage', () => resolveKeepServer('s3'))}>{t('sync.acceptServer')}</Button>
                <Button variant="ghost" onClick={() => toast(t('sync.mergeOpened'), 'info')}>{t('sync.merge')}</Button>
              </div>
            </div>
          </div>
        )}

        {tab === 'history' && (history.length === 0 ? (
          <EmptyState icon="history" title={t('sync.noHistory')} text={t('sync.noHistoryText')} />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>{t('archive.record')}</th><th>{t('sync.operation')}</th><th>{t('users.devices')}</th><th>{t('sync.synchronized')}</th><th>{t('sync.result')}</th></tr></thead>
              <tbody>
                {history.map((o) => (
                  <tr key={o.id}>
                    <td className="fw-550">{o.entityName}</td>
                    <td><Badge tone="neutral">{t(`sync.op.${o.op}`, o.op)}</Badge></td>
                    <td className="t-xs t-muted">{o.device}</td>
                    <td className="t-xs t-muted">{relative(o.queuedAt)}</td>
                    <td><span className="row t-xs c-success"><Icon name="check" size={12} />{t('sync.applied')}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </Card>

      <ConfirmDialog
        open={confirmClear}
        title={t('sync.discardTitle')}
        body={t('sync.discardBody')}
        confirmLabel={t('sync.discardChanges')}
        onConfirm={() => { setOps((p) => p.filter((o) => o.state === 'synced')); setConfirmClear(false); toast(t('sync.queueCleared'), 'warning') }}
        onCancel={() => setConfirmClear(false)}
      />
    </main>
  )
}
