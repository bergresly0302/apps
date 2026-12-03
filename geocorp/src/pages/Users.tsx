import { useEffect, useMemo, useState } from 'react'
import { Badge, Button, Card, ConfirmDialog, EmptyState, Field, IconButton, Menu, Modal, PageHeader, Toggle, useToast } from '../components/ui/primitives'
import { Icon } from '../components/ui/Icon'
import { ProfileAvatar } from '../components/ui/ProfileAvatar'
import { ForgotPasswordDialog } from '../components/PasswordForms'
import { relative } from '../lib/format'
import { useStore } from '../lib/store'
import { PERMISSIONS, PERMISSION_DOMAINS, type PermissionCode } from '../lib/permissions'
import { useGuardedAction } from '../components/ui/PermissionGate'
import { createManagedAccount, getAccount, listPendingAccounts, subscribeAccounts, type PhotoVisibility } from '../lib/auth'
import { recordAudit } from '../lib/audit'
import { PendingApprovalRow } from '../components/ApprovalButtons'
import { useT, useLabels, useI18n, currentLang } from '../lib/i18n'
import { localizeMessage } from '../lib/messages'

interface Member {
  id: string; name: string; email: string; roleId: string; status: 'active' | 'invited' | 'suspended'; lastSeen: string; devices: number; accountId?: string
}

const seedMembers: Member[] = [
  { id: 'u1', name: 'Elena Petrova', email: 'elena@acme-holding.com', roleId: 'admin', status: 'active', lastSeen: '2026-11-22T09:40:00Z', devices: 2, accountId: 'acc-1' },
  { id: 'u2', name: 'Marco Rossi', email: 'marco@acme-holding.com', roleId: 'form-manager', status: 'active', lastSeen: '2026-11-22T08:15:00Z', devices: 1, accountId: 'acc-2' },
  { id: 'u3', name: 'Ana Kovač', email: 'ana@acme-holding.com', roleId: 'company-editor', status: 'active', lastSeen: '2026-11-21T17:02:00Z', devices: 3, accountId: 'acc-3' },
  { id: 'u4', name: 'Lars Nielsen', email: 'lars@acme-holding.com', roleId: 'company-editor', status: 'active', lastSeen: '2026-11-20T13:30:00Z', devices: 1 },
  { id: 'u5', name: 'Sofia Almeida', email: 'sofia@acme-holding.com', roleId: 'data-exchange', status: 'active', lastSeen: '2026-11-22T06:48:00Z', devices: 2, accountId: 'acc-4' },
  { id: 'u6', name: 'Tomas Nowak', email: 'tomas@acme-holding.com', roleId: 'viewer', status: 'invited', lastSeen: '2026-11-19T09:00:00Z', devices: 0 },
  { id: 'u7', name: 'Ruth Meyer', email: 'ruth@acme-holding.com', roleId: 'auditor', status: 'suspended', lastSeen: '2026-10-28T15:12:00Z', devices: 0 },
]

export function Users() {
  const t = useT()
  const { role: roleLabel } = useLabels()
  const toast = useToast()
  const guard = useGuardedAction()
  const { roles, setRolePermissions, actor, switchRole } = useStore()
  const [members, setMembers] = useState<Member[]>(seedMembers)
  const [inviteOpen, setInviteOpen] = useState(false)
  const [invite, setInvite] = useState({ email: '', roleId: 'company-editor', message: '' })
  const [addOpen, setAddOpen] = useState(false)
  const [newUser, setNewUser] = useState({ name: '', email: '', password: '', roleId: 'company-editor' })
  const [showPassword, setShowPassword] = useState(false)
  const [resetTarget, setResetTarget] = useState<Member | null>(null)

  /* Direct addition: the account is created active and can sign in at once. */
  const addUser = async () => {
    if (!newUser.name.trim()) { toast(t('auth.nameRequired', 'Enter your full name.'), 'error'); return }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(newUser.email.trim())) { toast(t('valid.email'), 'error'); return }
    if (newUser.password.length < 8) { toast(t('auth.shortPassword', 'Use at least 8 characters for the password.'), 'error'); return }
    if (members.some((m) => m.email.toLowerCase() === newUser.email.trim().toLowerCase())) {
      toast(t('users.exists', 'A member with this email already exists.'), 'error'); return
    }
    const result = await createManagedAccount({ name: newUser.name, email: newUser.email, password: newUser.password, roleId: newUser.roleId })
    if (!result.ok) {
      toast(result.error === 'exists' ? t('users.exists', 'A member with this email already exists.') : t('valid.email'), 'error')
      return
    }
    setMembers((prev) => [
      ...prev,
      {
        id: `u${Date.now()}`, name: result.account.name, email: result.account.email,
        roleId: result.account.roleId, status: 'active', lastSeen: new Date().toISOString(), devices: 1,
        accountId: result.account.id,
      },
    ])
    setAddOpen(false)
    setNewUser({ name: '', email: '', password: '', roleId: 'company-editor' })
    recordAudit({ actor: actor.name, action: 'Added user', target: result.account.name, kind: 'access', tone: 'info' })
    toast(t('users.added', 'User {name} added — they can sign in now.').replace('{name}', result.account.name))
  }
  const [pendingTick, setPendingTick] = useState(0)
  useEffect(() => subscribeAccounts(() => setPendingTick((n) => n + 1)), [])
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const pendingAccounts = useMemo(() => listPendingAccounts(), [pendingTick])
  const [editingRole, setEditingRole] = useState<string | null>(null)
  const roleName = (id: string) => roles.find((r) => r.id === id)?.name ?? id
  const [removeTarget, setRemoveTarget] = useState<Member | null>(null)
  const [roleTarget, setRoleTarget] = useState<Member | null>(null)

  const sendInvite = () => {
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(invite.email)) { toast(t('valid.email'), 'error'); return }
    setMembers((prev) => [
      ...prev,
      {
        id: `u${Date.now()}`, name: invite.email.split('@')[0].replace('.', ' '), email: invite.email,
        roleId: invite.roleId, status: 'invited', lastSeen: new Date().toISOString(), devices: 0,
      },
    ])
    setInviteOpen(false)
    setInvite({ email: '', roleId: 'company-editor', message: '' })
    toast(t('users.inviteSent', { email: invite.email }))
  }

  return (
    <main className="page">
      <PageHeader
        eyebrow={t('nav.administration')}
        title={t('nav.users')}
        description={t('users.description')}
        actions={(
          <>
            <Button variant="secondary" icon="mail" onClick={() => guard('settings.users.manage', () => setInviteOpen(true))}>{t('users.invite')}</Button>
            <Button variant="primary" icon="plus" onClick={() => guard('settings.users.manage', () => setAddOpen(true))}>{t('users.add', 'Add user')}</Button>
          </>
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

      <div className="grid-4">
        <Card><div className="row-between"><span className="t-xs t-subtle">{t('users.members')}</span><span className="t-sm t-num fw-600">{members.length}</span></div></Card>
        <Card><div className="row-between"><span className="t-xs t-subtle">{t('users.activeNow')}</span><Badge tone="success" dot>3</Badge></div></Card>
        <Card><div className="row-between"><span className="t-xs t-subtle">{t('users.pendingInvites')}</span><span className="t-sm t-num fw-600">{members.filter((m) => m.status === 'invited').length}</span></div></Card>
        <Card><div className="row-between"><span className="t-xs t-subtle">{t('users.rolesConfigured')}</span><span className="t-sm t-num fw-600">{roles.length}</span></div></Card>
      </div>

      <Card>
        {members.length === 0 ? (
          <EmptyState icon="users" title={t('users.noMembers')} text={t('users.noMembersText')} action={<Button variant="primary" onClick={() => setInviteOpen(true)}>{t('users.invite')}</Button>} />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>{t('users.member')}</th><th>{t('users.role')}</th><th>{t('common.status')}</th><th className="num">{t('users.devices')}</th><th>{t('users.lastActive')}</th><th style={{ width: 44 }} /></tr></thead>
              <tbody>
                {members.map((m) => {
                  const account = m.accountId ? getAccount(m.accountId) : null
                  const visibility = (account?.photoVisibility ?? 'public') as PhotoVisibility
                  return (
                  <tr key={m.id}>
                    <td>
                      <div className="row" style={{ gap: 9 }}>
                        <ProfileAvatar accountId={m.accountId ?? m.id} name={m.name} size="sm" visibility={visibility} />
                        <div className="stack-1">
                          <span className="fw-550">{m.name}</span>
                          <span className="t-xs t-subtle">{m.email}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <button className="badge badge--neutral" style={{ cursor: 'pointer' }} onClick={() => setRoleTarget(m)}>
                        {roleLabel(m.roleId, roleName(m.roleId))} <Icon name="chevronDown" size={10} />
                      </button>
                    </td>
                    <td>
                      <Badge tone={m.status === 'active' ? 'success' : m.status === 'invited' ? 'warning' : 'danger'} dot>
                        {t(`memberStatus.${m.status}`, m.status)}
                      </Badge>
                    </td>
                    <td className="num t-num t-muted">{m.devices}</td>
                    <td className="t-xs t-muted">{m.status === 'invited' ? t('users.invitePending') : relative(m.lastSeen)}</td>
                    <td>
                      <Menu trigger={(p) => <IconButton name="more" label={t('users.memberActions', { name: m.name })} {...p} />}>
                        {(close) => (
                          <>
                            <button className="menu__item" onClick={() => { close(); setRoleTarget(m) }}>
                              <Icon name="shield" size={14} /> {t('users.changeRole')}
                            </button>
                            <button className="menu__item" onClick={() => { close(); setResetTarget(m) }}>
                              <Icon name="mail" size={14} /> {t('users.sendReset')}
                            </button>
                            <button className="menu__item" onClick={() => {
                              const nextStatus = m.status === 'suspended' ? 'active' : 'suspended'
                              close()
                              setMembers((p) => p.map((x) => x.id === m.id ? { ...x, status: nextStatus } : x))
                              recordAudit({ actor: actor.name, action: nextStatus === 'suspended' ? 'Suspended user' : 'Reactivated user', target: m.name, kind: 'access', tone: nextStatus === 'suspended' ? 'warning' : 'success' })
                              toast(nextStatus === 'suspended' ? t('users.suspended', { name: m.name }) : t('users.reactivated', { name: m.name }), 'warning')
                            }}>
                              <Icon name={m.status === 'suspended' ? 'check' : 'pause'} size={14} />
                              {m.status === 'suspended' ? t('users.reactivate') : t('users.suspend')}
                            </button>
                            <div className="menu__sep" />
                            <button className="menu__item menu__item--danger" onClick={() => { close(); setRemoveTarget(m) }}>
                              <Icon name="trash" size={14} /> {t('users.remove')}
                            </button>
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
                  <Button size="sm" variant="ghost" icon="users" onClick={() => toast(t('users.membersHold', { n: members.filter((m) => m.roleId === r.id).length, role: roleLabel(r.id, r.name) }))}>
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
            <Button variant="primary" icon="check" onClick={addUser}>{t('users.add', 'Add user')}</Button>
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
          <Field label={t('auth.password', 'Password')} required htmlFor="add-password" hint={t('users.passwordHint', 'At least 8 characters. Share it with the user so they can sign in.')}>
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
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title={t('users.inviteTitle')}
        description={t('users.inviteDesc')}
        footer={
          <>
            <Button variant="ghost" onClick={() => setInviteOpen(false)}>{t('common.cancel')}</Button>
            <Button variant="primary" icon="mail" onClick={sendInvite}>{t('users.sendInvitation')}</Button>
          </>
        }
      >
        <div className="stack-4">
          <Field label={t('field.email')} required htmlFor="inv-email">
            <input id="inv-email" className="input" value={invite.email} onChange={(e) => setInvite({ ...invite, email: e.target.value })} placeholder="name@company.com" autoFocus />
          </Field>
          <Field label={t('users.role')} hint={t('users.roleHint')}>
            <div className="stack-2">
              {roles.map((r) => (
                <label key={r.id} className="role-option" data-active={invite.roleId === r.id}>
                  <input type="radio" name="role" checked={invite.roleId === r.id} onChange={() => setInvite({ ...invite, roleId: r.id })} />
                  <span className="flex-1">
                    <span className="t-sm" style={{ fontWeight: 550, display: 'block' }}>{roleLabel(r.id, r.name)}</span>
                    <span className="t-2xs t-subtle">{t('users.permCount', { n: r.permissions.length })} · {t(`roleDesc.${r.id}`, r.description)}</span>
                  </span>
                  {invite.roleId === r.id && <Icon name="check" size={14} style={{ color: 'var(--accent)' }} />}
                </label>
              ))}
            </div>
          </Field>
          <Field label={t('users.message')} hint={t('users.messageHint')} htmlFor="inv-msg">
            <textarea id="inv-msg" className="textarea" rows={2} value={invite.message} onChange={(e) => setInvite({ ...invite, message: e.target.value })} />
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
              onClick={() => {
                setMembers((p) => p.map((x) => (x.id === roleTarget!.id ? { ...x, roleId: r.id } : x)))
                toast(t('users.nowRole', { name: roleTarget?.name ?? '', role: roleLabel(r.id, r.name) }))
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
        onConfirm={() => {
          setMembers((p) => p.filter((x) => x.id !== removeTarget!.id))
          recordAudit({ actor: actor.name, action: 'Removed user', target: removeTarget?.name ?? '', kind: 'access', tone: 'danger' })
          toast(t('users.removed', { name: removeTarget?.name ?? '' }), 'warning')
          setRemoveTarget(null)
        }}
        onCancel={() => setRemoveTarget(null)}
      />

      <ForgotPasswordDialog
        open={Boolean(resetTarget)}
        initialEmail={resetTarget?.email ?? ''}
        onClose={() => setResetTarget(null)}
      />
    </main>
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

  return (
    <main className="page">
      <PageHeader
        eyebrow={t('nav.operations')}
        title={t('nav.audit')}
        description={t('audit.description')}
        actions={<Button variant="secondary" icon="download" onClick={() => toast(t('audit.exportedLog'))}>{t('audit.exportLog')}</Button>}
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
        <div className="timeline" style={{ padding: 'var(--sp-4) var(--sp-5)' }}>
          {filtered.map((e, i) => (
            <div key={i} className="timeline__item">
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
        </div>
      </Card>
    </main>
  )
}

export function Archive() {
  const t = useT()
  const toast = useToast()
  const { companies, restoreCompany, deleteCompany, can } = useStore()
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
      reason: c.id === 'c-139' ? t('archive.divestment') : c.id === 'c-110' ? t('archive.contractEnded') : t('archive.byUser'),
    }))
  const allSelected = rows.length > 0 && selected.length === rows.length
  const toggleRow = (id: string, on: boolean) =>
    setSelected(on ? [...selected, id] : selected.filter((x) => x !== id))
  const bulkRestore = () => {
    selected.forEach(restoreCompany)
    toast(t('archive.restoredBulk').replace('{n}', String(selected.length)))
    setSelected([])
  }
  const bulkDelete = () => {
    selected.forEach(deleteCompany)
    toast(t('archive.deletedBulk').replace('{n}', String(selected.length)))
    setSelected([])
    setBulkDeleteOpen(false)
  }

  return (
    <main className="page">
      <PageHeader
        eyebrow={t('nav.operations')}
        title={t('nav.archive')}
        description={t('archive.description')}
        actions={<Button variant="secondary" icon="download" onClick={() => toast(t('archive.manifestExported'))}>{t('archive.exportManifest')}</Button>}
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
                <tbody>
                  {rows.map((r) => {
                    const isSel = selected.includes(r.id)
                    return (
                      <tr key={r.id} className={isSel ? 'is-selected' : undefined}>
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
          deleteCompany(deleteOne.id)
          toast(t('archive.deleted', { name: deleteOne.name }))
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
