import { useEffect, useMemo, useState } from 'react'
import { Button, Modal, useToast } from './ui/primitives'
import { Icon } from './ui/Icon'
import { useStore } from '../lib/store'
import { useT, languageLoaded, loadLanguage } from '../lib/i18n'
import { categoryLabelForLanguage } from '../lib/categoryLabels'

const PALETTE = ['#2dd4bf', '#60a5fa', '#fbbf24', '#a78bfa', '#34d399', '#f87171', '#38bdf8', '#f472b6', '#94a3b8']
type CategoryRow = { id: string; en: string; ar: string; color: string; count: number; isNew?: boolean }

/** Shared category list editor with stable IDs and localized display labels. */
export function ManageCategoriesDialog({ onClose }: { onClose: () => void }) {
  const t = useT()
  const toast = useToast()
  const { categories, addCategory, updateCategory, removeCategory } = useStore()
  const [rows, setRows] = useState<CategoryRow[]>([])
  const [ready, setReady] = useState(languageLoaded('ar'))
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!languageLoaded('ar')) {
      loadLanguage('ar').catch(() => undefined).finally(() => setReady(true))
    } else setReady(true)
  }, [])

  useEffect(() => {
    if (!ready) return
    setRows(categories.map((category) => ({
      id: category.id,
      en: categoryLabelForLanguage(category, 'en'),
      ar: categoryLabelForLanguage(category, 'ar'),
      color: category.color,
      count: category.count,
    })))
  }, [categories, ready])

  const original = useMemo(() => new Map(categories.map((category) => [category.id, category])), [categories])
  const setRow = (i: number, patch: Partial<Pick<CategoryRow, 'en' | 'ar' | 'color'>>) => {
    setRows((rows) => rows.map((row, j) => j === i ? { ...row, ...patch } : row))
    setError(null)
  }
  const removeRow = (i: number) => { setRows((rows) => rows.filter((_, j) => j !== i)); setError(null) }
  const addRow = () => setRows((rows) => [...rows, { id: '', en: '', ar: '', color: PALETTE[rows.length % PALETTE.length], count: 0, isNew: true }])

  const save = () => {
    const cleaned = rows.map((row) => ({ ...row, en: row.en.trim(), ar: row.ar.trim() }))
    if (cleaned.some((row) => !row.en)) { setError(t('options.empty')); return }
    for (const lang of ['en', 'ar'] as const) {
      const labels = cleaned.map((row) => (row[lang] || row.en).toLowerCase())
      if (new Set(labels).size !== labels.length) { setError(t('options.duplicate')); return }
    }
    const kept = new Set(cleaned.filter((row) => !row.isNew).map((row) => row.id))
    for (const category of categories) {
      if (!kept.has(category.id) && category.count > 0) { setError(t('cat.inUse', { n: category.count })); return }
    }
    for (const row of cleaned) {
      const labels = { en: row.en, ...(row.ar ? { ar: row.ar } : {}) }
      if (row.isNew) addCategory({ name: row.en, labels, color: row.color, icon: 'building' })
      else {
        const old = original.get(row.id)
        if (old && (old.name !== row.en || old.labels?.en !== labels.en || old.labels?.ar !== labels.ar || old.color !== row.color)) {
          updateCategory(row.id, { name: row.en, labels, color: row.color })
        }
      }
    }
    for (const category of categories) if (!kept.has(category.id)) removeCategory(category.id)
    toast(t('options.saved', 'Options saved').replace('{field}', t('field.categoryId')))
    onClose()
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={t('options.title')}
      description={t('categories.localizedSubtitle', 'Edit category labels in English and Arabic. IDs stay stable, so records, filters and exports remain linked.')}
      footer={<><Button variant="ghost" onClick={onClose}>{t('action.cancel')}</Button><Button variant="primary" icon="check" onClick={save}>{t('action.saveOptions')}</Button></>}
    >
      <div className="stack-4">
        <div className="row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto auto', gap: 8, paddingInline: 38 }}>
          <span className="t-2xs t-subtle">{t('language.english', 'English')}</span>
          <span className="t-2xs t-subtle">{t('language.arabic', 'Arabic')}</span><span /><span />
        </div>
        <ul className="option-rows">
          {rows.map((row, i) => (
            <li key={row.id || `new-${i}`} className="option-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto auto', gap: 8 }}>
              <input className="input" value={row.en} autoFocus={row.isNew && !row.en} placeholder={t('categories.nameEnglish', 'Name in English')} aria-label={`${t('categories.nameEnglish', 'Name in English')} ${i + 1}`} onChange={(e) => setRow(i, { en: e.target.value })} />
              <input className="input" dir="rtl" value={row.ar} placeholder={t('categories.nameArabic', 'Name in Arabic')} aria-label={`${t('categories.nameArabic', 'Name in Arabic')} ${i + 1}`} onChange={(e) => setRow(i, { ar: e.target.value })} />
              <button type="button" className="cat-swatch" style={{ background: row.color }} title={t('cat.cycleColor', 'Next colour')} aria-label={t('cat.cycleColor', 'Next colour')} onClick={() => { const idx = PALETTE.indexOf(row.color); setRow(i, { color: PALETTE[(idx + 1) % PALETTE.length] }) }} />
              {row.count > 0 ? <span className="t-2xs t-subtle nowrap">{t('cat.inUseShort', { n: row.count })}</span> : <button type="button" className="btn btn--ghost btn--sm option-add-btn" onClick={() => removeRow(i)} aria-label={`${t('options.remove')} ${row.en || i + 1}`}><Icon name="trash" size={12} />{t('options.remove')}</button>}
            </li>
          ))}
        </ul>
        {!ready && <p className="t-xs t-subtle">{t('common.loading', 'Loading translations…')}</p>}
        <div><Button variant="ghost" size="sm" icon="plus" onClick={addRow}>{t('options.add')}</Button></div>
        {error && <span className="field__error" role="alert"><Icon name="warning" size={11} />{error}</span>}
        <p className="t-2xs t-subtle">{t('options.scope')}</p>
      </div>
    </Modal>
  )
}
