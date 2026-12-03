import { useState } from 'react'
import { Button, IconButton, Modal, useToast } from './ui/primitives'
import { Icon, type IconName } from './ui/Icon'
import { useStore } from '../lib/store'
import { useT, builtinLabel } from '../lib/i18n'
import { useGuardedAction } from './ui/PermissionGate'
import type { FormSectionDef } from '../lib/customFields'

const ALLOWED_ICONS = ['grid', 'file', 'mail', 'pin', 'command', 'diamond', 'image', 'star', 'building', 'tags', 'globe', 'shield'] as const
const slug = (title: string) => title.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '').slice(0, 32)
const BUILTIN_IDS = new Set(['details', 'contact', 'location', 'access', 'classification', 'media', 'custom'])

/**
 * Section manager for the Add / edit company form. Sections group fields;
 * built-in sections can be renamed, reordered and hidden but never deleted,
 * and the catch-all "Custom fields" section is always present and visible.
 * New (custom) sections collect the fields explicitly assigned to them.
 */
export function SectionManager() {
  const t = useT()
  const toast = useToast()
  const guard = useGuardedAction()
  const { formSections, setFormSections, can } = useStore()
  const canEdit = can('settings.organization.manage') || can('fields.edit')

  const [renaming, setRenaming] = useState<string | null>(null)
  const [renameDraft, setRenameDraft] = useState('')
  const [newTitle, setNewTitle] = useState('')
  const [newIcon, setNewIcon] = useState<(typeof ALLOWED_ICONS)[number]>('grid')
  const [deleting, setDeleting] = useState<FormSectionDef | null>(null)

  const commit = (next: FormSectionDef[]) => guard('settings.organization.manage', () => setFormSections(next))

  const move = (index: number, delta: -1 | 1) => {
    const target = index + delta
    if (target < 0 || target >= formSections.length) return
    /* 'custom' stays pinned as the last section. */
    if (formSections[index].id === 'custom' || formSections[target].id === 'custom') return
    const next = [...formSections]
    const [item] = next.splice(index, 1)
    next.splice(target, 0, item)
    commit(next)
  }

  const startRename = (section: FormSectionDef) => { setRenaming(section.id); setRenameDraft(section.title) }
  const saveRename = (section: FormSectionDef) => {
    const title = renameDraft.trim()
    setRenaming(null)
    if (!title || title === section.title) return
    commit(formSections.map((s) => (s.id === section.id ? { ...s, title } : s)))
    toast(t('sections.saved', { name: title }))
  }

  const toggleHidden = (section: FormSectionDef) => {
    if (section.id === 'custom') return
    commit(formSections.map((s) => (s.id === section.id ? { ...s, hidden: !s.hidden } : s)))
  }

  const addSection = () => {
    const title = newTitle.trim()
    if (!title) return
    const id = slug(title) || `section-${Date.now().toString(36)}`
    if (formSections.some((s) => s.id === id)) {
      toast(t('sections.exists'), 'warning')
      return
    }
    const section: FormSectionDef = { id, title, icon: newIcon, keys: [] }
    /* Insert before the pinned catch-all. */
    const customIndex = formSections.findIndex((s) => s.id === 'custom')
    const next = [...formSections]
    next.splice(customIndex === -1 ? next.length : customIndex, 0, section)
    commit(next)
    setNewTitle('')
    toast(t('sections.created', { name: title }))
  }

  const confirmDelete = () => {
    if (!deleting) return
    guard('settings.organization.manage', () => {
      /* Fields assigned to the deleted section fall back to automatic grouping. */
      setFormSections(formSections.filter((s) => s.id !== deleting.id))
      toast(t('sections.removed', { name: builtinLabel(t, `formSection.${deleting.id}`, deleting.title) }))
      setDeleting(null)
    })
  }

  return (
    <div className="section-mgr">
      {formSections.map((section, index) => {
        const isCustom = section.id === 'custom'
        const isBuiltin = BUILTIN_IDS.has(section.id)
        return (
          <div key={section.id} className="section-mgr__row" data-hidden={Boolean(section.hidden)}>
            <span className="section-mgr__icon"><Icon name={section.icon as IconName} size={15} /></span>
            <div className="section-mgr__main">
              {renaming === section.id ? (
                <input
                  className="section-mgr__rename"
                  autoFocus
                  value={renameDraft}
                  aria-label={t('sections.rename', { name: builtinLabel(t, `formSection.${section.id}`, section.title) })}
                  onChange={(e) => setRenameDraft(e.target.value)}
                  onBlur={() => saveRename(section)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') { e.preventDefault(); saveRename(section) }
                    if (e.key === 'Escape') setRenaming(null)
                  }}
                />
              ) : (
                <span className="section-mgr__name">
                  {builtinLabel(t, `formSection.${section.id}`, section.title)}
                  {isBuiltin && !isCustom && <span className="field-admin__tag">{t('fields.builtIn')}</span>}
                  {isCustom && <span className="field-admin__tag">{t('sections.pinned', 'Pinned')}</span>}
                </span>
              )}
              {section.hint && <span className="section-mgr__hint">{t(`formSectionHint.${section.id}`, section.hint)}</span>}
            </div>
            <IconButton
              name="arrowUp"
              className="icon-btn--sm"
              label={t('sections.moveUp', { name: builtinLabel(t, `formSection.${section.id}`, section.title) })}
              disabled={!canEdit || index === 0 || isCustom || formSections[index - 1]?.id === 'custom'}
              onClick={() => move(index, -1)}
            />
            <IconButton
              name="arrowDown"
              className="icon-btn--sm"
              label={t('sections.moveDown', { name: builtinLabel(t, `formSection.${section.id}`, section.title) })}
              disabled={!canEdit || index === formSections.length - 1 || isCustom || formSections[index + 1]?.id === 'custom'}
              onClick={() => move(index, 1)}
            />
            <IconButton
              name="edit"
              className="icon-btn--sm"
              label={t('sections.rename', { name: builtinLabel(t, `formSection.${section.id}`, section.title) })}
              disabled={!canEdit}
              onClick={() => startRename(section)}
            />
            <IconButton
              name={section.hidden ? 'eyeOff' : 'eye'}
              className="icon-btn--sm"
              label={t(section.hidden ? 'sections.show' : 'sections.hide', { name: builtinLabel(t, `formSection.${section.id}`, section.title) })}
              active={section.hidden}
              disabled={!canEdit || isCustom}
              onClick={() => toggleHidden(section)}
            />
            {!isBuiltin ? (
              <IconButton
                name="trash"
                className="icon-btn--sm"
                label={t('sections.remove', { name: builtinLabel(t, `formSection.${section.id}`, section.title) })}
                disabled={!canEdit}
                onClick={() => setDeleting(section)}
              />
            ) : <span style={{ width: 28 }} />}
          </div>
        )
      })}

      <div className="section-mgr__add">
        <input
          className="input"
          value={newTitle}
          disabled={!canEdit}
          placeholder={t('sections.newPlaceholder', 'New section name…')}
          aria-label={t('sections.newPlaceholder', 'New section name…')}
          onChange={(e) => setNewTitle(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addSection() } }}
        />
        <div className="row gap-3">
          <select
            className="select"
            value={newIcon}
            disabled={!canEdit}
            aria-label={t('sections.icon', 'Icon')}
            onChange={(e) => setNewIcon(e.target.value as typeof newIcon)}
          >
            {ALLOWED_ICONS.map((icon) => <option key={icon} value={icon}>{t(`icon.${icon}`, icon)}</option>)}
          </select>
          <Button size="sm" variant="secondary" icon="plus" disabled={!canEdit || !newTitle.trim()} onClick={addSection}>
            {t('sections.add', 'Add')}
          </Button>
        </div>
      </div>
      <p className="section-mgr__note">{t('sections.note')}</p>

      {deleting && (
        <Modal
          open
          onClose={() => setDeleting(null)}
          title={t('sections.removeTitle', { name: builtinLabel(t, `formSection.${deleting.id}`, deleting.title) })}
          description={t('sections.removeBody')}
          footer={
            <>
              <Button variant="ghost" onClick={() => setDeleting(null)}>{t('common.cancel')}</Button>
              <Button variant="danger" icon="trash" onClick={confirmDelete}>{t('action.remove')}</Button>
            </>
          }
        >
          <p className="t-sm t-muted">{t('sections.removeNote')}</p>
        </Modal>
      )}
    </div>
  )
}
