/* View-selection test: the SATELLITE/TERRAIN HUD buttons select the displayed
   view (persisted) and light their own identity icons — they are radio-style
   view buttons, never show/hide switches. Regression guard: clicking the
   already-selected side must NOT fall back to the vector basemap. */
import 'fake-indexeddb/auto'
import './test-dom-env'
import { act } from 'react-dom/test-utils'
import { createRoot, type Root } from 'react-dom/client'
import type { ReactElement } from 'react'
import { I18nProvider } from '../src/lib/i18n'
import { BasemapToggle } from '../src/components/map/BasemapToggle'
import { bundledLayers } from '../src/lib/rasterLayers'
import { setEnabledRasterIds } from '../src/components/map/displaySide'

const SIDE_KEY = 'geocorp.raster.displaySide.v1'

let failed = 0
const ok = (cond: boolean, label: string) => {
  if (cond) console.log(`  OK ${label}`)
  else { failed++; console.log(`  FAIL ${label}`) }
}

const wrap = (node: ReactElement) => <I18nProvider>{node}</I18nProvider>
const flush = () => act(async () => { await new Promise((r) => setTimeout(r, 0)) })
const click = async (el: Element) => {
  await act(async () => {
    el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
  })
}

const container = document.createElement('div')
document.body.appendChild(container)
let root: Root

const btnOf = (key: 'satellite' | 'terrain'): HTMLButtonElement =>
  [...container.querySelectorAll('button')].find((b) =>
    (b.getAttribute('aria-label') ?? '').toLowerCase().includes(key),
  ) as HTMLButtonElement

const glyphOf = (key: 'satellite' | 'terrain'): string =>
  btnOf(key).querySelector('svg path')?.getAttribute('d') ?? ''

const side = () => localStorage.getItem(SIDE_KEY)

async function main() {
  console.log('1. seed: both packs enabled, no side selected yet')
  {
    const packs = bundledLayers()
    const sat = packs.find((l) => l.kind === 'satellite')
    const ter = packs.find((l) => l.kind === 'terrain')
    if (!sat || !ter) {
      ok(false, `bundled packs present (satellite=${!!sat}, terrain=${!!ter})`)
      process.exit(1)
    }
    setEnabledRasterIds([sat.id, ter.id])
    localStorage.setItem(SIDE_KEY, 'none')
    ok(true, 'enabled ids + stored side = none')
  }

  await act(async () => {
    root = createRoot(container)
    root.render(wrap(<BasemapToggle />))
  })
  await flush()

  console.log('2. initial state — neither view selected, identity icons in place')
  {
    const sat = btnOf('satellite')
    const ter = btnOf('terrain')
    ok(sat.getAttribute('aria-pressed') === 'false' && ter.getAttribute('aria-pressed') === 'false',
      `both unpressed (sat=${sat.getAttribute('aria-pressed')}, ter=${ter.getAttribute('aria-pressed')})`)
    ok(sat.title === 'Switch to the satellite view', `satellite title: ${sat.title}`)
    ok(ter.title === 'Switch to the terrain view', `terrain title: ${ter.title}`)
    ok(glyphOf('satellite').includes('A10.5 5 30'), 'satellite button carries the orbit glyph')
    ok(glyphOf('terrain').includes('l3 4.8'), 'terrain button carries the peaks glyph')
  }

  console.log('3. click SATELLITE — view selected, persisted, icon lit')
  {
    await click(btnOf('satellite'))
    await flush()
    const sat = btnOf('satellite')
    const ter = btnOf('terrain')
    ok(side() === 'satellite', `persisted side = ${side()}`)
    ok(sat.getAttribute('aria-pressed') === 'true' && ter.getAttribute('aria-pressed') === 'false',
      'satellite pressed, terrain unpressed')
    ok(sat.classList.contains('basemap-toggle__btn--on') && !ter.classList.contains('basemap-toggle__btn--on'),
      'gold pill on satellite only')
    ok(sat.title === 'Satellite view selected', `satellite title: ${sat.title}`)
    ok(ter.title === 'Switch to the terrain view', `terrain title: ${ter.title}`)
  }

  console.log('4. click TERRAIN — selection switches, icons follow')
  {
    await click(btnOf('terrain'))
    await flush()
    const sat = btnOf('satellite')
    const ter = btnOf('terrain')
    ok(side() === 'terrain', `persisted side = ${side()}`)
    ok(ter.getAttribute('aria-pressed') === 'true' && sat.getAttribute('aria-pressed') === 'false',
      'terrain pressed, satellite unpressed')
    ok(sat.title === 'Switch to the satellite view' && ter.title === 'Terrain view selected',
      'titles follow the selection')
  }

  console.log('5. regression: clicking the SELECTED side re-affirms it (no hide-to-vector)')
  {
    await click(btnOf('terrain'))
    await flush()
    ok(side() === 'terrain', `side stays selected after re-click (=${side()})`)
    ok(btnOf('terrain').getAttribute('aria-pressed') === 'true', 'terrain stays pressed')
  }

  root.unmount()
  console.log(failed === 0 ? 'ALL PASS' : failed + ' FAILURE(S)')
  process.exit(failed === 0 ? 0 : 1)
}

void main()
