import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Badge, Button, Card, ConfirmDialog, IconButton, Modal, PageHeader, Tabs, useToast } from '../components/ui/primitives'
import { Icon } from '../components/ui/Icon'
import { useStore } from '../lib/store'
import { fieldTypeMeta } from '../lib/fieldTypes'
import { relative } from '../lib/format'
import { useGuardedAction } from '../components/ui/PermissionGate'
import { useT, builtinLabel } from '../lib/i18n'
import { recordAudit } from '../lib/audit'
import { FormPreviewBody } from './FormBuilder'
import type { FormVersion } from '../lib/types'

export function Forms() {
  const navigate = useNavigate()
  const toast = useToast()
  const t = useT()
  const guard = useGuardedAction()
  const { form, setForm, actor, companies } = useStore()
  const [tab, setTab] = useState<'library' | 'versions' | 'fields'>('library')
  const [versionsOpen, setVersionsOpen] = useState(false)
  const [previewing, setPreviewing] = useState<FormVersion | null>(null)
  const [rollingBack, setRollingBack] = useState<FormVersion | null>(null)

  const fields = form.fields.filter((f) => !f.archived)
  const archived = form.fields.filter((f) => f.archived)

  /* Real published versions (stored with the shared form). The live version is
     always listed — older installs had no history, so it is synthesised from
     the current definition. Newest first. */
  const current: FormVersion = { v: form.version, at: form.updatedAt, author: '', name: form.name, sections: form.sections, fields: form.fields }
  const history = form.history ?? []
  const versions = [...(history.some((h) => h.v === form.version) ? history : [...history, current])]
    .sort((a, b) => b.v - a.v)
    .map((h) => ({ ...h, active: h.v === form.version }))
  const versionNote = (h: FormVersion, prev?: FormVersion) => {
    if (h.note) return h.note
    if (!prev) return t('forms.noteFirst', { n: h.fields.filter((f) => !f.archived).length }, '{n} fields')
    const before = new Set(prev.fields.filter((f) => !f.archived).map((f) => f.id))
    const after = new Set(h.fields.filter((f) => !f.archived).map((f) => f.id))
    const added = [...after].filter((id) => !before.has(id)).length
    const removed = [...before].filter((id) => !after.has(id)).length
    if (!added && !removed) return t('forms.noteEdited', 'Labels, rules or order changed')
    return t('forms.noteDiff', { added, removed }, '+{added} / −{removed} fields')
  }
  const notes = new Map(versions.map((h, i) => [h.v, versionNote(h, versions[i + 1])]))

  /* Submission volume = companies registered through the form. */
  const volume = useMemo(() => {
    const now = Date.now()
    const day = 86400000
    const inRange = (from: number, to: number) => companies.filter((c) => { const at = Date.parse(c.createdAt); return at >= now - from * day && at < now - to * day }).length
    const pct = (a: number, b: number) => (b ? Math.round(((a - b) / b) * 100) : null)
    const week = inRange(7, 0), prevWeek = inRange(14, 7)
    const month = inRange(30, 0), prevMonth = inRange(60, 30)
    const incomplete = companies.filter((c) => !c.archived && (!c.name || !c.email || !c.city)).length
    return { week, weekDelta: pct(week, prevWeek), month, monthDelta: pct(month, prevMonth), incomplete }
  }, [companies])

  const rollBack = (target: FormVersion) => {
    const at = new Date().toISOString()
    const v = form.version + 1
    const note = t('forms.rolledBackNote', { v: target.v }, 'Rolled back to v{v}')
    const entry: FormVersion = { v, at, author: actor.name, name: target.name, sections: target.sections, fields: target.fields, note }
    const base = history.some((h) => h.v === form.version) ? history : [...history, { ...current, author: current.author || '—' }]
    setForm({ ...form, name: target.name, sections: target.sections, fields: target.fields, version: v, status: 'published', updatedAt: at, history: [...base, entry].slice(-20) })
    recordAudit({ actor: actor.name, action: `Rolled form back to v${target.v} (published v${v})`, target: form.name, kind: 'form', tone: 'warning' })
    toast(t('forms.rolledBack', { v: target.v }))
    setRollingBack(null)
  }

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
              { label: t('forms.thisWeek'), value: volume.week, delta: volume.weekDelta },
              { label: t('forms.thisMonth'), value: volume.month, delta: volume.monthDelta },
              { label: t('forms.incomplete', 'Incomplete records'), value: volume.incomplete, delta: null },
            ].map((r) => (
              <div key={r.label} className="row-between">
                <span className="t-xs t-muted">{r.label}</span>
                <span className="row gap-4">
                  <span className="t-sm t-num fw-600">{r.value}</span>
                  {r.delta !== null && (
                    <span className="t-2xs" style={{ color: r.delta >= 0 ? 'var(--success)' : 'var(--danger)' }}>{r.delta >= 0 ? '+' : '−'}{Math.abs(r.delta)}%</span>
                  )}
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
              { value: 'library', label: t('forms.allForms'), count: 1 },
              { value: 'versions', label: t('forms.versions'), count: versions.length },
              { value: 'fields', label: t('forms.fieldCatalogue'), count: form.fields.length },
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
                <tr className="is-clickable" onClick={() => guard('forms.edit', () => navigate('/form-builder'))}>
                  <td className="fw-550">{t('forms.companyRegistration')}</td>
                  <td><Badge tone={form.status === 'published' ? 'success' : 'warning'} dot>{t(`forms.${form.status}`)}</Badge></td>
                  <td className="t-num t-muted">v{form.version}</td>
                  <td className="num t-num t-muted">{fields.length}</td>
                  <td className="t-xs t-muted">{relative(form.updatedAt)}</td>
                  <td onClick={(e) => e.stopPropagation()}>
                    <div className="row" style={{ gap: 2 }}>
                      <IconButton name="eye" label={t('action.preview')} size={14} onClick={() => setPreviewing(versions[0])} />
                      <IconButton name="edit" label={t('action.edit')} size={14} onClick={() => guard('forms.edit', () => navigate('/form-builder'))} />
                    </div>
                  </td>
                </tr>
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
                    <td className="t-muted">{v.author || '—'}</td>
                    <td className="t-muted">{notes.get(v.v)}</td>
                    <td className="t-xs t-muted">{relative(v.at)}</td>
                    <td>
                      <div className="row" style={{ gap: 2 }}>
                        <IconButton name="eye" label={t('action.preview')} size={14} onClick={() => setPreviewing(v)} />
                        <Button size="sm" variant="ghost" disabled={v.active} onClick={() => guard('forms.publish', () => setRollingBack(v))}>
                          {v.active ? t('forms.current') : t('forms.rollBack')}
                        </Button>
                      </div>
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
            <button key={v.v} type="button" className="row-between" onClick={() => { setVersionsOpen(false); setPreviewing(v) }} style={{ padding: 'var(--sp-3)', borderRadius: 'var(--r-sm)', background: 'var(--bg-raised)', border: 0, width: '100%', textAlign: 'start', cursor: 'pointer', color: 'inherit' }}>
              <div>
                <div className="t-sm fw-600">v{v.v} {v.active && <Badge tone="success">{t('forms.live')}</Badge>}</div>
                <div className="t-xs t-subtle">{notes.get(v.v)}{v.author ? ` · ${v.author}` : ''}</div>
              </div>
              <span className="t-xs t-subtle">{relative(v.at)}</span>
            </button>
          ))}
        </div>
      </Modal>

      <Modal
        open={!!previewing}
        onClose={() => setPreviewing(null)}
        size="lg"
        title={previewing ? t('forms.previewVersion', { v: previewing.v }, 'Preview · v{v}') : ''}
        description={t('forms.previewReadOnly', 'Read-only preview — nothing you type here is saved.')}
        footer={
          <>
            <span className="spacer" />
            {previewing && previewing.v !== form.version && (
              <Button variant="secondary" icon="history" onClick={() => { const v = previewing; setPreviewing(null); guard('forms.publish', () => setRollingBack(v)) }}>{t('forms.rollBack')}</Button>
            )}
            <Button variant="ghost" onClick={() => setPreviewing(null)}>{t('action.close')}</Button>
          </>
        }
      >
        {previewing && (
          <fieldset disabled className="field-readonly">
            <div className="preview-frame" data-device="desktop">
              <div className="preview-frame__head">
                <Icon name="building" size={15} style={{ color: 'var(--accent)' }} />
                <span className="t-sm fw-600">{previewing.name}</span>
                <span className="spacer" />
                <Badge tone="neutral">v{previewing.v}</Badge>
              </div>
              <FormPreviewBody sections={previewing.sections} fields={previewing.fields} />
            </div>
          </fieldset>
        )}
      </Modal>

      <ConfirmDialog
        open={!!rollingBack}
        tone="primary"
        title={rollingBack ? t('forms.rollBackTitle', { v: rollingBack.v }, 'Roll back to v{v}?') : ''}
        body={rollingBack ? t('forms.rollBackBody', { v: rollingBack.v, next: form.version + 1 }, 'The v{v} layout is published again as v{next}. Existing company records are not changed, and the current version stays in the history so you can return to it.') : ''}
        confirmLabel={t('forms.rollBack')}
        onConfirm={() => rollingBack && rollBack(rollingBack)}
        onCancel={() => setRollingBack(null)}
      />
    </main>
  )
}
