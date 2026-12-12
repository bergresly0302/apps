import { useEffect, useMemo, useState } from 'react'
import { Button, Modal, useToast } from './ui/primitives'
import { Icon } from './ui/Icon'
import { useStore } from '../lib/store'
import { localizedOptionLabel, optionUsage, type CustomFieldDef } from '../lib/customFields'
import { languageLoaded, loadLanguage, useT } from '../lib/i18n'

/**
 * Edit stable option values and their English/Arabic display labels. Record
 * values remain stable across language changes; renaming a stored value still
 * migrates existing records, while localized labels are applied everywhere.
 */
type OptionRow = { id: string; value: string; original: string | null; en: string; ar: string }

export function ManageOptionsDialog({
  def, onClose, onSave,
}: {
  def: CustomFieldDef
  onClose: () => void
  onSave: (options: string[], renames: Record<string, string>, localizedLabels: Record<string, Partial<Record<'en' | 'ar', string>>>) => void
}) {
  const t = useT()
  const toast = useToast()
  const { companies } = useStore()
  const original = useMemo(() => def.options ?? [], [def])
  const [rows, setRows] = useState<OptionRow[]>([])
  const [translationsReady, setTranslationsReady] = useState(languageLoaded('ar'))
  const [error, setError] = useState<string | null>(null)
  const [confirming, setConfirming] = useState<string[] | null>(null)

  useEffect(() => {
    if (languageLoaded('ar')) { setTranslationsReady(true); return }
    let live = true
    loadLanguage('ar').then(() => { if (live) setTranslationsReady(true) }).catch(() => { if (live) setTranslationsReady(true) })
    return () => { live = false }
  }, [])

  useEffect(() => {
    if (!translationsReady) return
    setRows(original.map((value, i) => {
      const identity = def.key === 'statusId' ? def.optionValues?.[value] ?? value : value
      return {
        id: `saved-${i}`,
        value,
        original: value,
        en: localizedOptionLabel(def, identity, 'en'),
        ar: localizedOptionLabel(def, identity, 'ar'),
      }
    }))
  }, [def, original, translationsReady])

  const usage = useMemo(() => {
    const map = new Map<string, number>()
    for (const opt of original) map.set(opt, optionUsage(companies, def, opt))
    return map
  }, [companies, def, original])

  const setRow = (i: number, patch: Partial<Pick<OptionRow, 'value' | 'en' | 'ar'>>) => {
    setRows((r) => r.map((x, j) => (j === i ? { ...x, ...patch } : x)))
    setConfirming(null)
    setError(null)
  }
  const removeRow = (i: number) => {
    setRows((r) => r.filter((_, j) => j !== i))
    setConfirming(null)
  }
  const addRow = () => setRows((r) => [...r, { id: `new-${Date.now()}-${r.length}`, value: '', original: null, en: '', ar: '' }])

  const save = () => {
    const cleaned = rows.map((row) => ({ ...row, value: row.value.trim(), en: row.en.trim(), ar: row.ar.trim() }))
    if (cleaned.some((row) => !row.value || !row.en)) {
      setError(t('options.empty'))
      return
    }
    const lower = cleaned.map((row) => row.value.toLowerCase())
    if (new Set(lower).size !== lower.length) {
      setError(t('options.duplicate'))
      return
    }
    setError(null)
    const gone = original.filter((value) => !rows.some((row) => row.original === value))
    const inUse = gone.filter((value) => (usage.get(value) ?? 0) > 0)
    if (inUse.length && !confirming) {
      setConfirming(inUse)
      return
    }
    const renames = Object.fromEntries(cleaned.flatMap((row) => row.original && row.original !== row.value ? [[row.original, row.value]] : []))
    const labels = Object.fromEntries(cleaned.map((row) => [row.value, { en: row.en, ...(row.ar ? { ar: row.ar } : {}) }]))
    onSave(cleaned.map((row) => row.value), renames, labels)
    toast(t('options.saved').replace('{field}', t(`field.${def.key}`, def.label)))
    onClose()
  }

  const inUseCount = confirming ? confirming.reduce((n, value) => n + (usage.get(value) ?? 0), 0) : 0

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={t('options.title')}
      description={t('options.localizedSubtitle', 'Edit the stored value and its English and Arabic labels. Labels update throughout the app.')}
      footer={
        confirming ? (
          <>
            <Button variant="ghost" onClick={() => setConfirming(null)}>{t('options.keepOptions')}</Button>
            <Button variant="danger" icon="trash" onClick={save}>{t('options.removeAnyway')}</Button>
          </>
        ) : (
          <>
            <Button variant="ghost" onClick={onClose}>{t('action.cancel')}</Button>
            <Button variant="primary" icon="check" onClick={save}>{t('action.saveOptions')}</Button>
          </>
        )
      }
    >
      <div className="stack-4">
        {confirming && (
          <div className="banner" data-tone="warning" role="alert">
            <Icon name="warning" size={15} />
            <div className="flex-1">
              <strong>{t('options.inUseTitle')}</strong>{' '}
              {t('options.inUseBody').replace('{list}', confirming.join(', ')).replace('{n}', String(inUseCount))}
            </div>
          </div>
        )}

        <div className="row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: 8, paddingInline: 38 }}>
          <span className="t-2xs t-subtle">{t('options.storedValue', 'Stored value')}</span>
          <span className="t-2xs t-subtle">{t('language.english', 'English')}</span>
          <span className="t-2xs t-subtle">{t('language.arabic', 'Arabic')}</span>
          <span />
        </div>
        <ul className="option-rows">
          {rows.map((row, i) => (
            <li key={row.id} className="option-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: 8 }}>
              <input className="input" value={row.value} autoFocus={i === rows.length - 1 && !row.value} placeholder={t('options.storedValue', 'Stored value')} aria-label={`${t('options.storedValue', 'Stored value')} ${i + 1}`} onChange={(e) => setRow(i, { value: e.target.value })} />
              <input className="input" value={row.en} placeholder={t('language.english', 'English')} aria-label={`${t('language.english', 'English')} ${i + 1}`} onChange={(e) => setRow(i, { en: e.target.value })} />
              <input className="input" value={row.ar} placeholder={t('language.arabic', 'Arabic')} aria-label={`${t('language.arabic', 'Arabic')} ${i + 1}`} dir="rtl" onChange={(e) => setRow(i, { ar: e.target.value })} />
              <button type="button" className="btn btn--ghost btn--sm option-add-btn" onClick={() => removeRow(i)} aria-label={`${t('options.remove')} ${row.value.trim() || `${i + 1}`}`}><Icon name="trash" size={12} />{t('options.remove')}</button>
            </li>
          ))}
        </ul>

        {!translationsReady && <p className="t-xs t-subtle">{t('common.loading', 'Loading translations…')}</p>}
        <div><Button variant="ghost" size="sm" icon="plus" onClick={addRow}>{t('options.add')}</Button></div>
        {error && <span className="field__error" role="alert"><Icon name="warning" size={11} />{error}</span>}
        <p className="t-2xs t-subtle">{t('options.scope')}</p>
      </div>
    </Modal>
  )
}
