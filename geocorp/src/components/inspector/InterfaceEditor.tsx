import { useState } from 'react'
import { Button, ConfirmDialog, useToast } from '../ui/primitives'
import { useStore } from '../../lib/store'
import { useT } from '../../lib/i18n'
import { UI_TARGETS, pruneOverrides } from '../../lib/uiOverrides'
import { OverrideAccordion, ElementControls } from './OverrideControls'

/**
 * Settings → Interface — the central list of whole-app element overrides.
 * Every family in the registry can be styled or hidden; changes apply live
 * on every screen (including this one) and persist on this device.
 */
export function InterfaceEditor() {
  const t = useT()
  const toast = useToast()
  const { uiOverrides, resetUiOverrides } = useStore()
  const [confirmAll, setConfirmAll] = useState(false)
  const totalActive = Object.keys(pruneOverrides(uiOverrides)).length

  return (
    <div className="stack-4">
      <div className="row-between gap-3">
        <p className="t-xs t-subtle flex-1">{t('ui.listDesc')}</p>
        <Button
          size="sm" variant="ghost" icon="refresh" disabled={totalActive === 0}
          onClick={() => setConfirmAll(true)}
        >
          {t('ui.resetAll', 'Reset all')}
        </Button>
      </div>

      <div className="ovr-list">
        {UI_TARGETS.map((target) => <OverrideAccordion key={target.key} target={target} />)}
      </div>

      <ConfirmDialog
        open={confirmAll}
        tone="danger"
        title={t('ui.resetAllTitle', 'Reset every interface override?')}
        body={t('ui.resetAllBody', 'All customized elements return to the theme defaults. Theme colors, density and layout preferences are not touched.')}
        confirmLabel={t('ui.resetAllCta', 'Reset everything')}
        onConfirm={() => { resetUiOverrides(); setConfirmAll(false); toast(t('ui.allReset'), 'info') }}
        onCancel={() => setConfirmAll(false)}
      />
    </div>
  )
}

/** Compact editor used by the in-app inspector for the selected family. */
export function InspectorTargetControls({ targetKey }: { targetKey: string }) {
  const target = UI_TARGETS.find((t2) => t2.key === targetKey)
  if (!target) return null
  return <ElementControls target={target} />
}
