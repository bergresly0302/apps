/**
 * R3-1 regression: the company page's «Edit» button (pencil, btn--secondary)
 * must open the FULL company form — every field, hidden built-ins included —
 * not the old five-field dialog (name, city, phone, email, description).
 *
 *   bundle + run: see package.json "test" (test-company-detail-edit)
 *
 * (environment set-up shared with the rendered translation audit:)
 * Rendered translation audit: mounts every page of the app in ARABIC inside
 * jsdom (signed in as an administrator) and collects every visible text node
 * and every placeholder / title / aria-label that still contains English
 * words. Catches what a key scan cannot: hard-coded strings, labels built in
 * code, English fallbacks and seed data shown verbatim.
 *
 *   bundle + run:  see package.json "test" (i18n-render-audit)
 *   --list         print every finding (default: summary + first 80)
 *   --check        exit 1 when anything untranslated is found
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
/* No server in this audit — every /api call fails fast like an offline device. */
g.fetch = async () => { throw new Error('offline (audit)') }
w.fetch = g.fetch
w.scrollTo = () => {}
;(w.HTMLElement as { prototype: Record<string, unknown> }).prototype.scrollIntoView = () => {}
;(w.HTMLCanvasElement as { prototype: Record<string, unknown> }).prototype.getContext = () => null

localStorage.setItem('geocorp.lang.v1', 'en')

const { startSession } = await import('../src/lib/auth')
/* A signed-in administrator (no demo accounts exist any more). */
const admin = { id: 'acc-test-admin', name: 'Test Admin', email: 'admin@example.org', roleId: 'admin', passHash: '', createdAt: '2026-01-01T00:00:00.000Z', status: 'active' as const }
localStorage.setItem('geocorp.accounts.v2', JSON.stringify([admin]))
startSession(admin)

const snapshot = new Map<string, string>()
for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i)!; snapshot.set(k, localStorage.getItem(k)!) }
const restoreStorage = () => { localStorage.clear(); for (const [k, v] of snapshot) localStorage.setItem(k, v) }

const { App } = await import('../src/App')
const { StoreProvider } = await import('../src/lib/store')
const { I18nProvider } = await import('../src/lib/i18n')
const { ToastProvider } = await import('../src/components/ui/primitives')
const { companies } = await import('../src/lib/seed')


let failures = 0
const check = (label: string, ok: boolean, detail = '') => {
  if (ok) console.log(`PASS ${label}`)
  else { failures++; console.log(`FAIL ${label}${detail ? ` — ${detail}` : ''}`) }
}
const settle = async (ms = 40) => { for (let i = 0; i < 6; i++) await act(async () => { await new Promise((r) => setTimeout(r, ms)) }) }

const target = companies[0]
const container = document.createElement('div')
document.body.appendChild(container)
const root = createRoot(container)
await act(async () => {
  root.render(
    <MemoryRouter initialEntries={[`/companies/${target.id}`]}>
      <I18nProvider><ToastProvider><StoreProvider><App /></StoreProvider></ToastProvider></I18nProvider>
    </MemoryRouter>,
  )
})
await settle()
const editBtn = [...container.querySelectorAll<HTMLButtonElement>('button.btn--secondary')].find((b) => b.textContent?.trim() === 'Edit')
check('company page shows the Edit button', Boolean(editBtn))
await act(async () => { editBtn?.click() })
await settle()
const dialog = document.querySelector('[role="dialog"]') as HTMLElement | null
check('Edit opens a dialog', Boolean(dialog))
const text = dialog?.textContent ?? ''
const labels = ['Company name', 'City', 'Country', 'Street address', 'Latitude', 'Longitude', 'Email address', 'Phone number', 'Company website', 'Region', 'Tags', 'Employees', 'Annual revenue']
const missing = labels.filter((l) => !text.includes(l))
check('dialog has every field group (not the old 5-field modal)', missing.length === 0, `missing: ${missing.join(', ')}`)
const inputs = dialog?.querySelectorAll('input, textarea, select').length ?? 0
check('dialog has far more than 5 inputs', inputs > 15, `${inputs} inputs`)
const nameInput = [...(dialog?.querySelectorAll<HTMLInputElement>('input') ?? [])].find((i) => i.value === target.name)
check('fields are pre-filled with the company values', Boolean(nameInput))
await act(async () => { root.unmount() })
if (failures) { console.log(`\n${failures} check(s) failed`); process.exit(1) }
console.log('\ncompany detail edit: all checks passed')
process.exit(0)
