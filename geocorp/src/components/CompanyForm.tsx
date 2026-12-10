import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, ConfirmDialog, Field, IconButton, Modal, useToast } from './ui/primitives'
import { Icon } from './ui/Icon'
import { ImageryPicker } from './map/ImageryPicker'
import { useStore } from '../lib/store'
import type { AttachedFile, Company } from '../lib/types'
import { PhotoManager } from './PhotoManager'
import { documentFromFile, downloadAttachment } from '../lib/recordActions'
import { FieldControl } from './FieldControl'
import { FieldManager } from './FieldManager'
import { ManageOptionsDialog } from './ManageOptionsDialog'
import { ManageCategoriesDialog } from './ManageCategoriesDialog'
import { useT } from '../lib/i18n'
import { clearDraft, readDraft, writeDraft, type StoredDraft } from '../lib/drafts'
import { findDuplicate } from '../lib/duplicates'
import { relative } from '../lib/format'
import { categoryLabel } from '../lib/categoryLabels'
import {
  defaultFromDef,
  fieldTypeMeta,
  readField,
  sectionOf,
  validateValue,
  type CustomFieldDef,
  type FieldValue,
} from '../lib/customFields'

/** Values are held as strings (or arrays / files for the richer types). */
type Draft = Record<string, FieldValue>
/** What an autosaved draft holds: the values typed, and the values the form opened with (three-way restore). */
type FormDraft = { values: Draft; initial: Draft; photos: AttachedFile[]; documents: AttachedFile[]; primaryPhotoId: string | null }

const asText = (value: FieldValue): string =>
  value === null || value === undefined ? '' : Array.isArray(value) ? value.join(', ') : String(value)

/** Selection types whose options are managed through the dialog. */
const MANAGEABLE = (type: string) => type === 'select' || type === 'radio' || type === 'multiselect'

/**
 * Add / edit company panel — one unified flat list.
 *
 * Every visible field renders in definition order as a plain list (no
 * section headers). "Fields in this form" at the foot is the single
 * manager for all fields — built-in and custom alike: add, edit (including
 * type change), remove, reorder and hide. Everything is generated from one
 * ordered definition list, so a change here appears on the record, in the
 * details panel and in exports without any other change. Selection options
 * are managed through the Manage options dialog.
 *
 * Images & attachments always render as their own clearly-labelled block
 * (logo + multi-image gallery), independent of the field list — hiding or
 * removing the gallery/logo definitions can never make uploads disappear.
 */
export function CompanyForm({
  open, company, onClose, onSaved,
}: {
  open: boolean
  company: Company | null
  onClose: () => void
  onSaved?: (company: Company) => void
}) {
  const {
    categories, createCompany, updateCompany, fieldDefs, can, companies,
    updateFieldOptions, addOption, removeOption,
    formLayout, formSections,
  } = useStore()
  const { form } = useStore()
  const toast = useToast()
  const t = useT()
  const navigate = useNavigate()

  const [values, setValues] = useState<Draft>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  /* Unsaved-changes guard: any edit marks the draft dirty; closing with
     data entered asks «Discard changes?» instead of losing it silently. */
  const [dirty, setDirty] = useState(false)
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [photos, setPhotos] = useState<AttachedFile[]>([])
  const [documents, setDocuments] = useState<AttachedFile[]>([])
  const documentInput = useRef<HTMLInputElement>(null)
  const [primaryPhotoId, setPrimaryPhotoId] = useState<string | null>(null)
  const [managingField, setManagingField] = useState<CustomFieldDef | null>(null)
  const [managingCategories, setManagingCategories] = useState(false)
  const canManageCategories = can('settings.categories.manage')
  /* Autosaved draft (C1): offered back when this form reopens. */
  const draftId = company?.id ?? 'new'
  const [offered, setOffered] = useState<StoredDraft<FormDraft> | null>(null)
  const [draftSavedAt, setDraftSavedAt] = useState<string | null>(null)
  const initialRef = useRef<Draft>({})

  useEffect(() => {
    if (!open) return
    setErrors({})
    setDirty(false)
    setConfirmDiscard(false)
    setPhotos(company?.photos ?? [])
    setDocuments(company?.documents ?? [])
    setPrimaryPhotoId(company?.primaryPhotoId ?? null)
    setPickerOpen(false)
    const seed: Draft = {}
    /* New records start from the field's default value when one is set. */
    for (const def of fieldDefs) seed[def.id] = company ? readField(company, def) : defaultFromDef(def)
    seed.cat = company?.categoryId ?? 'technology'
    setValues(seed)
    initialRef.current = seed
    setDraftSavedAt(null)
    setOffered(readDraft<FormDraft>('company', company?.id ?? 'new'))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, company])

  /* A field added while the panel is open starts empty rather than undefined. */
  useEffect(() => {
    setValues((prev) => {
      let changed = false
      const next = { ...prev }
      for (const def of fieldDefs) {
        if (!(def.id in next)) {
          next[def.id] = defaultFromDef(def)
          changed = true
        }
      }
      return changed ? next : prev
    })
  }, [fieldDefs])

  const setValue = (id: string) => (next: FieldValue) => {
    setValues((v) => ({ ...v, [id]: next }))
    setDirty(true)
  }

  /* Write the draft a moment after typing stops, and at once when the page
     is hidden or closed — an unfinished form is never lost. */
  const latestDraft = useRef<FormDraft | null>(null)
  latestDraft.current = open && dirty ? { values, initial: initialRef.current, photos, documents, primaryPhotoId } : null
  const saveDraftNow = () => {
    const d = latestDraft.current
    if (!d) return
    const stored = writeDraft('company', draftId, d, {
      base: company?.updatedAt,
      /* Storage full: keep the typed values, drop pictures still held inline. */
      lighten: (x) => ({ ...x, photos: x.photos.filter((p) => !p.src.startsWith('data:')), documents: x.documents.filter((d) => !d.src.startsWith('data:')) }),
    })
    if (stored) setDraftSavedAt(new Date().toISOString())
  }
  useEffect(() => {
    if (!open || !dirty) return
    const timer = window.setTimeout(saveDraftNow, 1500)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, dirty, values, photos, documents, primaryPhotoId])
  useEffect(() => {
    if (!open) return
    const onHide = () => { if (document.visibilityState === 'hidden') saveDraftNow() }
    const onPageHide = () => saveDraftNow()
    document.addEventListener('visibilitychange', onHide)
    window.addEventListener('pagehide', onPageHide)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
      window.removeEventListener('pagehide', onPageHide)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, draftId])

  /* Restore: fields the user changed in the draft win; fields left alone take
     the record's CURRENT value (it may have changed on another device). */
  const restoreDraft = () => {
    if (!offered) return
    const { values: dv, initial, photos: dp, documents: dd = [], primaryPhotoId: dprim } = offered.data
    setValues((current) => {
      const next = { ...current }
      for (const [k, v] of Object.entries(dv)) {
        if (JSON.stringify(v ?? null) !== JSON.stringify(initial?.[k] ?? null)) next[k] = v
      }
      return next
    })
    if (JSON.stringify(dp) !== JSON.stringify(company?.photos ?? [])) setPhotos(dp)
    if (JSON.stringify(dd) !== JSON.stringify(company?.documents ?? [])) setDocuments(dd)
    if (dprim !== undefined) setPrimaryPhotoId(dprim)
    setDirty(true)
    setOffered(null)
    toast(t('draft.restored', 'Draft restored — review and save.'), 'info')
  }
  const discardOffered = () => {
    clearDraft('company', draftId)
    setOffered(null)
  }

  /* Editing an existing company shows EVERY field — including ones hidden
     in the field manager and fields in hidden sections — so no stored value
     is ever out of reach. Creating a company follows the layout settings. */
  const editing = Boolean(company)
  const visible = useMemo(() => (editing ? fieldDefs : fieldDefs.filter((d) => !d.hidden)), [fieldDefs, editing])
  /* Settings → Form layout controls field ordering in the panel: definition
     order (default), required fields first, or alphabetical by localized label. */
  const ordered = useMemo(() => {
    const list = visible.filter((d) => d.key !== 'photos' && d.key !== 'logo')
    if (formLayout.fieldOrder === 'required') {
      /* Stable sort; defs without an explicit `required` are falsy, not undefined. */
      return [...list].sort((a, b) => Number(Boolean(b.required)) - Number(Boolean(a.required)))
    }
    if (formLayout.fieldOrder === 'alphabetical') {
      return [...list].sort((a, b) =>
        t(`field.${a.key}`, a.label).localeCompare(t(`field.${b.key}`, b.label), undefined, { sensitivity: 'base' }))
    }
    return list
  }, [visible, formLayout.fieldOrder, t])
  const logoDef = fieldDefs.find((d) => d.key === 'logo')
  const latDef = fieldDefs.find((d) => d.key === 'lat')
  const lngDef = fieldDefs.find((d) => d.key === 'lng')
  const canManageOptions = can('fields.edit')

  /* Scroll + focus a field by id — used by the error summary and submit. */
  const focusField = (id: string) => {
    const el = document.getElementById(id)
    el?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    el?.focus({ preventScroll: true })
  }

  const addDocuments = async (files: FileList | null) => {
    if (!files?.length) return
    const incoming = Array.from(files)
    const added: AttachedFile[] = []
    for (const file of incoming) {
      const result = await documentFromFile(file)
      if ('error' in result) toast(result.error, 'warning')
      else {
        added.push(result.file)
        if (result.offline) toast(t('detail.fileQueuedOffline', '{name} is saved on this device and will upload when connected').replace('{name}', file.name), 'warning')
      }
    }
    if (added.length) { setDocuments((current) => [...current, ...added]); setDirty(true) }
    if (documentInput.current) documentInput.current.value = ''
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const next: Record<string, string> = {}
    for (const def of visible) {
      if (def.readOnly) continue /* locked — the person filling the form cannot change it */
      const message = validateValue(def, values[def.id], (key, fallback) => t(key, fallback), t(`field.${def.key}`, def.label))
      if (message) next[def.id] = message
    }
    /* Coordinates come as a pair: both, or neither. */
    const latText = latDef ? asText(values[latDef.id]).trim() : ''
    const lngText = lngDef ? asText(values[lngDef.id]).trim() : ''
    if ((latText === '') !== (lngText === '')) {
      const missing = latText === '' ? latDef : lngDef
      if (missing) next[missing.id] = t('valid.coordinatesPair')
    }
    setErrors(next)
    if (Object.keys(next).length) {
      toast(t('form.errors').replace('{n}', String(Object.keys(next).length)), 'error')
      /* Bring the first field that needs attention into view. */
      focusField(Object.keys(next)[0])
      return
    }

    const patch: Partial<Company> = {
      photos,
      documents,
      primaryPhotoId: primaryPhotoId && photos.some((p) => p.id === primaryPhotoId) ? primaryPhotoId : photos[0]?.id ?? null,
      customFields: { ...(company?.customFields ?? {}) },
    }
    for (const def of visible) {
      const raw = values[def.id]
      if (def.target === 'custom') {
        patch.customFields![def.key] =
          raw === null || raw === undefined || raw === ''
            ? null
            : Array.isArray(raw) ? raw : typeof raw === 'object' ? (raw as AttachedFile).src : raw
        continue
      }
      if (def.key === 'lat' || def.key === 'lng') {
        const num = asText(raw).trim() === '' ? null : Number(asText(raw))
        ;(patch as Record<string, unknown>)[def.key] = num
        continue
      }
      if (def.target === 'employees' || def.target === 'revenue') {
        const n = Number(asText(raw).replace(/[\s,]/g, ''))
        ;(patch as Record<string, unknown>)[def.target] = asText(raw).trim() === '' || !Number.isFinite(n) ? 0 : n
        continue
      }
      if (def.target === 'tags') {
        const list = Array.isArray(raw) ? raw.map(String) : asText(raw).split(/[,،;|]/)
        patch.tags = [...new Set(list.map((tag) => tag.trim()).filter(Boolean))]
        continue
      }
      if (def.type === 'logo') {
        patch.logo = (raw as AttachedFile | null) ?? null
        if (patch.logo?.src && !photos.some((ph) => ph.src === patch.logo!.src)) {
          patch.photos = [patch.logo, ...photos]
        }
        continue
      }
      ;(patch as Record<string, unknown>)[def.key] = asText(raw)
    }
    {
      /* The logo may have been promoted into `photos` above — keep the primary valid. */
      const finalPhotos = patch.photos ?? photos
      if (patch.primaryPhotoId && !finalPhotos.some((p) => p.id === patch.primaryPhotoId)) {
        patch.primaryPhotoId = finalPhotos[0]?.id ?? null
      }
    }
    /* The logo lives in the Images & attachments block, so save it explicitly
       even when its definition is hidden in the field manager. */
    if (logoDef) {
      const rawLogo = values[logoDef.id]
      patch.logo = (rawLogo && typeof rawLogo === 'object' && !Array.isArray(rawLogo) ? rawLogo as AttachedFile : null)
      if (patch.logo?.src && !patch.photos!.some((ph) => ph.src === patch.logo!.src)) {
        patch.photos = [patch.logo, ...patch.photos!]
      }
    }
    patch.categoryId = String(values.cat ?? company?.categoryId ?? 'technology') || 'technology'
    if (!patch.statusId) patch.statusId = company?.statusId ?? 'active'

    clearDraft('company', draftId)
    setDraftSavedAt(null)
    if (company) {
      updateCompany(company.id, patch)
      toast(t('form.updated').replace('{name}', String(patch.name ?? company.name)))
      onSaved?.({ ...company, ...patch } as Company)
      onClose()
    } else {
      const created = createCompany(patch)
      toast(t('form.created').replace('{name}', created.name))
      onSaved?.(created)
      onClose()
      navigate(`/companies/${created.id}`)
    }
  }

  /* Non-blocking duplicate warning (C3): same name + city, or the same
     registration code, as another active record. When editing, only values
     the user actually changed are checked. */
  const duplicate = useMemo(() => {
    const val = (key: string) => {
      const def = fieldDefs.find((d) => d.key === key)
      return def ? asText(values[def.id]).trim() : ''
    }
    const name = val('name'), city = val('city'), registerCode = val('registerCode')
    const same = (a: unknown, b: string) => String(a ?? '').trim() === b
    const nameCityChanged = !company || !same(company.name, name) || !same(company.city, city)
    const regChanged = !company || !same(company.registerCode, registerCode)
    return findDuplicate(companies, {
      name: nameCityChanged ? name : '',
      city: nameCityChanged ? city : '',
      registerCode: regChanged ? registerCode : '',
    }, company?.id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [company, fieldDefs, values, companies])

  const requiredDefs = visible.filter((d) => d.required)
  const filled = requiredDefs.filter((d) => {
    const v = values[d.id]
    return v !== null && v !== undefined && v !== '' && !(Array.isArray(v) && v.length === 0)
  }).length
  const pct = requiredDefs.length ? Math.round((filled / requiredDefs.length) * 100) : 100

  const saveOptions = (def: CustomFieldDef, options: string[], renames: Record<string, string>, localizedLabels: Record<string, Partial<Record<'en' | 'ar', string>>>) => {
    updateFieldOptions(def.id, options, renames, localizedLabels)
  }

  const renderField = (def: CustomFieldDef) => {
    const manageable = MANAGEABLE(def.type)
    const choice = fieldTypeMeta(def.type).choice
    return (
      <Field
        key={def.id}
        label={t(`field.${def.key}`, def.label)}
        required={formLayout.showRequired ? def.required : false}
        hint={formLayout.showHints && def.help ? t(`help.${def.key}`, def.help) : undefined}
        error={errors[def.id]}
        htmlFor={def.id}
      >
        <FieldControl
          def={def}
          idPrefix=""
          value={values[def.id]}
          error={errors[def.id]}
          onChange={setValue(def.id)}
          onAddOption={!manageable && choice ? (option) => addOption(def.id, option) : undefined}
          onRemoveOption={!manageable && choice ? (option) => removeOption(def.id, option) : undefined}
          onManageOptions={manageable && canManageOptions ? () => setManagingField(def) : undefined}
          t={(key, fallback) => t(key, fallback)}
        />
      </Field>
    )
  }

  /* Closing is explicit and data-safe: Cancel / ✕ / Esc ask before
     discarding edits; an untouched form closes immediately. */
  const requestClose = () => {
    if (dirty) setConfirmDiscard(true)
    else onClose()
  }
  return (
    <>
    <Modal
      open={open}
      onClose={requestClose}
      size={formLayout.columns >= 2 ? 'lg' : 'md'}
      title={company ? t('form.editTitle').replace('{name}', company.name) : t('form.newTitle')}
      description={company ? t('form.editDesc') : t('form.newDesc')}
      footer={
        <>
          <span className="t-xs t-subtle" style={{ marginRight: 'auto' }}>
            <span className="t-num" style={{ color: 'var(--fg-muted)' }}>{pct}%</span> {t('form.progress')}
          </span>
          {draftSavedAt && dirty && (
            <span className="t-2xs t-subtle hide-sm" role="status">{t('draft.saved', 'Draft saved')}</span>
          )}
          <Button variant="ghost" onClick={requestClose}>{t('action.cancel')}</Button>
          <Button variant="primary" icon="check" onClick={submit}>
            {company ? t('action.saveChanges') : t('action.createCompany')}
          </Button>
        </>
      }
    >
      <form onSubmit={submit} className="stack-4" noValidate>
        <div className="form-progress"><span style={{ width: `${pct}%` }} /></div>

        {offered && (
          <div className="banner" data-tone="info" role="status" style={{ flexWrap: 'wrap' }}>
            <Icon name="history" size={14} />
            <div className="flex-1" style={{ minWidth: 200 }}>
              <strong>{t('draft.found', 'Unsaved draft from {when}').replace('{when}', relative(offered.at))}</strong>
              {company && offered.base && offered.base !== company.updatedAt && (
                <div className="t-2xs">{t('draft.changedSince', 'The record changed since — only the fields you edited are restored.')}</div>
              )}
            </div>
            <Button size="sm" variant="primary" onClick={restoreDraft}>{t('draft.restore', 'Restore draft')}</Button>
            <Button size="sm" variant="ghost" onClick={discardOffered}>{t('draft.discard', 'Discard')}</Button>
          </div>
        )}

        {duplicate && (
          <div className="banner" data-tone="warning" role="status" style={{ flexWrap: 'wrap' }}>
            <Icon name="warning" size={14} />
            <span className="flex-1" style={{ minWidth: 200 }}>
              {duplicate.reason === 'register'
                ? t('form.duplicateRegister', 'Another record already has this registration code — {name}.').replace('{name}', duplicate.company.name)
                : t('form.duplicateWarning', 'A record with this name and city already exists — {name}. Saving will create a duplicate.').replace('{name}', duplicate.company.name)}
            </span>
            <Button size="sm" variant="ghost" icon="arrowRight" onClick={() => { const id = duplicate.company.id; saveDraftNow(); onClose(); navigate(`/companies/${id}`) }}>
              {t('form.openExisting', 'Open it')}
            </Button>
          </div>
        )}

        {/* Persistent, clickable list of what needs fixing — the toast alone
            says "N highlighted" but a 28-field form must show WHICH ones. */}
        {Object.keys(errors).length > 0 && (
          <div className="banner banner--stack" data-tone="danger" role="alert">
            <div className="row gap-2">
              <Icon name="warning" size={14} />
              <span className="fw-600">
                {Object.keys(errors).length === 1
                  ? t('form.oneError')
                  : t('form.errors').replace('{n}', String(Object.keys(errors).length))}
              </span>
            </div>
            <ul className="banner__list">
              {Object.entries(errors).map(([id, message]) => {
                const def = visible.find((d) => d.id === id)
                return (
                  <li key={id}>
                    <button type="button" className="banner__link" onClick={() => focusField(id)}>
                      {def ? t(`field.${def.key}`, def.label) : id} — {message}
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        )}

        {/* Adjustable field layout — controlled from Settings → Form layout */}
        <div
          className="form-grid-layout"
          data-cols={formLayout.columns}
          data-size={formLayout.fieldSize}
          data-spacing={formLayout.spacing}
          data-labels={formLayout.labelPosition}
        >
        {/* Category — always first, as before */}
        <div className="form-grid-item" data-span="all">
        <Field label={t('field.categoryId')} htmlFor="company-category" hint={t('help.categoryId')}>
          <div className="row gap-2">
            <select
              id="company-category"
              className="select flex-1"
              value={String(values.cat ?? 'technology')}
              onChange={(e) => setValues((v) => ({ ...v, cat: e.target.value }))}
            >
              {categories.map((c) => <option key={c.id} value={c.id}>{categoryLabel(t, c)}</option>)}
            </select>
            {canManageCategories && (
              <Button type="button" variant="ghost" size="sm" icon="settings" onClick={() => setManagingCategories(true)}>
                {t('action.manageOptions', 'Manage options')}
              </Button>
            )}
          </div>
        </Field>
        </div>

        {/* One unified list — grouped by section when enabled in Settings → Form layout,
            flat otherwise. Per-field width comes from the field's span override. */}
        {(() => {
          const renderItem = (def: (typeof ordered)[number]) => {
          const wideAuto = def.type === 'long_text' || def.type === 'multiselect' || def.type === 'tags' || def.key === 'lng'
          const wide = def.span === 'all' ? true : def.span === 'half' ? false : wideAuto
          return (
            <div key={def.id} className="form-grid-item stack-4" data-span={wide ? 'all' : undefined}>
              {renderField(def)}
              {def.key === 'lng' && (
                <>
                  <button
                    type="button"
                    className="coord-trigger"
                    onClick={() => setPickerOpen((v) => !v)}
                    aria-expanded={pickerOpen}
                  >
                    <Icon name="pin" size={14} />
                    <span style={{ flex: 1, textAlign: 'start' }}>
                      <span className="t-sm" style={{ fontWeight: 550, display: 'block', color: 'var(--fg)' }}>
                        {pickerOpen ? t('map.hidePicker') : t('map.chooseLocation')}
                      </span>
                      <span className="t-2xs t-subtle">
                        {asText(values[latDef?.id ?? '']) && asText(values[lngDef?.id ?? ''])
                          ? t('map.pinnedAt').replace('{lat}', Number(asText(values[latDef?.id ?? ''])).toFixed(6)).replace('{lng}', Number(asText(values[lngDef?.id ?? ''])).toFixed(6))
                          : t('map.pickerHint')}
                      </span>
                    </span>
                    <Icon name={pickerOpen ? 'chevronUp' : 'chevronDown'} size={14} style={{ color: 'var(--fg-subtle)' }} />
                  </button>
                  {pickerOpen && (
                    <ImageryPicker
                      lat={asText(values[latDef?.id ?? '']) ? Number(asText(values[latDef?.id ?? ''])) : null}
                      lng={asText(values[lngDef?.id ?? '']) ? Number(asText(values[lngDef?.id ?? ''])) : null}
                      onChange={(la, ln) => setValues((v) => ({
                        ...v,
                        ...(latDef ? { [latDef.id]: String(la) } : {}),
                        ...(lngDef ? { [lngDef.id]: String(ln) } : {}),
                      }))}
                    />
                  )}
                </>
              )}
            </div>
          )
          }
          if (!formLayout.groupBySections) return ordered.map((def) => renderItem(def))
          /* Section-grouped rendering: section order from Settings; hidden
             sections collapse entirely; field order is preserved as computed
             above (builder / required / alphabetical). */
          const items: React.ReactNode[] = []
          const placed = new Set<string>()
          for (const section of formSections) {
            /* Hidden sections still render while editing — every field shows. */
            if (section.hidden && !editing) continue
            const fields = ordered.filter((d) => sectionOf(d, formSections) === section.id)
            for (const d of fields) placed.add(d.id)
            if (!fields.length) continue
            const icon = section.icon as Parameters<typeof Icon>[0]['name']
            items.push(
              <div key={`section-${section.id}`} className="form-section-head">
                <span className="form-section-head__icon"><Icon name={icon} size={14} /></span>
                <span className="form-section-head__text">
                  <span className="form-section-head__title">{t(`section.${section.id}`, section.title)}</span>
                  {section.hint && <span className="form-section-head__hint">{t(`formSectionHint.${section.id}`, section.hint)}</span>}
                </span>
              </div>,
            )
            for (const def of fields) items.push(renderItem(def))
          }
          /* Safety net: a field whose section was removed must never vanish. */
          const orphans = editing ? ordered.filter((d) => !placed.has(d.id)) : []
          if (orphans.length) {
            items.push(
              <div key="section-orphans" className="form-section-head">
                <span className="form-section-head__icon"><Icon name="grid" size={14} /></span>
                <span className="form-section-head__text">
                  <span className="form-section-head__title">{t('section.other', 'Other fields')}</span>
                </span>
              </div>,
            )
            for (const def of orphans) items.push(renderItem(def))
          }
          return items
        })()}
        </div>

        {/* Images & attachments — always present: logo + multi-image gallery */}
        <section className="media-section" aria-label={t('section.media', 'Images & attachments')}>
          <div className="media-section__head">
            <span className="media-section__icon"><Icon name="image" size={16} /></span>
            <div className="grow">
              <div className="media-section__title">{t('section.media', 'Images & attachments')}</div>
              <div className="t-xs t-subtle">{t('media.hint', 'Upload a company logo and as many images as you need. Replace or delete any of them at any time.')}</div>
            </div>
            <span className="badge badge--neutral t-num">{photos.length}</span>
          </div>

          {logoDef && (
            <Field label={t('field.logo', 'Company logo')} htmlFor={logoDef.id}>
              <FieldControl
                def={logoDef}
                idPrefix=""
                value={values[logoDef.id]}
                onChange={setValue(logoDef.id)}
                t={(key, fallback) => t(key, fallback)}
              />
            </Field>
          )}

          <div className="stack-2">
            <span className="field__label">{t('media.gallery', 'Company images')}</span>
            <PhotoManager
              photos={photos}
              onChange={(next) => { setPhotos(next); setDirty(true) }}
              name={asText(values['cf-name']) || t('form.company')}
              onPromote={logoDef ? (photo) => setValues((v) => ({ ...v, [logoDef.id]: { ...photo, caption: photo.caption || t('field.logo') } })) : undefined}
              primaryId={primaryPhotoId}
              onSetPrimary={(id) => { setPrimaryPhotoId(id); setDirty(true) }}
              logoId={(() => {
                const current = logoDef ? values[logoDef.id] : null
                return current && typeof current === 'object' && !Array.isArray(current) ? (current as AttachedFile).src : undefined
              })()}
            />
          </div>

          <div className="stack-2">
            <div className="row-between">
              <span className="field__label">{t('details.documents', 'Document attachments')}</span>
              <Button type="button" size="sm" variant="secondary" icon="upload" onClick={() => documentInput.current?.click()}>
                {t('detail.upload', 'Add files')}
              </Button>
              <input ref={documentInput} type="file" hidden multiple onChange={(event) => void addDocuments(event.target.files)} aria-label={t('detail.uploadDocument', 'Add document attachments')} />
            </div>
            {documents.map((document) => (
              <div className="doc-row" key={document.id}>
                <span className="doc-row__icon"><Icon name="file" size={15} /></span>
                <div className="grow">
                  <div className="t-sm t-truncate fw-550">{document.name}</div>
                  {document.path && <div className="t-2xs t-subtle t-truncate" title={document.path}>{document.path}</div>}
                  <div className="t-xs t-subtle">{document.size ?? '—'}</div>
                </div>
                <IconButton name="download" label={t('detail.downloadNamed', { name: document.name })} onClick={() => { if (!downloadAttachment(document)) toast(t('detail.fileMissing', '{name} has no stored file to download').replace('{name}', document.name), 'warning') }} />
                <IconButton name="trash" label={t('detail.deleteNamed', { name: document.name })} onClick={() => { setDocuments((current) => current.filter((item) => item.id !== document.id)); setDirty(true) }} />
              </div>
            ))}
          </div>
        </section>

      </form>

        {/* Overlay dialogs and the field editor render OUTSIDE the <form>:
            inside it, their Save buttons (native type=submit) and Enter keys
            belong to the company form — pressing them fired the company
            validation ("Please correct N fields") while the user was merely
            editing or adding a field. */}
        {managingCategories && <ManageCategoriesDialog onClose={() => setManagingCategories(false)} />}

        {managingField && (
          <ManageOptionsDialog
            def={managingField}
            onClose={() => setManagingField(null)}
            onSave={(options, renames, localizedLabels) => saveOptions(managingField, options, renames, localizedLabels)}
          />
        )}

        {/* "Fields in this form" — the live visual editor for every field */}
        <FieldManager />

        <p className="t-2xs t-subtle">{t('form.versionNote').replace('{v}', String(form.version))}</p>
    </Modal>
    <ConfirmDialog
      open={confirmDiscard}
      title={t('form.discardTitle', 'Discard changes?')}
      body={t('form.discardBody', 'Your edits to this company will be lost. This cannot be undone.')}
      confirmLabel={t('fields.discard', 'Discard')}
      tone="danger"
      onConfirm={() => { setConfirmDiscard(false); clearDraft('company', draftId); onClose() }}
      onCancel={() => setConfirmDiscard(false)}
    />
    </>
  )
}
