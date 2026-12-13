import { useRef, useState } from 'react'
import { Icon } from './ui/Icon'
import { placeholderFor } from '../lib/placeholder'
import { useT } from '../lib/i18n'
import { fileToAttachment } from '../lib/photoStore'
import type { AttachedFile } from '../lib/types'
import { optionDisplayLabel, optionPairs, withOption, type CustomFieldDef, type FieldValue } from '../lib/customFields'

/**
 * One control per field type.
 *
 * Every screen that edits or displays a company renders fields through this
 * component, so adding a new type in `lib/customFields.ts` is enough to make it
 * appear in the create form, the edit form, the details panel and the export —
 * there is no second switch statement anywhere.
 *
 * Choice types own their option list: a user entering data can add an option
 * on the spot (persisted through `onAddOption`), which is the behaviour the
 * Add Company panel asks for.
 */
/** Read-only fields (field editor → “Read-only”) render locked: every control inside is disabled. */
export function FieldControl(props: Parameters<typeof FieldControlInner>[0]) {
  if (!props.def.readOnly) return <FieldControlInner {...props} />
  return (
    <fieldset disabled className="field-readonly" title={(props.t ?? ((_k: string, f: string) => f))('fields.readOnlyTitle', 'Read-only field')}>
      <FieldControlInner {...props} onAddOption={undefined} onRemoveOption={undefined} onManageOptions={undefined} />
    </fieldset>
  )
}

function FieldControlInner({
  def,
  value,
  onChange,
  error,
  idPrefix = '',
  onAddOption,
  onRemoveOption,
  onManageOptions,
  compact,
  t,
}: {
  def: CustomFieldDef
  value: FieldValue
  onChange: (next: FieldValue) => void
  error?: string
  idPrefix?: string
  /** Persist a new choice option onto the definition itself. */
  onAddOption?: (option: string) => void
  onRemoveOption?: (option: string) => void
  /** Open the Manage options dialog for this field (selection types). */
  onManageOptions?: () => void
  /** Denser rendering for the details panel. */
  compact?: boolean
  /** Translation resolver, so control chrome follows the interface language. */
  t?: (key: string, fallback: string) => string
}) {
  const fallbackT = useT()
  const tr = t ?? ((key: string, fallback?: string) => fallbackT(key, fallback))
  /* The element id stays the definition id, so links, tests and the browser's
     own autofill memory keep working across releases. */
  const id = idPrefix ? `${idPrefix}-${def.id}` : def.id
  const text = value === null || value === undefined ? '' : Array.isArray(value) ? value.join(', ') : String(value)
  /* A definition placeholder (the spec's wording) wins over the type default. */
  const placeholder = def.placeholder ? tr(`ph.${def.key}`, def.placeholder) : placeholderForField(def)

  /* --------------------- Text with an editable option list ------------------ */
  if (def.type === 'suggest') {
    const listId = `${id}-options`
    return (
      <div className="stack-2">
        <div className="control-with-add">
          <input
            id={id}
            className="input"
            list={listId}
            value={text}
            aria-invalid={Boolean(error) || undefined}
            placeholder={placeholder}
            onChange={(e) => {
              const next = e.target.value
              /* Typing a value the list does not have adds it, so the next
                 record can pick it from the same list. */
              if (next.trim() && onAddOption) onAddOption(next)
              onChange(next)
            }}
          />
          <datalist id={listId}>
            {(def.options ?? []).map((o) => <option key={o} value={o} />)}
          </datalist>
          {onAddOption && text.trim() && <AddOptionField onAdd={onAddOption} label={def.label} t={tr} />}
        </div>
        {onRemoveOption && (def.options ?? []).length > 0 && (
          <OptionChips options={def.options ?? []} selected={[text]} onRemove={onRemoveOption} t={tr} />
        )}
      </div>
    )
  }

  /* ------------------------------ Choice types ------------------------------ */
  if (def.type === 'select' || def.type === 'radio' || def.type === 'multiselect') {
    const options = def.options ?? []
    const pairs = optionPairs(def)
    if (def.type === 'select') {
      return (
        <div className="stack-2">
          <div className="control-with-add">
            <select
              id={id}
              className="select"
              value={text}
              aria-invalid={Boolean(error) || undefined}
              onChange={(e) => onChange(e.target.value)}
            >
              <option value="">{placeholder ?? (def.required ? tr('field.selectOption', 'Select an option…') : tr('field.notSet', 'Not set'))}</option>
              {pairs.map((o) => <option key={o.value} value={o.value}>{optionDisplayLabel(tr, def, o.label, o.value)}</option>)}
              {/* A value that is no longer in the option list must stay visible. */}
              {text && !pairs.some((p) => p.value === text) && <option value={text}>{optionDisplayLabel(tr, def, text, text)}</option>}
            </select>
            {onAddOption && <AddOptionField onAdd={onAddOption} label={def.label} t={tr} />}
            {onManageOptions && <ManageOptionsButton onClick={onManageOptions} t={tr} />}
          </div>
          {onRemoveOption && options.length > 0 && (
            <OptionChips options={options} selected={[]} onRemove={onRemoveOption} t={tr} />
          )}
        </div>
      )
    }

    const selected = Array.isArray(value) ? value : text ? [text] : []
    const toggle = (option: string) => {
      if (def.type === 'radio') {
        onChange(option)
        return
      }
      onChange(selected.includes(option) ? selected.filter((s) => s !== option) : [...selected, option])
    }
    return (
      <div className="stack-2">
        <div className="choice-row" role={def.type === 'radio' ? 'radiogroup' : 'group'} aria-label={def.label}>
          {pairs.map(({ label: option, value: stored }) => {
            const active = selected.includes(stored)
            return (
              <button
                key={stored}
                data-value={stored}
                type="button"
                className="choice-pill"
                data-active={active || undefined}
                role={def.type === 'radio' ? 'radio' : 'checkbox'}
                aria-checked={active}
                onClick={() => toggle(stored)}
              >
                {def.type !== 'radio' && <Icon name={active ? 'check' : 'plus'} size={12} />}
                {optionDisplayLabel(tr, def, option, stored)}
              </button>
            )
          })}
          {onAddOption && <AddOptionField onAdd={onAddOption} label={def.label} inline t={tr} />}
          {onManageOptions && <ManageOptionsButton onClick={onManageOptions} inline t={tr} />}
        </div>
        {onRemoveOption && options.length > 0 && (
          <OptionChips options={options} selected={selected} onRemove={onRemoveOption} t={tr} />
        )}
      </div>
    )
  }

  /* --------------------------------- Logo ---------------------------------- */
  if (def.type === 'logo') {
    return (
      <LogoControl
        value={value}
        onChange={(next) => onChange(next)}
        id={id}
        compact={compact}
        t={tr}
      />
    )
  }

  /* -------------------------------- Boolean -------------------------------- */
  if (def.type === 'boolean') {
    const on = value === true || value === 'true'
    return (
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={on}
        className="toggle-row toggle-row--inline"
        onClick={() => onChange(!on)}
      >
        <span className="toggle" aria-checked={on} />
        <span className="t-sm">{on ? tr('common.yes', 'Yes') : tr('common.no', 'No')}</span>
      </button>
    )
  }

  /* -------------------------------- Long text ------------------------------- */
  if (def.type === 'long_text') {
    return (
      <textarea
        id={id}
        className="textarea"
        rows={compact ? 2 : 3}
        value={text}
        aria-invalid={Boolean(error) || undefined}
        placeholder={placeholder ?? (def.help ? undefined : tr('field.addPlaceholder', 'Add a value'))}
        onChange={(e) => onChange(e.target.value)}
      />
    )
  }

  /* -------------------------------- Password ------------------------------- */
  if (def.type === 'password') {
    return (
      <PasswordControl
        id={id}
        value={text}
        error={error}
        placeholder={placeholder}
        onChange={onChange}
        t={tr}
      />
    )
  }

  /* --------------------------- Everything else ------------------------------ */
  const inputType =
    def.type === 'email' ? 'email'
        : def.type === 'url' ? 'url'
          : def.type === 'date' ? 'date'
            : def.type === 'time' ? 'time'
              : def.type === 'datetime' ? 'datetime-local'
                : def.type === 'integer' || def.type === 'decimal' || def.type === 'currency' || def.type === 'percentage' ? 'number'
                  : 'text'

  const ltr = ['url', 'email', 'phone', 'password', 'ip', 'integer', 'decimal', 'currency', 'percentage'].includes(def.type)
  /* Native range bounds mirror the validation rules (port, latitude, longitude). */
  const bounds = def.key === 'port' ? { min: 1, max: 65535 }
    : def.key === 'lat' ? { min: -90, max: 90 }
      : def.key === 'lng' ? { min: -180, max: 180 }
        : {}
  return (
    <input
      id={id}
      className="input"
      data-ltr={ltr || undefined}
      type={inputType}
      inputMode={def.type === 'integer' ? 'numeric' : inputType === 'number' ? 'decimal' : undefined}
      step={def.type === 'integer' ? 1 : inputType === 'number' ? 'any' : undefined}
      min={bounds.min}
      max={bounds.max}
      value={text}
      aria-invalid={Boolean(error) || undefined}
      autoComplete="off"
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
    />
  )
}

function placeholderForField(def: CustomFieldDef): string | undefined {
  if (def.help) return undefined
  switch (def.type) {
    case 'email': return 'name@company.com'
    case 'url': return 'https://'
    case 'phone': return '+30 210 000 0000'
    case 'ip': return '192.168.10.24'
    case 'password': return '••••••••'
    case 'tags': return 'Comma separated'
    case 'currency': return '0'
    default: return undefined
  }
}

/* --------------------------- Manage options button ------------------------- */
function ManageOptionsButton({
  onClick, inline, t = (_k: string, f: string) => f,
}: {
  onClick: () => void
  inline?: boolean
  t?: (key: string, fallback: string) => string
}) {
  return (
    <button
      type="button"
      className={inline ? 'choice-pill choice-pill--add' : 'btn btn--ghost btn--sm option-add-btn'}
      onClick={onClick}
    >
      <Icon name="settings" size={12} />
      {t('action.manageOptions', 'Manage options')}
    </button>
  )
}

/* ------------------------------ Password control --------------------------- */
function PasswordControl({
  id, value, error, placeholder, onChange, t,
}: {
  id: string
  value: string
  error?: string
  placeholder?: string
  onChange: (next: string) => void
  t: (key: string, fallback: string) => string
}) {
  /* Company record passwords appear as text while the record is being viewed
     or modified — the same visibility every other record field has. The Hide
     toggle is still there for anyone who prefers dots on screen. */
  const [show, setShow] = useState(true)
  return (
    <div className="control-with-add">
      <input
        id={id}
        className="input"
        data-ltr
        type={show ? 'text' : 'password'}
        value={value}
        aria-invalid={Boolean(error) || undefined}
        autoComplete="new-password"
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
      <button
        type="button"
        className="btn btn--ghost btn--sm option-add-btn"
        aria-pressed={show}
        onClick={() => setShow((v) => !v)}
      >
        <Icon name={show ? 'eyeOff' : 'eye'} size={13} />
        {show ? t('action.hide', 'Hide') : t('action.show', 'Show')}
      </button>
    </div>
  )
}

/* ----------------------------- Add-option input ---------------------------- */
function AddOptionField({
  onAdd, label, inline, t = (_k: string, f: string) => f,
}: {
  onAdd: (option: string) => void
  label: string
  inline?: boolean
  t?: (key: string, fallback: string) => string
}) {
  const [draft, setDraft] = useState('')
  const [open, setOpen] = useState(false)
  const commit = () => {
    const value = draft.trim()
    if (!value) return
    onAdd(value)
    setDraft('')
  }
  if (!open) {
    return (
      <button
        type="button"
        className={inline ? 'choice-pill choice-pill--add' : 'btn btn--ghost btn--sm option-add-btn'}
        onClick={() => setOpen(true)}
        aria-label={t('field.addOptionTo', 'Add an option to {label}').replace('{label}', label)}
      >
        <Icon name="plus" size={12} />
        {t('action.addOption', 'Add option')}
      </button>
    )
  }
  return (
    <span className="option-add">
      <input
        className="input input--sm"
        value={draft}
        autoFocus
        placeholder={t('field.newOption', 'New option')}
        aria-label={t('field.newOptionFor', 'New option for {label}').replace('{label}', label)}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            commit()
          }
          if (e.key === 'Escape') {
            e.preventDefault()
            setDraft('')
            setOpen(false)
          }
        }}
      />
      <button type="button" className="icon-btn" aria-label={t('field.addOption', 'Add option')} onClick={commit}>
        <Icon name="check" size={14} />
      </button>
      <button
        type="button"
        className="icon-btn"
        aria-label={t('action.cancel', 'Cancel')}
        onClick={() => { setDraft(''); setOpen(false) }}
      >
        <Icon name="x" size={14} />
      </button>
    </span>
  )
}

/** Chip list used to delete an option from the definition. */
function OptionChips({
  options, selected, onRemove, t = (_k: string, f: string) => f,
}: {
  options: string[]
  selected: string[]
  onRemove: (option: string) => void
  t?: (key: string, fallback: string) => string
}) {
  return (
    <div className="option-chips">
      <span className="t-2xs t-subtle">{t('field.options', 'Options')}</span>
      {options.map((o) => (
        <span key={o} className="option-chip" data-used={selected.includes(o) || undefined}>
          {o}
          <button
            type="button"
            aria-label={t('field.removeOption', 'Remove option {option}').replace('{option}', o)}
            title={t('field.removeOption', 'Remove option {option}').replace('{option}', o)}
            onClick={() => onRemove(o)}
          >
            <Icon name="x" size={10} />
          </button>
        </span>
      ))}
    </div>
  )
}

/* ------------------------------- Logo control ------------------------------ */
function LogoControl({
  value, onChange, id, compact, t,
}: {
  value: FieldValue
  onChange: (next: AttachedFile | null) => void
  id: string
  compact?: boolean
  t: (key: string, fallback: string) => string
}) {
  const logo = (value && typeof value === 'object' && !Array.isArray(value) ? value : null) as AttachedFile | null
  const fileRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)

  const upload = async (file: File | undefined) => {
    if (!file) return
    setBusy(true)
    const result = await fileToAttachment(file, 0)
    setBusy(false)
    if ('error' in result) return
    onChange({ ...result.photo, caption: t('field.logo', 'Company logo') })
  }

  return (
    <div className="logo-control" id={id}>
      {logo?.src ? (
        <img src={logo.src} alt={t('field.logo', 'Company logo')} className="logo-control__img" />
      ) : (
        <div className="logo-control__empty"><Icon name="image" size={18} /></div>
      )}
      <div className="logo-control__meta">
        <span className="t-sm">{logo?.src ? logo.name : t('photos.noLogo', 'No logo uploaded')}</span>
        <span className="t-2xs t-subtle">{t('photos.deviceNote', 'Stored on the GeoCorp server for every device, cached here for offline use, and included in exports.')}</span>
        <div className="row-2">
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => fileRef.current?.click()} disabled={busy}>
            <Icon name="upload" size={13} />
            {logo?.src ? t('photos.replace', 'Replace') : t('photos.uploadLogo', 'Upload logo')}
          </button>
          {logo?.src && (
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => onChange(null)}>
              <Icon name="trash" size={13} />
              {t('action.remove', 'Remove')}
            </button>
          )}
          {!compact && <span className="t-2xs t-subtle">{t('photos.promoteHint', 'or promote a photo below')}</span>}
        </div>
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = '' }}
      />
    </div>
  )
}

/** Re-exported so forms can build a definition-shaped control without an import cycle. */
export { withOption, placeholderFor }
