import { useEffect, useMemo, useRef, useState } from 'react'
import clsx from 'clsx'
import { Badge, Button, ConfirmDialog, IconButton, Modal, Toggle, useToast } from './ui/primitives'
import { Icon } from './ui/Icon'
import { useStore } from '../lib/store'
import { useT } from '../lib/i18n'
import { useGuardedAction } from './ui/PermissionGate'
import { FieldEditor } from './FieldEditor'
import {
  fieldTypeMeta, makeField,
  type CustomFieldDef, type FieldDraft,
} from '../lib/customFields'

/**
 * "Fields in this form" — the live, visual editor for the Add Company form.
 *
 * A full draft/apply cycle: reorder by dragging (or Alt+↑/Alt+↓ on the handle),
 * toggle required and visibility, add / edit / remove fields — all against a
 * local draft. Nothing reaches the registry or the Add Company panel until
 * the user presses **Apply changes**; **Discard** throws the draft away and
 * **Restore defaults** resets the list to the built-in set. Company data is
 * never touched by any of these: values live on the records keyed by field
 * key, so removing or hiding a definition cannot lose saved company data.
 *
 * Every mutation is permission-gated (`fields.create` / `fields.edit` /
 * `fields.remove`); users without `fields.edit` get a read-only list with an
 * explicit explanation instead of dead controls.
 */
export function FieldManager() {
  const t = useT()
  const toast = useToast()
  const guard = useGuardedAction()
  const { fieldDefs, replaceFieldDefs, restoreDefaultFieldDefs, can } = useStore()
  const canEdit = can('fields.edit')
  const canCreate = can('fields.create')
  const canRemove = can('fields.remove')

  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<CustomFieldDef[]>(() => structuredClone(fieldDefs))
  const [editorOpen, setEditorOpen] = useState(false)
  const [editingField, setEditingField] = useState<CustomFieldDef | null>(null)
  const [removingField, setRemovingField] = useState<CustomFieldDef | null>(null)
  const [restoreOpen, setRestoreOpen] = useState(false)
  const [dragId, setDragId] = useState<string | null>(null)
  const [dropTarget, setDropTarget] = useState<{ id: string; pos: 'before' | 'after' } | null>(null)
  const dirtyRef = useRef(false)
  /* Set when a store change originates from this editor itself (Apply / Restore
     defaults) — the draft must always follow those. External changes (e.g. Manage
     options) do not clobber unapplied local edits. */
  const reseatRef = useRef(false)

  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(fieldDefs), [draft, fieldDefs])
  dirtyRef.current = dirty

  /* A change applied elsewhere in the app (e.g. Manage options) re-seeds the
     draft — unless the user has unapplied local edits they are holding on to. */
  useEffect(() => {
    if (reseatRef.current || !dirtyRef.current) setDraft(structuredClone(fieldDefs))
    reseatRef.current = false
  }, [fieldDefs])

  const customCount = draft.filter((d) => !d.builtin).length

  const updateDef = (id: string, patch: Partial<CustomFieldDef>) =>
    setDraft((d) => d.map((x) => (x.id === id ? { ...x, ...patch } : x)))

  const removeDef = (id: string) => setDraft((d) => d.filter((x) => x.id !== id))

  const moveDef = (id: string, delta: number) =>
    setDraft((d) => {
      const index = d.findIndex((x) => x.id === id)
      const target = index + delta
      if (index < 0 || target < 0 || target >= d.length) return d
      const next = [...d]
      const [item] = next.splice(index, 1)
      next.splice(target, 0, item)
      return next
    })

  const applyDrop = (sourceId: string, targetId: string, pos: 'before' | 'after') =>
    setDraft((d) => {
      const from = d.findIndex((x) => x.id === sourceId)
      if (from < 0) return d
      const next = [...d]
      const [item] = next.splice(from, 1)
      let to = next.findIndex((x) => x.id === targetId)
      if (to < 0) { next.push(item); return next }
      if (pos === 'after') to += 1
      next.splice(to, 0, item)
      return next
    })

  const apply = () => guard('fields.edit', () => {
    reseatRef.current = true
    replaceFieldDefs(structuredClone(draft))
    setDropTarget(null)
    setDragId(null)
    toast(t('fields.applied'))
  })

  const discard = () => {
    setDraft(structuredClone(fieldDefs))
    setDropTarget(null)
    setDragId(null)
    toast(t('fields.discarded'), 'info')
  }

  const openNew = () => guard('fields.create', () => { setEditingField(null); setEditorOpen(true) })
  const openEdit = (def: CustomFieldDef) => guard('fields.edit', () => { setEditingField(def); setEditorOpen(true) })

  const submitEditor = (fd: FieldDraft) => {
    const label = fd.label.trim()
    if (editingField) {
      updateDef(editingField.id, {
        label,
        type: fd.type,
        required: fd.required,
        help: fd.help.trim() || undefined,
        options: fieldTypeMeta(fd.type).choice ? fd.options : undefined,
        defaultValue: fd.defaultValue,
        span: fd.span,
        sectionId: fd.sectionId,
        readOnly: fd.readOnly || undefined,
        private: fd.private || undefined,
      })
      toast(t('fields.updated', { name: label }))
    } else {
      setDraft((d) => [...d, makeField(fd, d)])
      toast(t('fields.added', { name: label }))
    }
    setEditorOpen(false)
  }

  const confirmRemove = () => {
    if (!removingField) return
    guard('fields.remove', () => {
      removeDef(removingField.id)
      toast(t('fields.removed', { name: removingField.label }))
      setRemovingField(null)
    })
  }

  /* ------------------------- drag & drop (mouse) ------------------------- */
  const rowDragOver = (id: string) => (e: React.DragEvent<HTMLLIElement>) => {
    if (!dragId || dragId === id) return
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    const rect = e.currentTarget.getBoundingClientRect()
    const pos = e.clientY < rect.top + rect.height / 2 ? 'before' : 'after'
    setDropTarget((cur) => (cur?.id === id && cur.pos === pos ? cur : { id, pos }))
  }
  const rowDrop = (targetId: string) => (e: React.DragEvent<HTMLLIElement>) => {
    e.preventDefault()
    const source = dragId ?? e.dataTransfer.getData('text/plain')
    if (source && source !== targetId) {
      const rect = e.currentTarget.getBoundingClientRect()
      const pos = e.clientY < rect.top + rect.height / 2 ? 'before' : 'after'
      applyDrop(source, targetId, pos)
    }
    setDropTarget(null)
    setDragId(null)
  }

  const gripKeyDown = (id: string) => (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (!e.altKey) return
    if (e.key === 'ArrowUp') { e.preventDefault(); moveDef(id, -1) }
    else if (e.key === 'ArrowDown') { e.preventDefault(); moveDef(id, 1) }
  }

  return (
    <div className="field-visual">
      <button
        type="button"
        className="field-visual__toggle"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <Icon name={open ? 'chevronDown' : 'chevronRight'} size={14} />
        <Icon name="sort" size={14} style={{ color: 'var(--accent)' }} />
        <span className="fw-600">{t('fields.title')}</span>
        <span className="t-2xs">{t('fields.count', { n: draft.length, custom: customCount })}</span>
        {dirty && <span className="field-visual__dot" title={t('fields.unapplied')} aria-hidden="true" />}
      </button>

      {open && (
        <div className="field-visual__body">
          <p className="field-visual__hint"><Icon name="edit" size={12} /> {t('fields.dragHint')}</p>

          {!canEdit && (
            <p className="field-visual__locked" role="status">
              <Icon name="shield" size={13} /> {t('fields.noPermission')}
            </p>
          )}

          <ul className="field-visual__list" role="list" aria-label={t('fields.title')}>
            {draft.map((def) => {
              const name = t(`field.${def.key}`, def.label)
              const drop = dropTarget?.id === def.id ? dropTarget.pos : undefined
              return (
                <li
                  key={def.id}
                  className={clsx('field-visual__row', def.hidden && 'is-hidden', dragId === def.id && 'is-dragging')}
                  data-drop={drop}
                  onDragOver={canEdit ? rowDragOver(def.id) : undefined}
                  onDrop={canEdit ? rowDrop(def.id) : undefined}
                >
                  <button
                    type="button"
                    className="field-visual__grip"
                    draggable={canEdit}
                    disabled={!canEdit}
                    aria-label={t('fields.dragRow', { name })}
                    title={t('fields.dragRow', { name })}
                    onDragStart={(e) => {
                      setDragId(def.id)
                      e.dataTransfer.effectAllowed = 'move'
                      e.dataTransfer.setData('text/plain', def.id)
                    }}
                    onDragEnd={() => { setDragId(null); setDropTarget(null) }}
                    onKeyDown={gripKeyDown(def.id)}
                  >
                    <Icon name="sort" size={13} />
                  </button>

                  <div className="field-visual__meta">
                    <span className="field-visual__name">
                      <span className="t-truncate">{name}</span>
                      {def.builtin && <span className="field-admin__tag">{t('fields.builtIn')}</span>}
                      {def.hidden && <span className="field-admin__tag">{t('fields.hidden')}</span>}
                    </span>
                    <span className="field-visual__type">{t(`fieldType.${def.type}`, fieldTypeMeta(def.type).label)}</span>
                  </div>

                  <div className="field-visual__actions">
                    <Toggle
                      checked={Boolean(def.required)}
                      onChange={(v) => guard('fields.edit', () => updateDef(def.id, { required: v }))}
                      label={t('fields.requiredToggle', { name })}
                    />
                    <IconButton
                      name={def.hidden ? 'eyeOff' : 'eye'}
                      label={t(def.hidden ? 'fields.show' : 'fields.hide', { name })}
                      active={def.hidden}
                      disabled={!canEdit}
                      onClick={() => guard('fields.edit', () => updateDef(def.id, { hidden: !def.hidden }))}
                    />
                    <IconButton
                      name="edit"
                      label={t('fields.edit', { name })}
                      disabled={!canEdit}
                      onClick={() => openEdit(def)}
                    />
                    <IconButton
                      name="trash"
                      label={t('fields.remove', { name })}
                      disabled={!canEdit || !canRemove}
                      onClick={() => setRemovingField(def)}
                    />
                  </div>
                </li>
              )
            })}
          </ul>

          <div className="field-visual__foot">
            {dirty
              ? <Badge tone="warning" dot>{t('fields.unapplied')}</Badge>
              : <span className="t-2xs t-subtle">{t('fields.upToDate')}</span>}
            <div className="row" style={{ gap: 6, marginInlineStart: 'auto' }}>
              <Button
                size="sm" variant="ghost" icon="refresh" disabled={!canEdit}
                onClick={() => guard('fields.edit', () => setRestoreOpen(true))}
              >
                {t('fields.restoreDefaults')}
              </Button>
              <Button size="sm" variant="secondary" disabled={!dirty} onClick={discard}>
                {t('fields.discard')}
              </Button>
              <Button size="sm" variant="primary" icon="check" disabled={!dirty} onClick={apply}>
                {t('fields.apply')}
              </Button>
            </div>
          </div>
          <div className="field-visual__addrow">
            <button type="button" className="btn btn--ghost btn--sm" onClick={openNew} disabled={!canCreate}>
              <Icon name="plus" size={13} />
              {t('fields.add')}
            </button>
            <span className="t-2xs t-subtle">{t('fields.savedNote')}</span>
          </div>
        </div>
      )}

      {editorOpen && (
        <FieldEditor
          open={editorOpen}
          onClose={() => setEditorOpen(false)}
          existing={draft}
          editing={editingField}
          onSubmit={submitEditor}
        />
      )}

      {removingField && (
        <Modal
          open
          onClose={() => setRemovingField(null)}
          title={t('fields.removeTitle')}
          description={t('fields.removeBody', { name: t(`field.${removingField.key}`, removingField.label) })}
          footer={
            <>
              <Button variant="ghost" onClick={() => setRemovingField(null)}>{t('common.cancel')}</Button>
              <Button variant="danger" icon="trash" onClick={confirmRemove}>{t('action.remove')}</Button>
            </>
          }
        >
          <p className="t-sm t-muted">{t('fields.removeNote')}</p>
        </Modal>
      )}

      <ConfirmDialog
        open={restoreOpen}
        tone="danger"
        title={t('fields.restoreTitle')}
        body={t('fields.restoreBody')}
        confirmLabel={t('fields.restoreCta')}
        onConfirm={() => {
          guard('fields.edit', () => {
            reseatRef.current = true
            restoreDefaultFieldDefs()
            setRestoreOpen(false)
            toast(t('fields.restored'))
          })
        }}
        onCancel={() => setRestoreOpen(false)}
      />
    </div>
  )
}
