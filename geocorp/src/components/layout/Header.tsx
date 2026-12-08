import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Icon } from '../ui/Icon'
import { ApprovalButtons } from '../ApprovalButtons'
import { Badge, Button, IconButton, Menu } from '../ui/primitives'
import { ProfileAvatar } from '../ui/ProfileAvatar'
import { useStore } from '../../lib/store'
import { relative } from '../../lib/format'
import { LANGS, useI18n } from '../../lib/i18n'

export function Header({ onOpenDrawer }: { onOpenDrawer: () => void }) {
  const navigate = useNavigate()
  const {
    online, syncing, lastSyncAt, pendingCount, conflictCount, syncStatus,
    theme, toggleTheme, notifications, markAllRead,
    actor, roles, switchRole, signOut, permissions, canManageAccounts, organization,
  } = useStore()
  const { syncNow } = useStore() as unknown as { syncNow: () => void }
  const { t, lang, setLang } = useI18n()
  const [query, setQuery] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  /* Notifications addressed to administrators are hidden from other roles. */
  const visibleNotifications = useMemo(
    () => notifications.filter((n) => !n.audience || actor.roleId === 'admin'),
    [notifications, actor.roleId],
  )
  const unread = visibleNotifications.filter((n) => !n.read).length

  /* "/" focuses global search unless the user is typing */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = document.activeElement as HTMLElement | null
      const typing =
        el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)
      if (e.key === '/' && !typing) {
        e.preventDefault()
        inputRef.current?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (query.trim()) navigate(`/companies?q=${encodeURIComponent(query.trim())}`)
  }

  return (
    <header className="header">
      <button className="icon-btn mobile-nav-trigger" onClick={onOpenDrawer} aria-label={t('nav.openNavigation')}>
        <Icon name="menu" size={18} />
      </button>

      <div className="hide-sm" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <Badge tone="neutral">{organization.name || t('app.org')}</Badge>
      </div>

      <form className="header__search" onSubmit={submit} role="search">
        <div className="search-field">
          <Icon name="search" size={14} />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('header.search')}
            aria-label={t('header.globalSearch')}
          />
          <span className="kbd">/</span>
        </div>
      </form>

      <span className="spacer" />

      {/* Live save state — every change is saved automatically; this shows
          where it is (saving, saved, waiting offline, retrying, conflicts). */}
      <button
        className="status-pill hide-sm"
        data-state={conflictCount ? 'offline' : syncStatus.state === 'saving' || syncing ? 'syncing' : syncStatus.state === 'saved' || syncStatus.state === 'local' ? 'online' : 'offline'}
        onClick={() => navigate(conflictCount ? '/sync?tab=conflicts' : '/sync')}
        title={t('save.openSync', 'Open synchronization details')}
        aria-live="polite"
      >
        <span className="status-pill__dot" />
        {conflictCount
          ? t('save.conflicts', '{n} to choose').replace('{n}', String(conflictCount))
          : syncStatus.state === 'saving' || syncing ? t('save.saving', 'Saving…')
            : syncStatus.state === 'offline' || !online ? (pendingCount ? t('save.offline', 'Offline — {n} waiting').replace('{n}', String(pendingCount)) : t('header.offline'))
              : syncStatus.state === 'error' ? t('save.error', 'Not saved yet — retrying')
                : syncStatus.state === 'local' ? t('save.local', 'Saved on this device')
                  : t('save.saved', 'All changes saved')}
      </button>

      <span className="t-xs t-subtle hide-sm nowrap">
        {lastSyncAt ? t('header.syncedAgo', { when: relative(lastSyncAt) }) : t('header.neverSynced')}
      </span>

      <Button
        size="sm"
        variant="secondary"
        icon="sync"
        loading={syncing}
        onClick={syncNow}
        title={t('header.syncNow')}
      >
        <span className="hide-sm">{t('header.syncNow')}</span>
        {pendingCount > 0 && <span className="nav-badge" style={{ marginLeft: 2 }}>{pendingCount}</span>}
      </Button>

      <IconButton
        name={theme === 'dark' ? 'sun' : 'moon'}
        label={t('header.theme')}
        onClick={toggleTheme}
      />

      {/* Language switcher: instant, applies to the whole interface, persisted. */}
      <div className="lang-switch" role="group" aria-label={t('header.language')}>
        {LANGS.map((l) => (
          <button
            key={l.id}
            type="button"
            className="lang-switch__btn"
            data-active={lang === l.id || undefined}
            aria-pressed={lang === l.id}
            onClick={() => setLang(l.id)}
            title={l.label}
          >
            {l.id === 'ar' ? 'ع' : 'EN'}
          </button>
        ))}
      </div>

      {/* Account/role switching is an administrator capability — it is hidden
          from every regular member and refused by the store even if called. */}
      {canManageAccounts && (
        <Menu
          trigger={(p) => (
            <button className="status-pill hide-md" data-state="offline" {...p} aria-label={t('header.switchRole')}>
              <Icon name="shield" size={13} />
              {t(`role.${actor.roleId}`, roles.find((r) => r.id === actor.roleId)?.name ?? '')}
              <span className="t-num t-subtle">{permissions.size}</span>
            </button>
          )}
        >
          {(close) => (
            <>
              <div className="menu__label">{t('header.switchRole')}</div>
              {roles.map((r) => (
                <button
                  key={r.id}
                  className="menu__item"
                  aria-current={actor.roleId === r.id}
                  onClick={() => { close(); void switchRole(r.id) }}
                >
                  <Icon name={actor.roleId === r.id ? 'check' : 'shield'} size={14} />
                  <span className="flex-1">{t(`role.${r.id}`, r.name)}</span>
                  <span className="t-xs t-subtle t-num">{r.permissions.length}</span>
                </button>
              ))}
            </>
          )}
        </Menu>
      )}

      <Menu
        trigger={(p) => (
          <button className="icon-btn pos-rel" {...p} aria-label={t('header.alerts')}>
            <Icon name="bell" size={17} />
            {unread > 0 && (
              <span
                style={{
                  position: 'absolute', top: 5, right: 5, width: 7, height: 7,
                  borderRadius: 999, background: 'var(--danger)',
                  boxShadow: '0 0 0 2px var(--bg-app)',
                }}
              />
            )}
          </button>
        )}
      >
        {(close) => (
          <>
            <div className="menu__label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>{t('nav.notifications')}</span>
              <button
                className="t-2xs"
                style={{ color: 'var(--accent)', fontSize: 'var(--fs-2xs)', background: 'none' }}
                onClick={() => { markAllRead(); close() }}
              >
                {t('header.markAllRead')}
              </button>
            </div>
            {pendingCount > 0 ? (
              <div className="menu__item" style={{ color: 'var(--warning)', cursor: 'default' }}>
                <Icon name="sync" size={14} />
                {t('header.onlineHint')} · {pendingCount}
              </div>
            ) : (
              <div className="menu__item" style={{ color: 'var(--success)', cursor: 'default' }}>
                <Icon name="check" size={14} />
                {t('header.onlineHint')}
              </div>
            )}
            {!online && (
              <div className="menu__item" style={{ cursor: 'default' }}>
                <Icon name="cloudOff" size={14} />
                {t('header.offlineHint')}
              </div>
            )}
            <div className="menu__sep" />
            {visibleNotifications.slice(0, 4).map((n) => { const action = n.action; return (
              action?.kind === 'account-approval' ? (
                <div key={n.id} className="notif-approval">
                  <div className="notif-approval__head">
                    <span className="notif-approval__dot" aria-hidden="true" />
                    <div className="notif-approval__body">
                      <div className="notif-approval__title">{n.title}</div>
                      <div className="notif-approval__text">{n.body}</div>
                    </div>
                  </div>
                  <div className="notif-approval__foot">
                    <span className="notif-approval__time">{relative(n.at)}</span>
                    <ApprovalButtons accountId={action.accountId} name={action.name} size="xs" />
                  </div>
                </div>
              ) : action?.kind === 'company-added' ? (
                <button key={n.id} className="menu__item" onClick={() => { close(); navigate(`/companies/${action.companyId}`) }}>
                  <Icon name={n.read ? 'check' : 'building'} size={14} />
                  <span className="t-truncate flex-1">{n.title}</span>
                  <span className="t-xs t-subtle">{relative(n.at)}</span>
                </button>
              ) : (
                <button key={n.id} className="menu__item" onClick={() => { close(); navigate('/notifications') }}>
                  <Icon name={n.read ? 'check' : 'info'} size={14} />
                  <span className="t-truncate flex-1">{n.title}</span>
                  <span className="t-xs t-subtle">{relative(n.at)}</span>
                </button>
              )
            )})}
            <div className="menu__sep" />
            <button className="menu__item" onClick={() => { close(); navigate('/notifications') }}>
              <Icon name="arrowRight" size={14} />
              {t('action.viewAll')}
            </button>
          </>
        )}
      </Menu>

      <IconButton name="settings" label={t('nav.settings')} onClick={() => navigate('/settings')} />

      <Menu
        trigger={(p) => (
          <button className="user-chip" style={{ width: 'auto', padding: 4, gap: 6 }} {...p} aria-label={t('header.account')}>
            <ProfileAvatar accountId={actor.id} name={actor.name} size="md" />
            <Icon name="chevronDown" size={13} style={{ color: 'var(--fg-subtle)' }} />
          </button>
        )}
      >
        {(close) => (
          <>
            <div className="profile-menu__head">
              <ProfileAvatar accountId={actor.id} name={actor.name} size="lg" />
              <div style={{ minWidth: 0 }}>
                <div className="t-sm fw-600">{actor.name}</div>
                <div className="t-xs t-subtle t-truncate">{actor.email}</div>
                <div className="role-chip">
                  <Icon name="shield" size={12} />
                  {t(`role.${actor.roleId}`, roles.find((r) => r.id === actor.roleId)?.name ?? '')}
                  <span className="t-num">{permissions.size}/34</span>
                </div>
              </div>
            </div>
            <div className="menu__sep" />
            <button className="menu__item" onClick={() => { close(); navigate('/profile') }}>
              <Icon name="user" size={14} /> {t('header.profile')}
            </button>
            <button className="menu__item" onClick={() => { close(); navigate('/notifications') }}>
              <Icon name="bell" size={14} /> {t('nav.notifications')}
              {unread > 0 && <span className="nav-badge" style={{ marginLeft: 'auto' }}>{unread}</span>}
            </button>
            <button className="menu__item" onClick={() => { close(); navigate('/settings') }}>
              <Icon name="settings" size={14} /> {t('nav.settings')}
            </button>
            {canManageAccounts && (
              <button className="menu__item" onClick={() => { close(); navigate('/users') }}>
                <Icon name="users" size={14} /> {t('nav.users')}
              </button>
            )}
            <div className="menu__sep" />
            <button
              className="menu__item menu__item--danger"
              onClick={() => { close(); signOut(); navigate('/login') }}
            >
              <Icon name="logout" size={14} /> {t('header.signOut')}
            </button>
          </>
        )}
      </Menu>

      {/* The conflict badge is folded into the notifications button below 1180 px,
          so the header never pushes past the viewport. */}
      {conflictCount > 0 && (
        <span className="hide-md">
          <Badge tone="danger" dot>{t('header.alerts')}</Badge>
        </span>
      )}
    </header>
  )
}
