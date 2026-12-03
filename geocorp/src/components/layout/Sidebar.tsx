import { NavLink, useNavigate } from 'react-router-dom'
import clsx from 'clsx'
import { Icon } from '../ui/Icon'
import { BrandMark } from '../ui/BrandMark'
import { navGroups } from './nav'
import { useStore } from '../../lib/store'
import { useT } from '../../lib/i18n'
import { ProfileAvatar } from '../ui/ProfileAvatar'

function NavRow({ item, pending, conflicts, pendingUsers, collapsed, pinned }: {
  item: (typeof navGroups)[number]['items'][number]
  pending: number
  conflicts: number
  pendingUsers: number
  collapsed?: boolean
  pinned?: boolean
}) {
  const t = useT()
  const badgeValue = item.badge === 'pending' ? pending : item.badge === 'conflict' ? conflicts : item.badge === 'pendingUsers' ? pendingUsers : 0
  const label = t(item.i18n, item.label)
  return (
    <NavLink
      to={item.to}
      end={item.to === '/'}
      className="nav-item"
      title={collapsed ? label : undefined}
    >
      <span className="nav-item__icon">
        <Icon name={item.icon} size={17} />
      </span>
      <span className="nav-item__label">{label}</span>
      {pinned && <Icon name="star" size={11} style={{ color: 'var(--accent)', marginInlineStart: 'auto' }} aria-hidden="true" />}
      {badgeValue > 0 && <span className="nav-badge">{badgeValue}</span>}
    </NavLink>
  )
}

export function SidebarNav({ onNavigate, collapsed = false }: { onNavigate?: () => void; collapsed?: boolean }) {
  const { pendingCount, conflictCount, pendingUsers, canAny, nav } = useStore()
  const t = useT()
  const orderIndex = new Map(nav.order.map((to, i) => [to, i]))
  /* Items the signed-in role cannot open are not rendered at all (G-2); items the
     administrator hid in Settings → Navigation are filtered out too, and the
     administrator's chosen order wins within each group. Pinned items show a star. */
  const groups = navGroups
    .map((g) => {
      const items = g.items
        .filter((i) => canAny(i.permissions as never[]) && !nav.hidden.includes(i.to))
        .sort((a, b) => {
          const flat = navGroups.flatMap((gg) => gg.items)
          const ai = orderIndex.get(a.to) ?? 1000 + flat.findIndex((i) => i.to === a.to)
          const bi = orderIndex.get(b.to) ?? 1000 + flat.findIndex((i) => i.to === b.to)
          return ai - bi
        })
      return { ...g, items }
    })
    .filter((g) => g.items.length > 0)
  return (
    <nav className="sidebar__nav" aria-label={t('nav.overview', 'Main navigation')} onClick={onNavigate}>
      {groups.map((group) => (
        <div key={group.id} className="nav-group">
          <div className="nav-group__label">{t(group.i18n, group.label)}</div>
          <div className="nav-group__divider" />
          {group.items.map((item) => (
            <NavRow
              key={item.to}
              item={item}
              pending={pendingCount}
              conflicts={conflictCount}
              pendingUsers={pendingUsers}
              collapsed={collapsed}
              pinned={nav.pinned.includes(item.to)}
            />
          ))}
        </div>
      ))}
    </nav>
  )
}

export function SidebarFooter({ onSignOut }: { onSignOut?: () => void }) {
  const navigate = useNavigate()
  const { sidebarCollapsed, actor, roles, signOut } = useStore()
  const t = useT()
  const roleLabel = roles.find((r) => r.id === actor.roleId)?.name ?? 'Administrator'
  const handleSignOut = () => {
    if (onSignOut) onSignOut()
    else { signOut(); navigate('/login') }
  }
  return (
    <div className="sidebar__foot">
      <button className="user-chip" type="button" onClick={handleSignOut} aria-label={t('header.accountMenu', { name: actor.name })}>
        <ProfileAvatar accountId={actor.id} name={actor.name} size="md" />
        <span className="user-chip__meta">
          <div className="t-sm t-truncate" style={{ fontWeight: 600, color: 'var(--fg)' }}>{actor.name}</div>
          <div className="t-xs t-subtle t-truncate">{t('app.org')} · {t(`role.${actor.roleId}`, roleLabel)}</div>
        </span>
        {!sidebarCollapsed && <Icon name="logout" size={15} style={{ color: 'var(--fg-subtle)' }} />}
      </button>
    </div>
  )
}

export function Sidebar() {
  const { sidebarCollapsed, setSidebarCollapsed } = useStore()
  const t = useT()
  return (
    <aside className={clsx('sidebar')} aria-label={t('nav.overview', 'Sidebar')}>
      <div className="sidebar__head">
        <button
          className="icon-btn"
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          aria-label={sidebarCollapsed ? t('nav.expand') : t('nav.collapse')}
          title={sidebarCollapsed ? t('nav.expand') : t('nav.collapse')}
        >
          <Icon name={sidebarCollapsed ? 'chevronRight' : 'menu'} size={16} />
        </button>
        <div className="brand">
          <span className="brand__mark"><BrandMark size={17} /></span>
          <span className="brand__text">
            <span className="brand__name">{t('app.name')}</span>
            <span className="brand__sub">{t('app.org')}</span>
          </span>
        </div>
      </div>
      <SidebarNav collapsed={sidebarCollapsed} />
      <SidebarFooter />
    </aside>
  )
}

export function MobileDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT()
  if (!open) return null
  return (
    <>
      <div className="drawer-scrim" onClick={onClose} aria-hidden="true" />
      <div className="drawer" role="dialog" aria-modal="true" aria-label={t('nav.openNavigation')}>
        <div className="sidebar__head">
          <div className="brand">
            <span className="brand__mark">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M12 2.5 20 7v10l-8 4.5L4 17V7l8-4.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                <circle cx="12" cy="11.5" r="2.6" fill="currentColor" />
              </svg>
            </span>
            <span className="brand__text">
              <span className="brand__name">{t('app.name')}</span>
              <span className="brand__sub">{t('app.org')}</span>
            </span>
          </div>
          <span className="spacer" />
          <button className="icon-btn" onClick={onClose} aria-label={t('action.close')}>
            <Icon name="x" size={16} />
          </button>
        </div>
        <SidebarNav onNavigate={onClose} />
        <SidebarFooter />
      </div>
    </>
  )
}
