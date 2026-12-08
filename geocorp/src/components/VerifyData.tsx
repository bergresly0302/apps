import { useState } from 'react'
import { Badge, Button, Modal, useToast } from './ui/primitives'
import { Icon } from './ui/Icon'
import { useT } from '../lib/i18n'
import { useStore } from '../lib/store'
import { sessionHeaders } from '../lib/auth'

interface VerifyReport {
  ok: boolean
  database: 'ok' | string[]
  records: number
  files: { stored: number; referenced: number; missing: { companyId: string; name: string; file: string }[]; unused: number; removed: number; inline: number }
  openConflicts: number
}

/**
 * Settings → "Verify data": the server checks its database (SQLite integrity),
 * that every photo/document a record points to exists, how many pictures are
 * still waiting to move to the file store, and open conflicts. Administrators
 * can remove files no record or backup uses any more (only files older than
 * 7 days, so an upload waiting in an offline queue is never lost).
 */
export function VerifyDataButton() {
  const t = useT()
  const toast = useToast()
  const { actor } = useStore()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [report, setReport] = useState<VerifyReport | null>(null)

  const run = async (repair = false) => {
    setBusy(true)
    try {
      const res = await fetch(`/api/verify${repair ? '?repair=1' : ''}`, { method: 'POST', headers: { accept: 'application/json', ...sessionHeaders() } })
      if (!(res.headers.get('content-type') ?? '').includes('json')) throw new Error(t('pwd.offline', 'The GeoCorp server is not reachable. Check the connection and try again.'))
      const body = (await res.json()) as VerifyReport & { error?: string }
      if (res.status === 401) throw new Error(t('verify.session', 'Your session has ended — sign in again.'))
      if (res.status === 403) throw new Error(t('backup.adminOnlyAction', 'Only an administrator can do this.'))
      if (!res.ok) throw new Error(body.error ?? `HTTP ${res.status}`)
      setReport(body)
      setOpen(true)
      if (repair) toast(t('verify.removed', '{n} unused file(s) removed').replace('{n}', String(body.files.removed)), 'success')
    } catch (e) {
      toast(e instanceof Error && e.message !== 'Failed to fetch' ? e.message : t('pwd.offline', 'The GeoCorp server is not reachable. Check the connection and try again.'), 'error')
    } finally {
      setBusy(false)
    }
  }

  const row = (label: string, value: string | number, tone: 'success' | 'warning' | 'danger' | 'neutral' = 'neutral') => (
    <div className="row-between t-xs" key={label}>
      <span className="t-subtle">{label}</span>
      {tone === 'neutral' ? <span className="fw-550 t-num">{value}</span> : <Badge tone={tone}>{value}</Badge>}
    </div>
  )

  return (
    <>
      <Button variant="ghost" icon="database" loading={busy && !open} onClick={() => { void run() }}>{t('verify.run', 'Verify data')}</Button>
      <Modal
        open={open && report != null}
        onClose={() => setOpen(false)}
        title={t('verify.title', 'Data verification')}
        description={t('verify.description', 'Checked on the GeoCorp server just now.')}
        footer={
          <>
            {actor.roleId === 'admin' && (report?.files.unused ?? 0) > 0 && (
              <Button variant="secondary" icon="trash" loading={busy} onClick={() => { void run(true) }}>
                {t('verify.removeUnused', 'Remove {n} unused file(s)').replace('{n}', String(report?.files.unused ?? 0))}
              </Button>
            )}
            <Button variant="primary" onClick={() => setOpen(false)}>{t('common.close', 'Close')}</Button>
          </>
        }
      >
        {report && (
          <div className="stack-3">
            <div className="banner" data-tone={report.ok ? 'info' : 'danger'}>
              <Icon name={report.ok ? 'check' : 'warning'} size={15} />
              <div className="flex-1"><strong>{report.ok ? t('verify.allGood', 'Everything checks out.') : t('verify.problems', 'Problems were found — see below.')}</strong></div>
            </div>
            {row(t('verify.database', 'Database integrity'), report.database === 'ok' ? t('verify.ok', 'OK') : t('verify.damaged', 'Damaged'), report.database === 'ok' ? 'success' : 'danger')}
            {row(t('verify.records', 'Records'), report.records)}
            {row(t('verify.filesStored', 'Files on the server'), report.files.stored)}
            {row(t('verify.filesReferenced', 'Files used by records'), report.files.referenced)}
            {row(t('verify.filesMissing', 'Missing files'), report.files.missing.length, report.files.missing.length ? 'danger' : 'success')}
            {row(t('verify.inline', 'Pictures still inside records (moved automatically)'), report.files.inline, report.files.inline ? 'warning' : 'success')}
            {row(t('verify.unused', 'Unused files (older than 7 days)'), report.files.unused)}
            {row(t('verify.conflicts', 'Open conflicts'), report.openConflicts, report.openConflicts ? 'warning' : 'success')}
            {report.files.missing.length > 0 && (
              <div className="stack-2">
                <div className="t-xs fw-600">{t('verify.missingList', 'Records pointing to a missing file — re-attach the picture:')}</div>
                <ul className="t-xs" style={{ margin: 0, paddingInlineStart: 18 }}>
                  {report.files.missing.slice(0, 20).map((m) => <li key={`${m.companyId}-${m.file}`}>{m.name}</li>)}
                </ul>
              </div>
            )}
            {Array.isArray(report.database) && (
              <div className="t-xs c-danger">{t('verify.restoreHint', 'Restore the latest verified backup on the Backup page.')}</div>
            )}
          </div>
        )}
      </Modal>
    </>
  )
}
