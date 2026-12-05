import { useEffect, useMemo, useState } from 'react'
import { useWindowedList } from '../lib/useWindowedList'
import { Badge, Button, Card, ConfirmDialog, EmptyState, Field, IconButton, Menu, Modal, PageHeader, Toggle, useToast } from '../components/ui/primitives'
import { Icon } from '../components/ui/Icon'
import { ProfileAvatar } from '../components/ui/ProfileAvatar'
import { AdminPasswordDialog } from '../components/PasswordForms'
import { SessionsList } from '../components/SessionsList'
import { relative } from '../lib/format'
import { useStore } from '../lib/store'
import { PERMISSIONS, PERMISSION_DOMAINS, type PermissionCode } from '../lib/permissions'
import { useGuardedAction } from '../components/ui/PermissionGate'
import { adminUpdateAccount, createManagedAccount, getAccount, listPendingAccounts, passwordPolicyError, readAccounts, refreshAccounts, removeAccount, subscribeAccounts, type Account, type PhotoVisibility } from '../lib/auth'
import { recordAudit } from '../lib/audit'
import { PendingApprovalRow } from '../components/ApprovalButtons'
import { useT, useLabels, useI18n, currentLang } from '../lib/i18n'
import { localizeMessage } from '../lib/messages'
import { ExportMenu } from '../components/ExportMenu'
import { downloadTable } from '../lib/recordActions'

interface Member {
  id: string; name: string; email: string; roleId: string
  status: 'active' | 'pending' | 'rejected' | 'suspended'
  lastSeen: string | null; devices: number; resetRequestedAt?: string; createdAt: string
}

const ACTIVE_WINDOW_MS = 10 * 60_000

const toMember = (a: Account): Member => ({
  id: a.id, name: a.name, email: a.email, roleId: a.roleId,
  status: (a.status ?? 'active') as Member['status'],
  lastSeen: a.lastSeen ?? null, devices: a.devices ?? 0, resetRequestedAt: a.resetRequestedAt, createdAt: a.createdAt,
})

export function Users() {
  const t = useT()
  const { role: roleLabel } = useLabels()
  const toast = useToast()
  const guard = useGuardedAction()
  const { roles, setRolePermissions, actor, switchRole } = useStore()
  /* Real accounts — shared by the server, refreshed live (SSE "accounts"). */
  const [tick, setTick] = useState(0)
  useEffect(() => subscribeAccounts(() => setTick((n) => n + 1)), [])
  useEffect(() => {
    void refreshAccounts()
    const id = window.setInterval(() => void refreshAccounts(), 60_000)
    return () => window.clearInterval(id)
  }, [])
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const accounts = useMemo(() => readAccounts(), [tick])
  const members = useMemo(() => accounts.filter((a) => a.status !== 'pending').map(toMember).sort((a, b) => a.name.localeCompare(b.name)), [accounts])
  const pendingAccounts = useMemo(() => listPendingAccounts(), [accounts])
  const [roleFilter, setRoleFilter] = useState<string | null>(null)
  const shown = roleFilter ? members.filter((m) => m.roleId === roleFilter) : members
  const resetRequests = members.filter((m) => m.resetRequestedAt)
  const activeNow = members.filter((m) => m.lastSeen && Date.now() - Date.parse(m.lastSeen) < ACTIVE_WINDOW_MS).length

  const [addOpen, setAddOpen] = useState(false)
  const [newUser, setNewUser] = useState({ name: '', email: '', password: '', roleId: 'company-editor' })
  const [showPassword, setShowPassword] = useState(false)
  const [passwordTarget, setPasswordTarget] = useState<Member | null>(null)
  const [sessionsTarget, setSessionsTarget] = useState<Member | null>(null)
  const [busy, setBusy] = useState(false)

  const failText = (error: string) =>
    error === 'offline' ? t('pwd.offline', 'The GeoCorp server is not reachable. Check the connection and try again.')
      : error === 'last-admin' ? t('users.lastAdmin', 'This is the last active administrator — make someone else an administrator first.')
        : error === 'self' ? t('users.notSelf', 'You cannot do this to your own account.')
          : error === 'forbidden' ? t('gate.forbidden', 'Only administrators can do this.')
            : error === 'exists' ? t('users.exists', 'A member with this email already exists.')
              : error === 'policy' || error === 'password' ? t('pwd.hint', 'At least 8 characters, with upper- and lower-case letters, a digit and a symbol.')
                : t('common.failed', 'That did not work — please try again.')

  /* Direct addition: the account is created active and can sign in at once. */
  const addUser = async () => {
    if (!newUser.name.trim()) { toast(t('auth.nameRequired', 'Enter your full name.'), 'error'); return }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(newUser.email.trim())) { toast(t('valid.email'), 'error'); return }
    const policy = passwordPolicyError(newUser.password)
    if (policy) { toast(localizeMessage(policy, currentLang()), 'error'); return }
    if (accounts.some((m) => m.email.toLowerCase() === newUser.email.trim().toLowerCase())) {
      toast(t('users.exists', 'A member with this email already exists.'), 'error'); return
    }
    setBusy(true)
    const result = await createManagedAccount({ name: newUser.name, email: newUser.email, password: newUser.password, roleId: newUser.roleId })
    setBusy(false)
    if (!result.ok) { toast(failText(result.error), 'error'); return }
    setAddOpen(false)
    setNewUser({ name: '', email: '', password: '', roleId: 'company-editor' })
    recordAudit({ actor: actor.name, action: 'Added user', target: result.account.name, kind: 'access', tone: 'info' })
    toast(t('users.added', 'User {name} added — they can sign in now.').replace('{name}', result.account.name))
  }

  const setStatus = async (m: Member, status: 'active' | 'suspended') => {
    const r = await adminUpdateAccount(m.id, { status })
    if (!r.ok) { toast(failText(r.error), 'error'); return }
    recordAudit({ actor: actor.name, action: status === 'suspended' ? 'Suspended user' : 'Reactivated user', target: m.name, kind: 'access', tone: status === 'suspended' ? 'warning' : 'success' })
    toast(status === 'suspended' ? t('users.suspended', { name: m.name }) : t('users.reactivated', { name: m.name }), status === 'suspended' ? 'warning' : 'success')
  }

  const roleName = (id: string) => roles.find((r) => r.id === id)?.name ?? id
  const [editingRole, setEditingRole] = useState<string | null>(null)
  const [removeTarget, setRemoveTarget] = useState<Member | null>(null)
  const [roleTarget, setRoleTarget] = useState<Member | null>(null)

  return (
    <main className="page">
      <PageHeader
        eyebrow={t('nav.administration')}
        title={t('nav.users')}
        description={t('users.description')}
        actions={(
          <Button variant="primary" icon="plus" onClick={() => guard('settings.users.manage', () => setAddOpen(true))}>{t('users.add', 'Add user')}</Button>
        )}
      />

      {pendingAccounts.length > 0 && (
        <div className="pending-panel" role="region" aria-label={t('users.pendingApprovals', 'Pending registrations')}>
          <div className="pending-panel__head">
            <Icon name="warning" size={14} />
            {t('users.pendingApprovals', 'Pending registrations')}
            <span className="nav-badge" style={{ position: 'static' }}>{pendingAccounts.length}</span>
          </div>
          <div className="pending-panel__hint">{t('users.pendingApprovalsHint', 'These people requested an account. They cannot sign in until you approve them.')}</div>
          {pendingAccounts.map((account) => (
            <PendingApprovalRow key={account.id} account={account} roleName={(id) => t(`role.${id}`, roles.find((r) => r.id === id)?.name ?? id)} />
          ))}
        </div>
      )}

      {resetRequests.length > 0 && (
        <div className="pending-panel" role="region" aria-label={t('users.resetRequests', 'Password reset requests')}>
          <div className="pending-panel__head">
            <Icon name="key" size={14} />
            {t('users.resetRequests', 'Password reset requests')}
            <span className="nav-badge" style={{ position: 'static' }}>{resetRequests.length}</span>
          </div>
          <div className="pending-panel__hint">{t('users.resetRequestsHint', 'These members cannot sign in. Set a new password or give them a one-time code.')}</div>
          {resetRequests.map((m) => (
            <div key={m.id} className="row-between" style={{ padding: '6px 0', gap: 8, flexWrap: 'wrap' }}>
              <span className="stack-1"><span className="fw-550">{m.name}</span><span className="t-xs t-subtle">{m.email} · {relative(m.resetRequestedAt!)}</span></span>
              <Button size="sm" variant="primary" icon="key" onClick={() => guard('settings.users.manage', () => setPasswordTarget(m))}>{t('pwd.adminTitle', 'Reset password')}</Button>
            </div>
          ))}
        </div>
      )}

      <div className="grid-4">
        <Card><div className="row-between"><span className="t-xs t-subtle">{t('users.members')}</span><span className="t-sm t-num fw-600">{members.length}</span></div></Card>
        <Card><div className="row-between"><span className="t-xs t-subtle">{t('users.activeNow')}</span><Badge tone="success" dot>{activeNow}</Badge></div></Card>
        <Card><div className="row-between"><span className="t-xs t-subtle">{t('users.pendingApprovals', 'Pending registrations')}</span><span className="t-sm t-num fw-600">{pendingAccounts.length}</span></div></Card>
        <Card><div className="row-between"><span className="t-xs t-subtle">{t('users.rolesConfigured')}</span><span className="t-sm t-num fw-600">{roles.length}</span></div></Card>
      </div>

      <Card
        title={roleFilter ? t('users.filteredBy', 'Members with the role {role}').replace('{role}', roleLabel(roleFilter, roleName(roleFilter))) : undefined}
        actions={roleFilter ? <Button size="sm" variant="ghost" icon="x" onClick={() => setRoleFilter(null)}>{t('users.showAll', 'Show everyone')}</Button> : undefined}
      >
        {shown.length === 0 ? (
          <EmptyState icon="users" title={t('users.noMembers')} text={t('users.noMembersTextAdd', 'Add the people who work with you — each one signs in with their own email and password.')}
            action={<Button variant="primary" onClick={() => guard('settings.users.manage', () => setAddOpen(true))}>{t('users.add', 'Add user')}</Button>} />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>{t('users.member')}</th><th>{t('users.role')}</th><th>{t('common.status')}</th><th className="num">{t('users.devices')}</th><th>{t('users.lastActive')}</th><th style={{ width: 44 }} /></tr></thead>
              <tbody>
                {shown.map((m) => {
                  const account = getAccount(m.id)
                  const visibility = (account?.photoVisibility ?? 'public') as PhotoVisibility
                  const isMe = m.id === actor.id
                  return (
                  <tr key={m.id}>
                    <td>
                      <div className="row" style={{ gap: 9 }}>
                        <ProfileAvatar accountId={m.id} name={m.name} size="sm" visibility={visibility} />
                        <div className="stack-1">
                          <span className="fw-550">{m.name}{isMe && <> <Badge tone="success">{t('users.you')}</Badge></>}</span>
                          <span className="t-xs t-subtle">{m.email}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <button className="badge badge--neutral" style={{ cursor: 'pointer' }} onClick={() => guard('settings.users.manage', () => setRoleTarget(m))}>
                        {roleLabel(m.roleId, roleName(m.roleId))} <Icon name="chevronDown" size={10} />
                      </button>
                    </td>
                    <td>
                      <Badge tone={m.status === 'active' ? 'success' : m.status === 'suspended' ? 'danger' : 'warning'} dot>
                        {t(`memberStatus.${m.status}`, m.status)}
                      </Badge>
                    </td>
                    <td className="num t-num t-muted">
                      <button type="button" className="t-num" style={{ background: 'none', color: 'inherit', textDecoration: m.devices ? 'underline dotted' : undefined }}
                        onClick={() => guard('settings.users.manage', () => setSessionsTarget(m))} aria-label={t('users.devicesOf', 'Signed-in devices of {name}').replace('{name}', m.name)}>
                        {m.devices}
                      </button>
                    </td>
                    <td className="t-xs t-muted">{m.lastSeen ? relative(m.lastSeen) : t('users.neverSignedIn', 'Not signed in yet')}</td>
                    <td>
                      <Menu trigger={(p) => <IconButton name="more" label={t('users.memberActions', { name: m.name })} {...p} />}>
                        {(close) => (
                          <>
                            <button className="menu__item" onClick={() => { close(); guard('settings.users.manage', () => setRoleTarget(m)) }}>
                              <Icon name="shield" size={14} /> {t('users.changeRole')}
                            </button>
                            <button className="menu__item" onClick={() => { close(); guard('settings.users.manage', () => setPasswordTarget(m)) }}>
                              <Icon name="key" size={14} /> {t('pwd.adminTitle', 'Reset password')}
                            </button>
                            <button className="menu__item" onClick={() => { close(); guard('settings.users.manage', () => setSessionsTarget(m)) }}>
                              <Icon name="globe" size={14} /> {t('users.manageDevices', 'Signed-in devices')}
                            </button>
                            {!isMe && (
                              <button className="menu__item" onClick={() => { close(); guard('settings.users.manage', () => void setStatus(m, m.status === 'suspended' ? 'active' : 'suspended')) }}>
                                <Icon name={m.status === 'suspended' ? 'check' : 'pause'} size={14} />
                                {m.status === 'suspended' ? t('users.reactivate') : t('users.suspend')}
                              </button>
                            )}
                            {!isMe && <div className="menu__sep" />}
                            {!isMe && (
                              <button className="menu__item menu__item--danger" onClick={() => { close(); guard('settings.users.manage', () => setRemoveTarget(m)) }}>
                                <Icon name="trash" size={14} /> {t('users.remove')}
                              </button>
                            )}
                          </>
                        )}
                      </Menu>
                    </td>
                  </tr>
                  ) })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card
        title={t('users.rolesPermissions')}
        actions={<Badge tone="neutral">{t('users.rolesCodes', { n: roles.length })}</Badge>}
        flush
      >
        <p className="t-xs t-muted role-grid__lead">
          {t('users.rolesLead')}
        </p>
        <div className="role-grid">
          {roles.map((r) => {
            const isActor = r.id === actor.roleId
            const open = editingRole === r.id
            return (
              <div key={r.id} className="role-card" data-active={isActor}>
                <div className="role-card__head">
                  <div style={{ minWidth: 0 }}>
                    <div className="row gap-3">
                      <span className="t-sm fw-600">{roleLabel(r.id, r.name)}</span>
                      {r.kind === 'seeded' && <Badge tone="accent">{t('users.seeded')}</Badge>}
                      {r.kind === 'template' && <Badge tone="neutral">{t('users.template')}</Badge>}
                      {isActor && <Badge tone="success" dot>{t('users.you')}</Badge>}
                    </div>
                    <p className="t-xs t-muted" style={{ marginTop: 3 }}>{t(`roleDesc.${r.id}`, r.description)}</p>
                  </div>
                  <div className="role-card__count t-num">{r.permissions.length}<span className="t-2xs t-subtle">/34</span></div>
                </div>

                <div className="role-card__bar" aria-hidden="true">
                  <span style={{ width: `${(r.permissions.length / PERMISSIONS.length) * 100}%` }} />
                </div>

                <div className="row" style={{ gap: 6, flexWrap: 'wrap', marginTop: 'var(--sp-3)' }}>
                  <Button size="sm" variant={open ? 'primary' : 'secondary'} icon={open ? 'chevronUp' : 'split'} onClick={() => setEditingRole(open ? null : r.id)}>
                    {open ? t('users.closeEditor') : t('users.editPermissions')}
                  </Button>
                  <Button size="sm" variant="ghost" icon="users" onClick={() => { setRoleFilter(r.id); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>
                    {t('users.memberCount', { n: members.filter((m) => m.roleId === r.id).length })}
                  </Button>
                  {!isActor && (
                    <Button size="sm" variant="ghost" icon="shield" onClick={() => void switchRole(r.id)}>{t('users.previewAs')}</Button>
                  )}
                </div>

                {open && (
                  <div className="role-card__domains">
                    {PERMISSION_DOMAINS.map((domain) => {
                      const codes = PERMISSIONS.filter((p) => p.domain === domain)
                      const held = codes.filter((c) => r.permissions.includes(c.code)).length
                      return (
                        <span key={domain} className="role-domain" data-full={held === codes.length}>
                          <span>{t(`permDomain.${domain}`, domain)}</span>
                          <span className="t-num">{held}/{codes.length}</span>
                        </span>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </Card>

      <Modal
        open={Boolean(editingRole)}
        onClose={() => setEditingRole(null)}
        size="lg"
        title={editingRole ? t('users.permTitle', { role: roleLabel(editingRole, roleName(editingRole)) }) : t('users.permissions')}
        description={t('users.permDesc')}
        footer={
          <>
            <span className="t-xs t-subtle" style={{ marginRight: 'auto' }}>
              {t('users.codesGranted', { n: editingRole ? roles.find((r) => r.id === editingRole)?.permissions.length ?? 0 : 0, total: PERMISSIONS.length })}
            </span>
            <Button variant="primary" onClick={() => setEditingRole(null)}>{t('action.done')}</Button>
          </>
        }
      >
        {editingRole && (() => {
          const r = roles.find((x) => x.id === editingRole)!
          const toggle = (code: PermissionCode, on: boolean) => {
            setRolePermissions(r.id, on ? r.permissions.filter((x) => x !== code) : [...r.permissions, code])
          }
          return (
            <div className="perm-editor">
              {PERMISSION_DOMAINS.map((domain) => {
                const codes = PERMISSIONS.filter((p) => p.domain === domain)
                const held = codes.filter((c) => r.permissions.includes(c.code)).length
                return (
                  <section key={domain} className="perm-editor__group">
                    <header className="perm-editor__head">
                      <span>{t(`permDomain.${domain}`, domain)}</span>
                      <span className="t-2xs t-num t-subtle">{held}/{codes.length}</span>
                      <button
                        className="perm-editor__all"
                        onClick={() => {
                          const all = held === codes.length
                          setRolePermissions(r.id, all
                            ? r.permissions.filter((x) => !codes.some((c) => c.code === x))
                            : [...new Set([...r.permissions, ...codes.map((c) => c.code)])])
                        }}
                      >
                        {held === codes.length ? t('users.clearAll') : t('users.grantAll')}
                      </button>
                    </header>
                    {codes.map((c) => {
                      const on = r.permissions.includes(c.code)
                      return (
                        <label key={c.code} className="perm-row" data-on={on}>
                          <input type="checkbox" checked={on} onChange={() => toggle(c.code, on)} />
                          <span className="perm-row__body">
                            <span className="perm-row__label">{t(`perm.${c.code}`, c.label)}</span>
                            <code className="perm-row__code">{c.code}</code>
                            <span className="perm-row__where">{t(`permWhere.${c.code}`, c.enforcedAt)}</span>
                          </span>
                        </label>
                      )
                    })}
                  </section>
                )
              })}
            </div>
          )
        })()}
      </Modal>

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title={t('users.addTitle', 'Add user')}
        description={t('users.addDesc', 'Create the account directly — the user is active immediately and can sign in with this password. No invitation is sent.')}
        footer={
          <>
            <Button variant="ghost" onClick={() => setAddOpen(false)}>{t('action.cancel', 'Cancel')}</Button>
            <Button variant="primary" icon="check" loading={busy} onClick={addUser}>{t('users.add', 'Add user')}</Button>
          </>
        }
      >
        <div className="stack-4">
          <Field label={t('auth.fullName', 'Full name')} required htmlFor="add-name">
            <input id="add-name" className="input" value={newUser.name} onChange={(e) => setNewUser({ ...newUser, name: e.target.value })} placeholder={t('auth.placeholderName')} autoFocus />
          </Field>
          <Field label={t('field.email')} required htmlFor="add-email">
            <input id="add-email" className="input" type="email" dir="ltr" value={newUser.email} onChange={(e) => setNewUser({ ...newUser, email: e.target.value })} placeholder={t('ph.email')} />
          </Field>
          <Field label={t('auth.password', 'Password')} required htmlFor="add-password" hint={t('users.passwordHintPolicy', 'At least 8 characters with upper- and lower-case letters, a digit and a symbol. Share it with the user; they can change it on their Profile page.')}>
            <div className="control-with-add">
              <input id="add-password" className="input" dir="ltr" type={showPassword ? 'text' : 'password'} value={newUser.password} onChange={(e) => setNewUser({ ...newUser, password: e.target.value })} placeholder="••••••••" autoComplete="new-password" />
              <button type="button" className="btn btn--ghost btn--sm option-add-btn" aria-pressed={showPassword} onClick={() => setShowPassword((v) => !v)}>
                <Icon name={showPassword ? 'eyeOff' : 'eye'} size={13} /> {showPassword ? t('action.hide', 'Hide') : t('action.show', 'Show')}
              </button>
            </div>
          </Field>
          <Field label={t('users.role')} hint={t('users.roleHint')}>
            <div className="stack-2">
              {roles.map((r) => (
                <label key={r.id} className="role-option" data-active={newUser.roleId === r.id}>
                  <input type="radio" name="add-role" checked={newUser.roleId === r.id} onChange={() => setNewUser({ ...newUser, roleId: r.id })} />
                  <span className="flex-1">
                    <span className="t-sm" style={{ fontWeight: 550, display: 'block' }}>{roleLabel(r.id, r.name)}</span>
                    <span className="t-2xs t-subtle">{t('users.permCount', { n: r.permissions.length })} · {t(`roleDesc.${r.id}`, r.description)}</span>
                  </span>
                  {newUser.roleId === r.id && <Icon name="check" size={14} style={{ color: 'var(--accent)' }} />}
                </label>
              ))}
            </div>
          </Field>
        </div>
      </Modal>

      <Modal
        open={Boolean(roleTarget)}
        onClose={() => setRoleTarget(null)}
        title={t('users.changeRoleTitle', { name: roleTarget?.name ?? '' })}
        footer={<Button variant="ghost" onClick={() => setRoleTarget(null)}>{t('action.done')}</Button>}
      >
        <div className="stack-2">
          {roles.map((r) => (
            <button
              key={r.id}
              className="role-option"
              data-active={roleTarget?.roleId === r.id}
              onClick={async () => {
                const target = roleTarget!
                if (target.roleId === r.id) { setRoleTarget(null); return }
                const res = await adminUpdateAccount(target.id, { roleId: r.id })
                if (!res.ok) { toast(failText(res.error), 'error'); return }
                recordAudit({ actor: actor.name, action: 'Changed role', target: `${target.name} → ${r.name}`, kind: 'access', tone: 'info' })
                toast(t('users.nowRole', { name: target.name, role: roleLabel(r.id, r.name) }))
                setRoleTarget(null)
              }}
            >
              <span style={{ flex: 1, textAlign: 'start' }}>
                <span className="t-sm" style={{ fontWeight: 550, display: 'block' }}>{roleLabel(r.id, r.name)}</span>
                <span className="t-2xs t-subtle">{t('users.permCount', { n: r.permissions.length })}</span>
              </span>
              {roleTarget?.roleId === r.id && <Icon name="check" size={14} style={{ color: 'var(--accent)' }} />}
            </button>
          ))}
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(removeTarget)}
        title={t('users.removeTitle', { name: removeTarget?.name ?? '' })}
        body={t('users.removeBody')}
        confirmLabel={t('users.remove')}
        onConfirm={async () => {
          const target = removeTarget!
          const res = await removeAccount(target.id)
          setRemoveTarget(null)
          if (!res.ok) { toast(failText(res.error), 'error'); return }
          recordAudit({ actor: actor.name, action: 'Removed user', target: target.name, kind: 'access', tone: 'danger' })
          toast(t('users.removed', { name: target.name }), 'warning')
        }}
        onCancel={() => setRemoveTarget(null)}
      />

      <AdminPasswordDialog account={passwordTarget} onClose={() => setPasswordTarget(null)} />
      <SessionsDialog member={sessionsTarget} onClose={() => setSessionsTarget(null)} />
    </main>
  )
}

function SessionsDialog({ member, onClose }: { member: Member | null; onClose: () => void }) {
  const t = useT()
  return (
    <Modal open={Boolean(member)} onClose={onClose} title={t('users.manageDevices', 'Signed-in devices')}
      description={member ? `${member.name} · ${member.email}` : undefined}
      footer={<Button variant="ghost" onClick={onClose}>{t('action.done', 'Done')}</Button>}>
      {member && <SessionsList accountId={member.id} />}
    </Modal>
  )
}

export function AuditHistory() {
  const t = useT()
  const { locale } = useI18n()
  const toast = useToast()
  const { audit } = useStore()
  const [filter, setFilter] = useState('all')
  const events = audit
  const filtered = filter === 'all' ? events : events.filter((e) => e.kind === filter)
  const auditWin = useWindowedList(filtered, { estimate: 52 })

  return (
    <main className="page">
      <PageHeader
        eyebrow={t('nav.operations')}
        title={t('nav.audit')}
        description={t('audit.description')}
        actions={<ExportMenu label={t('audit.exportLog')} disabled={!filtered.length} onExport={async (format) => {
          const lang = currentLang()
          await downloadTable(
            [t('audit.col.time', 'Time'), t('audit.col.actor', 'User'), t('audit.col.action', 'Action'), t('audit.col.target', 'Target'), t('audit.col.kind', 'Type'), t('audit.col.fields', 'Fields'), t('audit.col.record', 'Record ID')],
            filtered.map((e) => [new Date(e.at).toLocaleString(locale), e.actor, localizeMessage(e.action, lang), localizeMessage(e.target, lang), t(`audit.kind.${e.kind}`, e.kind), (e.fields ?? []).join(', '), e.recordId ?? '']),
            'geocorp-audit-log', format, t('nav.audit'),
          )
          toast(t('audit.exportedLogN', '{n} events exported').replace('{n}', String(filtered.length)))
        }} />}
      />
      <Card flush>
        <div className="toolbar">
          <select className="select select--sm" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label={t('audit.filterEvents')} style={{ width: 'auto' }}>
            <option value="all">{t('audit.allEvents')}</option>
            <option value="record">{t('audit.recordChanges')}</option>
            <option value="form">{t('audit.formChanges')}</option>
            <option value="data">{t('audit.dataChanges')}</option>
            <option value="access">{t('audit.accessChanges')}</option>
            <option value="system">{t('audit.systemEvents')}</option>
          </select>
          <span className="t-xs t-subtle">{t('audit.events', { n: filtered.length })}</span>
        </div>
        <div className="timeline" style={{ padding: 'var(--sp-4) var(--sp-5)' }} ref={auditWin.containerRef}>
          {auditWin.padTop > 0 && <div aria-hidden="true" className="win-spacer" style={{ height: auditWin.padTop }} />}
          {auditWin.visible.map((e, i) => (
            <div key={auditWin.start + i} data-row className="timeline__item">
              <span className="timeline__dot" data-tone={e.tone} />
              <div className="flex-1">
                <div className="t-sm">
                  <strong className="fw-550">{e.actor}</strong>{' '}
                  <span className="t-muted">{localizeMessage(e.action, currentLang())}</span>{' '}
                  <span>{localizeMessage(e.target, currentLang())}</span>
                </div>
                <div className="t-xs t-subtle" style={{ marginTop: 1 }}>{new Date(e.at).toLocaleString(locale)}</div>
              </div>
              <Badge tone="neutral">{t(`audit.kind.${e.kind}`, e.kind)}</Badge>
            </div>
          ))}
          {auditWin.padBottom > 0 && <div aria-hidden="true" className="win-spacer" style={{ height: auditWin.padBottom }} />}
        </div>
      </Card>
    </main>
  )
}

export function Archive() {
  const t = useT()
  const toast = useToast()
  const { companies, restoreCompany, deleteCompany, reinstateCompanies, can } = useStore()
  const [selected, setSelected] = useState<string[]>([])
  const [deleteOne, setDeleteOne] = useState<{ id: string; name: string } | null>(null)
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false)
  const mayDelete = can('companies.delete')
  const rows = companies
    .filter((c) => c.archived)
    .map((c) => ({
      id: c.id,
      name: c.name,
      city: c.city,
      at: c.updatedAt,
      reason: t('archive.byUser'),
    }))
  const allSelected = rows.length > 0 && selected.length === rows.length
  const archiveWin = useWindowedList(rows, { estimate: 52 })
  const toggleRow = (id: string, on: boolean) =>
    setSelected(on ? [...selected, id] : selected.filter((x) => x !== id))
  const bulkRestore = () => {
    selected.forEach(restoreCompany)
    toast(t('archive.restoredBulk').replace('{n}', String(selected.length)))
    setSelected([])
  }
  const bulkDelete = () => {
    const removed = companies.filter((c) => selected.includes(c.id))
    selected.forEach(deleteCompany)
    toast(t('archive.deletedBulk').replace('{n}', String(selected.length)), 'success', { action: { label: t('action.undo', 'Undo'), onClick: () => reinstateCompanies(removed) } })
    setSelected([])
    setBulkDeleteOpen(false)
  }

  return (
    <main className="page">
      <PageHeader
        eyebrow={t('nav.operations')}
        title={t('nav.archive')}
        description={t('archive.description')}
        actions={<ExportMenu label={t('archive.exportManifest')} disabled={!rows.length} onExport={async (format) => {
          const archived = companies.filter((c) => c.archived)
          await downloadTable(
            [t('detail.recordId'), t('field.name', 'Name'), t('field.city', 'City'), t('field.country', 'Country'), t('archive.col.archivedAt', 'Archived / last change'), t('detail.created'), t('detail.owner'), t('common.photographs'), t('details.documents')],
            archived.map((c) => [c.id, c.name, c.city, c.country, new Date(c.updatedAt).toLocaleString(), new Date(c.createdAt).toLocaleString(), c.createdBy ?? '', c.photos.length, c.documents.length]),
            'geocorp-archive-manifest', format, t('nav.archive'),
          )
          toast(t('archive.manifestExportedN', 'Manifest of {n} archived records exported').replace('{n}', String(archived.length)))
        }} />}
      />
      <Card flush>
        {rows.length === 0 ? (
          <EmptyState icon="archive" title={t('archive.nothing')} text={t('archive.nothingText')} />
        ) : (
          <>
            {selected.length > 0 && (
              <div className="bulk-bar">
                <span className="t-sm"><strong>{selected.length}</strong> {t('list.selectedCount', 'selected')}</span>
                <Button size="sm" variant="secondary" icon="backup" onClick={bulkRestore}>{t('archive.restoreBulk')}</Button>
                {mayDelete && (
                  <Button size="sm" variant="danger" icon="trash" onClick={() => setBulkDeleteOpen(true)}>{t('action.deleteForever')}</Button>
                )}
                <Button size="sm" variant="ghost" onClick={() => setSelected([])}>{t('action.cancel')}</Button>
              </div>
            )}
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th style={{ width: 36 }}>
                      <input
                        type="checkbox"
                        className="checkbox"
                        checked={allSelected}
                        aria-label={t('common.all')}
                        onChange={(e) => setSelected(e.target.checked ? rows.map((r) => r.id) : [])}
                      />
                    </th>
                    <th>{t('archive.record')}</th>
                    <th>{t('common.city')}</th>
                    <th>{t('archive.reason')}</th>
                    <th>{t('archive.archivedCol')}</th>
                    <th style={{ width: 190 }} />
                  </tr>
                </thead>
                <tbody ref={archiveWin.containerRef}>
                  {archiveWin.padTop > 0 && <tr aria-hidden="true" className="win-spacer" style={{ height: archiveWin.padTop }}><td colSpan={6} /></tr>}
                  {archiveWin.visible.map((r) => {
                    const isSel = selected.includes(r.id)
                    return (
                      <tr key={r.id} data-row className={isSel ? 'is-selected' : undefined}>
                        <td className="cell-check">
                          <input
                            type="checkbox"
                            className="checkbox"
                            checked={isSel}
                            aria-label={t('list.selectRow', { name: r.name })}
                            onChange={(e) => toggleRow(r.id, e.target.checked)}
                          />
                        </td>
                        <td className="fw-550">{r.name}</td>
                        <td className="t-muted">{r.city}</td>
                        <td className="t-xs t-muted">{r.reason}</td>
                        <td className="t-xs t-muted">{relative(r.at)}</td>
                        <td>
                          <div className="row gap-2">
                            <Button size="sm" variant="ghost" icon="backup" onClick={() => { restoreCompany(r.id); setSelected((s) => s.filter((id) => id !== r.id)); toast(t('archive.restored', { name: r.name })) }}>
                              {t('archive.restore')}
                            </Button>
                            {mayDelete && (
                              <Button size="sm" variant="ghost" icon="trash" onClick={() => setDeleteOne({ id: r.id, name: r.name })}>
                                {t('action.deleteForever')}
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                  {archiveWin.padBottom > 0 && <tr aria-hidden="true" className="win-spacer" style={{ height: archiveWin.padBottom }}><td colSpan={6} /></tr>}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Card>
      <ConfirmDialog
        open={deleteOne !== null}
        onCancel={() => setDeleteOne(null)}
        onConfirm={() => {
          if (!deleteOne) return
          const removed = companies.filter((c) => c.id === deleteOne.id)
          deleteCompany(deleteOne.id)
          toast(t('archive.deleted', { name: deleteOne.name }), 'success', { action: { label: t('action.undo', 'Undo'), onClick: () => reinstateCompanies(removed) } })
          setSelected((s) => s.filter((id) => id !== deleteOne.id))
          setDeleteOne(null)
        }}
        title={t('archive.deleteTitle')}
        body={t('archive.deleteBody').replace('{name}', deleteOne?.name ?? '')}
        confirmLabel={t('action.deleteForever')}
        tone="danger"
      />
      <ConfirmDialog
        open={bulkDeleteOpen}
        onCancel={() => setBulkDeleteOpen(false)}
        onConfirm={bulkDelete}
        title={t('archive.deleteTitle')}
        body={t('archive.deleteBulkBody').replace('{n}', String(selected.length))}
        confirmLabel={t('action.deleteForever')}
        tone="danger"
      />
    </main>
  )
}

export { Toggle }
