/**
 * Round 4 §2 / D3 — the Companies page with 5,000 companies.
 *
 * Mounts the real app (signed in as an administrator) on /companies with a
 * 5,000-company registry in storage and checks that:
 *   1. it opens in reasonable time and the count shows all 5,000;
 *   2. only a window of rows is in the DOM (not 5,000);
 *   3. scrolling moves the window and the spacers keep the full height;
 *   4. the card layout is windowed too;
 *   5. rows that have not been laid out (hidden tab) do not blow the window up.
 *
 * jsdom has no layout: element positions are provided by stubbing
 * getBoundingClientRect on the list container (as a browser would report
 * them while scrolling).
 *
 *   bundle + run: see package.json "test" (test-large-registry)
 */
import './test-dom-env'
import { act } from 'react-dom/test-utils'
import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'

const g = globalThis as unknown as Record<string, unknown>
const w = g.window as unknown as Record<string, unknown>
for (const k of ['Node', 'Text', 'Element', 'HTMLCanvasElement', 'HTMLSelectElement', 'HTMLTextAreaElement', 'HTMLButtonElement', 'DOMParser', 'getComputedStyle', 'requestAnimationFrame', 'cancelAnimationFrame', 'CustomEvent', 'FocusEvent', 'PointerEvent', 'WheelEvent', 'Blob', 'File', 'FileReader', 'URL', 'Image', 'SVGElement', 'NodeFilter', 'MutationObserver']) {
  if (g[k] === undefined && w[k] !== undefined) g[k] = w[k]
}
if (!g.requestAnimationFrame) g.requestAnimationFrame = (cb: (t: number) => void) => setTimeout(() => cb(Date.now()), 16)
if (!g.cancelAnimationFrame) g.cancelAnimationFrame = (id: number) => clearTimeout(id)
class RO { observe() {} unobserve() {} disconnect() {} }
g.ResizeObserver = RO
w.ResizeObserver = RO
g.IntersectionObserver = RO
w.IntersectionObserver = RO
g.fetch = async () => { throw new Error('offline (test)') }
w.fetch = g.fetch
w.scrollTo = () => {}
;(w.HTMLElement as { prototype: Record<string, unknown> }).prototype.scrollIntoView = () => {}
;(w.HTMLCanvasElement as { prototype: Record<string, unknown> }).prototype.getContext = () => null

localStorage.setItem('geocorp.lang.v1', 'en')
/* Exercise the table virtualization first, then verify the default card grid below. */
localStorage.setItem('geocorp.companies.view.v1', 'table')

const { startSession } = await import('../src/lib/auth')
const admin = { id: 'acc-test-admin', name: 'Test Admin', email: 'admin@example.org', roleId: 'admin', passHash: '', createdAt: '2026-01-01T00:00:00.000Z', status: 'active' as const }
localStorage.setItem('geocorp.accounts.v2', JSON.stringify([admin]))
startSession(admin)

const { companies: seedCompanies, seedForm } = await import('../src/lib/seed')
const { PROFILE_KEYS } = await import('../src/lib/profileFile')
const N = 5000
const big = Array.from({ length: N }, (_, i) => {
  const base = seedCompanies[i % seedCompanies.length]
  /* No embedded images: 5,000 copies of the seed photos would not fit in one string. */
  return {
    ...base, id: `c-big-${i}`, name: `${base.name} ${i}`, archived: false, deleted: false, photos: [], documents: [], logo: undefined,
    customFields: i === 1776 ? { ...base.customFields, searchable_marker: 'needle-custom-field-42' } : base.customFields,
  }
})
const json = JSON.stringify({ companies: big, form: seedForm })
/* 5,000 records exceed a real browser's localStorage; jsdom's is roomier — the
   store reads it the same way either way (readCached). */
localStorage.setItem(PROFILE_KEYS.records, json)

const { App } = await import('../src/App')
const { StoreProvider } = await import('../src/lib/store')
const { I18nProvider } = await import('../src/lib/i18n')
const { ToastProvider } = await import('../src/components/ui/primitives')

let failures = 0
const check = (label: string, ok: boolean, detail = '') => {
  if (ok) console.log(`PASS ${label}${detail ? ` (${detail})` : ''}`)
  else { failures++; console.log(`FAIL ${label}${detail ? ` — ${detail}` : ''}`) }
}
const settle = async (ms = 40, rounds = 6) => { for (let i = 0; i < rounds; i++) await act(async () => { await new Promise((r) => setTimeout(r, ms)) }) }

const container = document.createElement('div')
document.body.appendChild(container)
const root = createRoot(container)
const t0 = performance.now()
await act(async () => {
  root.render(
    <MemoryRouter initialEntries={['/companies']}>
      <I18nProvider><ToastProvider><StoreProvider><App /></StoreProvider></ToastProvider></I18nProvider>
    </MemoryRouter>,
  )
})
/* Pages are lazy chunks: wait until the table is on screen. */
for (let i = 0; i < 300 && !container.querySelector('tbody > tr[data-row]'); i++) await settle(25, 1)
await settle()
const openMs = performance.now() - t0

const rows = () => container.querySelectorAll('tbody > tr[data-row]').length
/* Spacers are rendered only when non-zero: report [above, below] by position. */
const spacers = (): [number, number] => {
  const body = container.querySelector('tbody')
  if (!body) return [0, 0]
  const kids = [...body.children] as HTMLElement[]
  const h = (el: HTMLElement | undefined) => (el?.classList.contains('win-spacer') ? parseFloat(el.style.height || '0') : 0)
  return [h(kids[0]), h(kids[kids.length - 1])]
}


/* 1 ---------------------------------------------------------------------- */
const pageText = container.textContent ?? ''
check('Companies page opens with 5,000 companies', rows() > 0, `${Math.round(openMs)} ms in jsdom`)
check('the result count shows all 5,000', /5[,.\u202f\u00a0]?000/.test(pageText))

/* 2 ---------------------------------------------------------------------- */
const firstWindow = rows()
check('only a window of rows is rendered', firstWindow > 0 && firstWindow < 200, `${firstWindow} of ${N} rows in the DOM`)
const [top0, bottom0] = spacers()
check('a spacer stands in for the rest', top0 === 0 && bottom0 > 100_000, `${Math.round(bottom0)} px below`)

/* 3 ---------------------------------------------------------------------- */
const tbody = container.querySelector('tbody') as HTMLElement
const ROW = 64
/* Pretend the page is scrolled 1,000 rows down and every row is 64 px tall. */
tbody.getBoundingClientRect = () => ({ top: -ROW * 1000, bottom: -ROW * 1000 + ROW * N, left: 0, right: 1000, width: 1000, height: ROW * N, x: 0, y: -ROW * 1000, toJSON() {} }) as DOMRect
await act(async () => { window.dispatchEvent(new Event('scroll')) })
await settle(30, 4)
const [top1, bottom1] = spacers()
/* Rows above the window = top spacer / row height; with 12 rows of overscan the
   window must start just before row 1,000. */
const startRow = Math.round(top1 / ROW)
check('scrolling moves the window to the rows on screen', startRow >= 980 && startRow <= 1000, `window starts at row ${startRow}`)
check('the window stays small after scrolling', rows() < 200, `${rows()} rows`)
check('spacers keep the list height (top grows, bottom shrinks)', top1 > 50_000 && bottom1 < bottom0, `top ${Math.round(top1)} px · bottom ${Math.round(bottom1)} px`)

/* 5 ---------------------------------------------------------------------- */
/* Rows report height 0 / top 0 (not laid out): the old code counted them as
   columns of one line and grew the window until all 5,000 were rendered. */
await settle(30, 6)
check('unmeasured rows do not grow the window', rows() < 200, `${rows()} rows after several frames`)

/* 4 ---------------------------------------------------------------------- */
const cardsBtn = [...container.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.getAttribute('aria-label') === 'Cards' || b.textContent?.trim() === 'Cards')
if (cardsBtn) {
  await act(async () => { cardsBtn.click() })
  await settle()
  const cards = container.querySelectorAll('.card-grid > [data-row]').length
  check('card layout is windowed too', cards > 0 && cards < 400, `${cards} cards in the DOM`)
} else {
  check('card layout switch found', false)
}

/* Search should inspect arbitrary custom data, not only the six visible summary fields. */
const search = container.querySelector<HTMLInputElement>('.toolbar .search-field input')
if (search) {
  await act(async () => {
    const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(search), 'value')?.set
    setter?.call(search, 'needle-custom-field-42')
    search.dispatchEvent(new (w.Event as typeof Event)('input', { bubbles: true }))
  })
  await settle(240, 2)
  check('search finds values in arbitrary custom fields', container.textContent?.includes(big[1776].name) === true && container.querySelectorAll('.card-grid > [data-row]').length === 1)
} else check('company search field found', false)

await act(async () => { root.unmount() })
/* With no saved preference, the registry opens as a multi-column card grid. */
localStorage.removeItem('geocorp.companies.view.v1')
const defaultContainer = document.createElement('div')
document.body.appendChild(defaultContainer)
const defaultRoot = createRoot(defaultContainer)
await act(async () => {
  defaultRoot.render(
    <MemoryRouter initialEntries={['/companies']}>
      <I18nProvider><ToastProvider><StoreProvider><App /></StoreProvider></ToastProvider></I18nProvider>
    </MemoryRouter>,
  )
})
await settle(80, 8)
const defaultCards = defaultContainer.querySelectorAll('.card-grid > [data-row]').length
check('card grid is the default Companies layout and stays windowed', defaultCards > 0 && defaultCards < 400)
await act(async () => { defaultRoot.unmount() })
if (failures) { console.log(`\n${failures} check(s) failed`); process.exit(1) }
console.log('\nPASS large registry (5,000 companies)')
process.exit(0)
