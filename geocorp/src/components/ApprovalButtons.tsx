import { useState } from 'react'
import { Icon } from './ui/Icon'
import { useToast } from './ui/primitives'
import { useStore } from '../lib/store'
import { useT } from '../lib/i18n'
import { initials, relative } from '../lib/format'

/**
 * Approve / Reject actions for a pending registration. Used by the bell
 * dropdown, the notifications page and the Users screen — one decision flips
 * the account, resolves the approval notifications and leaves an audit trail.
 */
export function ApprovalButtons({ accountId, name, size = 'sm' }: { accountId: string; name: string; size?: 'sm' | 'xs' }) {
  const { reviewAccount } = useStore()
  const t = useT()
  const toast = useToast()
  const [busy, setBusy] = useState(false)

  const act = (decision: 'approve' | 'reject') => async (e: React.MouseEvent) => {
    e.stopPropagation()
    e.preventDefault()
    if (busy) return
    setBusy(true)
    const result = await reviewAccount(accountId, decision)
    if (result.ok) {
      toast((decision === 'approve' ? t('users.approvedToast', '{name} approved — they can sign in now.') : t('users.rejectedToast', '{name} rejected — access was not granted.'))
        .replace('{name}', result.name ?? name), decision === 'approve' ? 'success' : 'info')
    } else {
      toast(t('users.alreadyReviewed', 'This registration was already reviewed.'), 'warning')
    }
    setBusy(false)
  }

  return (
    <span className="approval-actions" role="group" aria-label={t('users.pendingApprovals', 'Pending registrations')}>
      <button type="button" className="approval-btn approval-btn--approve" data-size={size} disabled={busy} onClick={act('approve')}>
        <Icon name="check" size={12} />
        {t('users.approve', 'Approve')}
      </button>
      <button type="button" className="approval-btn approval-btn--reject" data-size={size} disabled={busy} onClick={act('reject')}>
        <Icon name="x" size={12} />
        {t('users.reject', 'Reject')}
      </button>
    </span>
  )
}

/** Inline identity row for a pending registration (avatar + name + email + role). */
export function PendingApprovalRow({ account, roleName }: {
  account: { id: string; name: string; email: string; roleId: string; createdAt: string }
  roleName: (roleId: string) => string
}) {
  return (
    <div className="pending-row">
      <span className="avatar avatar--md" aria-hidden="true">{initials(account.name)}</span>
      <span className="pending-row__meta">
        <span className="t-sm pending-row__name">{account.name}</span>
        <span className="t-xs t-subtle t-truncate" dir="ltr">{account.email}</span>
        <span className="t-2xs t-subtle">{roleName(account.roleId)} · {relative(account.createdAt)}</span>
      </span>
      <ApprovalButtons accountId={account.id} name={account.name} size="xs" />
    </div>
  )
}
