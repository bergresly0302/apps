import { useState } from 'react'
import { Button, Card, ConfirmDialog, useToast } from './ui/primitives'
import { useStore, SAMPLE_IDS } from '../lib/store'
import { useT } from '../lib/i18n'
import { createSafetyBackup } from '../lib/backup'

/**
 * “Delete sample data” — removes the companies that ship with the app (on
 * every device, through sync). A safety backup is taken first and Undo is
 * offered for 10 seconds. Hidden once no sample company is left.
 */
export function SampleDataCard({ compact }: { compact?: boolean }) {
  const t = useT()
  const toast = useToast()
  const { hasSampleData, deleteSampleData, reinstateCompanies, companies, can, syncNow } = useStore()
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState(false)
  if (!hasSampleData) return null
  const count = companies.filter((c) => SAMPLE_IDS.has(c.id)).length
  const allowed = can('companies.delete')

  const run = async () => {
    setConfirm(false)
    setBusy(true)
    const safety = await createSafetyBackup()
    let removed
    try {
      removed = await deleteSampleData()
    } catch (error) {
      setBusy(false)
      toast(error instanceof Error ? error.message : t('sample.deleteFailed', 'Could not confirm sample-data removal in the server database. Nothing was removed; retry when connected.'), 'error')
      return
    }
    /* Let React's central record tracker queue the delete, then require a
       database-confirmed sync before claiming it disappeared on every device. */
    await new Promise((resolve) => setTimeout(resolve, 0))
    const serverSaved = await syncNow()
    setBusy(false)
    if (!serverSaved) {
      toast(t('sample.deletePending', '{n} sample companies are removed from this view, but server deletion is still pending. They remain queued for retry.').replace('{n}', String(removed.length)), 'warning')
      return
    }
    toast(
      (safety
        ? t('sample.deletedSafe', '{n} sample companies deleted. Safety backup: {name}').replace('{name}', safety)
        : t('sample.deleted', '{n} sample companies deleted')).replace('{n}', String(removed.length)),
      'success',
      { action: { label: t('action.undo', 'Undo'), onClick: () => reinstateCompanies(removed) } },
    )
  }

  const body = (
    <div className="row-between" style={{ gap: 'var(--sp-4)', flexWrap: 'wrap' }}>
      <p className="t-sm t-muted" style={{ flex: '1 1 260px', margin: 0 }}>
        {t('sample.text', 'The list still holds {n} sample companies that came with the app. Delete them once your own data is in — on every device.').replace('{n}', String(count))}
      </p>
      <Button variant="danger" icon="trash" loading={busy} disabled={!allowed} title={allowed ? undefined : t('perm.denied', { code: 'companies.delete' })} onClick={() => setConfirm(true)}>
        {t('sample.delete', 'Delete sample data')}
      </Button>
    </div>
  )

  return (
    <>
      {compact ? <div className="banner" data-tone="info">{body}</div> : <Card title={t('sample.title', 'Sample data')}>{body}</Card>}
      <ConfirmDialog
        open={confirm}
        title={t('sample.confirmTitle', 'Delete all sample companies?')}
        body={t('sample.confirmBody', '{n} sample companies are removed on every device. Your own companies are not touched. A safety backup is taken first, and you can undo for 10 seconds.').replace('{n}', String(count))}
        confirmLabel={t('sample.delete', 'Delete sample data')}
        onConfirm={() => void run()}
        onCancel={() => setConfirm(false)}
      />
    </>
  )
}
