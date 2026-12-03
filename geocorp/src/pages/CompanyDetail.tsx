import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  Badge, Button, Card, ConfirmDialog, EmptyState, Field, IconButton, Menu, Modal,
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

type Tab = 'overview' | 'map' | 'contacts' | 'documents' | 'history'

export function CompanyDetail() {
  const { activeLayer } = useRasterLayers()
  const t = useT()
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const guard = useGuardedAction()
  const { companies, categories, updateCompany, archiveCompany, duplicateCompany } = useStore()
  const company = companies.find((c) => c.id === id)
  const [tab, setTab] = useState<Tab>('overview')
  const [confirmArchive, setConfirmArchive] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [draft, setDraft] = useState({ name: '', description: '', city: '', email: '', phone: '' })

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
  const st = statuses.find((s) => s.id === company.statusId)

  const openEdit = () => {
    setDraft({
      name: company.name,
      description: company.description,
      city: company.city,
      email: company.email,
      phone: company.phone,
    })
    setEditOpen(true)
  }

  const saveEdit = () => {
    updateCompany(company.id, draft)
    setEditOpen(false)
    toast(t('detail.companyUpdated'))
  }

  const detailRow = (label: string, value: React.ReactNode) => (
    <div className="detail-row">
      <span className="t-xs t-subtle">{label}</span>
      <span className="t-sm">{value || <span className="t-subtle">—</span>}</span>
    </div>
  )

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
              <Badge tone={(st?.tone ?? 'neutral') as 'success'} dot>{t('status.' + (st?.id ?? ''), st?.name ?? '')}</Badge>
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
          <Button variant="primary" icon="download" onClick={() => guard('data.export', () => toast(t('detail.exportedPdf', 'Company record exported as PDF')))}>{t('action.export')}</Button>
          <Menu trigger={(p) => <IconButton name="more" label={t('detail.moreActions')} {...p} />}>
            {(close) => (
              <>
                <button className="menu__item" onClick={() => { close(); duplicateCompany(company.id); toast(t('list.duplicatedOne', 'Record duplicated')) }}>
                  <Icon name="copy" size={14} /> {t('detail.duplicateRecord', 'Duplicate record')}
                </button>
                <button className="menu__item" onClick={() => { close(); toast(t('detail.shareCopied', 'Share link copied to clipboard')) }}>
                  <Icon name="external" size={14} /> {t('detail.copyShareLink')}
                </button>
                <button className="menu__item" onClick={() => { close(); updateCompany(company.id, { statusId: 'pending' }); toast(t('detail.sentForReview')) }}>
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
                  {detailRow(t('common.status'), st ? t('status.' + st.id, st.name) : undefined)}
                  {detailRow(t('detail.registrationNo'), `BG-${company.id.replace('c-', '')}-2026`)}
                  {detailRow(t('detail.employees'), num(company.employees))}
                  {detailRow(t('detail.annualRevenue'), money(company.revenue))}
                  {detailRow(t('detail.revenuePerEmployee'), money(company.revenue / (company.employees || 1)))}
                  {detailRow(t('detail.formVersion'), `v${company.formVersion}`)}
                </div>
                <div className="divider" style={{ margin: 'var(--sp-4) 0' }} />
                <p className="t-sm t-muted" style={{ lineHeight: 1.65 }}>{company.description}</p>
                <div className="row" style={{ gap: 6, marginTop: 'var(--sp-4)', flexWrap: 'wrap' }}>
                  {company.tags.map((t) => <Badge key={t} tone="neutral">{t}</Badge>)}
                  <button className="tag-add" onClick={() => toast(t('detail.tagEditorOpened'))}>
                    <Icon name="plus" size={11} /> {t('detail.addTag')}
                  </button>
                </div>
              </Card>

              <Card title={t('detail.contactInfo')}>
                <div className="detail-grid">
                  {detailRow(t('detail.email'), <a href={`mailto:${company.email}`} style={{ color: 'var(--accent)' }}>{company.email}</a>)}
                  {detailRow(t('detail.phone'), company.phone)}
                  {detailRow(t('detail.website'), <a href={company.website} target="_blank" rel="noreferrer" style={{ color: 'var(--accent)' }}>{company.website.replace('https://', '')}</a>)}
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
                <Button size="sm" variant="secondary" icon="pin" onClick={() => toast(t('detail.coordinatePickerOpened'))}>
                  {t('detail.pickOnMap')}
                </Button>
              }
              flush
            >
              {company.lat !== null && company.lng !== null ? (
                <>
                  <div className="map-overlay-host">
                    {activeLayer ? (
                      <TileMap
                        layer={activeLayer}
                        companies={[company]}
                        categories={categories}
                        statuses={statuses}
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
                        statuses={statuses}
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
                    {detailRow(t('detail.geocoding'), <Badge tone="success" dot>{t('detail.verified')}</Badge>)}
                  </div>
                </>
              ) : (
                <EmptyState
                  icon="pin"
                  title={t('detail.noCoords')}
                  text={t('detail.addCoordsText')}
                  action={<Button variant="primary" icon="pin" onClick={() => guard('companies.edit', openEdit)}>{t('details.addCoordinates')}</Button>}
                />
              )}
            </Card>
          )}

          {tab === 'contacts' && (
            <Card
              title={t('detail.contactPersons')}
              actions={<Button size="sm" variant="primary" icon="plus" onClick={() => toast(t('detail.contactFormOpened'))}>{t('detail.addContact')}</Button>}
              flush
            >
              <div className="stack-0">
                {company.contacts.map((p) => (
                  <div key={p.email} className="contact-row">
                    <span className="avatar avatar--md">{p.name.split(' ').map((x) => x[0]).join('')}</span>
                    <div className="grow">
                      <div className="t-sm fw-550">{p.name}</div>
                      <div className="t-xs t-subtle">{p.role}</div>
                    </div>
                    <a href={`mailto:${p.email}`} className="t-xs c-accent">{p.email}</a>
                    <span className="t-xs t-muted hide-sm">{p.phone}</span>
                    <IconButton name="phone" label={t('detail.callPerson', { name: p.name })} onClick={() => toast(t('detail.callingPerson', { name: p.name }))} />
                  </div>
                ))}
              </div>
            </Card>
          )}

          {tab === 'documents' && (
            <div className="stack-5">
              <Card
                title={t('common.photographs')}
                actions={
                  <Button size="sm" variant="secondary" icon="upload" onClick={() => toast(t('detail.photoUploaderOpened'))}>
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
                actions={<Button size="sm" variant="secondary" icon="upload" onClick={() => toast(t('detail.filePickerOpened'))}>{t('detail.upload')}</Button>}
                flush
              >
                <div className="stack-0">
                  {company.documents.map((f) => (
                    <div key={f.id} className="doc-row">
                      <span className="doc-row__icon"><Icon name="file" size={15} /></span>
                      <div className="grow">
                        <div className="t-sm t-truncate fw-550">{f.name}</div>
                        <div className="t-xs t-subtle">{t('detail.documentKind')} · {f.size ?? '—'}</div>
                      </div>
                      <IconButton name="download" label={t('detail.downloadNamed', { name: f.name })} onClick={() => toast(t('detail.downloadedNamed', { name: f.name }))} />
                      <IconButton name="trash" label={t('detail.deleteNamed', { name: f.name })} onClick={() => toast(t('detail.removedNamed', { name: f.name }), 'warning')} />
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
              <div className="timeline">
                {[
                  { actor: 'Elena Petrova', action: t('detail.histStatusActive'), at: '2026-11-21T14:02:00Z', tone: 'success' },
                  { actor: 'Marco Rossi', action: t('detail.histRevenue'), at: '2026-11-19T10:31:00Z', tone: 'info' },
                  { actor: t('detail.systemActor'), action: t('detail.histSynced'), at: '2026-11-18T08:04:00Z', tone: 'neutral' },
                  { actor: 'Ana Kovač', action: t('detail.histUploaded', { file: 'trade-licence-2026.pdf' }), at: '2026-11-12T16:20:00Z', tone: 'info' },
                  { actor: 'Elena Petrova', action: t('detail.histCreated'), at: company.createdAt, tone: 'success' },
                ].map((h, i) => (
                  <div key={i} className="timeline__item">
                    <span className="timeline__dot" data-tone={h.tone} />
                    <div className="flex-1">
                      <div className="t-sm"><strong className="fw-550">{h.actor}</strong> <span className="t-muted">{h.action}</span></div>
                      <div className="t-xs t-subtle" style={{ marginTop: 1 }}>{dateTime(h.at)}</div>
                    </div>
                  </div>
                ))}
              </div>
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
                { label: t('detail.healthDocuments'), done: true },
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
              {detailRow(t('detail.owner'), 'Elena Petrova')}
            </div>
          </Card>

          <Card title={t('detail.quickActions')}>
            <div className="stack-2">
              <Button block variant="secondary" icon="mail" onClick={() => toast(t('detail.composingEmail', { email: company.email }))}>{t('detail.emailCompany')}</Button>
              <Button block variant="secondary" icon="phone" onClick={() => toast(t('detail.callingPhone', { phone: company.phone }))}>{t('detail.callCompany')}</Button>
              <Button block variant="secondary" icon="external" onClick={() => toast(t('detail.websiteOpened'))}>{t('detail.openWebsite')}</Button>
              <Button block variant="ghost" icon="archive" onClick={() => guard('companies.archive', () => setConfirmArchive(true))}>{t('details.archiveConfirm')}</Button>
            </div>
          </Card>
        </aside>
      </div>

      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title={t('detail.editTitle', { name: company.name })}
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditOpen(false)}>{t('action.cancel')}</Button>
            <Button variant="primary" icon="check" onClick={saveEdit}>{t('action.saveChanges')}</Button>
          </>
        }
      >
        <div className="stack-4">
          <Field label={t('export.col.name', 'Company name')} required htmlFor="ed-name">
            <input id="ed-name" className="input" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
          </Field>
          <div className="form-grid-2">
            <Field label={t('export.col.city', 'City')} htmlFor="ed-city">
              <input id="ed-city" className="input" value={draft.city} onChange={(e) => setDraft({ ...draft, city: e.target.value })} />
            </Field>
            <Field label={t('export.col.phone', 'Telephone')} htmlFor="ed-phone">
              <input id="ed-phone" className="input" value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} />
            </Field>
          </div>
          <Field label={t('export.col.email', 'Email')} htmlFor="ed-email">
            <input id="ed-email" className="input" value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} />
          </Field>
          <Field label={t('export.col.description', 'Description')} htmlFor="ed-desc">
            <textarea id="ed-desc" className="textarea" rows={4} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
          </Field>
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmArchive}
        title={t('detail.archiveTitle')}
        body={t('detail.archiveBody', { name: company.name })}
        confirmLabel={t('detail.archiveRecord')}
        onConfirm={() => {
          archiveCompany(company.id)
          setConfirmArchive(false)
          toast(t('detail.archivedToast', { name: company.name }))
          navigate('/companies')
        }}
        onCancel={() => setConfirmArchive(false)}
      />
    </main>
  )
}
