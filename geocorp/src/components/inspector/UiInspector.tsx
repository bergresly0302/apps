import { useCallback, useEffect, useRef, useState } from 'react'
import { Button } from '../ui/primitives'
import { Icon } from '../ui/Icon'
import { useStore } from '../../lib/store'
import { useT } from '../../lib/i18n'
import { UI_TARGET_MAP, uiTargetForClosest, pruneOverrides } from '../../lib/uiOverrides'
import { ElementControls } from './OverrideControls'

/**
 * The in-app visual inspector: pick any element family on a live screen and
 * edit it without leaving the page. Settings → Interface holds the same
 * registry as a list; this is the "click it and see it" surface.
 *
 * While picking, clicks are captured before they reach the app (capture
 * phase) so navigation cannot fire; Esc cancels. Selection opens the same
 * property editor used in Settings. Changes apply immediately and persist on
 * this device; nothing here touches company data.
 */
export function UiInspector() {
  const t = useT()
  const { can, uiOverrides } = useStore()
  const allowed = can('settings.appearance.manage')

  const [picking, setPicking] = useState(false)
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const [hoverKey, setHoverKey] = useState<string | null>(null)

  const outlineRef = useRef<HTMLDivElement>(null)
  const tagRef = useRef<HTMLDivElement>(null)
  const hoverElRef = useRef<Element | null>(null)

  const overrideCount = Object.keys(pruneOverrides(uiOverrides)).length

  const placeOutline = useCallback((el: Element | null) => {
    const outline = outlineRef.current
    const tag = tagRef.current
    if (!outline || !tag) return
    if (!el) { outline.style.opacity = '0'; tag.style.opacity = '0'; return }
    const rect = el.getBoundingClientRect()
    outline.style.opacity = '1'
    outline.style.left = `${rect.left - 2}px`
    outline.style.top = `${rect.top - 2}px`
    outline.style.width = `${rect.width + 4}px`
    outline.style.height = `${rect.height + 4}px`
    tag.style.opacity = '1'
    tag.style.left = `${Math.max(4, rect.left)}px`
    tag.style.top = `${Math.max(4, rect.top - 22)}px`
  }, [])

  /* Capture-phase interception while picking. */
  useEffect(() => {
    if (!picking) return
    document.documentElement.classList.add('ui-picking')

    const onMove = (e: MouseEvent) => {
      const target = e.target
      if (target instanceof Element && target.closest('.ui-inspect-fab, .ui-inspect-panel')) {
        hoverElRef.current = null
        setHoverKey(null)
        placeOutline(null)
        return
      }
      const family = uiTargetForClosest(target)
      const el = family && target instanceof Element ? target.closest(family.selector) : null
      hoverElRef.current = el
      setHoverKey(family?.key ?? null)
      placeOutline(el)
    }

    const onClick = (e: MouseEvent) => {
      if (e.target instanceof Element && e.target.closest('.ui-inspect-fab, .ui-inspect-panel')) return
      e.preventDefault()
      e.stopPropagation()
      const family = uiTargetForClosest(e.target)
      if (family) {
        setSelectedKey(family.key)
        setPicking(false)
        placeOutline(null)
        setHoverKey(null)
      }
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); setPicking(false); placeOutline(null); setHoverKey(null) }
    }

    const onScrollOrResize = () => placeOutline(hoverElRef.current)

    document.addEventListener('mousemove', onMove, true)
    document.addEventListener('click', onClick, true)
    document.addEventListener('keydown', onKey, true)
    window.addEventListener('scroll', onScrollOrResize, true)
    window.addEventListener('resize', onScrollOrResize)
    return () => {
      document.documentElement.classList.remove('ui-picking')
      document.removeEventListener('mousemove', onMove, true)
      document.removeEventListener('click', onClick, true)
      document.removeEventListener('keydown', onKey, true)
      window.removeEventListener('scroll', onScrollOrResize, true)
      window.removeEventListener('resize', onScrollOrResize)
    }
  }, [picking, placeOutline])

  if (!allowed) return null

  const selected = selectedKey ? UI_TARGET_MAP[selectedKey] : null

  return (
    <>
      <button
        type="button"
        className="ui-inspect-fab"
        data-active={picking}
        aria-pressed={picking}
        title={t('inspector.toggle', 'Customize this screen — click any element to edit it')}
        onClick={() => { setPicking((v) => !v); if (!picking) setSelectedKey(null) }}
      >
        <Icon name={picking ? 'target' : 'eyedropper'} size={15} />
        <span>{picking ? t('inspector.cancel', 'Picking… Esc') : t('inspector.fab', 'Customize UI')}</span>
        {overrideCount > 0 && !picking && <span className="ui-inspect-fab__count">{overrideCount}</span>}
      </button>

      {/* Floating outline + family tag while hovering in pick mode */}
      <div ref={outlineRef} className="ui-inspect-outline" aria-hidden="true" style={{ opacity: 0 }} />
      <div ref={tagRef} className="ui-inspect-tag" aria-hidden="true" style={{ opacity: 0 }}>
        {hoverKey ? t(UI_TARGET_MAP[hoverKey].i18n, UI_TARGET_MAP[hoverKey].fallback) : ''}
      </div>

      {/* Pick-mode hint */}
      {picking && (
        <div className="ui-inspect-tag" style={{ position: 'fixed', top: 12, insetInlineStart: '50%', transform: 'translateX(-50%)', opacity: 1, padding: '6px 14px', fontSize: 11, borderRadius: 999 }}>
          {t('inspector.hint', 'Click any element to customize it · Esc to cancel')}
        </div>
      )}

      {selected && !picking && (
        <div className="ui-inspect-panel" role="dialog" aria-label={t(selected.i18n, selected.fallback)}>
          <div className="ui-inspect-panel__head">
            <Icon name="grid" size={16} />
            <span className="ui-inspect-panel__title">{t(selected.i18n, selected.fallback)}</span>
            <Button size="sm" variant="ghost" icon="refresh" onClick={() => setPicking(true)}>
              {t('inspector.pickAnother', 'Pick another')}
            </Button>
            <button type="button" className="icon-btn" aria-label={t('common.close', 'Close')} onClick={() => setSelectedKey(null)}>
              <Icon name="x" size={15} />
            </button>
          </div>
          <div className="ui-inspect-panel__body">
            <ElementControls target={selected} />
          </div>
        </div>
      )}
    </>
  )
}
