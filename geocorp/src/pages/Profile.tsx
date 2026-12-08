import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Badge, Button, Card, ConfirmDialog, Field, PageHeader, Segmented, useToast } from '../components/ui/primitives'
import { Icon } from '../components/ui/Icon'
import { ProfileAvatar } from '../components/ui/ProfileAvatar'
import { ProfilePictureEditor } from '../components/ProfilePictureEditor'
import { PasswordChangeForm } from '../components/PasswordForms'
import { SessionsList } from '../components/SessionsList'
import { useStore } from '../lib/store'
import { useT, useLabels, currentLang } from '../lib/i18n'
import { localizeMessage } from '../lib/messages'
import { relative } from '../lib/format'

/**
 * Account page — every signed-in member's own profile and security, reachable
 * without any administrative permission. It only ever operates on the
 * signed-in account (ownership is enforced by the store), so a member cannot
 * view or modify another account from here.
 */
export function Profile() {
  const navigate = useNavigate()
  const toast = useToast()
  const t = useT()
  const { role: roleLabel } = useLabels()
  const {
    actor, profilePhotoUrl, setProfilePhoto, clearProfilePhoto,
    setPhotoVisibility, roles, viewAccount, audit, switchRole, canManageAccounts,
  } = useStore()

  const [editorOpen, setEditorOpen] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const account = viewAccount(actor.id)
  const visibility = account?.photoVisibility ?? 'public'
  const role = roles.find((r) => r.id === actor.roleId)
  const myAudit = useMemo(
    () => audit.filter((e) => e.actor === actor.name || e.target === actor.email).slice(0, 6),
    [audit, actor.name, actor.email],
  )

  const onSavePhoto = async (blob: Blob) => {
    await setProfilePhoto(blob)
    setEditorOpen(false)
    toast(t('photo.saved', 'Profile picture updated.'), 'success')
  }

  const onDeletePhoto = async () => {
    await clearProfilePhoto()
    setConfirmDelete(false)
    toast(t('photo.deleted', 'Profile picture removed.'), 'info')
  }

  return (
    <main className="page">
      <PageHeader
        eyebrow={t('nav.account')}
        title={t('profile.title', 'My account')}
        description={t('profile.description', 'Manage your profile picture, privacy and password.')}
      />

      <div className="profile-layout">
        <div className="stack-5">
          {/* ------------------------------ Profile ------------------------------ */}
          <Card title={t('profile.picture', 'Profile picture')}>
            <div className="stack-4">
              <div className="profile-picture">
                <ProfileAvatar accountId={actor.id} name={actor.name} size="lg" visibility={visibility} />
                <div className="profile-picture__meta">
                  <div className="t-h3 fw-600">{actor.name}</div>
                  <div className="t-xs t-subtle">{actor.email}</div>
                  <div className="role-chip" style={{ marginTop: 6 }}>
                    <Icon name="shield" size={12} />
                    {roleLabel(actor.roleId, role?.name ?? 'Member')}
                    <span className="t-num">{role?.permissions.length ?? 0}/34</span>
                  </div>
                </div>
              </div>

              <div className="row gap-3 flex-wrap">
                <Button variant="primary" icon="upload" onClick={() => setEditorOpen(true)}>
                  {t('photo.change', 'Change Picture')}
                </Button>
                <Button
                  variant="secondary"
                  icon="trash"
                  disabled={!profilePhotoUrl}
                  onClick={() => setConfirmDelete(true)}
                >
                  {t('photo.delete', 'Delete Picture')}
                </Button>
              </div>
              {!profilePhotoUrl && (
                <p className="t-2xs t-subtle">
                  {t('photo.noneHint', 'No picture uploaded yet — a default avatar is shown.')}
                </p>
              )}

              <div className="divider" />

              <Field label={t('photo.privacy', 'Picture privacy')}
                hint={t('photo.privacyHint', 'Choose who can see your profile picture.')}>
                <Segmented
                  ariaLabel={t('photo.privacy', 'Picture privacy')}
                  value={visibility}
                  onChange={(v) => {
                    setPhotoVisibility(v as 'public' | 'members' | 'private')
                    toast(t('photo.privacySaved', 'Privacy updated.'), 'success')
                  }}
                  options={[
                    { value: 'public', label: t('photo.visibility.public', 'Everyone') },
                    { value: 'members', label: t('photo.visibility.members', 'Members') },
                    { value: 'private', label: t('photo.visibility.private', 'Only me') },
                  ]}
                />
              </Field>
            </div>
          </Card>

          {/* ------------------------------ Security ------------------------------ */}
          <Card title={t('profile.security', 'Security')}>
            <div className="stack-4">
              <p className="t-xs t-subtle">{t('pwd.sectionHintDevices', 'Change your password any time, on any device. You stay signed in here; your other devices are signed out and use the new password.')}</p>
              {account?.passwordChangedAt && (
                <p className="t-2xs t-subtle"><Icon name="clock" size={12} /> {t('pwd.lastChanged', 'Password last changed {when}').replace('{when}', relative(account.passwordChangedAt))}</p>
              )}
              <PasswordChangeForm />
            </div>
          </Card>

          <Card title={t('sessions.title', 'Signed-in devices')}>
            <div className="stack-3">
              <p className="t-xs t-subtle">{t('sessions.hint', 'Every browser or phone where you are signed in. Sign out any device you no longer use.')}</p>
              <SessionsList />
            </div>
          </Card>

          {/* ------------------------------ Account info ------------------------------ */}
          <Card title={t('profile.accountInfo', 'Account details')}>
            <div className="stack-3">
              {[
                [t('profile.name', 'Full name'), actor.name],
                [t('profile.email', 'Email'), actor.email],
                [t('profile.role', 'Role'), roleLabel(actor.roleId, role?.name ?? 'Member')],
                [t('profile.memberSince', 'Member since'), relative(account?.createdAt ?? new Date().toISOString())],
              ].map(([k, v]) => (
                <div key={k} className="row-between t-xs">
                  <span className="t-subtle">{k}</span>
                  <span className="fw-550">{v}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* ------------------------------ Side column ------------------------------ */}
        <aside className="stack-5">
          <Card title={t('profile.activity', 'Recent security activity')} flush>
            {myAudit.length === 0 ? (
              <p className="t-xs t-subtle" style={{ padding: 'var(--sp-4)' }}>{t('profile.noActivity', 'No security events yet.')}</p>
            ) : (
              <div className="timeline" style={{ padding: 'var(--sp-3) var(--sp-4)' }}>
                {myAudit.map((e) => (
                  <div key={e.id} className="timeline__item">
                    <span className="timeline__dot" data-tone={e.tone} />
                    <div className="flex-1">
                      <div className="t-xs">{localizeMessage(e.action, currentLang())} <span className="t-subtle">· {localizeMessage(e.target, currentLang())}</span></div>
                      <div className="t-2xs t-subtle">{relative(e.at)}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card title={t('profile.access', 'Access & roles')}>
            <div className="stack-3">
              <div className="row-between t-xs">
                <span className="t-subtle">{t('profile.yourRole', 'Your role')}</span>
                <Badge tone={canManageAccounts ? 'accent' : 'neutral'}>
                  {roleLabel(actor.roleId, role?.name ?? 'Member')}
                </Badge>
              </div>
              <p className="t-2xs t-subtle" style={{ lineHeight: 1.6 }}>
                {t('profile.accessHint', 'Only administrators can manage accounts or switch roles. Your account is isolated from every other member.')}
              </p>
              {canManageAccounts && (
                <Button
                  size="sm"
                  variant="ghost"
                  icon="shield"
                  onClick={() => { void switchRole('admin'); navigate('/users') }}
                >
                  {t('profile.manageAccounts', 'Manage accounts')}
                </Button>
              )}
            </div>
          </Card>
        </aside>
      </div>

      <ProfilePictureEditor
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        onSave={onSavePhoto}
        initialUrl={profilePhotoUrl}
      />
      <ConfirmDialog
        open={confirmDelete}
        title={t('photo.deleteTitle', 'Delete profile picture?')}
        body={t('photo.deleteBody', 'Your picture will be removed and the default avatar will be shown. This cannot be undone.')}
        confirmLabel={t('photo.delete', 'Delete Picture')}
        onConfirm={onDeletePhoto}
        onCancel={() => setConfirmDelete(false)}
      />
    </main>
  )
}
