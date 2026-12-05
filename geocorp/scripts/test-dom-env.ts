/* jsdom browser environment — must be imported before anything touches the DOM. */
import { JSDOM } from 'jsdom'

const dom = new JSDOM('<!doctype html><html><body></body></html>', {
  url: 'http://localhost/',
  pretendToBeVisual: true,
})
const g = globalThis as unknown as Record<string, unknown>
g.window = dom.window
g.document = dom.window.document
try {
  Object.defineProperty(g, 'navigator', { configurable: true, value: dom.window.navigator })
} catch {
  /* non-configurable in this runtime — components guard onLine anyway */
}
g.HTMLElement = dom.window.HTMLElement
g.HTMLInputElement = dom.window.HTMLInputElement
g.Event = dom.window.Event
g.MouseEvent = dom.window.MouseEvent
g.KeyboardEvent = dom.window.KeyboardEvent
g.IS_REACT_ACT_ENVIRONMENT = true

const mem = new Map<string, string>()
Object.defineProperty(g, 'localStorage', {
  configurable: true,
  value: {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => { mem.set(k, String(v)) },
    removeItem: (k: string) => { mem.delete(k) },
    clear: () => mem.clear(),
    key: (i: number) => [...mem.keys()][i] ?? null,
    get length() { return mem.size },
  },
})

dom.window.matchMedia = ((query: string) => ({
  matches: false,
  media: query,
  addEventListener: () => {},
  removeEventListener: () => {},
  addListener: () => {},
  removeListener: () => {},
})) as typeof window.matchMedia

/* A signed-in administrator (there is no default demo user any more). */
mem.set('geocorp.session.v1', JSON.stringify({
  accountId: 'acc-test-admin', email: 'admin@example.org', name: 'Test Admin', roleId: 'admin', at: '2026-01-01T00:00:00.000Z',
}))
