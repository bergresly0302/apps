import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Badge, Button, Card, IconButton, Modal, PageHeader, Tabs, useToast } from '../components/ui/primitives'
import { Icon } from '../components/ui/Icon'
import { useStore } from '../lib/store'
import { fieldTypeMeta } from '../lib/fieldTypes'
import { relative } from '../lib/format'
import { useGuardedAction } from '../components/ui/PermissionGate'
import { useT, builtinLabel } from '../lib/i18n'

export function Forms() {
  const navigate = useNavigate()
  const toast = useToast()
  const t = useT()
  const guard = useGuardedAction()
  const { form } = useStore()
  const [tab, setTab] = useState<'library' | 'versions' | 'fields'>('library')
  const [versionsOpen, setVersionsOpen] = useState(false)

  const fields = form.fields.filter((f) => !f.archived)
  const archived = form.fields.filter((f) => f.archived)

  const versions = [
    { v: 3, date: '2026-11-21T18:05:00Z', author: 'Lars Nielsen', note: t('forms.changelog3'), active: true },
    { v: 2, date: '2026-10-14T11:20:00Z', author: 'Elena Petrova', note: t('forms.changelog2'), active: false },
    { v: 1, date: '2026-08-02T09:00:00Z', author: 'Elena Petrova', note: t('forms.changelog1'), active: false },
  ]

  return (
    <main className="page">
      <PageHeader
        eyebrow={t('nav.build')}
        title={t('nav.forms')}
        description={t('forms.description')}
        actions={
          <>
            <Button variant="secondary" icon="history" onClick={() => setVersionsOpen(true)}>{t('forms.versionHistory')}</Button>
            <Button variant="primary" icon="edit" onClick={() => guard('forms.edit', () => navigate('/form-builder'))}>{t('forms.openBuilder')}</Button>
          </>
        }
      />

      <div className="grid-dash-3">
        <Card title={t('forms.companyRegistration')} footer={
          <div className="row-between">
            <span className="t-xs t-subtle">{t('forms.updated', { when: relative(form.updatedAt) })}</span>
            <Button size="sm" variant="secondary" iconRight="arrowRight" onClick={() => navigate('/form-builder')}>{t('action.edit')}</Button>
          </div>
        }>
          <div className="row" style={{ gap: 'var(--sp-3)', marginBottom: 'var(--sp-4)' }}>
            <span className="company-card__mark" style={{ background: 'color-mix(in oklab, var(--accent) 16%, transparent)', color: 'var(--accent)' }}>
              <Icon name="list" size={15} />
            </span>
            <div>
              <div className="t-sm fw-600">v{form.version} · {t('forms.published')}</div>
              <div className="t-xs t-subtle">{t('forms.fieldSectionCount', { fields: fields.length, sections: form.sections.length })}</div>
            </div>
          </div>
          <div className="stack-2">
            {form.sections.slice(0, 4).map((s) => (
              <div key={s.id} className="row-between t-xs">
                <span className="t-muted t-truncate">{builtinLabel(t, `formSection.${s.id}`, s.title)}</span>
                <span className="t-num t-subtle">{form.fields.filter((f) => f.sectionId === s.id && !f.archived).length}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card title={t('forms.fieldCatalogue')}>
          <div className="row-between" style={{ marginBottom: 'var(--sp-4)' }}>
            <span className="t-xs t-subtle">{t('forms.activeTypes')}</span>
            <Badge tone="accent">{fields.length}</Badge>
          </div>
          <div className="field-chip-wrap">
            {Array.from(new Set(fields.map((f) => f.type))).map((t2) => (
              <span key={t2} className="field-pill">
                <Icon name={fieldTypeMeta(t2).icon} size={11} />
                {t(`fieldType.${t2}`, fieldTypeMeta(t2).label)}
              </span>
            ))}
          </div>
          <div className="divider" style={{ margin: 'var(--sp-4) 0' }} />
          <div className="row-between t-xs">
            <span className="t-subtle">{t('forms.archivedFields')}</span>
            <span className="t-num">{archived.length}</span>
          </div>
        </Card>

        <Card title={t('forms.submissionVolume')}>
          <div className="stack-3">
            {[
              { label: t('forms.thisWeek'), value: '46', delta: '+12%' },
              { label: t('forms.thisMonth'), value: '184', delta: '+8%' },
              { label: t('forms.rejected'), value: '7', delta: '−3%' },
            ].map((r) => (
              <div key={r.label} className="row-between">
                <span className="t-xs t-muted">{r.label}</span>
                <span className="row gap-4">
                  <span className="t-sm t-num fw-600">{r.value}</span>
                  <span className="t-2xs" style={{ color: r.delta.startsWith('+') ? 'var(--success)' : 'var(--success)' }}>{r.delta}</span>
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card flush>
        <div style={{ padding: 'var(--sp-4) var(--sp-5) 0' }}>
          <Tabs
            value={tab}
            onChange={setTab}
            items={[
              { value: 'library', label: t('forms.allForms'), count: 3 },
              { value: 'versions', label: t('forms.versions'), count: versions.length },
              { value: 'fields', label: t('forms.fieldCatalogue'), count: 29 },
            ]}
          />
        </div>

        {tab === 'library' && (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>{t('forms.form')}</th><th>{t('common.status')}</th><th>{t('forms.version')}</th><th className="num">{t('forms.fields')}</th><th>{t('forms.updatedCol')}</th><th style={{ width: 90 }} aria-label={t('common.actions')} />
                </tr>
              </thead>
              <tbody>
                {[
                  { id: 'company', name: t('forms.companyRegistration'), status: 'published', v: form.version, n: fields.length, at: form.updatedAt, primary: true },
                  { id: 'contact', name: t('forms.contactPerson'), status: 'draft', v: 1, n: 8, at: '2026-11-09T10:00:00Z', primary: false },
                  { id: 'site', name: t('forms.siteInspection'), status: 'published', v: 2, n: 14, at: '2026-10-30T15:30:00Z', primary: false },
                ].map((f) => (
                  <tr key={f.id} className="is-clickable" onClick={() => f.primary ? navigate('/form-builder') : toast(t('forms.readOnlyTemplate', { name: f.name }))}>
                    <td className="fw-550">{f.name}</td>
                    <td><Badge tone={f.status === 'published' ? 'success' : 'warning'} dot>{t(`forms.${f.status}`)}</Badge></td>
                    <td className="t-num t-muted">v{f.v}</td>
                    <td className="num t-num t-muted">{f.n}</td>
                    <td className="t-xs t-muted">{relative(f.at)}</td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <div className="row" style={{ gap: 2 }}>
                        <IconButton name="eye" label={t('action.preview')} size={14} onClick={() => toast(t('forms.previewOpened', { name: f.name }))} />
                        <IconButton name="edit" label={t('action.edit')} size={14} onClick={() => f.primary ? navigate('/form-builder') : toast(t('forms.onlyCompanyEditable'), 'info')} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'versions' && (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>{t('forms.version')}</th><th>{t('forms.author')}</th><th>{t('forms.changes')}</th><th>{t('forms.publishedCol')}</th><th style={{ width: 110 }} /></tr></thead>
              <tbody>
                {versions.map((v) => (
                  <tr key={v.v}>
                    <td>
                      <span className="row" style={{ gap: 7 }}>
                        <span className="t-num fw-600">v{v.v}</span>
                        {v.active && <Badge tone="success">{t('forms.live')}</Badge>}
                      </span>
                    </td>
                    <td className="t-muted">{v.author}</td>
                    <td className="t-muted">{v.note}</td>
                    <td className="t-xs t-muted">{relative(v.date)}</td>
                    <td>
                      <Button size="sm" variant="ghost" disabled={v.active} onClick={() => toast(t('forms.rolledBack', { v: v.v }))}>
                        {v.active ? t('forms.current') : t('forms.rollBack')}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'fields' && (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>{t('forms.field')}</th><th>{t('forms.key')}</th><th>{t('forms.type')}</th><th>{t('forms.section')}</th><th>{t('forms.required')}</th></tr></thead>
              <tbody>
                {form.fields.map((f) => (
                  <tr key={f.id}>
                    <td className="fw-550">
                      {builtinLabel(t, `field.seed.${f.key}`, f.label)}
                      {f.archived && <Badge tone="neutral" className="ml-2">{t('forms.archived')}</Badge>}
                    </td>
                    <td><code className="t-xs t-muted">{f.key}</code></td>
                    <td className="t-muted t-xs">{t(`fieldType.${f.type}`, fieldTypeMeta(f.type).label)}</td>
                    <td className="t-muted t-xs">{(() => { const s = form.sections.find((x) => x.id === f.sectionId); return s ? builtinLabel(t, `formSection.${s.id}`, s.title) : '—' })()}</td>
                    <td>{f.required ? <Badge tone="danger">{t('forms.required')}</Badge> : <span className="t-subtle t-xs">{t('forms.optional')}</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={versionsOpen}
        onClose={() => setVersionsOpen(false)}
        title={t('forms.versionHistory')}
        description={t('forms.versionHistoryDesc')}
        footer={<Button variant="ghost" onClick={() => setVersionsOpen(false)}>{t('action.close')}</Button>}
      >
        <div className="stack-3">
          {versions.map((v) => (
            <div key={v.v} className="row-between" style={{ padding: 'var(--sp-3)', borderRadius: 'var(--r-sm)', background: 'var(--bg-raised)' }}>
              <div>
                <div className="t-sm fw-600">v{v.v} {v.active && <Badge tone="success">{t('forms.live')}</Badge>}</div>
                <div className="t-xs t-subtle">{v.note}</div>
              </div>
              <span className="t-xs t-subtle">{relative(v.date)}</span>
            </div>
          ))}
        </div>
      </Modal>
    </main>
  )
}
