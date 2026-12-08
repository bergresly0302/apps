import { useMemo, useState } from 'react'
import { Button, Modal, useToast } from './ui/primitives'
import { Icon } from './ui/Icon'
import { useStore } from '../lib/store'
import { optionUsage, type CustomFieldDef } from '../lib/customFields'
import { useT } from '../lib/i18n'

/**
 * Manage options dialog (spec §12).
 *
 * One editable row per option: rename in place, remove a row, or add a new
 * one. Saving validates that no name is empty and none repeats (ignoring
 * case). Removing an option that companies already use asks for
 * confirmation first — the value stays on those records, it just stops
 * being offered for new selections. Changes apply to the whole workspace
 * and are saved permanently.
 */
type OptionRow = { id: string; label: string; original: string | null }

export function ManageOptionsDialog({
  def, onClose, onSave,
}: {
  def: CustomFieldDef
  onClose: () => void
  onSave: (options: string[], renames: Record<string, string>) => void
}) {
  const t = useT()
  const toast = useToast()
  const { companies } = useStore()
  const original = useMemo(() => def.options ?? [], [def])
  const [rows, setRows] = useState<OptionRow[]>(() => original.map((label, i) => ({ id: `saved-${i}`, label, original: label })))
  const [error, setError] = useState<string | null>(null)
  /* In-use options about to be removed, awaiting confirmation. */
  const [confirming, setConfirming] = useState<string[] | null>(null)

  const usage = useMemo(() => {
    const map = new Map<string, number>()
    for (const opt of original) map.set(opt, optionUsage(companies, def, opt))
    return map
  }, [companies, def, original])

  const setRow = (i: number, label: string) => {
    setRows((r) => r.map((x, j) => (j === i ? { ...x, label } : x)))
    setConfirming(null)
  }
  const removeRow = (i: number) => {
    setRows((r) => r.filter((_, j) => j !== i))
    setConfirming(null)
  }
  const addRow = () => setRows((r) => [...r, { id: `new-${Date.now()}-${r.length}`, label: '', original: null }])

  const save = () => {
    const cleaned = rows.map((o) => o.label.trim())
    if (cleaned.some((o) => !o)) {
      setError(t('options.empty'))
      return
    }
    const lower = cleaned.map((o) => o.toLowerCase())
    if (new Set(lower).size !== lower.length) {
      setError(t('options.duplicate'))
      return
    }
    setError(null)
    /* Options that were offered before but are gone now (removed or renamed). */
    const gone = original.filter((o) => !rows.some((row) => row.original === o))
    const inUse = gone.filter((o) => (usage.get(o) ?? 0) > 0)
    if (inUse.length && !confirming) {
      setConfirming(inUse)
      return
    }
    const renames = Object.fromEntries(rows.flatMap((row) => row.original && row.original !== row.label.trim() ? [[row.original, row.label.trim()]] : []))
    onSave(cleaned, renames)
    toast(t('options.saved').replace('{field}', t(`field.${def.key}`, def.label)))
    onClose()
  }

  const inUseCount = confirming
    ? confirming.reduce((n, o) => n + (usage.get(o) ?? 0), 0)
    : 0

  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      title={t('options.title')}
      description={t('options.subtitle').replace('{field}', t(`field.${def.key}`, def.label))}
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
              {t('options.inUseBody')
                .replace('{list}', confirming.join(', '))
                .replace('{n}', String(inUseCount))}
            </div>
          </div>
        )}

        <ul className="option-rows">
          {rows.map((row, i) => (
            <li key={row.id} className="option-row">
              <input
                className="input"
                value={row.label}
                autoFocus={i === rows.length - 1 && row.label === ''}
                placeholder={t('options.optionName')}
                aria-label={`${t('options.optionName')} ${i + 1}`}
                onChange={(e) => setRow(i, e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    save()
                  }
                }}
              />
              <button
                type="button"
                className="btn btn--ghost btn--sm option-add-btn"
                onClick={() => removeRow(i)}
                aria-label={`${t('options.remove')} ${row.label.trim() || `${i + 1}`}`}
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
