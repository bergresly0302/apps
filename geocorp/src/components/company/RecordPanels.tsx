/**
 * Company page building blocks (Round 4 · Phase 3) — every control here
 * saves for real: tags, contacts, location, and restoring one record from
 * a backup. Edits go through updateCompany, so they autosave, sync to every
 * device and show up in the record history.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { Badge, Button, Field, IconButton, Modal, useToast } from '../ui/primitives'
import { Icon } from '../ui/Icon'
import { ImageryPicker } from '../map/ImageryPicker'
import { useStore } from '../../lib/store'
import { useT } from '../../lib/i18n'
import { dateTime, relative } from '../../lib/format'
import { companyHistory } from '../../lib/recordActions'
import { listBackups, recordFromBackup, type BackupEntry } from '../../lib/backup'
import { recordAudit } from '../../lib/audit'
import { localizeMessage } from '../../lib/messages'
import { currentLang } from '../../lib/i18n'
import type { Company, Contact } from '../../lib/types'

/* --------------------------------- Tags ---------------------------------- */
export function TagEditor({ tags, editable, onChange }: { tags: string[]; editable: boolean; onChange: (next: string[]) => void }) {
  const t = useT()
  const [adding, setAdding] = useState(false)
  const [text, setText] = useState('')
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => { if (adding) input.current?.focus() }, [adding])

  const commit = () => {
    const parts = text.split(',').map((x) => x.trim()).filter(Boolean)
    const known = new Set(tags.map((x) => x.toLowerCase()))
    const fresh = parts.filter((p) => { const k = p.toLowerCase(); if (known.has(k)) return false; known.add(k); return true })
    if (fresh.length) onChange([...tags, ...fresh.map((p) => p.slice(0, 40))])
    setText('')
  }

  return (
    <div className="row" style={{ gap: 6, marginTop: 'var(--sp-4)', flexWrap: 'wrap', alignItems: 'center' }}>
      {tags.map((tag) => (
        <Badge key={tag} tone="neutral">
          {tag}
          {editable && (
            <button
              type="button"
              className="tag-remove"
              aria-label={t('detail.removeTag', 'Remove tag {tag}').replace('{tag}', tag)}
              onClick={() => onChange(tags.filter((x) => x !== tag))}
            >
              <Icon name="x" size={10} />
            </button>
          )}
        </Badge>
      ))}
      {editable && (adding ? (
        <input
          ref={input}
          className="input input--sm"
          style={{ width: 160 }}
          value={text}
          placeholder={t('detail.tagPlaceholder', 'New tag, Enter to add')}
          aria-label={t('detail.addTag')}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') { e.preventDefault(); commit() }
            if (e.key === 'Escape') { setText(''); setAdding(false) }
          }}
          onBlur={() => { commit(); setAdding(false) }}
        />
      ) : (
        <button className="tag-add" onClick={() => setAdding(true)}>
          <Icon name="plus" size={11} /> {t('detail.addTag')}
        </button>
      ))}
    </div>
  )
}

/* ------------------------------- Contacts -------------------------------- */
const EMPTY_CONTACT: Contact = { name: '', role: '', email: '', phone: '' }

export function ContactDialog({ open, contact, onSave, onDelete, onClose }: {
  open: boolean
  contact: Contact | null
  onSave: (c: Contact) => void
  onDelete?: () => void
  onClose: () => void
}) {
  const t = useT()
  const [draft, setDraft] = useState<Contact>(EMPTY_CONTACT)
  const [errors, setErrors] = useState<Record<string, string>>({})
  useEffect(() => { if (open) { setDraft(contact ?? EMPTY_CONTACT); setErrors({}) } }, [open, contact])

  const save = () => {
    const next: Contact = { name: draft.name.trim(), role: draft.role.trim(), email: draft.email.trim(), phone: draft.phone.trim() }
    const errs: Record<string, string> = {}
    if (!next.name) errs.name = t('valid.required', { name: t('detail.contactName', 'Name') }, '{name} is required')
    if (next.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(next.email)) errs.email = t('valid.email', 'Enter a valid e-mail address')
    if (next.phone && next.phone.replace(/\D/g, '').length < 3) errs.phone = t('valid.phone', 'Enter a valid phone number')
    setErrors(errs)
    if (Object.keys(errs).length) return
    onSave(next)
  }
  const set = (k: keyof Contact) => (e: React.ChangeEvent<HTMLInputElement>) => setDraft((d) => ({ ...d, [k]: e.target.value }))

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={contact ? t('detail.editContact', 'Edit contact') : t('detail.addContact')}
      footer={
        <>
          {contact && onDelete && <Button variant="ghost" icon="trash" onClick={onDelete} style={{ marginInlineEnd: 'auto' }}>{t('action.delete', 'Delete')}</Button>}
          <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
          <Button variant="primary" onClick={save}>{t('action.save', 'Save')}</Button>
        </>
      }
    >
      <form className="stack-4" onSubmit={(e) => { e.preventDefault(); save() }}>
        <Field label={t('detail.contactName', 'Name')} required error={errors.name} htmlFor="ct-name">
          <input id="ct-name" className="input" value={draft.name} onChange={set('name')} autoComplete="off" />
        </Field>
        <Field label={t('detail.contactRole', 'Role')} htmlFor="ct-role">
          <input id="ct-role" className="input" value={draft.role} onChange={set('role')} autoComplete="off" />
        </Field>
        <Field label={t('detail.email')} error={errors.email} htmlFor="ct-email">
          <input id="ct-email" className="input" type="email" dir="ltr" value={draft.email} onChange={set('email')} autoComplete="off" />
        </Field>
        <Field label={t('detail.phone')} error={errors.phone} htmlFor="ct-phone">
          <input id="ct-phone" className="input" type="tel" dir="ltr" value={draft.phone} onChange={set('phone')} autoComplete="off" />
        </Field>
        <button type="submit" hidden />
      </form>
    </Modal>
  )
}

/* ------------------------------- Location -------------------------------- */
export function LocationEditor({ company, onSave, onCancel }: { company: Company; onSave: (lat: number, lng: number) => void; onCancel: () => void }) {
  const t = useT()
  const [point, setPoint] = useState<{ lat: number; lng: number } | null>(
    company.lat !== null && company.lng !== null ? { lat: company.lat, lng: company.lng } : null,
  )
  const changed = point && (point.lat !== company.lat || point.lng !== company.lng)
  return (
    <div className="stack-3 p-5">
      <p className="t-sm t-muted">{t('detail.pickHint', 'Click the map to place the company. Drag or click again to adjust.')}</p>
      <ImageryPicker lat={point?.lat ?? null} lng={point?.lng ?? null} onChange={(lat, lng) => setPoint({ lat, lng })} height={360} />
      <div className="row" style={{ gap: 'var(--sp-2)', justifyContent: 'flex-end' }}>
        <Button variant="ghost" onClick={onCancel}>{t('common.cancel')}</Button>
        <Button variant="primary" icon="check" disabled={!changed} onClick={() => point && onSave(point.lat, point.lng)}>{t('detail.saveLocation', 'Save location')}</Button>
      </div>
    </div>
  )
}

/* -------------------------------- History -------------------------------- */
const FIELD_FALLBACK: Record<string, string> = { contacts: 'Contacts', photos: 'Photos', documents: 'Documents', tags: 'Tags', lat: 'Latitude', lng: 'Longitude', customFields: 'Custom fields', archived: 'Archived', primaryPhotoId: 'Main photo' }

export function RecordHistory({ company, editable }: { company: Company; editable: boolean }) {
  const t = useT()
  const { audit, fieldDefs } = useStore()
  const [restoreOpen, setRestoreOpen] = useState(false)
  const lang = currentLang()
  const entries = useMemo(() => companyHistory(audit, company), [audit, company])
  const fieldName = (key: string) => {
    const def = fieldDefs.find((d) => d.key === key || d.target === key)
    return def ? t(`field.${def.key}`, def.label) : t(`field.${key}`, FIELD_FALLBACK[key] ?? key)
  }
  const hasCreated = entries.some((e) => e.action === 'Created record')

  return (
    <>
      <div className="row p-5" style={{ justifyContent: 'space-between', gap: 'var(--sp-3)', flexWrap: 'wrap', borderBottom: '1px solid var(--line)' }}>
        <span className="t-xs t-subtle">{t('detail.historyHint', 'Every change made on any device, newest first.')}</span>
        {editable && <Button size="sm" variant="secondary" icon="backup" onClick={() => setRestoreOpen(true)}>{t('detail.restoreVersion', 'Restore an earlier version')}</Button>}
      </div>
      <div className="timeline">
        {entries.map((h) => (
          <div key={h.id} className="timeline__item">
            <span className="timeline__dot" data-tone={h.tone} />
            <div className="flex-1">
              <div className="t-sm">
                <strong className="fw-550">{h.actor}</strong> <span className="t-muted">{localizeMessage(h.action, lang)}</span>
                {h.fields?.length ? <span className="t-muted"> · {h.fields.slice(0, 6).map(fieldName).join(', ')}{h.fields.length > 6 ? ` +${h.fields.length - 6}` : ''}</span> : null}
              </div>
              <div className="t-xs t-subtle" style={{ marginTop: 1 }}>{dateTime(h.at)}</div>
            </div>
          </div>
        ))}
        {!hasCreated && (
          <div className="timeline__item">
            <span className="timeline__dot" data-tone="success" />
            <div className="flex-1">
              <div className="t-sm">
                {company.createdBy ? <><strong className="fw-550">{company.createdBy}</strong> </> : null}
                <span className="t-muted">{t('detail.histCreated')}</span>
              </div>
              <div className="t-xs t-subtle" style={{ marginTop: 1 }}>{dateTime(company.createdAt)}</div>
            </div>
          </div>
        )}
      </div>
      <RestoreVersionDialog open={restoreOpen} company={company} onClose={() => setRestoreOpen(false)} fieldName={fieldName} />
    </>
  )
}

const RESTORABLE_SKIP = new Set(['id', 'syncState', 'updatedAt', 'recordVersion', 'createdAt', 'createdBy'])

function RestoreVersionDialog({ open, company, onClose, fieldName }: { open: boolean; company: Company; onClose: () => void; fieldName: (k: string) => string }) {
  const t = useT()
  const toast = useToast()
  const { updateCompany, actor } = useStore()
  const [backups, setBackups] = useState<BackupEntry[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [picked, setPicked] = useState<string>('')
  const [version, setVersion] = useState<Record<string, unknown> | null | undefined>(undefined)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!open) return
    setBackups(null); setError(null); setPicked(''); setVersion(undefined)
    listBackups().then(setBackups).catch((e: Error) => setError(e.message))
  }, [open])

  useEffect(() => {
    if (!picked || !backups) return
    const entry = backups.find((b) => b.id === picked)
    if (!entry) return
    setVersion(undefined); setBusy(true)
    recordFromBackup(entry, company.id).then(setVersion).catch((e: Error) => { setError(e.message); setVersion(null) }).finally(() => setBusy(false))
  }, [picked, backups, company.id])

  const diff = useMemo(() => {
    if (!version) return []
    const keys = new Set([...Object.keys(version), ...Object.keys(company)])
    return [...keys].filter((k) => !RESTORABLE_SKIP.has(k) && JSON.stringify(version[k] ?? null) !== JSON.stringify((company as unknown as Record<string, unknown>)[k] ?? null))
  }, [version, company])

  const restore = () => {
    if (!version || !diff.length) return
    const patch: Record<string, unknown> = {}
    for (const k of diff) patch[k] = version[k] ?? null
    updateCompany(company.id, patch as Partial<Company>)
    const entry = backups?.find((b) => b.id === picked)
    recordAudit({ actor: actor.name, action: 'Restored an earlier version', target: company.name, kind: 'record', tone: 'info', recordId: company.id, fields: diff })
    toast(t('detail.versionRestored', 'Restored {name} as saved on {when}').replace('{name}', company.name).replace('{when}', entry ? dateTime(entry.at) : ''))
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={t('detail.restoreVersion', 'Restore an earlier version')}
      description={t('detail.restoreVersionDesc', 'Pick a backup. Only this company is changed — every other record stays as it is.')}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
          <Button variant="primary" icon="backup" disabled={!version || !diff.length || busy} onClick={restore}>{t('detail.restoreThis', 'Restore this version')}</Button>
        </>
      }
    >
      <div className="stack-4">
        {error && <div className="t-sm" style={{ color: 'var(--danger)' }}>{localizeMessage(error, currentLang())}</div>}
        {!backups && !error && <div className="t-sm t-muted">{t('common.loading', 'Loading…')}</div>}
        {backups && backups.length === 0 && <div className="t-sm t-muted">{t('detail.noBackups', 'There are no backups yet. They are taken automatically every day.')}</div>}
        {backups && backups.length > 0 && (
          <Field label={t('detail.pickBackup', 'Backup')} htmlFor="rv-backup">
            <select id="rv-backup" className="select" value={picked} onChange={(e) => setPicked(e.target.value)}>
              <option value="">{t('detail.chooseBackup', 'Choose a backup…')}</option>
              {backups.map((b) => <option key={b.id} value={b.id}>{dateTime(b.at)} · {t(`backup.kind.${b.kind}`, b.kind)} · {relative(b.at)}</option>)}
            </select>
          </Field>
        )}
        {busy && <div className="t-sm t-muted">{t('common.loading', 'Loading…')}</div>}
        {picked && version === null && !busy && <div className="t-sm t-muted">{t('detail.notInBackup', 'This company is not in that backup (it was added later).')}</div>}
        {version && !diff.length && <div className="t-sm t-muted">{t('detail.sameAsBackup', 'The company is the same as in that backup — nothing to restore.')}</div>}
        {version && diff.length > 0 && (
          <div className="stack-2">
            <div className="t-sm fw-550">{t('detail.restoreChanges', '{n} fields will go back to the saved values:').replace('{n}', String(diff.length))}</div>
            <div className="t-sm t-muted">{diff.map(fieldName).join(', ')}</div>
          </div>
        )}
      </div>
    </Modal>
  )
}

/** Small icon-link button for tel:/mailto:/web (disabled when there is no value). */
export function LinkIcon({ href, icon, label, newTab }: { href: string | null; icon: 'phone' | 'mail' | 'external'; label: string; newTab?: boolean }) {
  if (!href) return <IconButton name={icon} label={label} disabled />
  return (
    <a className="icon-btn" href={href} aria-label={label} title={label} {...(newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
      <Icon name={icon} size={16} />
    </a>
  )
}
