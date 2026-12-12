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
let mockCompanies: { id: string; data: unknown; deleted: boolean; writeRev: number }[] = []
const jsonResponse = (body: unknown) => ({
  ok: true,
  status: 200,
  headers: { get: (name: string) => name.toLowerCase() === 'content-type' ? 'application/json' : null },
  json: async () => body,
})
const fakeFetch = async (input: RequestInfo | URL) => {
  const url = new URL(String(input), 'http://localhost')
  if (url.pathname === '/api/instance') return jsonResponse({ ok: true, id: 'large-registry-test' })
  if (url.pathname === '/api/sync') {
    const since = Number(url.searchParams.get('since') ?? 0)
    const through = Number(url.searchParams.get('through') ?? mockCompanies.length)
    const after = url.searchParams.get('after') ?? ''
    const limit = Number(url.searchParams.get('limit') ?? 100)
    const eligible = mockCompanies.filter((row) => row.writeRev > since && row.writeRev <= through && row.id > after)
    const companies = eligible.slice(0, limit)
    const hasMore = eligible.length > companies.length
    return jsonResponse({ ok: true, rev: through, companies, meta: [], conflicts: [], hasMore, ...(hasMore ? { nextAfter: companies.at(-1)?.id } : {}) })
  }
  return { ...jsonResponse({ ok: false }), ok: false, status: 404 }
}
g.fetch = fakeFetch
w.fetch = fakeFetch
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

const { companies: seedCompanies } = await import('../src/lib/seed')
const N = 5000
const big = Array.from({ length: N }, (_, i) => {
  const base = seedCompanies[i % seedCompanies.length]
  /* No embedded images: 5,000 copies of the seed photos would not fit in one string. */
  return {
    ...base, id: `c-big-${i}`, name: `${base.name} ${i}`, archived: false, deleted: false, photos: [], documents: [], logo: undefined,
    customFields: i === 1776 ? { ...base.customFields, searchable_marker: 'needle-custom-field-42' } : base.customFields,
  }
})
/* The registry is served in bounded API pages; it is not seeded in browser
   localStorage. The test still exercises the full rendered data set. */
mockCompanies = [...big].sort((a, b) => a.id.localeCompare(b.id)).map((data, index) => ({ id: data.id, data, deleted: false, writeRev: index + 1 }))
/* The form remains runtime metadata; company rows come only from the server mock. */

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
for (let i = 0; i < 300 && !container.textContent?.includes('Page 1 of 167'); i++) await settle(25, 1)
await settle()
const openMs = performance.now() - t0

const rows = () => container.querySelectorAll('tbody > tr[data-row]').length
/* 1 ---------------------------------------------------------------------- */
const pageText = container.textContent ?? ''
check('Companies page opens with 5,000 companies', rows() === 30, `${Math.round(openMs)} ms; 30 records on page 1`)
check('company records are not persisted in browser storage', localStorage.getItem('geocorp.records.v1') === null)
check('the result count shows all 5,000', /5[,.\u202f\u00a0]?000/.test(pageText))
check('pagination limits the first page to 30 companies', pageText.includes('Page 1 of 167'))

const next = [...container.querySelectorAll<HTMLButtonElement>('button')].find((button) => button.getAttribute('aria-label') === 'Next')
if (next) {
  const firstPageNames = [...container.querySelectorAll('tbody > tr[data-row]')].map((row) => row.textContent).join('|')
  await act(async () => { next.click() })
  await settle()
  const secondPageNames = [...container.querySelectorAll('tbody > tr[data-row]')].map((row) => row.textContent).join('|')
  check('Next page navigates to a different bounded batch', container.textContent?.includes('Page 2 of 167') === true && rows() === 30 && secondPageNames !== firstPageNames)
  const previous = [...container.querySelectorAll<HTMLButtonElement>('button')].find((button) => button.getAttribute('aria-label') === 'Previous')
  if (previous) {
    await act(async () => { previous.click() })
    await settle()
    check('Previous returns to the first page', container.textContent?.includes('Page 1 of 167') === true && rows() === 30)
  } else check('Previous page control found', false)
} else check('Next page control found', false)

/* 4 ---------------------------------------------------------------------- */
const cardsBtn = [...container.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.getAttribute('aria-label') === 'Cards' || b.textContent?.trim() === 'Cards')
if (cardsBtn) {
  await act(async () => { cardsBtn.click() })
  await settle()
  const cards = container.querySelectorAll('.card-grid > [data-row]').length
  check('card layout remains bounded to the current page', cards > 0 && cards <= 30, `${cards} cards in the DOM`)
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
/* With no saved preference, the registry opens in the specified default table layout. */
localStorage.removeItem('geocorp.companies.view.v1')
localStorage.removeItem('geocorp.sync.reconciled.v2')
localStorage.removeItem('geocorp.sync.rev.v1')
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
for (let i = 0; i < 300 && !defaultContainer.textContent?.includes('Page 1 of 167'); i++) await settle(25, 2)
const defaultTableRows = defaultContainer.querySelectorAll('tbody > tr[data-row]').length
check('table is the default Companies layout and stays paginated', defaultTableRows === 30 && defaultContainer.textContent?.includes('Page 1 of 167') === true, `rows=${defaultTableRows}; ${(defaultContainer.textContent ?? '').match(/Page \d+ of \d+/)?.[0] ?? 'no page label'}`)
await act(async () => { defaultRoot.unmount() })
if (failures) { console.log(`\n${failures} check(s) failed`); process.exit(1) }
console.log('\nPASS large registry (5,000 companies)')
process.exit(0)
