import { useMemo, useState } from 'react'
import { Button, Modal, useToast } from './ui/primitives'
import { Icon } from './ui/Icon'
import { useStore } from '../lib/store'
import { useT } from '../lib/i18n'

/**
 * Options management for the Category field.
 *
 * The company form's Category select is fed by the shared taxonomy, so this
 * dialog manages exactly that list: rename in place, add a new option, or
 * remove one. An option whose id is still referenced by records cannot be
 * removed — the dialog blocks it inline (reassign the records first, e.g. via
 * the Categories screen). Changes are store-backed and persist.
 */

const PALETTE = ['#2dd4bf', '#60a5fa', '#fbbf24', '#a78bfa', '#34d399', '#f87171', '#38bdf8', '#f472b6', '#94a3b8']

export function ManageCategoriesDialog({ onClose }: { onClose: () => void }) {
  const t = useT()
  const toast = useToast()
  const { categories, addCategory, updateCategory, removeCategory } = useStore()

  /* Local draft rows; committed in one pass on save, like the field options dialog. */
  const [rows, setRows] = useState<{ id: string; name: string; color: string; count: number; isNew?: boolean }[]>(
    () => categories.map((c) => ({ id: c.id, name: c.name, color: c.color, count: c.count })),
  )
  const [error, setError] = useState<string | null>(null)

  const original = useMemo(() => new Map(categories.map((c) => [c.id, c.name])), [categories])

  const setRow = (i: number, patch: Partial<{ name: string; color: string }>) => {
    setRows((r) => r.map((x, j) => (j === i ? { ...x, ...patch } : x)))
    setError(null)
  }
  const removeRow = (i: number) => {
    setRows((r) => r.filter((_, j) => j !== i))
    setError(null)
  }
  const addRow = () => {
    setRows((r) => [...r, { id: '', name: '', color: PALETTE[r.length % PALETTE.length], count: 0, isNew: true }])
    setError(null)
  }

  const save = () => {
    const cleaned = rows.map((r) => ({ ...r, name: r.name.trim() }))
    if (cleaned.some((r) => !r.name)) {
      setError(t('options.empty'))
      return
    }
    const lower = cleaned.map((r) => r.name.toLowerCase())
    if (new Set(lower).size !== lower.length) {
      setError(t('options.duplicate'))
      return
    }
    /* Validate removals before committing anything, so a blocked delete can't
       leave renames half-applied. */
    const kept = new Set(cleaned.filter((r) => !r.isNew).map((r) => r.id))
    for (const cat of categories) {
      if (!kept.has(cat.id) && cat.count > 0) {
        setError(t('cat.inUse', { n: cat.count }))
        return
      }
    }
    /* Commit renames in place (ids stay stable), then removals, then additions. */
    for (const row of cleaned) {
      if (!row.isNew && original.get(row.id) !== row.name) {
        updateCategory(row.id, { name: row.name })
      }
    }
    for (const cat of categories) {
      if (!kept.has(cat.id)) removeCategory(cat.id)
    }
    for (const row of cleaned) {
      if (row.isNew) addCategory({ name: row.name, color: row.color, icon: 'building' })
    }
    toast(t('options.saved', 'Options saved').replace('{field}', t('field.categoryId')))
    onClose()
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      title={t('options.title')}
      description={t('options.subtitle').replace('{field}', t('field.categoryId'))}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>{t('action.cancel')}</Button>
          <Button variant="primary" icon="check" onClick={save}>{t('action.saveOptions')}</Button>
        </>
      }
    >
      <div className="stack-4">
        <ul className="option-rows">
          {rows.map((row, i) => (
            <li key={row.id || `new-${i}`} className="option-row">
              <button
                type="button"
                className="cat-swatch"
                style={{ background: row.color }}
                title={t('cat.cycleColor', 'Next colour')}
                aria-label={t('cat.cycleColor', 'Next colour')}
                onClick={() => {
                  const idx = PALETTE.indexOf(row.color)
                  setRow(i, { color: PALETTE[(idx + 1) % PALETTE.length] })
                }}
              />
              <input
                className="input"
                value={row.name}
                autoFocus={row.isNew && row.name === ''}
                placeholder={t('options.optionName')}
                aria-label={`${t('options.optionName')} ${i + 1}`}
                onChange={(e) => setRow(i, { name: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    save()
                  }
                }}
              />
              {row.count > 0 && (
                <span className="t-2xs t-subtle nowrap">
                  {t('cat.inUseShort', { n: row.count })}
                </span>
              )}
              <button
                type="button"
                className="btn btn--ghost btn--sm option-add-btn"
                disabled={row.count > 0}
                title={row.count > 0 ? t('cat.inUse', { n: row.count }) : t('options.remove')}
                onClick={() => removeRow(i)}
                aria-label={`${t('options.remove')} ${row.name.trim() || `${i + 1}`}`}
              >
                <Icon name="trash" size={12} />
                {t('options.remove')}
              </button>
            </li>
          ))}
        </ul>

        <div>
          <Button variant="ghost" size="sm" icon="plus" onClick={addRow}>{t('options.add')}</Button>
        </div>

        {error && (
          <span className="field__error" role="alert">
            <Icon name="warning" size={11} />
            {error}
          </span>
        )}

        <p className="t-2xs t-subtle">{t('options.scope')}</p>
      </div>
    </Modal>
  )
}
