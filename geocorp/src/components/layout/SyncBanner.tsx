import { useNavigate, useLocation } from 'react-router-dom'
import { Icon } from '../ui/Icon'
import { Button } from '../ui/primitives'
import { useStore } from '../../lib/store'
import { useT } from '../../lib/i18n'
import { relative } from '../../lib/format'

/**
 * App-wide save problems, visible on every screen (also on phones where the
 * header pill is hidden): edits that could not be sent yet (with the next
 * automatic retry and a Retry-now button) and conflicting edits to choose
 * between. Nothing is shown while everything is saved.
 */
export function SyncBanner() {
  const t = useT()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const { syncStatus, pendingCount, conflictCount, retrySync, online } = useStore()
  if (pathname === '/sync') return null

  if (conflictCount > 0) {
    return (
      <div className="banner sync-banner" data-tone="warning" role="status">
        <Icon name="split" size={15} />
        <div className="flex-1">
          <strong>{t('save.conflictTitle', 'Two devices changed the same field')}</strong>{' '}
          <span className="t-xs">{t('save.conflictBody', '{n} value(s) need your choice — both versions are kept until you decide.').replace('{n}', String(conflictCount))}</span>
        </div>
        <Button size="sm" variant="secondary" icon="arrowRight" onClick={() => navigate('/sync?tab=conflicts')}>{t('save.choose', 'Choose')}</Button>
      </div>
    )
  }
  if (syncStatus.state === 'error' || ((syncStatus.state === 'offline' || !online) && pendingCount > 0)) {
    const offline = syncStatus.state === 'offline' || !online
    return (
      <div className="banner sync-banner" data-tone={offline ? 'info' : 'danger'} role="status">
        <Icon name={offline ? 'cloudOff' : 'warning'} size={15} />
        <div className="flex-1">
          <strong>{offline ? t('save.offlineTitle', 'Working offline') : t('save.errorTitle', 'Changes not sent yet')}</strong>{' '}
          <span className="t-xs">
            {t('save.keptBody', '{n} change(s) are safe on this device and are sent automatically.').replace('{n}', String(pendingCount))}
            {syncStatus.nextRetryAt ? ` ${t('save.nextRetry', 'next try {when}').replace('{when}', relative(new Date(syncStatus.nextRetryAt).toISOString()))}` : ''}
          </span>
        </div>
        <Button size="sm" variant="secondary" icon="refresh" onClick={retrySync}>{t('save.retryNow', 'Retry now')}</Button>
      </div>
    )
  }
  return null
}
