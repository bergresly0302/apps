import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Badge, Button, Card, ConfirmDialog, EmptyState, PageHeader, Tabs, useToast } from '../components/ui/primitives'
import { Icon } from '../components/ui/Icon'
import { useStore } from '../lib/store'
import { dateTime, relative } from '../lib/format'
import { useGuardedAction } from '../components/ui/PermissionGate'
import { useT } from '../lib/i18n'
import { dirtyEntry, dirtyIds, getHistory, type SyncConflict } from '../lib/recordSync'

type Tab = 'queue' | 'conflicts' | 'history'

/** A readable value for the conflict chooser (objects/arrays summarised). */
const show = (v: unknown): string => {
  if (v === null || v === undefined || v === '') return '—'
  if (v === '__deleted__') return '🗑'
  if (Array.isArray(v)) return v.length ? v.map((x) => (typeof x === 'object' ? (x as { name?: string }).name ?? '…' : String(x))).join(', ') : '—'
  if (typeof v === 'object') return JSON.stringify(v).slice(0, 120)
  return String(v)
}

/**
 * Synchronization — the real state of this device: edits still waiting to be
 * sent, conflicting edits to choose between (one field at a time) and the
 * recent sync history. Everything here is live; nothing is simulated.
 */
export function Sync() {
  const t = useT()
  const toast = useToast()
  const guard = useGuardedAction()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const {
    online, syncing, lastSyncAt, pendingCount, conflictCount, syncNow, syncStatus,
    conflicts, resolveConflict, retrySync, discardPending, companies, fieldDefs,
  } = useStore()
  const tab = (params.get('tab') as Tab) || (conflictCount ? 'conflicts' : 'queue')
  const setTab = (next: Tab) => setParams((p) => { p.set('tab', next); return p }, { replace: true })
  const [confirmClear, setConfirmClear] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)

  const nameOf = (id: string) => companies.find((c) => c.id === id)?.name ?? id
  const fieldLabel = (key: string) => {
    if (key === '__deleted__') return t('sync.recordDeleted', 'Record deleted')
    const def = fieldDefs.find((d) => d.key === key || d.id === key)
    return def ? t(`field.${def.key}`, def.label) : t(`field.${key}`, key)
  }

  /* Queue: one row per record with unsent edits. */
  const queue = useMemo(() => {
    void pendingCount
    return dirtyIds().map((id) => {
      const entry = dirtyEntry(id)!
      return {
        id, name: nameOf(id),
        op: entry.deleted ? 'delete' : entry.created ? 'create' : 'update',
        fields: Object.keys(entry.fields),
      }
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingCount, companies])

  const grouped = useMemo(() => {
    const map = new Map<string, SyncConflict[]>()
    for (const c of conflicts) map.set(c.companyId, [...(map.get(c.companyId) ?? []), c])
    return [...map.entries()]
  }, [conflicts])

  const history = useMemo(() => {
    void syncStatus
    return getHistory()
  }, [syncStatus])

  const choose = async (c: SyncConflict, keep: 'local' | 'server') => {
    setBusy(c.id + keep)
    const r = await resolveConflict(c.id, keep)
    setBusy(null)
    if (!r.ok) { toast(t('sync.resolveFailed', 'Could not save the choice — check the connection and try again.'), 'error'); return }
    toast(keep === 'local' ? t('sync.keptLocal') : t('sync.keptServer'), keep === 'local' ? 'success' : 'info')
  }
  const chooseAll = async (list: SyncConflict[], keep: 'local' | 'server') => {
    for (const c of list) await choose(c, keep)
  }

  const stateText = {
    saved: t('save.saved', 'All changes saved'),
    saving: t('save.saving', 'Saving…'),
    offline: t('save.offline', 'Offline — {n} waiting').replace('{n}', String(pendingCount)),
    error: t('save.error', 'Not saved yet — retrying'),
    local: t('save.local', 'Saved on this device'),
  }[syncStatus.state]

  return (
    <main className="page">
      <PageHeader
        eyebrow={t('nav.operations')}
        title={t('nav.sync')}
        description={t('sync.descriptionReal', 'Every change is saved on this device at once and sent to the GeoCorp server automatically. Other devices receive it within seconds.')}
        actions={<Button variant="primary" icon="sync" loading={syncing} onClick={() => guard('sync.manage', syncNow)}>{t('sync.syncNow')}</Button>}
      />

      <div className="grid-4">
        <Card><div className="row-between"><span className="t-xs t-subtle">{t('sync.connection')}</span><Badge tone={online ? 'success' : 'warning'} dot>{online ? t('sync.online') : t('sync.offline')}</Badge></div></Card>
        <Card><div className="row-between"><span className="t-xs t-subtle">{t('sync.queuedChanges')}</span><span className="t-sm t-num fw-600">{pendingCount}</span></div></Card>
        <Card><div className="row-between"><span className="t-xs t-subtle">{t('sync.conflicts')}</span><Badge tone={conflictCount > 0 ? 'danger' : 'neutral'}>{conflictCount}</Badge></div></Card>
        <Card><div className="row-between"><span className="t-xs t-subtle">{t('sync.lastSync')}</span><span className="t-xs">{lastSyncAt ? relative(lastSyncAt) : t('sync.never')}</span></div></Card>
      </div>

      <div className="banner" data-tone={syncStatus.state === 'error' ? 'danger' : syncStatus.state === 'offline' ? 'warning' : 'info'} role="status">
        <Icon name={syncStatus.state === 'saved' ? 'check' : syncStatus.state === 'offline' ? 'cloudOff' : syncStatus.state === 'error' ? 'warning' : 'sync'} size={15} />
        <div className="flex-1">
          <strong>{stateText}</strong>{' '}
          {syncStatus.state === 'error' && syncStatus.error && <span className="t-xs t-muted">({syncStatus.error})</span>}
          {syncStatus.nextRetryAt && syncStatus.state !== 'saved' && (
            <span className="t-xs t-muted"> · {t('save.nextRetry', 'next try {when}').replace('{when}', relative(new Date(syncStatus.nextRetryAt).toISOString()))}</span>
          )}
        </div>
        {(syncStatus.state === 'error' || syncStatus.state === 'offline') && (
          <Button size="sm" variant="secondary" icon="refresh" onClick={retrySync}>{t('save.retryNow', 'Retry now')}</Button>
        )}
      </div>

      <Card flush>
        <div style={{ padding: 'var(--sp-4) var(--sp-5) 0' }}>
          <Tabs
            value={tab}
            onChange={(v) => setTab(v as Tab)}
            items={[
              { value: 'queue', label: t('sync.queue'), count: queue.length },
              { value: 'conflicts', label: t('sync.conflicts'), count: conflicts.length },
              { value: 'history', label: t('sync.history'), count: history.length },
            ]}
          />
        </div>

        {tab === 'queue' && (queue.length === 0 ? (
          <EmptyState icon="check" title={t('sync.allSynced')} text={t('sync.allSyncedText')} />
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>{t('archive.record')}</th><th>{t('sync.operation')}</th><th>{t('sync.changedFields', 'Changed fields')}</th></tr></thead>
                <tbody>
                  {queue.map((q) => (
                    <tr key={q.id} style={{ cursor: q.op !== 'delete' ? 'pointer' : undefined }} onClick={() => { if (q.op !== 'delete') navigate(`/companies/${q.id}`) }}>
                      <td className="fw-550">{q.name}</td>
                      <td><Badge tone={q.op === 'delete' ? 'danger' : q.op === 'create' ? 'success' : 'neutral'}>{t(`sync.op.${q.op}`, q.op)}</Badge></td>
                      <td className="t-xs t-muted">{q.op === 'update' ? q.fields.slice(0, 6).map(fieldLabel).join(', ') + (q.fields.length > 6 ? ` +${q.fields.length - 6}` : '') : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="card__foot">
              <div className="row gap-3" style={{ flexWrap: 'wrap' }}>
                <Button variant="primary" icon="upload" loading={syncing} onClick={() => guard('sync.manage', syncNow)}>{t('sync.uploadChanges', { n: queue.length })}</Button>
                <Button variant="ghost" onClick={() => guard('sync.manage', () => setConfirmClear(true))}>{t('sync.discardAll')}</Button>
              </div>
            </div>
          </>
        ))}

        {tab === 'conflicts' && (grouped.length === 0 ? (
          <EmptyState icon="check" title={t('sync.noConflicts', 'No conflicts')} text={t('sync.noConflictsText', 'When the same field is changed differently on two devices before they sync, both values are kept here and you choose which one stays.')} />
        ) : (
          <div className="p-5 stack-4">
            {grouped.map(([companyId, list]) => (
              <div key={companyId} className="conflict-card">
                <div className="row-between" style={{ marginBottom: 'var(--sp-4)', gap: 8, flexWrap: 'wrap' }}>
                  <div className="row gap-3">
                    <span className="action-row__icon" data-tone="danger" style={{ width: 34, height: 34 }}><Icon name="warning" size={15} /></span>
                    <div>
                      <button type="button" className="t-sm fw-600" style={{ background: 'none', color: 'inherit', padding: 0 }} onClick={() => navigate(`/companies/${companyId}`)}>{nameOf(companyId)}</button>
                      <div className="t-xs t-subtle">{t('sync.conflictLine', { when: dateTime(list[0].createdAt) })}</div>
                    </div>
                  </div>
                  <Badge tone="danger" dot>{t('sync.unresolvedN', '{n} to choose').replace('{n}', String(list.length))}</Badge>
                </div>
                <div className="conflict-grid">
                  {list.map((c) => (
                    <div key={c.id} className="conflict-row">
                      <div className="t-xs t-subtle" style={{ marginBottom: 6 }}>{fieldLabel(c.field)}</div>
                      <div className="conflict-compare">
                        <button className="conflict-choice" disabled={Boolean(busy)} onClick={() => guard('companies.edit', () => void choose(c, 'local'))}
                          aria-label={t('sync.keepProposedAria', 'Keep {value}').replace('{value}', show(c.localValue))}>
                          <span className="t-2xs t-subtle">{t('sync.proposedBy', 'Proposed by {who}').replace('{who}', c.actor || t('sync.anotherDevice', 'another device'))}</span>
                          <span className="t-sm t-num fw-600">{show(c.localValue)}</span>
                        </button>
                        <Icon name="split" size={13} style={{ color: 'var(--fg-subtle)' }} />
                        <button className="conflict-choice" disabled={Boolean(busy)} onClick={() => guard('companies.edit', () => void choose(c, 'server'))}
                          aria-label={t('sync.keepSavedAria', 'Keep {value}').replace('{value}', show(c.serverValue))}>
                          <span className="t-2xs t-subtle">{t('sync.savedValue', 'Saved value')}</span>
                          <span className="t-sm t-num fw-600">{show(c.serverValue)}</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                {list.length > 1 && (
                  <div className="row" style={{ gap: 'var(--sp-3)', marginTop: 'var(--sp-4)', flexWrap: 'wrap' }}>
                    <Button variant="secondary" icon="check" disabled={Boolean(busy)} onClick={() => guard('companies.edit', () => void chooseAll(list, 'local'))}>{t('sync.keepAllProposed', 'Keep all proposed values')}</Button>
                    <Button variant="ghost" disabled={Boolean(busy)} onClick={() => guard('companies.edit', () => void chooseAll(list, 'server'))}>{t('sync.keepAllSaved', 'Keep all saved values')}</Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        ))}

        {tab === 'history' && (history.length === 0 ? (
          <EmptyState icon="history" title={t('sync.noHistory')} text={t('sync.noHistoryText')} />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>{t('sync.event', 'Event')}</th><th className="num">{t('sync.records', 'Records')}</th><th>{t('sync.synchronized')}</th></tr></thead>
              <tbody>
                {history.map((h, i) => (
                  <tr key={`${h.at}-${i}`}>
                    <td>
                      <span className="row t-xs" style={{ gap: 6 }}>
                        <Icon name={h.kind === 'error' ? 'warning' : h.kind === 'conflict' ? 'split' : h.kind === 'received' ? 'download' : 'upload'} size={12} />
                        {t(`sync.hist.${h.kind}`, h.kind)}{h.message ? ` — ${h.message}` : ''}
                      </span>
                    </td>
                    <td className="num t-num">{h.count || '—'}</td>
                    <td className="t-xs t-muted">{relative(h.at)}</td>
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
        body={t('sync.discardBodyReal', 'Your unsent changes on this device are thrown away and the saved copy from the server is loaded. This cannot be undone.')}
        confirmLabel={t('sync.discardChanges')}
        onConfirm={async () => {
          setConfirmClear(false)
          const ok = await discardPending()
          toast(ok ? t('sync.queueCleared') : t('pwd.offline', 'The GeoCorp server is not reachable. Check the connection and try again.'), ok ? 'warning' : 'error')
        }}
        onCancel={() => setConfirmClear(false)}
      />
    </main>
  )
}
