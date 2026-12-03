/**
 * Global UI overrides — a central configuration layer for the whole app.
 *
 * The design system is token-driven, so global theme changes work through CSS
 * variables (see `data-*` attributes on <html>, set by the Appearance page).
 * This module adds the *element* layer on top: an administrator can pick any
 * component family in the running app (primary buttons, sidebar, inputs…)
 * and override its colors, typography, padding, radius or visibility. The
 * overrides are stored on this device and applied as one generated style
 * sheet (`#geocorp-ui-overrides`) with `!important` — deliberately the last
 * word, like any admin override should be.
 *
 * Nothing here touches company data; overrides are pure presentation.
 */

export type ElementStyleOverride = {
  color?: string
  background?: string
  fontWeight?: number | ''
  fontSize?: number | ''
  padding?: number | ''
  /** Top / right offsets (physical — survives the RTL flip). */
  marginTop?: number | ''
  marginRight?: number | ''
  /** Explicit size. */
  width?: number | ''
  height?: number | ''
  radius?: number | ''
  /** Larger touch targets. */
  minWidth?: number | ''
  minHeight?: number | ''
  /** Spacing & alignment (flex-capable elements). */
  gap?: number | ''
  align?: 'flex-start' | 'center' | 'flex-end' | 'stretch' | ''
  /** Icon sizing inside the family (svg/img). */
  iconSize?: number | ''
  hidden?: boolean
}

export type UiOverrides = Record<string, ElementStyleOverride>

/** Props an element family exposes in the editor, in display order. */
export type UiProp =
  | 'color' | 'background' | 'fontWeight' | 'fontSize' | 'padding'
  | 'marginTop' | 'marginRight' | 'width' | 'height' | 'radius'
  | 'minWidth' | 'minHeight' | 'gap' | 'align' | 'iconSize' | 'hidden'

export interface UiTarget {
  key: string
  /** CSS selector (any number of elements of that family get the rules). */
  selector: string
  /** i18n key for the family name. */
  i18n: string
  fallback: string
  props: UiProp[]
}

export const UI_TARGETS: UiTarget[] = [
  /* Every family carries the full adjustment set — colors, typography,
     offsets, size, radius, touch targets, spacing/alignment — so any element
     can be tuned the same way. Families whose elements contain icons add
     `iconSize`. The window family is deliberately restricted (no hiding or
     sizing the document body). */
  { key: 'btn.primary', selector: '.btn--primary', i18n: 'ui.t.btnPrimary', fallback: 'Primary buttons', props: ['color', 'background', 'fontWeight', 'fontSize', 'padding', 'marginTop', 'marginRight', 'width', 'height', 'radius', 'minWidth', 'minHeight', 'gap', 'align', 'iconSize', 'hidden'] },
  { key: 'btn.secondary', selector: '.btn--secondary', i18n: 'ui.t.btnSecondary', fallback: 'Secondary buttons', props: ['color', 'background', 'fontWeight', 'fontSize', 'padding', 'marginTop', 'marginRight', 'width', 'height', 'radius', 'minWidth', 'minHeight', 'gap', 'align', 'iconSize', 'hidden'] },
  { key: 'btn.ghost', selector: '.btn--ghost', i18n: 'ui.t.btnGhost', fallback: 'Ghost buttons', props: ['color', 'background', 'fontWeight', 'fontSize', 'padding', 'marginTop', 'marginRight', 'width', 'height', 'radius', 'minWidth', 'minHeight', 'gap', 'align', 'iconSize', 'hidden'] },
  { key: 'btn.danger', selector: '.btn--danger', i18n: 'ui.t.btnDanger', fallback: 'Danger buttons', props: ['color', 'background', 'fontWeight', 'fontSize', 'padding', 'marginTop', 'marginRight', 'width', 'height', 'radius', 'minWidth', 'minHeight', 'gap', 'align', 'iconSize', 'hidden'] },
  { key: 'btn', selector: '.btn', i18n: 'ui.t.btnAll', fallback: 'All buttons', props: ['color', 'background', 'fontWeight', 'fontSize', 'padding', 'marginTop', 'marginRight', 'width', 'height', 'radius', 'minWidth', 'minHeight', 'gap', 'align', 'iconSize', 'hidden'] },
  { key: 'iconBtn', selector: '.icon-btn', i18n: 'ui.t.iconBtn', fallback: 'Icon buttons', props: ['color', 'background', 'fontWeight', 'fontSize', 'padding', 'marginTop', 'marginRight', 'width', 'height', 'radius', 'minWidth', 'minHeight', 'gap', 'align', 'iconSize', 'hidden'] },
  { key: 'input', selector: '.input', i18n: 'ui.t.input', fallback: 'Text fields', props: ['color', 'background', 'fontWeight', 'fontSize', 'padding', 'marginTop', 'marginRight', 'width', 'height', 'radius', 'minWidth', 'minHeight', 'gap', 'align', 'hidden'] },
  { key: 'select', selector: '.select', i18n: 'ui.t.select', fallback: 'Dropdowns', props: ['color', 'background', 'fontWeight', 'fontSize', 'padding', 'marginTop', 'marginRight', 'width', 'height', 'radius', 'minWidth', 'minHeight', 'gap', 'align', 'iconSize', 'hidden'] },
  { key: 'textarea', selector: '.textarea', i18n: 'ui.t.textarea', fallback: 'Long text areas', props: ['color', 'background', 'fontWeight', 'fontSize', 'padding', 'marginTop', 'marginRight', 'width', 'height', 'radius', 'minWidth', 'minHeight', 'gap', 'align', 'hidden'] },
  { key: 'chip', selector: '.chip', i18n: 'ui.t.chip', fallback: 'Chips & toggles', props: ['color', 'background', 'fontWeight', 'fontSize', 'padding', 'marginTop', 'marginRight', 'width', 'height', 'radius', 'minWidth', 'minHeight', 'gap', 'align', 'iconSize', 'hidden'] },
  { key: 'toggle', selector: '.toggle', i18n: 'ui.t.toggle', fallback: 'Switches', props: ['color', 'background', 'fontWeight', 'fontSize', 'padding', 'marginTop', 'marginRight', 'width', 'height', 'radius', 'minWidth', 'minHeight', 'gap', 'align', 'hidden'] },
  { key: 'badge', selector: '.badge', i18n: 'ui.t.badge', fallback: 'Badges & pills', props: ['color', 'background', 'fontWeight', 'fontSize', 'padding', 'marginTop', 'marginRight', 'width', 'height', 'radius', 'minWidth', 'minHeight', 'gap', 'align', 'iconSize', 'hidden'] },
  { key: 'card', selector: '.card', i18n: 'ui.t.card', fallback: 'Cards & panels', props: ['color', 'background', 'fontWeight', 'fontSize', 'padding', 'marginTop', 'marginRight', 'width', 'height', 'radius', 'minWidth', 'minHeight', 'gap', 'align', 'hidden'] },
  { key: 'table', selector: '.table', i18n: 'ui.t.table', fallback: 'Tables', props: ['color', 'background', 'fontWeight', 'fontSize', 'padding', 'marginTop', 'marginRight', 'width', 'height', 'radius', 'minWidth', 'minHeight', 'gap', 'align', 'hidden'] },
  { key: 'tableHeader', selector: '.table thead', i18n: 'ui.t.tableHeader', fallback: 'Table headers', props: ['color', 'background', 'fontWeight', 'fontSize', 'padding', 'marginTop', 'marginRight', 'width', 'height', 'radius', 'minWidth', 'minHeight', 'gap', 'align', 'hidden'] },
  { key: 'navItem', selector: '.nav-item', i18n: 'ui.t.navItem', fallback: 'Navigation items', props: ['color', 'background', 'fontWeight', 'fontSize', 'padding', 'marginTop', 'marginRight', 'width', 'height', 'radius', 'minWidth', 'minHeight', 'gap', 'align', 'iconSize', 'hidden'] },
  { key: 'menuItem', selector: '.menu__item', i18n: 'ui.t.menuItem', fallback: 'Menu items', props: ['color', 'background', 'fontWeight', 'fontSize', 'padding', 'marginTop', 'marginRight', 'width', 'height', 'radius', 'minWidth', 'minHeight', 'gap', 'align', 'iconSize', 'hidden'] },
  { key: 'sidebar', selector: '.sidebar', i18n: 'ui.t.sidebar', fallback: 'Sidebar', props: ['color', 'background', 'fontWeight', 'fontSize', 'padding', 'marginTop', 'marginRight', 'width', 'height', 'radius', 'minWidth', 'minHeight', 'gap', 'align', 'hidden'] },
  { key: 'header', selector: '.header', i18n: 'ui.t.header', fallback: 'Header bar', props: ['color', 'background', 'fontWeight', 'fontSize', 'padding', 'marginTop', 'marginRight', 'width', 'height', 'radius', 'minWidth', 'minHeight', 'gap', 'align', 'hidden'] },
  { key: 'modal', selector: '.modal', i18n: 'ui.t.modal', fallback: 'Modals & dialogs', props: ['color', 'background', 'fontWeight', 'fontSize', 'padding', 'marginTop', 'marginRight', 'width', 'height', 'radius', 'minWidth', 'minHeight', 'gap', 'align', 'hidden'] },
  { key: 'dpTitle', selector: '.details-panel__title, .page-header__title', i18n: 'ui.t.dpTitle', fallback: 'Screen & panel titles', props: ['color', 'background', 'fontWeight', 'fontSize', 'padding', 'marginTop', 'marginRight', 'width', 'height', 'radius', 'minWidth', 'minHeight', 'gap', 'align', 'hidden'] },
  { key: 'pageHeader', selector: '.page-header', i18n: 'ui.t.pageHeader', fallback: 'Page headers', props: ['color', 'background', 'fontWeight', 'fontSize', 'padding', 'marginTop', 'marginRight', 'width', 'height', 'radius', 'minWidth', 'minHeight', 'gap', 'align', 'hidden'] },
  { key: 'window', selector: 'body', i18n: 'ui.t.window', fallback: 'Application window', props: ['color', 'background', 'marginTop', 'marginRight'] },
]

export const UI_TARGET_MAP: Record<string, UiTarget> = Object.fromEntries(UI_TARGETS.map((t2) => [t2.key, t2]))

export const uiTargetForClosest = (node: EventTarget | null): UiTarget | null => {
  if (!(node instanceof Element)) return null
  for (const target of UI_TARGETS) {
    if (node.closest(target.selector)) return target
  }
  return null
}

const isNonEmpty = (v: unknown): v is string | number =>
  v !== '' && v !== null && v !== undefined && !(typeof v === 'number' && Number.isNaN(v))

const px = (v: string | number) => `${Number(v)}px`

const ALIGN_VALUES = ['flex-start', 'center', 'flex-end', 'stretch'] as const

const ruleFor = (target: UiTarget, o: ElementStyleOverride): string => {
  const decls: string[] = []
  if (isNonEmpty(o.color) && target.props.includes('color')) decls.push(`color: ${o.color} !important`)
  if (isNonEmpty(o.background) && target.props.includes('background')) decls.push(`background: ${o.background} !important`)
  if (isNonEmpty(o.fontWeight) && target.props.includes('fontWeight')) decls.push(`font-weight: ${o.fontWeight} !important`)
  if (isNonEmpty(o.fontSize) && target.props.includes('fontSize')) decls.push(`font-size: ${px(o.fontSize as number)} !important`)
  if (isNonEmpty(o.padding) && target.props.includes('padding')) decls.push(`padding: ${px(o.padding as number)} !important`)
  if (isNonEmpty(o.marginTop) && target.props.includes('marginTop')) decls.push(`margin-top: ${px(o.marginTop as number)} !important`)
  if (isNonEmpty(o.marginRight) && target.props.includes('marginRight')) decls.push(`margin-right: ${px(o.marginRight as number)} !important`)
  if (isNonEmpty(o.width) && target.props.includes('width')) decls.push(`width: ${px(o.width as number)} !important`)
  if (isNonEmpty(o.height) && target.props.includes('height')) decls.push(`height: ${px(o.height as number)} !important`)
  if (isNonEmpty(o.radius) && target.props.includes('radius')) decls.push(`border-radius: ${px(o.radius as number)} !important`)
  if (isNonEmpty(o.minWidth) && target.props.includes('minWidth')) decls.push(`min-width: ${px(o.minWidth as number)} !important`)
  if (isNonEmpty(o.minHeight) && target.props.includes('minHeight')) decls.push(`min-height: ${px(o.minHeight as number)} !important`)
  if (isNonEmpty(o.gap) && target.props.includes('gap')) decls.push(`gap: ${px(o.gap as number)} !important`)
  if (isNonEmpty(o.align) && target.props.includes('align') && (ALIGN_VALUES as readonly string[]).includes(o.align)) {
    decls.push(`align-items: ${o.align} !important`)
  }
  if (o.hidden && target.props.includes('hidden')) decls.push('display: none !important')
  /* Icon sizing lives on a nested rule so only the family's own svg/img scale. */
  let extra = ''
  if (isNonEmpty(o.iconSize) && target.props.includes('iconSize')) {
    extra = `${target.selector} svg,\n${target.selector} img {\n  width: ${px(o.iconSize as number)} !important;\n  height: ${px(o.iconSize as number)} !important;\n}\n`
  }
  if (!decls.length) return extra
  return `${target.selector} {\n  ${decls.join(';\n  ')};\n}\n${extra}`
}

export const buildOverrideCss = (overrides: UiOverrides): string =>
  UI_TARGETS.map((target) => ruleFor(target, overrides[target.key] ?? {})).filter(Boolean).join('\n')

const STYLE_ID = 'geocorp-ui-overrides'

export const applyUiOverrides = (overrides: UiOverrides) => {
  if (typeof document === 'undefined') return
  let el = document.getElementById(STYLE_ID) as HTMLStyleElement | null
  const css = buildOverrideCss(overrides)
  if (!css) {
    el?.remove()
    return
  }
  if (!el) {
    el = document.createElement('style')
    el.id = STYLE_ID
    document.head.appendChild(el)
  }
  el.textContent = `/* Generated by Interface customizer — edit in Settings → Customize interface */\n${css}`
}

export const pruneOverrides = (overrides: UiOverrides): UiOverrides => {
  const next: UiOverrides = {}
  for (const target of UI_TARGETS) {
    const o = overrides[target.key]
    if (!o) continue
    const cleaned: ElementStyleOverride = {}
    for (const prop of target.props) {
      const v = o[prop]
      if (prop === 'hidden') {
        if (v) cleaned.hidden = true
        continue
      }
      if (isNonEmpty(v)) (cleaned as Record<string, unknown>)[prop] = v
    }
    if (Object.keys(cleaned).length) next[target.key] = cleaned
  }
  return next
}

