import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Badge, Button, Card, ConfirmDialog, EmptyState, Field, IconButton, Modal, PageHeader, useToast } from '../components/ui/primitives'
import { Icon } from '../components/ui/Icon'
import { useStore } from '../lib/store'
import type { Category } from '../lib/types'
import { useGuardedAction } from '../components/ui/PermissionGate'
import { loadLanguage, translate, useT } from '../lib/i18n'
import { categoryLabel, categoryDesc, isCategoryCustomized } from '../lib/categoryLabels'

const palette = ['#2dd4bf', '#60a5fa', '#fbbf24', '#a78bfa', '#34d399', '#f87171', '#38bdf8', '#f472b6', '#94a3b8']
const iconChoices = ['building', 'layers', 'tags', 'command', 'trend', 'shield'] as const

export function Categories() {
  const t = useT()
  const navigate = useNavigate()
  const toast = useToast()
  const guard = useGuardedAction()
  const { categories, companies, addCategory, updateCategory, removeCategory } = useStore()
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Category | null>(null)
  const [confirm, setConfirm] = useState<Category | null>(null)
  const [draft, setDraft] = useState({ name: '', nameAr: '', description: '', color: palette[0], icon: 'building' as Category['icon'] })

  const list = categories

  const openNew = () => {
    setEditing(null)
    setDraft({ name: '', nameAr: '', description: '', color: palette[list.length % palette.length], icon: 'building' })
    setModalOpen(true)
  }
  const openEdit = async (c: Category) => {
    await loadLanguage('ar').catch(() => undefined)
    const english = c.labels?.en ?? (isCategoryCustomized(c.id) ? c.name : translate('en', `cat.${c.id}`, undefined, c.name))
    const arabic = c.labels?.ar ?? (isCategoryCustomized(c.id) ? c.name : translate('ar', `cat.${c.id}`, undefined, c.name))
    setEditing(c)
    setDraft({ name: english, nameAr: arabic, description: c.description, color: c.color, icon: c.icon })
    setModalOpen(true)
  }

  const save = () => {
    if (!draft.name.trim()) { toast(t('cat.nameRequired'), 'error'); return }
    const labels = { en: draft.name.trim(), ...(draft.nameAr.trim() ? { ar: draft.nameAr.trim() } : {}) }
    const displayName = categoryLabel(t, { id: editing?.id ?? '', name: labels.en, labels })
    if (editing) {
      updateCategory(editing.id, { name: labels.en, labels, description: draft.description, color: draft.color, icon: draft.icon })
      toast(t('cat.updated', { name: displayName }))
    } else {
      addCategory({ name: labels.en, labels, description: draft.description, color: draft.color, icon: draft.icon })
      toast(t('cat.created', { name: displayName }))
    }
    setModalOpen(false)
  }

  return (
    <main className="page">
      <PageHeader
        eyebrow={t('cat.taxonomy')}
        title={t('nav.categories')}
        description={t('cat.description')}
        actions={<Button variant="primary" icon="plus" onClick={() => guard('settings.categories.manage', openNew)}>{t('cat.new')}</Button>}
      />

      <div className="grid-dash-3">
        <Card title={t('cat.structure')}>
          <div className="stack-3">
            <div className="row-between"><span className="t-xs t-subtle">{t('cat.count')}</span><span className="t-sm t-num fw-600">{list.length}</span></div>
            <div className="row-between"><span className="t-xs t-subtle">{t('cat.classified')}</span><span className="t-sm t-num fw-600">{companies.filter((c) => !c.archived).length}</span></div>
            <div className="row-between"><span className="t-xs t-subtle">{t('dash.unclassified')}</span><Badge tone="success">0</Badge></div>
            <div className="divider" />
            <p className="t-xs t-subtle" style={{ lineHeight: 1.6 }}>
              {t('cat.shared')}
            </p>
          </div>
        </Card>
        <Card title={t('cat.distribution')}>
          <div className="stack-2">
            {list.map((c) => (
              <div key={c.id} className="row" style={{ gap: 9 }}>
                <span style={{ width: 8, height: 8, borderRadius: 3, background: c.color }} />
                <span className="t-xs t-muted flex-1">{categoryLabel(t, c)}</span>
                <span className="t-xs t-num">{c.count}</span>
              </div>
            ))}
          </div>
        </Card>
        <Card title={t('cat.rules')}>
          <div className="stack-3">
            {[
              t('cat.rule1'),
              t('cat.rule2'),
              t('cat.rule3'),
            ].map((r) => (
              <div key={r} className="row t-xs" style={{ gap: 8, alignItems: 'flex-start' }}>
                <Icon name="check" size={12} style={{ color: 'var(--success)', marginTop: 1 }} />
                <span className="t-muted">{r}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {list.length === 0 ? (
        <EmptyState icon="tags" title={t('cat.empty')} text={t('cat.emptyText')} action={<Button variant="primary" icon="plus" onClick={openNew}>{t('cat.new')}</Button>} />
      ) : (
        <div className="cat-grid">
          {list.map((c) => (
            <Card key={c.id} interactive>
              <div className="row" style={{ gap: 'var(--sp-3)', alignItems: 'flex-start' }}>
                <span className="company-card__mark" style={{ background: `color-mix(in oklab, ${c.color} 18%, transparent)`, color: c.color }}>
                  <Icon name={c.icon} size={15} />
                </span>
                <div className="grow">
                  <div className="row-between">
                    <span className="t-sm fw-600">{categoryLabel(t, c)}</span>
                    <Badge tone="neutral">{c.count}</Badge>
                  </div>
                  <p className="t-xs t-subtle" style={{ marginTop: 3, lineHeight: 1.55 }}>{categoryDesc(t, c) || t('details.noDescription')}</p>
                </div>
              </div>
              <div className="divider" style={{ margin: 'var(--sp-4) 0' }} />
              <div className="row-between">
                <div className="row gap-3">
                  <span className="t-2xs t-subtle">{c.color.toUpperCase()}</span>
                </div>
                <div className="row" style={{ gap: 2 }}>
                  <IconButton name="eye" label={t('cat.viewRecords', 'View {name} records').replace('{name}', categoryLabel(t, c))} size={14} onClick={() => navigate(`/companies?cat=${c.id}`)} />
                  <IconButton name="edit" label={t('action.edit')} size={14} onClick={() => openEdit(c)} />
                  <IconButton name="trash" label={t('action.delete')} size={14} onClick={() => setConfirm(c)} />
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? t('action.edit') : t('cat.new')}
        description={t('cat.modalDesc')}
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>{t('action.cancel')}</Button>
            <Button variant="primary" icon="check" onClick={() => guard('settings.categories.manage', save)}>{editing ? t('action.save') : t('action.create')}</Button>
          </>
        }
      >
        <div className="stack-4">
          <Field label={t('categories.nameEnglish', 'Name in English')} required htmlFor="cat-name-en">
            <input id="cat-name-en" className="input" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder={t('field.addPlaceholder')} autoFocus />
          </Field>
          <Field label={t('categories.nameArabic', 'Name in Arabic')} htmlFor="cat-name-ar">
            <input id="cat-name-ar" className="input" dir="rtl" value={draft.nameAr} onChange={(e) => setDraft({ ...draft, nameAr: e.target.value })} placeholder={t('categories.arabicOptional', 'Optional — falls back to English')} />
          </Field>
          <Field label={t('common.description')} htmlFor="cat-desc">
            <textarea id="cat-desc" className="textarea" rows={3} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
          </Field>
          <Field label={t('cat.color')} hint={t('cat.colorHint')}>
            <div className="swatch-row">
              {palette.map((p) => (
                <button
                  key={p}
                  className="swatch"
                  data-active={draft.color === p}
                  style={{ background: p }}
                  onClick={() => setDraft({ ...draft, color: p })}
                  aria-label={t('categories.selectColour', { color: p })}
                />
              ))}
            </div>
          </Field>
          <Field label={t('categories.iconLabel')}>
            <div className="icon-choice-row">
              {iconChoices.map((i) => (
                <button
                  key={i}
                  className="icon-choice"
                  data-active={draft.icon === i}
                  onClick={() => setDraft({ ...draft, icon: i })}
                  aria-label={t('categories.useIcon', { icon: t(`icon.${i}`, i) })}
                >
                  <Icon name={i} size={16} />
                </button>
              ))}
            </div>
          </Field>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirm)}
        title={t('cat.deleteTitle', { name: confirm?.name ?? '' })}
        body={confirm && confirm.count > 0
          ? `${confirm.count} records use this category. Reassign them before deleting — this action cannot be undone.`
          : 'This category has no records and can be deleted safely.'}
        confirmLabel={t('cat.delete')}
        onConfirm={() => {
          if (confirm) {
            const ok = removeCategory(confirm.id)
            if (ok) toast(t('cat.deleted', { name: confirm.name }), 'warning')
            else toast(t('cat.inUse', { n: confirm.count }), 'error')
          }
          setConfirm(null)
        }}
        onCancel={() => setConfirm(null)}
      />
    </main>
  )
}
