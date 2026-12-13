/**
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

localStorage.setItem('geocorp.lang.v1', 'ar')

const { startSession, readAccounts } = await import('../src/lib/auth')
/* A signed-in administrator (no demo accounts exist any more). */
const admin = { id: 'acc-test-admin', name: 'Test Admin', email: 'admin@example.org', roleId: 'admin', passHash: '', createdAt: '2026-01-01T00:00:00.000Z', status: 'active' as const }
localStorage.setItem('geocorp.accounts.v2', JSON.stringify([admin]))
startSession(admin)

const snapshot = new Map<string, string>()
for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i)!; snapshot.set(k, localStorage.getItem(k)!) }
const restoreStorage = () => { localStorage.clear(); for (const [k, v] of snapshot) localStorage.setItem(k, v) }

const { App } = await import('../src/App')
const { StoreProvider } = await import('../src/lib/store')
const { I18nProvider, loadLanguage } = await import('../src/lib/i18n')
/* Arabic is code-split: the app's boot awaits it, so does the audit. */
await loadLanguage('ar')
const { ToastProvider } = await import('../src/components/ui/primitives')
const { companies } = await import('../src/lib/seed')

const ROUTES = [
  '/', '/map', '/companies', `/companies/${companies[0]?.id ?? 'x'}`, '/categories', '/forms', '/form-builder',
  '/map-data', '/import-export', '/sync', '/users', '/backup', '/audit', '/reports', '/archive', '/notifications',
  '/profile', '/settings', '/help', '/nowhere',
]

/* Words that are legitimately Latin in an Arabic UI: brands, formats, units. */
const ALLOWED = new Set([
  'GeoCorp', 'GIS', 'MBTiles', 'PMTiles', 'GeoPackage', 'GeoJSON', 'TopoJSON', 'KML', 'KMZ', 'GPX', 'CSV', 'XLSX', 'DOCX', 'PPTX', 'JSON', 'ZIP', 'PDF',
  'PNG', 'JPEG', 'JPG', 'WebP', 'GIF', 'SQLite', 'WGS84', 'EPSG', 'IPv4', 'IPv6', 'URL', 'HTTP', 'HTTPS', 'API', 'XYZ', 'TMS', 'OSM',
  'OpenStreetMap', 'OpenTopoMap', 'NASA', 'GIBS', 'Esri', 'Shapefile', 'shp', 'zip', 'mbtiles', 'pmtiles', 'gpkg', 'geojson', 'json',
  'csv', 'xlsx', 'docx', 'pptx', 'kml', 'kmz', 'gpx', 'npm', 'run', 'dev', 'preview', 'Ctrl', 'Shift', 'Alt', 'Esc', 'Enter', 'Tab', 'PWA', 'EUR', 'USD',
  'IP', 'ID', 'UTC', 'GB', 'MB', 'KB', 'Wi', 'Fi', 'SSO', 'MFA', 'RTL', 'LTR', 'Plex', 'IBM', 'Sans', 'Arabic', 'English', 'Mono',
  'Leaflet', 'MapLibre', 'Mercator', 'Web', 'sql', 'wasm', 'www', 'com', 'https', 'http', 'example', 'acme', 'holding', 'demo1234',
  'Brave', 'Chrome', 'Edge', 'Firefox', 'Safari', 'macOS', 'Windows', 'Linux', 'Android', 'iOS', 'iPhone', 'iPad', 'Excel', 'Google', 'Earth',
  'Natural', 'React', 'TypeScript', 'Word', 'PowerPoint', 'rem', 'VIIRS', 'SNPP', 'CorrectedReflectance', 'TrueColor', 'CC-BY-SA', 'BY', 'SA', 'geofabrik', 'de',
  'MacBook', 'Pro', 'Surface', 'Tauri', 'IndexedDB', 'Vite', 'Node', 'localhost', 'Network', 'git', 'pull', 'install', 'build',
  /* attribution lines are licence text and stay verbatim */
  'contributors', 'public', 'domain',
])
/* File names, paths and URLs are data, never prose. */
const DATA_TOKEN = /(?:sha256:\w+)|(?:\S+\.(?:pdf|zip|png|jpe?g|webp|gif|json|geojson|csv|xlsx|kml|kmz|gpx|mbtiles|pmtiles|gpkg|docx?|txt|sqlite|db)\b)|(?:^|\s)\/[a-z][\w/-]*|\S+@\S+|https?:\/\/\S+|\b[\w-]+\/[\w./-]*|#[0-9a-f]{3,8}\b|\b[a-z]+_[a-z_]+\b/gi
/* Names that come from the user's data (companies, people, cities) — not UI. */
const { categories: seedCats } = await import('../src/lib/seed')
const dataWords = new Set<string>()
const addWords = (v: unknown) => { for (const m of String(v ?? '').matchAll(/[A-Za-z][A-Za-z'’]+/g)) dataWords.add(m[0]) }
for (const c of companies) {
  /* Password is record data exactly like username/serial — shown verbatim in the record views, never UI prose to translate. */
  for (const k of ['name', 'city', 'country', 'region', 'address', 'governorate', 'email', 'website', 'createdBy', 'description', 'summary', 'note', 'username', 'password', 'number', 'serialNumber', 'registerCode', 'type']) addWords((c as unknown as Record<string, unknown>)[k])
  for (const tag of c.tags ?? []) addWords(tag)
  for (const p of c.photos ?? []) { addWords(p.caption); addWords(p.name) }
  for (const d of c.documents ?? []) addWords(d.name)
  for (const ct of c.contacts ?? []) addWords(JSON.stringify(ct))
}
for (const a of readAccounts()) { addWords(a.name); addWords(a.email) }
void seedCats
/* People, devices and file names in the demo activity feed / sync queue / audit / member list. */
const seedMod = await import('../src/lib/seed')
for (const a of seedMod.activities) addWords(a.actor)
for (const op of seedMod.syncQueue) { addWords(op.device); addWords(op.entityName); addWords((op as { attachment?: string }).attachment) }
for (const n of ['Elena Petrova', 'Marco Rossi', 'Ana Kovač', 'Lars Nielsen', 'Sofia Almeida', 'Tomas Nowak', 'Ruth Meyer', 'Ural Machinery', 'MediCore Labs', 'Lumen Health Partners', 'Acme Holding', 'iso-9001']) addWords(n)

type Finding = { route: string; text: string; where: string }
const findings: Finding[] = []
const seen = new Set<string>()
const isEnglish = (raw: string) => {
  const text = raw.replace(DATA_TOKEN, ' ')
  const words = [...text.matchAll(/[A-Za-z][A-Za-z'’]+/g)].map((m) => m[0])
  return words.some((wd) => wd.length >= 3 && !ALLOWED.has(wd) && !dataWords.has(wd) && !/^[A-Z0-9]+$/.test(wd))
}

const collect = (route: string, root: HTMLElement) => {
  const walker = document.createTreeWalker(root, 4 /* SHOW_TEXT */)
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const el = n.parentElement
    if (!el || el.closest('script,style,code,pre,[dir="ltr"],.t-mono,svg')) continue
    const text = (n.textContent ?? '').replace(/\s+/g, ' ').trim()
    if (text.length < 3 || !isEnglish(text)) continue
    const key = `${text}`
    if (seen.has(key)) continue
    seen.add(key)
    findings.push({ route, text, where: el.tagName.toLowerCase() + (el.className ? `.${String(el.className).split(' ')[0]}` : '') })
  }
  for (const el of root.querySelectorAll('[placeholder],[title],[aria-label]')) {
    for (const attr of ['placeholder', 'title', 'aria-label']) {
      const v = el.getAttribute(attr)
      if (!v || !isEnglish(v) || seen.has(v)) continue
      if (el.closest('[dir="ltr"]') && attr === 'placeholder') continue
      seen.add(v)
      findings.push({ route, text: v, where: `@${attr}` })
    }
  }
}

const settle = async (ms = 60) => {
  for (let i = 0; i < 6; i++) {
    await act(async () => { await new Promise((r) => setTimeout(r, ms)) })
  }
}

for (const route of ROUTES) {
  restoreStorage()
  const container = document.createElement('div')
  document.body.appendChild(container)
  const root = createRoot(container)
  try {
    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={[route]}>
          <I18nProvider><ToastProvider><StoreProvider><App /></StoreProvider></ToastProvider></I18nProvider>
        </MemoryRouter>,
      )
    })
    await settle()
    collect(route, document.body as HTMLElement)
    /* Open every tab / segmented button once to reach content behind them. */
    const tabs = [...container.querySelectorAll<HTMLElement>('[role="tab"], .settings-nav__item, .seg button')]
    for (const tab of tabs.slice(0, 24)) {
      await act(async () => { tab.click() })
      await settle(20)
      collect(route, document.body as HTMLElement)
    }
    /* Open every dialog / menu a page button leads to (add, edit, import, …),
       read it, then close it again. Destructive confirmations only open their
       confirm dialog — nothing reaches a server here. */
    if (!process.argv.includes('--no-dialogs')) {
      const main = container.querySelector('main') ?? container
      const buttons = [...main.querySelectorAll<HTMLButtonElement>('button')].filter((b) => !b.disabled && !b.closest('[role="dialog"],.timeline,table tbody tr:nth-child(n+2)'))
      for (const b of buttons.slice(0, 40)) {
        if (!b.isConnected) continue
        await act(async () => { b.click() })
        await settle(15)
        collect(route, document.body as HTMLElement)
        /* close whatever opened */
        for (let i = 0; i < 2; i++) {
          const close = document.querySelector<HTMLElement>('[role="dialog"] [aria-label="إغلاق"], [role="dialog"] .modal__close, .modal__close')
          if (close) await act(async () => { close.click() })
          await act(async () => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })) })
        }
        await settle(10)
      }
    }
  } catch (e) {
    findings.push({ route, text: `RENDER ERROR: ${(e as Error).message}`, where: 'error' })
  }
  await act(async () => { root.unmount() })
  container.remove()
  document.body.innerHTML = ''
}

const byRoute = new Map<string, Finding[]>()
for (const f of findings) byRoute.set(f.route, [...(byRoute.get(f.route) ?? []), f])
const list = process.argv.includes('--list')
console.log(`untranslated strings visible in Arabic: ${findings.length}`)
for (const [route, items] of byRoute) {
  console.log(`\n${route} (${items.length})`)
  for (const f of list ? items : items.slice(0, 80)) console.log(`  ${f.where.padEnd(28)} ${f.text.slice(0, 160)}`)
}
if (process.argv.includes('--check')) {
  if (findings.length) process.exit(1)
  console.log('PASS rendered i18n audit')
}
process.exit(0)
