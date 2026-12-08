import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from './primitives'
import { Icon } from './Icon'
import { useStore } from '../../lib/store'
import type { PermissionCode } from '../../lib/permissions'
import { describeRequirement } from '../../lib/permissions'
import { useToast } from './primitives'
import { useT } from '../../lib/i18n'
import { recordAudit } from '../../lib/audit'

/* ------------------------------- Guards ---------------------------------- */
/**
 * Route/section guard. When the signed-in member lacks the permission, the
 * content is replaced by an explicit denied state rather than a dead screen —
 * R-07 (no rendered-but-unwired state) and F-P06.3 (every code enforced).
 */
export function PermissionGate({ codes, title, children }: {
  codes: PermissionCode[]
  title?: string
  children: ReactNode
}) {
  const { canAny } = useStore()
  if (canAny(codes)) return <>{children}</>
  return <PermissionDenied codes={codes} title={title} />
}

export function PermissionDenied({ codes, title }: { codes: PermissionCode[]; title?: string }) {
  const navigate = useNavigate()
  const toast = useToast()
  const { actor, roles, permissions, pushNotification } = useStore()
  const t = useT()
  const roleName = roles.find((r) => r.id === actor.roleId)?.name
  const requestKey = `geocorp.accessRequested.${actor.id}.${codes.join(',')}`
  const [requested, setRequested] = useState(() => { try { return Boolean(sessionStorage.getItem(requestKey)) } catch { return false } })
  /* Real request: a bell notification for every administrator (shared
     through the server journal) and an audit entry. Once per session. */
  const requestAccess = () => {
    if (requested) { toast(t('gate.alreadyRequested', 'Your request was already sent — an administrator will review it'), 'info'); return }
    const where = title ?? window.location.pathname
    pushNotification({
      title: t('gate.requestTitle', { name: actor.name }, `Access request — ${actor.name}`),
      body: t('gate.requestBody', { name: actor.name, email: actor.email ?? '', codes: codes.join(', '), where }, `${actor.name} (${actor.email ?? ''}) asks for ${codes.join(', ')} to open “${where}”. Grant it on Users & roles.`),
      audience: 'admin',
    })
    recordAudit({ actor: actor.name, action: 'Requested access', target: codes.join(', '), kind: 'access', tone: 'info' })
    try { sessionStorage.setItem(requestKey, new Date().toISOString()) } catch { /* private mode */ }
    setRequested(true)
    toast(t('gate.accessSent', 'Access request sent to your organization administrators'), 'success')
  }
  return (
    <main className="page">
      <div className="perm-denied-wrap">
        <section className="perm-denied" role="alert">
          <span className="perm-denied__icon"><Icon name="shield" size={22} /></span>
          <h1 className="perm-denied__title">{title ?? t('gate.noAccess', 'You do not have access to this screen')}</h1>
          <p className="perm-denied__text">
            {t('gate.needs', { code: describeRequirement(codes, t) }, 'This needs the {code} permission. Your role')}
            {roleName ? <> — <strong>{t(`role.${actor.roleId}`, roleName)}</strong> —</> : null}{' '}
            {t('gate.grants', { n: permissions.size }, 'grants {n} of 34 codes and does not include it.')}
          </p>

          <div className="perm-denied__codes">
            {codes.map((c) => (
              <code key={c} className="perm-denied__code">{c}</code>
            ))}
          </div>

          <div className="perm-denied__actions">
            <Button variant="primary" icon="dashboard" onClick={() => navigate('/')}>{t('gate.backToDashboard')}</Button>
            <Button
              variant="secondary"
              icon="mail"
              disabled={requested}
              onClick={requestAccess}
            >
              {requested ? t('gate.requestSent', 'Request sent') : t('gate.requestAccess', 'Request access')}
            </Button>
          </div>

          <p className="perm-denied__foot t-2xs t-subtle">
            {t('gate.footnote', 'Administrators can grant this on Users & roles → Roles & permissions, or you can switch role from the account menu.')}
          </p>
        </section>
      </div>
    </main>
  )
}

/* --------------------------- Action-level helper -------------------------- */
/** Runs an action only when permitted; otherwise explains why, without dead UI. */
export function useGuardedAction() {
  const toast = useToast()
  const { can } = useStore()
  return (code: PermissionCode, action: () => void, reason?: string) => {
    if (can(code)) {
      action()
      return
    }
    toast(reason ?? `Your role does not include ${code}`, 'warning')
  }
}

/** Renders a disabled control with an explanatory tooltip instead of hiding it. */
export function Forbidden({ code, children, note }: { code: PermissionCode; children: ReactNode; note?: string }) {
  const { can } = useStore()
  if (can(code)) return <>{children}</>
  return (
    <span className="perm-hint" title={note ?? `Requires ${code}`} data-badge="no-access">
      {children}
    </span>
  )
}
