import { useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  Badge, Button, Card, ConfirmDialog, EmptyState, IconButton, Menu,
  Tabs, useToast,
} from '../components/ui/primitives'
import { HealthRing } from '../components/ui/charts'
import { Icon } from '../components/ui/Icon'
import { WorldMap } from '../components/map/WorldMap'
import { TileMap } from '../components/map/TileMap'
import { BasemapToggle } from '../components/map/BasemapToggle'
import { useRasterLayers } from '../components/map/useRasterLayers'
import { PhotoGallery } from '../components/map/PhotoGallery'
import { useStore } from '../lib/store'
import { coord, dateTime, money, num, relative } from '../lib/format'
import { statuses } from '../lib/seed'
import { useGuardedAction } from '../components/ui/PermissionGate'
import { useT } from '../lib/i18n'
import { categoryLabel } from '../lib/categoryLabels'
import { LazyCompanyForm as CompanyForm } from '../components/LazyCompanyForm'
import { ContactDialog, LinkIcon, LocationEditor, RecordHistory, TagEditor } from '../components/company/RecordPanels'
import { documentFromFile, downloadAttachment, mailHref, printHtml, recordPrintHtml, telHref, websiteHref } from '../lib/recordActions'
import { fileToAttachment } from '../lib/photoStore'
import { formatFieldValue, readField, liveStatusDefinitions, fieldOptionLabel } from '../lib/customFields'
import { currentLang } from '../lib/i18n'
import type { AttachedFile, Contact } from '../lib/types'

type Tab = 'overview' | 'map' | 'contacts' | 'documents' | 'history'

export function CompanyDetail() {
  const { activeLayer } = useRasterLayers()
  const t = useT()
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const guard = useGuardedAction()
  const { companies, categories, updateCompany, archiveCompany, restoreCompany, duplicateCompany, addPhoto, fieldDefs, organization, can } = useStore()
  const liveStatuses = useMemo(() => liveStatusDefinitions(fieldDefs, statuses, t), [fieldDefs, t])
  const company = companies.find((c) => c.id === id)
  const [tab, setTab] = useState<Tab>('overview')
  const [confirmArchive, setConfirmArchive] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [picking, setPicking] = useState(false)
  const [contactEdit, setContactEdit] = useState<{ index: number | null } | null>(null)
  const [docDelete, setDocDelete] = useState<AttachedFile | null>(null)
  const [uploading, setUploading] = useState<'photo' | 'document' | null>(null)
  const photoInput = useRef<HTMLInputElement>(null)
  const docInput = useRef<HTMLInputElement>(null)
  const editable = can('companies.edit')

  const companiesRef = useRef(companies)
  companiesRef.current = companies
  const peers = useMemo(
    () => companies.filter((c) => c.categoryId === company?.categoryId && c.id !== company?.id).slice(0, 4),
    [companies, company],
  )

  if (!company) {
    return (
      <main className="page">
        <EmptyState
          icon="search"
          title={t('detail.notFound')}
          text={t('detail.notFoundText')}
          action={<Button variant="primary" onClick={() => navigate('/companies')}>{t('detail.backToCompanies')}</Button>}
        />
      </main>
    )
  }

  const cat = categories.find((c) => c.id === company.categoryId)
  const st = liveStatuses.find((s) => s.id === company.statusId)

  const openEdit = () => setEditOpen(true)
  const requireEdit = (fn: () => void) => guard('companies.edit', fn)

  /* Export → the print dialog (“Save as PDF”), with every visible field. */
  const exportRecord = () => {
    const lang = currentLang()
    const locale = lang === 'ar' ? 'ar-EG' : 'en-GB'
    const rows: [string, string][] = fieldDefs
      .filter((d) => !d.hidden && !d.private && d.type !== 'password' && d.key !== 'photos' && d.key !== 'logo' && d.key !== 'name')
      .map((d) => {
        const v = readField(company, d)
        const text = formatFieldValue(d, v as never, (k, f) => t(k, f), locale)
        return [t(`field.${d.key}`, d.label), text === '—' ? '' : text] as [string, string]
      })
      .filter(([, text]) => Boolean(text.trim()))
    const html = recordPrintHtml({
      title: company.name,
      subtitle: [cat ? categoryLabel(t, cat) : '', st?.name ?? '', [company.city, company.country].filter(Boolean).join(', ')].filter(Boolean).join(' · '),
      lang, dir: lang === 'ar' ? 'rtl' : 'ltr',
      image: company.logo?.src || company.photos[0]?.src || null,
      sections: [
        { title: t('detail.profile'), rows },
        { title: t('detail.contactPersons'), rows: company.contacts.filter((c) => [c.name, c.role, c.email, c.phone].some((value) => value.trim())).map((c) => [c.name, [c.role, c.email, c.phone].filter(Boolean).join(' · ')] as [string, string]) },
        { title: t('details.documents'), rows: company.documents.map((d) => [d.name, d.size ?? ''] as [string, string]) },
      ],
      footer: `${organization.name ? organization.name + ' · ' : ''}${t('detail.recordId')}: ${company.id} · ${dateTime(new Date().toISOString())}`,
    })
    printHtml(html)
  }

  const copyShareLink = async () => {
    const url = `${window.location.origin}${window.location.pathname}${window.location.hash || ''}`
    try {
      await navigator.clipboard.writeText(url)
      toast(t('detail.shareCopied', 'Share link copied to clipboard'))
    } catch {
      window.prompt(t('detail.copyShareLink'), url)
    }
  }

  const archiveWithUndo = () => {
    archiveCompany(company.id)
    const cid = company.id
    toast(t('detail.archivedToast', { name: company.name }), 'success', { action: { label: t('action.undo', 'Undo'), onClick: () => restoreCompany(cid) } })
  }

  const saveContact = (c: Contact) => {
    const list = [...company.contacts]
    if (contactEdit?.index != null) list[contactEdit.index] = c
    else list.push(c)
    updateCompany(company.id, { contacts: list })
    setContactEdit(null)
    toast(t('detail.contactSaved', 'Contact saved'))
  }
  const deleteContact = () => {
    if (contactEdit?.index == null) return
    const before = company.contacts
    const removed = before[contactEdit.index]
    updateCompany(company.id, { contacts: before.filter((_, i) => i !== contactEdit.index) })
    setContactEdit(null)
    const cid = company.id
    toast(t('detail.contactDeleted', '{name} removed').replace('{name}', removed?.name ?? ''), 'success', { action: { label: t('action.undo', 'Undo'), onClick: () => updateCompany(cid, { contacts: before }) } })
  }

  const onPhotos = async (files: FileList | null) => {
    if (!files?.length) return
    setUploading('photo')
    let added = 0
    for (const [i, file] of Array.from(files).entries()) {
      const r = await fileToAttachment(file, i)
      if ('photo' in r) { addPhoto(company.id, r.photo); added += 1 } else toast(`${file.name}: ${r.error}`, 'error')
    }
    setUploading(null)
    if (added) toast(t('detail.photosAdded', '{n} photo(s) added').replace('{n}', String(added)))
  }
  const onDocuments = async (files: FileList | null) => {
    if (!files?.length) return
    setUploading('document')
    const added: AttachedFile[] = []
    let offline = false
    for (const file of Array.from(files)) {
      const r = await documentFromFile(file)
      if ('file' in r) { added.push(r.file); offline = offline || Boolean(r.offline) } else toast(r.error, 'error')
    }
    setUploading(null)
    if (!added.length) return
    const latest = companiesRef.current.find((c) => c.id === company.id) ?? company
    updateCompany(company.id, { documents: [...latest.documents, ...added] })
    toast(offline
      ? t('detail.docsAddedOffline', '{n} document(s) added — they go to the server when it is reachable').replace('{n}', String(added.length))
      : t('detail.docsAdded', '{n} document(s) added').replace('{n}', String(added.length)))
  }
  const removeDocument = (f: AttachedFile) => {
    const before = company.documents
    updateCompany(company.id, { documents: before.filter((d) => d.id !== f.id) })
    setDocDelete(null)
    const cid = company.id
    toast(t('detail.removedNamed', { name: f.name }), 'success', { action: { label: t('action.undo', 'Undo'), onClick: () => updateCompany(cid, { documents: before }) } })
  }

  const tel = telHref(company.phone)
  const mail = mailHref(company.email)
  const web = websiteHref(company.website)

  const detailRow = (label: string, value: React.ReactNode) => {
    if (value === null || value === undefined || value === '' || value === '—') return null
    return (
      <div className="detail-row">
        <span className="t-xs t-subtle">{label}</span>
        <span className="t-sm">{value}</span>
      </div>
    )
  }

  return (
    <main className="page">
      <nav className="crumbs" aria-label={t('detail.breadcrumb')}>
        <button onClick={() => navigate('/companies')} className="crumbs__link">{t('nav.companies')}</button>
        <Icon name="chevronRight" size={12} />
        <span className="crumbs__current">{company.name}</span>
      </nav>

      <div className="detail-head">
        <div className="row" style={{ gap: 'var(--sp-4)', alignItems: 'flex-start' }}>
          <span
            className="detail-head__mark"
            style={{ background: `color-mix(in oklab, ${cat?.color} 16%, transparent)`, color: cat?.color }}
          >
            <Icon name={cat?.icon as 'building'} size={22} />
          </span>
          <div>
            <div className="row gap-3 flex-wrap">
              <h1 className="t-h1" style={{ margin: 0 }}>{company.name}</h1>
              <Badge tone={(st?.tone ?? 'neutral') as 'success'} dot>{st?.name ?? ''}</Badge>
              {company.syncState !== 'synced' && (
                <Badge tone={company.syncState === 'conflict' ? 'danger' : 'warning'}>
                  {t(company.syncState === 'conflict' ? 'detail.conflict' : 'detail.pendingSync', company.syncState === 'conflict' ? 'Conflict' : 'Pending sync')}
                </Badge>
              )}
            </div>
            <div className="row t-sm t-muted" style={{ gap: 'var(--sp-4)', marginTop: 6, flexWrap: 'wrap' }}>
              <span className="row gap-3"><Icon name="pin" size={13} />{company.city}, {company.country}</span>
              <span className="row gap-3"><Icon name="tags" size={13} />{cat ? categoryLabel(t, cat) : ''}</span>
              <span className="row gap-3"><Icon name="clock" size={13} />{t('detail.lastUpdated', 'Updated {when}').replace('{when}', relative(company.updatedAt))}</span>
            </div>
          </div>
        </div>
        <div className="row" style={{ gap: 'var(--sp-2)', flexWrap: 'wrap' }}>
          <Button variant="secondary" icon="edit" onClick={() => guard('companies.edit', openEdit)}>{t('action.edit')}</Button>
          <Button variant="secondary" icon="pin" onClick={() => setTab('map')}>{t('detail.showOnMap')}</Button>
          <Button variant="primary" icon="download" onClick={() => guard('data.export', exportRecord)} title={t('detail.exportHint', 'Print or save as PDF')}>{t('action.export')}</Button>
          <Menu trigger={(p) => <IconButton name="more" label={t('detail.moreActions')} {...p} />}>
            {(close) => (
              <>
                <button className="menu__item" onClick={() => { close(); duplicateCompany(company.id); toast(t('list.duplicatedOne', 'Record duplicated')) }}>
                  <Icon name="copy" size={14} /> {t('detail.duplicateRecord', 'Duplicate record')}
                </button>
                <button className="menu__item" onClick={() => { close(); void copyShareLink() }}>
                  <Icon name="external" size={14} /> {t('detail.copyShareLink')}
                </button>
                <button className="menu__item" onClick={() => { close(); requireEdit(() => { updateCompany(company.id, { statusId: 'pending' }); toast(t('detail.sentForReview')) }) }}>
                  <Icon name="eye" size={14} /> {t('detail.submitForReview')}
                </button>
                <div className="menu__sep" />
                <button className="menu__item menu__item--danger" onClick={() => { close(); guard('companies.archive', () => setConfirmArchive(true)) }}>
                  <Icon name="archive" size={14} /> {t('detail.archiveRecord')}
                </button>
              </>
            )}
          </Menu>
        </div>
      </div>

      <div className="detail-layout">
        <div className="stack-5">
          <Tabs
            value={tab}
            onChange={setTab}
            items={[
              { value: 'overview', label: t('detail.tab.overview') },
              { value: 'map', label: t('detail.tab.location') },
              { value: 'contacts', label: t('detail.tab.contacts'), count: company.contacts.length },
              { value: 'documents', label: t('detail.tab.documents'), count: company.documents.length },
              { value: 'history', label: t('detail.tab.history') },
            ]}
          />

          {tab === 'overview' && (
            <div className="stack-5">
              <Card title={t('detail.profile')}>
                <div className="detail-grid">
                  {detailRow(t('detail.legalName'), company.name)}
                  {detailRow(t('detail.category'), cat ? categoryLabel(t, cat) : undefined)}
                  {detailRow(t('common.status'), st?.name)}
                  {detailRow(t('field.type', 'Type'), fieldOptionLabel(fieldDefs, 'type', company.type, t))}
                  {detailRow(t('field.importance', 'Importance'), fieldOptionLabel(fieldDefs, 'importance', company.importance, t))}
                  {detailRow(t('detail.registrationNo'), company.registerCode)}
                  {detailRow(t('field.serialNumber', 'Serial number'), company.serialNumber)}
                  {detailRow(t('field.governorate', 'Governorate'), company.governorate)}
                  {detailRow(t('field.ipAddress', 'IP address'), company.ipAddress)}
                  {detailRow(t('field.port', 'Port'), company.port)}
                  {detailRow(t('field.username', 'Username'), company.username)}
                  {detailRow(t('detail.logoPath', 'Logo file path'), company.logo?.path)}
                  {detailRow(t('field.note', 'Note'), company.note)}
                  {detailRow(t('detail.employees'), company.employees === null ? null : num(company.employees))}
                  {detailRow(t('detail.annualRevenue'), company.revenue === null ? null : money(company.revenue))}
                  {detailRow(t('detail.revenuePerEmployee'), company.employees !== null && company.revenue !== null && company.employees > 0 ? money(company.revenue / company.employees) : null)}
                </div>
                {(company.description || company.tags.length > 0) && <div className="divider" style={{ margin: 'var(--sp-4) 0' }} />}
                {company.description && <p className="t-sm t-muted" style={{ lineHeight: 1.65 }}>{company.description}</p>}
                {company.tags.length > 0 && <TagEditor tags={company.tags} editable={editable} onChange={(tags) => updateCompany(company.id, { tags })} />}
              </Card>

              <Card title={t('detail.contactInfo')}>
                <div className="detail-grid">
                  {detailRow(t('detail.email'), mail ? <a href={mail} dir="ltr" style={{ color: 'var(--accent)' }}>{company.email}</a> : company.email)}
                  {detailRow(t('detail.phone'), tel ? <a href={tel} dir="ltr" style={{ color: 'var(--accent)' }}>{company.phone}</a> : company.phone)}
                  {detailRow(t('detail.website'), web ? <a href={web} target="_blank" rel="noopener noreferrer" dir="ltr" style={{ color: 'var(--accent)' }}>{company.website.replace(/^https?:\/\//, '')}</a> : company.website)}
                  {detailRow(t('detail.address'), company.address)}
                  {detailRow(t('detail.city'), company.city)}
                  {detailRow(t('detail.country'), company.country)}
                </div>
              </Card>

              <Card title={t('detail.similar')} actions={<Badge tone="neutral">{cat ? categoryLabel(t, cat) : ''}</Badge>}>
                <div className="stack-2">
                  {peers.map((p) => (
                    <button key={p.id} className="peer-row" onClick={() => navigate(`/companies/${p.id}`)}>
                      <span style={{ width: 6, height: 6, borderRadius: 999, background: cat?.color }} />
                      <span className="t-sm" style={{ flex: 1, textAlign: 'start' }}>{p.name}</span>
                      <span className="t-xs t-subtle">{p.city}</span>
                      <Icon name="chevronRight" size={13} style={{ color: 'var(--fg-subtle)' }} />
                    </button>
                  ))}
                </div>
              </Card>
            </div>
          )}

          {tab === 'map' && (
            <Card
              title={t('section.location')}
              actions={
                picking ? null : (
                  <Button size="sm" variant="secondary" icon="pin" onClick={() => requireEdit(() => setPicking(true))}>
                    {t('detail.pickOnMap')}
                  </Button>
                )
              }
              flush
            >
              {picking ? (
                <LocationEditor
                  company={company}
                  onCancel={() => setPicking(false)}
                  onSave={(lat, lng) => {
                    updateCompany(company.id, { lat, lng })
                    setPicking(false)
                    toast(t('detail.locationSaved', 'Location saved'))
                  }}
                />
              ) : company.lat !== null && company.lng !== null ? (
                <>
                  <div className="map-overlay-host">
                    {activeLayer ? (
                      <TileMap
                        layer={activeLayer}
                        companies={[company]}
                        categories={categories}
                        statuses={liveStatuses}
                        selectedId={company.id}
                        onSelect={() => {}}
                        labels
                        height={380}
                        focusToken={1}
                        suppressPopup
                      />
                    ) : (
                      <WorldMap
                        companies={[company]}
                        categories={categories}
                        statuses={liveStatuses}
                        selectedId={company.id}
                        onSelect={() => {}}
                        labels
                        height={380}
                        focusToken={1}
                        suppressPopup
                      />
                    )}
                    <BasemapToggle className="basemap-toggle--overlay" />
                  </div>
                  <div className="detail-grid p-5">
                    {detailRow(t('detail.coordinates'), coord(company.lat, company.lng))}
                    {detailRow(t('detail.datum'), 'WGS 84')}
                    {detailRow(t('detail.streetAddress'), company.address)}
                  </div>
                </>
              ) : (
                <EmptyState
                  icon="pin"
                  title={t('detail.noCoords')}
                  text={t('detail.addCoordsText')}
                  action={<Button variant="primary" icon="pin" onClick={() => requireEdit(() => setPicking(true))}>{t('details.addCoordinates')}</Button>}
                />
              )}
            </Card>
          )}

          {tab === 'contacts' && (
            <Card
              title={t('detail.contactPersons')}
              actions={<Button size="sm" variant="primary" icon="plus" onClick={() => requireEdit(() => setContactEdit({ index: null }))}>{t('detail.addContact')}</Button>}
              flush
            >
              <div className="stack-0">
                {company.contacts.filter((p) => [p.name, p.role, p.email, p.phone].some((value) => value.trim())).map((p, index) => (
                  <div key={`${index}-${p.email}-${p.name}`} className="contact-row">
                    <span className="avatar avatar--md">{p.name.split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase()}</span>
                    <div className="grow">
                      {p.name && <div className="t-sm fw-550">{p.name}</div>}
                      {p.role && <div className="t-xs t-subtle">{p.role}</div>}
                    </div>
                    {p.email && (mailHref(p.email) ? <a href={mailHref(p.email) ?? undefined} dir="ltr" className="t-xs c-accent">{p.email}</a> : <span className="t-xs t-muted">{p.email}</span>)}
                    {p.phone && <span className="t-xs t-muted hide-sm" dir="ltr">{p.phone}</span>}
                    {telHref(p.phone) && <LinkIcon href={telHref(p.phone)} icon="phone" label={t('detail.callPerson', { name: p.name })} />}
                    {editable && <IconButton name="edit" label={t('detail.editContact', 'Edit contact')} onClick={() => setContactEdit({ index })} />}
                  </div>
                ))}
                {company.contacts.length === 0 && (
                  <div className="p-5"><EmptyState icon="users" title={t('detail.noContacts', 'No contact persons yet')} text={t('detail.noContactsText', 'Add the people you deal with at this company.')} /></div>
                )}
              </div>
            </Card>
          )}

          {tab === 'documents' && (
            <div className="stack-5">
              <Card
                title={t('common.photographs')}
                actions={
                  <Button size="sm" variant="secondary" icon="upload" loading={uploading === 'photo'} onClick={() => requireEdit(() => photoInput.current?.click())}>
                    {t('detail.upload')}
                  </Button>
                }
              >
                <PhotoGallery photos={company.photos} name={company.name} compact />
                <p className="t-xs t-subtle mt-3">
                  {t('detail.photosHint')}
                </p>
              </Card>

              <Card
                title={t('details.documents')}
                actions={<Button size="sm" variant="secondary" icon="upload" loading={uploading === 'document'} onClick={() => requireEdit(() => docInput.current?.click())}>{t('detail.upload')}</Button>}
                flush
              >
                <div className="stack-0">
                  {company.documents.map((f) => (
                    <div key={f.id} className="doc-row">
                      <span className="doc-row__icon"><Icon name="file" size={15} /></span>
                      <div className="grow">
                        <div className="t-sm t-truncate fw-550">{f.name}</div>
                        {f.path && <div className="t-2xs t-subtle t-truncate" title={f.path}>{f.path}</div>}
                        <div className="t-xs t-subtle">{t('detail.documentKind')} · {f.size ?? '—'}</div>
                      </div>
                      <IconButton name="download" label={t('detail.downloadNamed', { name: f.name })} onClick={() => { if (!downloadAttachment(f)) toast(t('detail.fileMissing', '{name} has no stored file to download').replace('{name}', f.name), 'warning') }} />
                      {editable && <IconButton name="trash" label={t('detail.deleteNamed', { name: f.name })} onClick={() => setDocDelete(f)} />}
                    </div>
                  ))}
                  {company.documents.length === 0 && (
                    <div className="p-5">
                      <EmptyState icon="file" title={t('detail.noDocuments')} text={t('detail.noDocumentsText')} />
                    </div>
                  )}
                </div>
              </Card>
            </div>
          )}

          {tab === 'history' && (
            <Card title={t('detail.changeHistory')} flush>
              <RecordHistory company={company} editable={editable} />
            </Card>
          )}
        </div>

        <aside className="detail-aside">
          <Card title={t('detail.dataHealth')}>
            <div className="row gap-4">
              <HealthRing score={company.healthScore} size={62} />
              <div>
                <div className="t-sm fw-600">
                  {company.healthScore >= 80 ? t('detail.healthExcellent') : company.healthScore >= 60 ? t('detail.healthAttention') : t('detail.healthPoor')}
                </div>
                <div className="t-xs t-subtle mt-1">
                  {company.healthScore >= 80 ? t('detail.healthFull') : t('detail.healthPartial')}
                </div>
              </div>
            </div>
            <div className="divider" style={{ margin: 'var(--sp-4) 0' }} />
            <div className="stack-2">
              {[
                { label: t('detail.healthMandatory'), done: true },
                { label: t('detail.healthCoords'), done: company.lat !== null },
                { label: t('detail.healthContact'), done: company.contacts.length > 0 },
                { label: t('detail.healthDocuments'), done: company.documents.length > 0 || company.photos.length > 0 },
              ].map((x) => (
                <div key={x.label} className="row t-xs" style={{ gap: 7 }}>
                  <Icon
                    name={x.done ? 'check' : 'x'}
                    size={12}
                    style={{ color: x.done ? 'var(--success)' : 'var(--danger)' }}
                  />
                  <span className={x.done ? 't-muted' : ''} style={{ color: x.done ? undefined : 'var(--danger)' }}>{x.label}</span>
                </div>
              ))}
            </div>
          </Card>

          <Card title={t('details.metadata')}>
            <div className="stack-3">
              {detailRow(t('detail.recordId'), <span className="t-num">{company.id}</span>)}
              {detailRow(t('detail.created'), dateTime(company.createdAt))}
              {detailRow(t('detail.lastModified'), dateTime(company.updatedAt))}
              {detailRow(t('field.syncState'), <Badge tone={company.syncState === 'synced' ? 'success' : company.syncState === 'conflict' ? 'danger' : 'warning'}>{t('sync.state.' + company.syncState, company.syncState)}</Badge>)}
              {detailRow(t('detail.owner'), company.createdBy)}
            </div>
          </Card>

          <Card title={t('detail.quickActions')}>
            <div className="stack-2">
              <a className="btn btn--secondary btn--block" href={mail ?? undefined} aria-disabled={!mail || undefined} title={mail ? company.email : t('detail.noValue', 'Not filled in')}><Icon name="mail" size={15} />{t('detail.emailCompany')}</a>
              <a className="btn btn--secondary btn--block" href={tel ?? undefined} aria-disabled={!tel || undefined} title={tel ? company.phone : t('detail.noValue', 'Not filled in')}><Icon name="phone" size={15} />{t('detail.callCompany')}</a>
              <a className="btn btn--secondary btn--block" href={web ?? undefined} target="_blank" rel="noopener noreferrer" aria-disabled={!web || undefined} title={web ?? t('detail.noValue', 'Not filled in')}><Icon name="external" size={15} />{t('detail.openWebsite')}</a>
              <Button block variant="ghost" icon="archive" onClick={() => guard('companies.archive', () => setConfirmArchive(true))}>{t('details.archiveConfirm')}</Button>
            </div>
          </Card>
        </aside>
      </div>

      {/* Edit uses the full company form — every field (hidden ones included),
          photos, logo and attachments, with the same validation as Add. */}
      <CompanyForm
        open={editOpen}
        company={company}
        onClose={() => setEditOpen(false)}
      />

      <ConfirmDialog
        open={confirmArchive}
        title={t('detail.archiveTitle')}
        body={t('detail.archiveBody', { name: company.name })}
        confirmLabel={t('detail.archiveRecord')}
        onConfirm={() => {
          archiveWithUndo()
          setConfirmArchive(false)
          navigate('/companies')
        }}
        onCancel={() => setConfirmArchive(false)}
      />

      <ContactDialog
        open={contactEdit !== null}
        contact={contactEdit?.index != null ? company.contacts[contactEdit.index] ?? null : null}
        onSave={saveContact}
        onDelete={deleteContact}
        onClose={() => setContactEdit(null)}
      />

      <ConfirmDialog
        open={docDelete !== null}
        title={t('detail.deleteDocTitle', 'Delete this document?')}
        body={t('detail.deleteDocBody', '{name} will be removed from the company. You can undo for a few seconds.').replace('{name}', docDelete?.name ?? '')}
        confirmLabel={t('action.delete', 'Delete')}
        onConfirm={() => docDelete && removeDocument(docDelete)}
        onCancel={() => setDocDelete(null)}
      />

      <input ref={photoInput} type="file" accept="image/*" multiple className="file-input-hidden" tabIndex={-1} aria-hidden="true"
        onChange={(e) => { const f = e.target.files; void onPhotos(f).finally(() => { e.target.value = '' }) }} />
      <input ref={docInput} type="file" multiple className="file-input-hidden" tabIndex={-1} aria-hidden="true"
        onChange={(e) => { const f = e.target.files; void onDocuments(f).finally(() => { e.target.value = '' }) }} />
    </main>
  )
}
