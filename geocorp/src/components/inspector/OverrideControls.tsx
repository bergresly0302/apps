import { useState } from 'react'
import clsx from 'clsx'
import { Button, Toggle, useToast } from '../ui/primitives'
import { Icon } from '../ui/Icon'
import { useStore } from '../../lib/store'
import { useT } from '../../lib/i18n'
import { UI_TARGET_MAP, pruneOverrides, type ElementStyleOverride, type UiTarget } from '../../lib/uiOverrides'

const HEX6 = /^#[0-9a-fA-F]{6}$/
const WEIGHTS = [400, 500, 600, 700, 800] as const

const activeCount = (target: UiTarget, overrides: ReturnType<typeof useStore>['uiOverrides']) => {
  const o = overrides[target.key]
  if (!o) return 0
  return Object.keys(pruneOverrides({ [target.key]: o })[target.key] ?? {}).length
}

const swatch = (v: unknown) => (typeof v === 'string' && HEX6.test(v) ? v : '#caa25a')

const SummaryDots = ({ target }: { target: UiTarget }) => {
  const { uiOverrides } = useStore()
  const o = uiOverrides[target.key]
  const color = typeof o?.color === 'string' && o.color ? o.color : null
  const background = typeof o?.background === 'string' && o.background ? o.background : null
  return (
    <span className="ovr-row__summary">
      {o?.hidden && <Icon name="eyeOff" size={13} style={{ color: 'var(--danger)' }} />}
      {color && <span className="ovr-dot" style={{ background: color }} title={color} />}
      {background && <span className="ovr-dot" style={{ background, borderRadius: 4 }} title={background} />}
    </span>
  )
}

/** The per-family property editor shared by the Settings list and the inspector. */
export function ElementControls({ target }: { target: UiTarget }) {
  const t = useT()
  const toast = useToast()
  const { uiOverrides, setUiOverride, resetUiOverride } = useStore()
  const o = uiOverrides[target.key] ?? {}
  const has = (p: string) => target.props.includes(p as never)

  const clearProp = (prop: 'color' | 'background' | 'fontWeight' | 'fontSize' | 'padding' | 'radius') =>
    setUiOverride(target.key, { [prop]: prop === 'fontWeight' || prop === 'fontSize' || prop === 'padding' || prop === 'radius' ? '' : '' })

  const number = (v: unknown) => (typeof v === 'number' && !Number.isNaN(v) ? v : '')

  return (
    <>
      <div className="ovr-row__body">
        {has('color') && (
          <div className="ovr-field">
            <span className="ovr-label">{t('ui.color', 'Text color')}</span>
            <div className="ovr-color">
              <input
                type="color"
                aria-label={t('ui.color', 'Text color')}
                value={swatch(o.color)}
                onChange={(e) => setUiOverride(target.key, { color: e.target.value })}
              />
              {typeof o.color === 'string' && o.color !== '' && (
                <button type="button" className="ovr-clear" aria-label={t('ui.clear', 'Reset')} onClick={() => clearProp('color')}>
                  <Icon name="x" size={12} />
                </button>
              )}
            </div>
          </div>
        )}

        {has('background') && (
          <div className="ovr-field">
            <span className="ovr-label">{t('ui.background', 'Background')}</span>
            <div className="ovr-color">
              <input
                type="color"
                aria-label={t('ui.background', 'Background')}
                value={swatch(o.background)}
                onChange={(e) => setUiOverride(target.key, { background: e.target.value })}
              />
              {typeof o.background === 'string' && o.background !== '' && (
                <button type="button" className="ovr-clear" aria-label={t('ui.clear', 'Reset')} onClick={() => clearProp('background')}>
                  <Icon name="x" size={12} />
                </button>
              )}
            </div>
          </div>
        )}

        {has('fontWeight') && (
          <div className="ovr-field">
            <span className="ovr-label">{t('ui.fontWeight', 'Font weight')}</span>
            <div className="ovr-select">
              <select
                aria-label={t('ui.fontWeight', 'Font weight')}
                value={o.fontWeight === '' || o.fontWeight === undefined ? '' : String(o.fontWeight)}
                onChange={(e) => setUiOverride(target.key, { fontWeight: e.target.value === '' ? '' : Number(e.target.value) })}
              >
                <option value="">{t('ui.default', 'Default')}</option>
                {WEIGHTS.map((w) => <option key={w} value={w}>{w}</option>)}
              </select>
            </div>
          </div>
        )}

        {has('fontSize') && (
          <div className="ovr-field">
            <span className="ovr-label">{t('ui.fontSize', 'Font size')}</span>
            <div className="ovr-number">
              <input
                type="number" min={9} max={48} step={1}
                aria-label={t('ui.fontSize', 'Font size')}
                value={number(o.fontSize)}
                placeholder="—"
                onChange={(e) => setUiOverride(target.key, { fontSize: e.target.value === '' ? '' : Number(e.target.value) })}
              />
              <em>px</em>
            </div>
          </div>
        )}

        {has('width') && (
          <div className="ovr-field">
            <span className="ovr-label">{t('ui.width', 'Width')}</span>
            <div className="ovr-number">
              <input
                type="number" min={0} max={2400} step={1}
                aria-label={t('ui.width', 'Width')}
                value={number(o.width)}
                placeholder="—"
                onChange={(e) => setUiOverride(target.key, { width: e.target.value === '' ? '' : Number(e.target.value) })}
              />
              <em>px</em>
            </div>
          </div>
        )}

        {has('height') && (
          <div className="ovr-field">
            <span className="ovr-label">{t('ui.height', 'Height')}</span>
            <div className="ovr-number">
              <input
                type="number" min={0} max={2400} step={1}
                aria-label={t('ui.height', 'Height')}
                value={number(o.height)}
                placeholder="—"
                onChange={(e) => setUiOverride(target.key, { height: e.target.value === '' ? '' : Number(e.target.value) })}
              />
              <em>px</em>
            </div>
          </div>
        )}

        {has('padding') && (
          <div className="ovr-field">
            <span className="ovr-label">{t('ui.padding', 'Padding')}</span>
            <div className="ovr-number">
              <input
                type="number" min={0} max={48} step={1}
                aria-label={t('ui.padding', 'Padding')}
                value={number(o.padding)}
                placeholder="—"
                onChange={(e) => setUiOverride(target.key, { padding: e.target.value === '' ? '' : Number(e.target.value) })}
              />
              <em>px</em>
            </div>
          </div>
        )}

        {has('marginTop') && (
          <div className="ovr-field">
            <span className="ovr-label">{t('ui.topOffset', 'Top offset')}</span>
            <div className="ovr-number">
              <input
                type="number" min={0} max={400} step={1}
                aria-label={t('ui.topOffset', 'Top offset')}
                value={number(o.marginTop)}
                placeholder="—"
                onChange={(e) => setUiOverride(target.key, { marginTop: e.target.value === '' ? '' : Number(e.target.value) })}
              />
              <em>px</em>
            </div>
          </div>
        )}

        {has('marginRight') && (
          <div className="ovr-field">
            <span className="ovr-label">{t('ui.rightOffset', 'Right offset')}</span>
            <div className="ovr-number">
              <input
                type="number" min={0} max={400} step={1}
                aria-label={t('ui.rightOffset', 'Right offset')}
                value={number(o.marginRight)}
                placeholder="—"
                onChange={(e) => setUiOverride(target.key, { marginRight: e.target.value === '' ? '' : Number(e.target.value) })}
              />
              <em>px</em>
            </div>
          </div>
        )}

        {has('radius') && (
          <div className="ovr-field">
            <span className="ovr-label">{t('ui.radius', 'Corner radius')}</span>
            <div className="ovr-number">
              <input
                type="number" min={0} max={40} step={1}
                aria-label={t('ui.radius', 'Corner radius')}
                value={number(o.radius)}
                placeholder="—"
                onChange={(e) => setUiOverride(target.key, { radius: e.target.value === '' ? '' : Number(e.target.value) })}
              />
              <em>px</em>
            </div>
          </div>
        )}

        {has('minWidth') && (
          <div className="ovr-field">
            <span className="ovr-label">{t('ui.minWidth', 'Min width (touch)')}</span>
            <div className="ovr-number">
              <input
                type="number" min={0} max={400} step={1}
                aria-label={t('ui.minWidth', 'Min width (touch)')}
                value={number(o.minWidth)}
                placeholder="—"
                onChange={(e) => setUiOverride(target.key, { minWidth: e.target.value === '' ? '' : Number(e.target.value) })}
              />
              <em>px</em>
            </div>
          </div>
        )}

        {has('minHeight') && (
          <div className="ovr-field">
            <span className="ovr-label">{t('ui.minHeight', 'Min height (touch)')}</span>
            <div className="ovr-number">
              <input
                type="number" min={0} max={400} step={1}
                aria-label={t('ui.minHeight', 'Min height (touch)')}
                value={number(o.minHeight)}
                placeholder="—"
                onChange={(e) => setUiOverride(target.key, { minHeight: e.target.value === '' ? '' : Number(e.target.value) })}
              />
              <em>px</em>
            </div>
          </div>
        )}

        {has('gap') && (
          <div className="ovr-field">
            <span className="ovr-label">{t('ui.gap', 'Gap (spacing)')}</span>
            <div className="ovr-number">
              <input
                type="number" min={0} max={96} step={1}
                aria-label={t('ui.gap', 'Gap (spacing)')}
                value={number(o.gap)}
                placeholder="—"
                onChange={(e) => setUiOverride(target.key, { gap: e.target.value === '' ? '' : Number(e.target.value) })}
              />
              <em>px</em>
            </div>
          </div>
        )}

        {has('align') && (
          <div className="ovr-field">
            <span className="ovr-label">{t('ui.align', 'Alignment')}</span>
            <div className="ovr-select">
              <select
                aria-label={t('ui.align', 'Alignment')}
                value={o.align ?? ''}
                onChange={(e) => setUiOverride(target.key, { align: e.target.value as ElementStyleOverride['align'] })}
              >
                <option value="">{t('ui.default', 'Default')}</option>
                <option value="flex-start">{t('ui.alignStart', 'Start')}</option>
                <option value="center">{t('ui.alignCenter', 'Center')}</option>
                <option value="flex-end">{t('ui.alignEnd', 'End')}</option>
                <option value="stretch">{t('ui.alignStretch', 'Stretch')}</option>
              </select>
            </div>
          </div>
        )}

        {has('iconSize') && (
          <div className="ovr-field">
            <span className="ovr-label">{t('ui.iconSize', 'Icon size')}</span>
            <div className="ovr-number">
              <input
                type="number" min={6} max={64} step={1}
                aria-label={t('ui.iconSize', 'Icon size')}
                value={number(o.iconSize)}
                placeholder="—"
                onChange={(e) => setUiOverride(target.key, { iconSize: e.target.value === '' ? '' : Number(e.target.value) })}
              />
              <em>px</em>
            </div>
          </div>
        )}

        {has('hidden') && (
          <div className="ovr-field" style={{ gridColumn: '1 / -1' }}>
            <Toggle
              checked={Boolean(o.hidden)}
              onChange={(v) => setUiOverride(target.key, { hidden: v })}
              label={t('ui.hidden', 'Hide this element everywhere')}
            />
          </div>
        )}
      </div>

      <div className="ovr-row__foot">
        <span className="ovr-count" data-active={activeCount(target, uiOverrides) > 0}>
          <Icon name="check" size={12} />
          {activeCount(target, uiOverrides) > 0
            ? t('ui.overridesActive', { n: activeCount(target, uiOverrides) }, '{n} override(s) active')
            : t('ui.noOverrides', 'No overrides — using the theme defaults')}
        </span>
        <Button
          size="sm" variant="ghost" icon="x"
          disabled={activeCount(target, uiOverrides) === 0}
          onClick={() => { resetUiOverride(target.key); toast(t('ui.elementReset'), 'info') }}
        >
          {t('ui.resetElement', 'Reset this element')}
        </Button>
      </div>
    </>
  )
}

/** Accordion row used in the Settings → Interface list. */
export function OverrideAccordion({ target }: { target: UiTarget }) {
  const t = useT()
  const { uiOverrides } = useStore()
  const [open, setOpen] = useState(false)
  const active = activeCount(target, uiOverrides)
  const hidden = Boolean(uiOverrides[target.key]?.hidden)
  return (
    <div
      className={clsx('ovr-row', open && 'ovr-row--open')}
      data-open={open}
      data-hidden={hidden}
    >
      <button type="button" className="ovr-row__head" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <Icon name="chevron" size={14} className="ovr-row__chev" />
        <span className="ovr-row__name">{t(target.i18n, target.fallback)}</span>
        {active > 0 && <span className="field-admin__tag">{active}</span>}
        <SummaryDots target={target} />
      </button>
      {open && <ElementControls target={target} />}
    </div>
  )
}

export { UI_TARGET_MAP }
