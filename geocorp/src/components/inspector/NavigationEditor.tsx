import { useMemo } from 'react'
import { Button, IconButton, Toggle, useToast } from '../ui/primitives'
import { Icon } from '../ui/Icon'
import { useStore } from '../../lib/store'
import { useT } from '../../lib/i18n'
import { navGroups, type NavItem } from '../layout/nav'

/**
 * Settings → Navigation — reorder, hide or pin any sidebar destination.
 * Order is stored as one flat list of item paths; groups keep their identity,
 * so moving an item stays inside its group. Reset restores the shipped IA.
 */
export function NavigationEditor() {
  const t = useT()
  const toast = useToast()
  const { nav, setNav, resetNav, canAny } = useStore()
  const canEdit = canAny(['settings.appearance.manage'])

  const orderIndex = useMemo(() => new Map(nav.order.map((to, i) => [to, i])), [nav.order])
  const sortedGroup = (items: NavItem[]) =>
    [...items].sort((a, b) => {
      const ai = orderIndex.get(a.to) ?? 1000 + navGroups.flatMap((g) => g.items).findIndex((i) => i.to === a.to)
      const bi = orderIndex.get(b.to) ?? 1000 + navGroups.flatMap((g) => g.items).findIndex((i) => i.to === b.to)
      return ai - bi
    })

  const displayFlat = useMemo(() => navGroups.flatMap((g) => sortedGroup(g.items)), [orderIndex])
  const move = (to: string, delta: -1 | 1) => {
    const idx = displayFlat.findIndex((i) => i.to === to)
    const target = idx + delta
    if (idx === -1 || target < 0 || target >= displayFlat.length) return
    /* Keep moves inside the same sidebar group. */
    const groupOf = (p: string) => navGroups.find((g) => g.items.some((i) => i.to === p))?.id
    if (groupOf(displayFlat[idx].to) !== groupOf(displayFlat[target].to)) return
    const next = displayFlat.map((i) => i.to)
    ;[next[idx], next[target]] = [next[target], next[idx]]
    setNav({ order: next })
  }

  const toggleHidden = (to: string) =>
    setNav({ hidden: nav.hidden.includes(to) ? nav.hidden.filter((h) => h !== to) : [...nav.hidden, to] })
  const togglePinned = (to: string) =>
    setNav({ pinned: nav.pinned.includes(to) ? nav.pinned.filter((h) => h !== to) : [...nav.pinned, to] })

  const hiddenCount = nav.hidden.length
  const active = hiddenCount + nav.pinned.length + nav.order.length

  return (
    <div className="nav-editor">
      <div className="row-between gap-3">
        <p className="t-xs t-subtle flex-1">{t('navEditor.desc')}</p>
        <Button
          size="sm" variant="ghost" icon="refresh" disabled={active === 0}
          onClick={() => { resetNav(); toast(t('navEditor.restored'), 'info') }}
        >
          {t('navEditor.restore', 'Restore navigation')}
        </Button>
      </div>

      {hiddenCount > 0 && (
        <p className="t-2xs" style={{ color: 'var(--danger)' }}>
          {t('navEditor.hiddenNote', { n: hiddenCount })}
        </p>
      )}

      {navGroups.map((group) => (
        <div key={group.id}>
          <div className="nav-editor__group-label">{t(group.i18n, group.label)}</div>
          {sortedGroup(group.items).map((item) => {
            const hidden = nav.hidden.includes(item.to)
            const pinned = nav.pinned.includes(item.to)
            const label = t(item.i18n, item.label)
            return (
              <div key={item.to} className="nav-editor__row" data-hidden={hidden}>
                <span className="nav-editor__name">
                  <Icon name={item.icon} size={16} />
                  <span className="stack-1" style={{ alignItems: 'flex-start' }}>
                    <span>{label}</span>
                    <span className="t-2xs">{item.to}</span>
                  </span>
                </span>
                <IconButton
                  name="arrowUp" className="icon-btn--sm"
                  label={t('navEditor.moveUp', { name: label })}
                  disabled={!canEdit}
                  onClick={() => move(item.to, -1)}
                />
                <IconButton
                  name="arrowDown" className="icon-btn--sm"
                  label={t('navEditor.moveDown', { name: label })}
                  disabled={!canEdit}
                  onClick={() => move(item.to, 1)}
                />
                <IconButton
                  name="star" className="icon-btn--sm nav-editor__icon-btn" data-active={pinned}
                  label={t(pinned ? 'navEditor.unpin' : 'navEditor.pin', { name: label })}
                  disabled={!canEdit}
                  onClick={() => togglePinned(item.to)}
                />
                <Toggle
                  checked={!hidden}
                  onChange={() => canEdit && toggleHidden(item.to)}
                  label={t(hidden ? 'navEditor.show' : 'navEditor.hide', { name: label })}
                />
              </div>
            )
          })}
        </div>
      ))}
    </div>
  )
}
