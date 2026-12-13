import { permissionLabel } from '../../lib/permissions'
import { downloadAttachment } from '../../lib/recordActions'
import { useMemo, useState } from 'react'
import { Icon } from '../ui/Icon'
import { Badge, Button, IconButton, ConfirmDialog, useToast } from '../ui/primitives'
import { PhotoGallery } from './PhotoGallery'
import { useStore } from '../../lib/store'
import {
  fieldTypeMeta,
  formatFieldValue,
  groupFields,
  hasDisplayValue,
  readField,
  type CustomFieldDef,
} from '../../lib/customFields'
import { FieldControl } from '../FieldControl'
import { money, num, relative } from '../../lib/format'
import type { Company, Category, StatusDef } from '../../lib/types'
import { formatCoord } from '../../lib/normalize'
import { PhotoManager } from '../PhotoManager'
import { currentLang, useT } from '../../lib/i18n'
import { categoryLabel } from '../../lib/categoryLabels'

/**
 * Right-hand company details panel.
 *
 * The custom-field block is generated from the active form definition: it walks
 * the form's sections in order and renders only fields that have a value on this
 * record. Adding a field in the builder therefore appears here with no code
 * change.
 */
export function DetailsPanel({
  company,
  category,
  status,
  onClose,
  onCenter,
  onEdit,
  readOnly,
}: {
  company: Company
  category?: Category
  status?: StatusDef
  onClose: () => void
  onCenter: () => void
  onEdit: () => void
  /** Map viewer opens this panel as a pure display — no edits, uploads or archive. */
  readOnly?: boolean
}) {
  const toast = useToast()
  const t = useT()
  const { archiveCompany, restoreCompany, online, can, updateCompany, fieldDefs, addOption, removeOption, formSections } = useStore()
  const [tab, setTab] = useState<'overview' | 'media' | 'record'>('overview')
  const [confirmArchive, setConfirmArchive] = useState(false)

  /* Only active company fields with actual values belong in a read view. This
     keeps hidden, private, form-only, and empty fields out of both the registry
     details and the map viewer while preserving text values verbatim. */
  const locationKeys = new Set(['address', 'city', 'region', 'governorate', 'country', 'lat', 'lng'])
  const activeLocationFields = fieldDefs.filter((def) =>
    !def.hidden && !def.private && locationKeys.has(def.key) && hasDisplayValue(readField(company, def)),
  )
  const latitudeDef = fieldDefs.find((def) => def.key === 'lat' && !def.hidden && !def.private)
  const longitudeDef = fieldDefs.find((def) => def.key === 'lng' && !def.hidden && !def.private)
  const coordinatesVisible = Boolean(latitudeDef && longitudeDef && hasDisplayValue(readField(company, latitudeDef)) && hasDisplayValue(readField(company, longitudeDef)))
  const descriptionVisible = fieldDefs.some((def) => def.key === 'description' && !def.hidden && !def.private) && hasDisplayValue(company.description)
  const fieldGroups = useMemo(() => groupFields(
    fieldDefs,
    (d) => !d.hidden && (!d.private || d.key === 'password') && d.key !== 'photos' && d.key !== 'description' && !locationKeys.has(d.key) && hasDisplayValue(readField(company, d)),
    formSections,
  ), [fieldDefs, formSections, company])

  /* Editing is only offered where the record can be changed — and never in
     the map viewer, which is a pure display surface. */
  const editable = !readOnly && can('companies.edit')

  const saveField = (def: CustomFieldDef, value: unknown) => {
    if (def.target === 'custom') {
      updateCompany(company.id, { customFields: { ...company.customFields, [def.key]: value as never } })
      return
    }
    updateCompany(company.id, { [def.key]: value } as Partial<Company>)
  }

  const renderValue = (def: CustomFieldDef, value: unknown) =>
    formatFieldValue(def, value as never, (k, f) => t(k, f), currentLang() === 'ar' ? 'ar-EG' : 'en-GB')

  return (
    <aside className="details-panel" aria-label={company.name}>
      <header className="details-panel__head">
        <span className="map-popup__mark" style={{ background: category?.color ?? '#475569' }}>
          {company.name.charAt(0).toUpperCase()}
        </span>
        <div className="grow">
          <span className="badge badge--accent" style={{ fontSize: 10 }}>{categoryLabel(t, category)}</span>
          <h2 className="details-panel__title">{company.name}</h2>
        </div>
        <IconButton name="x" label={t('details.close')} onClick={onClose} />
      </header>

      <div className="details-panel__actions">
        {!readOnly && (
          <Button
            size="sm"
            variant="primary"
            icon={can('companies.edit') ? 'edit' : 'shield'}
            onClick={() => (can('companies.edit') ? onEdit() : toast(t('perm.denied', { code: permissionLabel(t, 'companies.edit') }), 'warning'))}
            title={can('companies.edit') ? undefined : t('perm.denied', { code: permissionLabel(t, 'companies.edit') })}
          >
            {t('details.edit')}
          </Button>
        )}
        <Button size="sm" variant="secondary" icon="center" onClick={onCenter}>{t('details.center')}</Button>
        {!readOnly && (
          <Button
            size="sm"
            variant="ghost"
            icon="archive"
            onClick={() => (can('companies.archive') ? setConfirmArchive(true) : toast(t('perm.denied', { code: permissionLabel(t, 'companies.archive') }), 'warning'))}
            title={can('companies.archive') ? undefined : t('perm.denied', { code: permissionLabel(t, 'companies.archive') })}
          >
            {t('details.archive')}
          </Button>
        )}
      </div>

      <div className="details-panel__tabs" role="tablist" aria-label={t('details.overview')}>
        {([
          ['overview', t('details.overview')],
          ['media', `${t('details.media')} ${company.photos.length ? `(${company.photos.length})` : ''}`],
          ['record', t('details.record')],
        ] as const).map(([id, label]) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            className="details-panel__tab"
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="details-panel__body">
        {tab === 'overview' && (
          <>
            <section className="dp-section">
              <h3 className="dp-section__title">{t('details.companyOverview')}</h3>
              {descriptionVisible && <p className="dp-text">{company.description}</p>}
              <div className="dp-tags">
                {fieldDefs.some((def) => def.key === 'tags' && !def.hidden && !def.private) && company.tags.map((tag) => <Badge key={tag} tone="neutral">{tag}</Badge>)}
                {status && <Badge tone={(status.tone as 'success')} dot>{status.name}</Badge>}
              </div>
            </section>

            {Boolean(activeLocationFields.some((def) => def.key !== 'lat' && def.key !== 'lng') || coordinatesVisible) && (
              <section className="dp-section">
                <h3 className="dp-section__title">{t('details.locationWgs')}</h3>
                {activeLocationFields.filter((def) => def.key !== 'lat' && def.key !== 'lng').map((def) => (
                  <div className="dp-field" key={def.id}>
                    <span className="dp-field__label">{t(`field.${def.key}`, def.label)}</span>
                    <span className="dp-field__value">{renderValue(def, readField(company, def))}</span>
                  </div>
                ))}
                {coordinatesVisible && (
                  <div className="dp-copy-row">
                    <code className="dp-coords">{formatCoord(company.lat)}, {formatCoord(company.lng)}</code>
                    <Button
                      size="sm"
                      variant="ghost"
                      icon="copy"
                      onClick={() => {
                        void navigator.clipboard?.writeText(`${company.lat}, ${company.lng}`)
                        toast('Coordinates copied to clipboard')
                      }}
                    >
                      Copy
                    </Button>
                  </div>
                )}
              </section>
            )}

            {fieldGroups.map((group) => (
              <section key={group.id} className="dp-section">
                <div className="dp-section__bar">
                  <h3 className="dp-section__title">{t(`section.${group.id}`, group.title)}</h3>
                  <span className="t-2xs t-subtle">{t('details.fieldsCount', { n: group.fields.length })}</span>
                </div>
                <div className="dp-field-group">
                  {group.fields.map((def) => {
                    const value = readField(company, def)
                    const choice = fieldTypeMeta(def.type).choice
                    /* Choice fields are editable in place: that is how the user
                       adds an option while looking at a real record. */
                    if (choice && editable && !def.readOnly && def.type !== 'multiselect') {
                      return (
                        <div key={def.id} className="dp-field dp-field--edit">
                          <span className="dp-field__label">
                            {t(`field.${def.key}`, def.label)}
                            <span className="dp-field__type">{t(`fieldType.${def.type}`, fieldTypeMeta(def.type).label)}</span>
                          </span>
                          <FieldControl
                            def={def}
                            value={value}
                            compact
                            idPrefix="dp"
                            onChange={(next) => saveField(def, next)}
                            onAddOption={(option) => {
                              addOption(def.id, option)
                              saveField(def, option)
                              toast(t('field.optionAdded', { option, field: def.label }))
                            }}
                            onRemoveOption={(option) => removeOption(def.id, option)}
                            t={(key, fallback) => t(key, fallback)}
                          />
                        </div>
                      )
                    }
                    if (def.type === 'logo') {
                      const logo = value as { src?: string } | null
                      return (
                        <div key={def.id} className="dp-field">
                          <span className="dp-field__label">{t(`field.${def.key}`, def.label)}</span>
                          <span className="dp-field__value">
                            {logo?.src ? (
                              <img src={logo.src} alt={t('detail.logoOf', { name: company.name })} className="dp-logo" />
                            ) : '—'}
                          </span>
                        </div>
                      )
                    }
                    return (
                      <div key={def.id} className="dp-field">
                        <span className="dp-field__label">
                          {t(`field.${def.key}`, def.label)}
                          <span className="dp-field__type">{t(`fieldType.${def.type}`, fieldTypeMeta(def.type).label)}</span>
                        </span>
                        <span className="dp-field__value">{renderValue(def, value)}</span>
                      </div>
                    )
                  })}
                </div>
              </section>
            ))}

          </>
        )}

        {tab === 'media' && (
          <>
            <section className="dp-section">
              <div className="dp-section__bar">
                <h3 className="dp-section__title">{t('common.photographs')}</h3>
                <span className="t-2xs t-subtle t-num">{company.photos.length} {t('common.images')}</span>
              </div>
              <PhotoGallery photos={company.photos} name={company.name} compact />
              {readOnly ? null : can('companies.edit') ? (
                /* Multi-image editing shares the same component as the create form. */
                <PhotoManager
                  photos={company.photos}
                  onChange={(next) => updateCompany(company.id, { photos: next })}
                  name={company.name}
                />
              ) : (
                <p className="t-2xs t-subtle" style={{ marginTop: 'var(--sp-2)' }}>
                  {t('details.permissionNote', { code: 'companies.edit' })}
                </p>
              )}
            </section>

            <section className="dp-section">
              <h3 className="dp-section__title">{t('details.documents')}</h3>
              <div className="stack-2">
                {company.documents.map((d) => (
                  <div key={d.id} className="dp-doc">
                    <span className="doc-row__icon"><Icon name="file" size={14} /></span>
                    <div className="grow">
                      <div className="t-sm t-truncate fw-550">{d.name}</div>
                      {d.path && <div className="t-2xs t-subtle t-truncate" title={d.path}>{d.path}</div>}
                      <div className="t-2xs t-subtle">{d.size ?? 'Document'}</div>
                    </div>
                    <IconButton
                      name="download"
                      label={t('details.download', { name: d.name })}
                      size={14}
                      onClick={() => { if (!downloadAttachment(d)) toast(t('detail.fileMissing', '{name} has no stored file to download').replace('{name}', d.name), 'warning') }}
                    />
                  </div>
                ))}
                {company.documents.length === 0 && <p className="t-xs t-subtle">{t('details.noDocuments')}</p>}
              </div>
            </section>
          </>
        )}

        {tab === 'record' && (
          <section className="dp-section">
            <h3 className="dp-section__title">{t('details.metadata')}</h3>
            <div className="dp-meta">
              {[
                [t('details.recordId'), company.id],
                [t('field.formVersion'), `v${company.formVersion}`],
                [t('field.recordVersion'), `v${company.recordVersion}`],
                [t('field.syncState'), company.syncState === 'synced' ? t('header.syncedAgo', { when: '' }).trim() || t('header.online') : company.syncState === 'conflict' ? t('dash.conflicts') : t('dash.pendingSync')],
                [t('details.lastModified'), relative(company.updatedAt)],
                [t('field.healthScore'), `${company.healthScore}/100`],
                [t('field.employees'), company.employees === null ? '—' : num(company.employees)],
                [t('field.revenue'), company.revenue === null ? '—' : money(company.revenue)],
              ].map(([k, v]) => (
                <div key={k} className="dp-meta__row">
                  <span className="t-xs t-subtle">{k}</span>
                  <span className="t-xs t-num fw-550">{v}</span>
                </div>
              ))}
            </div>
            {!online && (
              <p className="dp-offline">
                <Icon name="cloudOff" size={12} /> {t('details.offlineQueue')}
              </p>
            )}
          </section>
        )}
      </div>

      <ConfirmDialog
        open={confirmArchive}
        title={t('details.archiveTitle', { name: company.name })}
        body={t('details.archiveBody')}
        confirmLabel={t('details.archiveConfirm')}
        onConfirm={() => {
          if (!can('companies.archive')) { setConfirmArchive(false); toast(t('perm.denied', { code: permissionLabel(t, 'companies.archive') }), 'warning'); return }
          archiveCompany(company.id)
          setConfirmArchive(false)
          const cid = company.id
          toast(t('details.archived', { name: company.name }), 'success', { action: { label: t('action.undo', 'Undo'), onClick: () => restoreCompany(cid) } })
          onClose()
        }}
        onCancel={() => setConfirmArchive(false)}
      />
    </aside>
  )
}
