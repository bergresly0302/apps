import { useState } from 'react'
import { Button, ConfirmDialog, Field, Modal, Segmented } from './ui/primitives'
import { FieldControl } from './FieldControl'
import { useT, builtinLabel } from '../lib/i18n'
import { useStore } from '../lib/store'
import {
  CUSTOM_FIELD_TYPES,
  defaultFromDef,
  defaultToStored,
  fieldTypeMeta,
  makeField,
  validateDraft,
  type CustomFieldDef,
  type CustomFieldType,
  type FieldDraft,
  type FieldValue,
} from '../lib/customFields'

/* The type starts unselected so the picker shows its placeholder. */
type EditorDraft = Omit<FieldDraft, 'type'> & { type: CustomFieldType | '' }
const EMPTY: EditorDraft = { label: '', type: '', required: false, help: '', options: [] }

/**
 * The field editor, opened from the Add Company panel.
 *
 * Two jobs in one dialog:
 *  - **New field** — name it, pick one of the 20 supported types, mark it
 *    required, add help text, and (for choice types) type the first options.
 *  - **Edit field** — same form, prefilled. Label, type, required, help and
 *    options can all change; existing values are kept and re-validated
 *    under the new type.
 */
export function FieldEditor({
  open, onClose, existing, editing, onSubmit, onDelete,
}: {
  open: boolean
  onClose: () => void
  existing: CustomFieldDef[]
  /** Present when editing; absent when creating. */
  editing?: CustomFieldDef | null
  onSubmit: (draft: FieldDraft) => void
  onDelete?: () => void
}) {
  const t = useT()
  const [draft, setDraft] = useState<EditorDraft>(EMPTY)
  const [optionsText, setOptionsText] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [seededFor, setSeededFor] = useState<string | null>(null)
  /** Unsaved-edit guard: JSON snapshot of the last seeded values. */
  const [seedSnapshot, setSeedSnapshot] = useState('')
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  /** Default value that pre-fills the field on new records. */
  const [defaultValue, setDefaultValue] = useState<FieldValue>(null)
  const { formSections } = useStore()

  /* Seed the form when the dialog opens for a different field. */
  const key = open ? editing?.id ?? 'new' : null
  if (key !== seededFor) {
    setSeededFor(key)
    const nextDraft = editing
      ? {
          label: editing.label,
          type: editing.type,
          required: Boolean(editing.required),
          help: editing.help ?? '',
          options: editing.options ?? [],
          span: editing.span,
          sectionId: editing.sectionId,
          readOnly: Boolean(editing.readOnly),
          private: Boolean(editing.private),
        }
      : EMPTY
    const nextOptions = (editing?.options ?? []).join(', ')
    const nextDefault = editing ? defaultFromDef(editing) : null
    setDraft(nextDraft)
    setOptionsText(nextOptions)
    setDefaultValue(nextDefault)
    setSeedSnapshot(JSON.stringify([nextDraft, nextOptions, nextDefault]))
    setErrors({})
    setConfirmDelete(false)
    setConfirmDiscard(false)
  }

  const dirty = JSON.stringify([draft, optionsText, defaultValue]) !== seedSnapshot
  const requestClose = () => {
    if (dirty) setConfirmDiscard(true)
    else onClose()
  }

  const meta = draft.type ? fieldTypeMeta(draft.type) : null
  const choice = Boolean(meta?.choice)

  const submit = () => {
    if (!draft.type) {
      setErrors({ type: t('fields.typeRequired') })
      return
    }
    const options = choice
      ? Array.from(new Set(optionsText.split(',').map((o) => o.trim()).filter(Boolean)))
      : []
    const next = validateDraft({ ...draft, type: draft.type, options }, existing, editing?.id)
    setErrors(next)
    if (Object.keys(next).length) return
    /* Store the default as text; a choice default outside the option list is dropped. */
    const storedDefault = defaultToStored(draft.type, defaultValue)
    const finalDefault = choice && storedDefault && !options.includes(storedDefault) ? undefined : storedDefault
    onSubmit({ ...draft, type: draft.type, options, defaultValue: finalDefault })
    onClose()
  }

  return (
    <>
    <Modal
      open={open}
      onClose={requestClose}
      size="md"
      title={editing ? t('fields.editTitle', { name: editing.label }) : t('fields.newTitle')}
      description={editing ? t('fields.editDesc') : t('fields.newDesc')}
      footer={
        <>
          {editing && !editing.builtin && onDelete && (
            <Button
              variant="ghost"
              icon="trash"
              onClick={() => {
                if (!confirmDelete) {
                  setConfirmDelete(true)
                  return
                }
                onDelete()
                onClose()
              }}
              style={confirmDelete ? { color: 'var(--danger)', borderColor: 'var(--danger)' } : undefined}
            >
              {confirmDelete ? t('fields.deleteConfirm') : t('fields.delete')}
            </Button>
          )}
          <Button variant="ghost" onClick={requestClose}>{t('action.cancel')}</Button>
          <Button variant="primary" icon="check" onClick={submit}>
            {editing ? t('action.saveField') : t('action.addField')}
          </Button>
        </>
      }
    >
      <div className="stack-4">
        <Field label={t('field.formLabel')} required error={errors.label} htmlFor="fe-label">
          <input
            id="fe-label"
            className="input"
            autoFocus
            value={draft.label}
            placeholder={t('field.namePlaceholder')}
            onChange={(e) => setDraft((d) => ({ ...d, label: e.target.value }))}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); submit() } }}
          />
        </Field>

        <Field
          label={t('field.formType')}
          hint={meta?.hint}
          error={errors.type}
          htmlFor="fe-type"
        >
          <select
            id="fe-type"
            className="select"
            value={draft.type}
            onChange={(e) => setDraft((d) => ({ ...d, type: e.target.value as CustomFieldType }))}
          >
            <option value="">{t('fields.typePlaceholder')}</option>
            {CUSTOM_FIELD_TYPES.map((meta2) => (
              <option key={meta2.type} value={meta2.type}>{t(`fieldType.${meta2.type}`, meta2.label)} — {t(`fieldTypeHint.${meta2.type}`, meta2.hint)}</option>
            ))}
          </select>
        </Field>

        {choice && (
          <Field
            label={t('field.formOptions')}
            error={errors.options}
            hint={t('field.optionsHint')}
            htmlFor="fe-options"
          >
            <input
              id="fe-options"
              className="input"
              value={optionsText}
              placeholder={t('field.optionsPlaceholder')}
              onChange={(e) => setOptionsText(e.target.value)}
            />
          </Field>
        )}

        <Field label={t('field.formHelp')} hint={t('common.optional')} htmlFor="fe-help">
          <input
            id="fe-help"
            className="input"
            value={draft.help ?? ''}
            placeholder={t('field.helpPlaceholder')}
            onChange={(e) => setDraft((d) => ({ ...d, help: e.target.value }))}
          />
        </Field>

        {draft.type && draft.type !== 'logo' && (
          <Field label={t('fields.defaultValue')} hint={t('fields.defaultValueHint')}>
            <FieldControl
              def={{
                id: 'fe-default',
                key: 'default-preview',
                label: draft.label || t('fields.defaultValue'),
                type: draft.type as CustomFieldType,
                target: 'custom',
                options: choice ? draft.options : undefined,
              }}
              value={defaultValue}
              onChange={setDefaultValue}
              idPrefix="fed"
              compact
            />
          </Field>
        )}

        <div className="form-grid-2">
          <Field label={t('field.formSection')} hint={t('field.formSectionHint', 'Where this field appears')} htmlFor="fe-section">
            <select
              id="fe-section"
              className="select"
              value={draft.sectionId ?? 'auto'}
              onChange={(e) => setDraft((d) => ({ ...d, sectionId: e.target.value === 'auto' ? undefined : e.target.value }))}
            >
              <option value="auto">{t('field.formSectionAuto', 'Automatic')}</option>
              {formSections.map((section) => (
                <option key={section.id} value={section.id}>{builtinLabel(t, `formSection.${section.id}`, section.title)}</option>
              ))}
            </select>
          </Field>

          <Field label={t('field.formWidth')} hint={t('field.formWidthHint', 'How much horizontal space this field takes')}>
            <Segmented
              ariaLabel={t('field.formWidth')}
              value={draft.span ?? 'auto'}
              onChange={(v) => setDraft((d) => ({ ...d, span: v === 'auto' ? undefined : v as 'all' | 'half' }))}
              options={[
                { value: 'auto', label: t('field.formWidthAuto', 'Auto') },
                { value: 'all', label: t('field.formWidthAll', 'Full') },
                { value: 'half', label: t('field.formWidthHalf', 'Half') },
              ]}
            />
          </Field>
        </div>

        <label className="checkbox">
          <input
            type="checkbox"
            checked={Boolean(draft.required)}
            onChange={(e) => setDraft((d) => ({ ...d, required: e.target.checked }))}
          />
          {t('field.formRequired')}
        </label>

        <label className="checkbox">
          <input
            type="checkbox"
            checked={Boolean(draft.readOnly)}
            onChange={(e) => setDraft((d) => ({ ...d, readOnly: e.target.checked }))}
          />
          <span>
            {t('fb.readOnly')}
            <span className="t-2xs t-subtle" style={{ display: 'block' }}>{t('fields.readOnlyHint', 'Shown in the form but cannot be changed there. Its default value still fills new records.')}</span>
          </span>
        </label>

        <label className="checkbox">
          <input
            type="checkbox"
            checked={!draft.private}
            onChange={(e) => setDraft((d) => ({ ...d, private: !e.target.checked }))}
          />
          <span>
            {t('fb.includeExport')}
            <span className="t-2xs t-subtle" style={{ display: 'block' }}>{t('fields.includeExportHint', 'When off, this field is left out of CSV, Excel, GeoJSON, KML and ZIP exports and the printed record.')}</span>
          </span>
        </label>

        {draft.label.trim() && draft.type && meta && (
          <div className="field-preview">
            <span className="t-2xs t-subtle">{t('field.storageKey')}</span>
            <code>{makeField({ ...draft, type: draft.type, options: [] }, existing.filter((d) => d.id !== editing?.id)).key}</code>
            <span className="t-2xs t-subtle">·</span>
            <span className="t-2xs">{t(`fieldType.${meta.type}`, meta.label)}</span>
          </div>
        )}
      </div>
    </Modal>
    <ConfirmDialog
      open={confirmDiscard}
      onCancel={() => setConfirmDiscard(false)}
      onConfirm={() => { setConfirmDiscard(false); onClose() }}
      title={t('form.discardTitle')}
      body={t('fields.discardBody')}
      confirmLabel={t('fields.discard')}
      tone="danger"
    />
    </>
  )
}
