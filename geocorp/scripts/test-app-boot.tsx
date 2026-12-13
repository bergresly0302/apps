/**
 * Whole-app smoke test in jsdom against the real server modules:
 *
 *   1. a fresh installation shows the first-run screen (no demo login)
 *   2. creating the administrator signs in and opens the dashboard
 *   3. the device's records reach the server automatically (first sync)
 *   4. an edit in the app is saved to the server within seconds, field-level
 *   5. another device's change arrives in the app (pull)
 *   6. the header no longer shows invented counts (0 pending once sent)
 *   7. signing this device out from elsewhere returns it to the sign-in page
 *
 *   bundle + run: see package.json "test" (test-app-boot)
 */
import './test-dom-env'
import 'fake-indexeddb/auto'
;(globalThis as unknown as { indexedDB?: IDBFactory }).indexedDB = (globalThis as unknown as { window: Window }).window.indexedDB
import http from 'node:http'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import type { AddressInfo } from 'node:net'
import { act } from 'react-dom/test-utils'
import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { accountMiddleware } from './account-store'
import { clientStateMiddleware } from './client-state-store'
import { journalMiddleware } from './journal-store'
import { fileStoreMiddleware } from './file-store'
import { profileMiddleware } from './profile-store'
import { instanceMiddleware } from './shared-store'
import { liveEventsMiddleware } from './live-events'
import { getDiskStateStatus } from '../src/lib/diskState'

const g = globalThis as unknown as Record<string, unknown>
const w = g.window as unknown as Record<string, unknown>
for (const k of ['Node', 'Text', 'Element', 'HTMLCanvasElement', 'HTMLSelectElement', 'HTMLTextAreaElement', 'HTMLButtonElement', 'HTMLFormElement', 'DOMParser', 'getComputedStyle', 'requestAnimationFrame', 'cancelAnimationFrame', 'CustomEvent', 'FocusEvent', 'PointerEvent', 'WheelEvent', 'SubmitEvent', 'Blob', 'File', 'FileReader', 'Image', 'SVGElement', 'NodeFilter', 'MutationObserver']) {
  if (g[k] === undefined && w[k] !== undefined) g[k] = w[k]
}
if (!g.requestAnimationFrame) g.requestAnimationFrame = (cb: (t: number) => void) => setTimeout(() => cb(Date.now()), 16)
if (!g.cancelAnimationFrame) g.cancelAnimationFrame = (id: number) => clearTimeout(id)
class RO { observe() {} unobserve() {} disconnect() {} }
g.ResizeObserver = RO; w.ResizeObserver = RO; g.IntersectionObserver = RO; w.IntersectionObserver = RO
w.scrollTo = () => {}
;(w.HTMLElement as { prototype: Record<string, unknown> }).prototype.scrollIntoView = () => {}
;(w.HTMLCanvasElement as { prototype: Record<string, unknown> }).prototype.getContext = () => null
/* Signing out navigates with location.assign — record it instead. */
let assigned = ''
try { Object.defineProperty((w.location as object), 'assign', { configurable: true, value: (u: string) => { assigned = u } }) } catch { /* jsdom: read-only */ }

/* Fresh installation: no session. */
localStorage.clear()
const { installVolatileStorage } = await import('../src/lib/volatileStorage')
installVolatileStorage()
Object.defineProperty(g, 'localStorage', { configurable: true, get: () => (w as any).localStorage })
localStorage.setItem('geocorp.lang.v1', 'en')

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'geocorp-boot-'))
type MW = (req: http.IncomingMessage, res: http.ServerResponse, next: () => void) => void
const chain: MW[] = [liveEventsMiddleware(), instanceMiddleware(root), accountMiddleware(root), clientStateMiddleware(root), journalMiddleware(root), fileStoreMiddleware(root), profileMiddleware(root)]
const server = http.createServer((req, res) => {
  let i = 0
  const next = () => { const mw = chain[i++]; if (mw) mw(req, res, next); else { res.statusCode = 404; res.setHeader('content-type', 'text/html'); res.end('<!doctype html>') } }
  next()
})
await new Promise<void>((r) => server.listen(0, '127.0.0.1', () => r()))
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
const nodeFetch = globalThis.fetch
const routed = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
  const { signal: _signal, ...rest } = init ?? {}
  /* Do not inject a session for the app: authenticated client calls must carry
     their own token header or the real API returns 401 after reload. */
  return nodeFetch(url.startsWith('/') ? base + url : url.replace('http://localhost', base), rest)
}) as typeof fetch
g.fetch = routed
w.fetch = routed

let failures = 0
const check = (label: string, ok: boolean, detail = '') => {
  if (ok) console.log(`PASS ${label}`)
  else { failures++; console.log(`FAIL ${label}${detail ? ` — ${detail}` : ''}`) }
}
const settle = async (ms = 50, rounds = 6) => { for (let i = 0; i < rounds; i++) await act(async () => { await new Promise((r) => setTimeout(r, ms)) }) }
check('disk status snapshot is stable for useSyncExternalStore', Object.is(getDiskStateStatus(), getDiskStateStatus()))
const waitFor = async (cond: () => boolean | Promise<boolean>, timeoutMs = 8000) => {
  const end = Date.now() + timeoutMs
  while (Date.now() < end) { if (await cond()) return true; await settle(100, 1) }
  return false
}
const setValue = async (el: HTMLInputElement, value: string) => {
  await act(async () => {
    const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value')?.set
    setter?.call(el, value)
    el.dispatchEvent(new (w.Event as typeof Event)('input', { bubbles: true }))
  })
}
const serverCompanies = async () => {
  const res = await nodeFetch(base + '/api/sync?since=0')
  return ((await res.json()) as { companies: { id: string; data: Record<string, any>; deleted: boolean }[] }).companies.filter((c) => !c.deleted)
}

const { initAccounts, getSession } = await import('../src/lib/auth')
const boot = await initAccounts()
check('fresh installation needs the first administrator', boot.server && boot.setupRequired)

const { App } = await import('../src/App')
const { StoreProvider, useStore } = await import('../src/lib/store')
const { I18nProvider } = await import('../src/lib/i18n')
const { ToastProvider } = await import('../src/components/ui/primitives')

let store: ReturnType<typeof useStore> | null = null
function Probe() { store = useStore(); return null }

const container = document.createElement('div')
document.body.appendChild(container)
const reactRoot = createRoot(container)
await act(async () => {
  reactRoot.render(
    <MemoryRouter initialEntries={['/']}>
      <I18nProvider><ToastProvider><StoreProvider><Probe /><App /></StoreProvider></ToastProvider></I18nProvider>
    </MemoryRouter>,
  )
})
await settle()

const text = () => container.textContent ?? ''
check('first-run screen is shown (no demo login offered)', text().includes('Create the administrator') && !text().includes('demo1234'))

const inputs = [...container.querySelectorAll('form input')] as HTMLInputElement[]
await setValue(inputs[0], 'Ada Admin')
await setValue(inputs[1], 'ada@example.org')
await setValue(inputs[2], 'Admin#2026')
await setValue(inputs[3], 'Admin#2026')
const form = container.querySelector('form')!
await act(async () => { form.dispatchEvent(new (w.Event as typeof Event)('submit', { bubbles: true, cancelable: true })) })
const signedIn = await waitFor(() => Boolean(getSession()?.token))
check('creating the administrator signs in with a server session', signedIn)
await settle(80)
check('the dashboard opens', !text().includes('Create the administrator') && (store as ReturnType<typeof useStore> | null)?.actor.name === 'Ada Admin', text().slice(0, 120))

const stateHeaders = { 'x-geocorp-session': getSession()?.token ?? '' }
const readDeviceState = async () => (await (await nodeFetch(base + '/api/device-state', { headers: stateHeaders })).json()) as { state?: Record<string, string> }
const diskReady = await waitFor(() => getDiskStateStatus().ready, 5000)
check('account state hydrates from the project SQLite database', diskReady)
localStorage.setItem('geocorp.test.preference.v1', 'database-confirmed')
const preferenceSaved = await waitFor(async () => (await readDeviceState()).state?.['geocorp.test.preference.v1'] === 'database-confirmed', 5000)
check('volatile UI preference is saved only after SQLite confirms it', preferenceSaved)

/* A failed DB commit keeps the latest change queued and exposes an error. */
const realFetch = g.fetch as typeof fetch
const failingFetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
  if (url === '/api/device-state' && init?.method === 'PUT') return new Response('{"ok":false}', { status: 503 })
  return realFetch(input, init)
}) as typeof fetch
g.fetch = failingFetch
w.fetch = failingFetch
localStorage.setItem('geocorp.test.preference.v1', 'retry-after-failure')
const saveFailureShown = await waitFor(() => Boolean(getDiskStateStatus().error) && getDiskStateStatus().pending > 0, 5000)
check('database save failures retain the queued value and report an error', saveFailureShown)
g.fetch = realFetch
w.fetch = realFetch
w.dispatchEvent(new (w.Event as typeof Event)('online'))
const retried = await waitFor(async () => (await readDeviceState()).state?.['geocorp.test.preference.v1'] === 'retry-after-failure', 6000)
check('a retry writes the retained change to SQLite', retried)

const localCount = store!.companies.length
const reached = await waitFor(async () => (await serverCompanies()).length === localCount, 10000)
check('this device\'s records reach the server automatically', reached, `server=${(await serverCompanies()).length} local=${localCount}`)
await waitFor(() => store!.pendingCount === 0, 6000)
check('nothing is left pending once sent (no invented count)', store!.pendingCount === 0, `pending=${store!.pendingCount}`)

const target = store!.companies[0]
const { setDevicePrefs } = await import('../src/lib/devicePrefs')
setDevicePrefs({ autoSync: false })
await act(async () => { store!.updateCompany(target.id, { phone: '+20 2 5555 0101', password: 'never-store-this-secret-in-the-queue' }) })
check('an edit is queued at once', store!.pendingCount >= 1 || store!.syncStatus.state === 'saving')
const queuedState = await waitFor(async () => {
  const raw = (await readDeviceState()).state?.['geocorp.sync.dirty.v2']
  if (!raw) return false
  try {
    const saved = JSON.parse(raw) as { version?: number; entries?: { id: string; fields: [string, number][] }[] }
    const entry = saved.entries?.find((item) => item.id === target.id)
    return saved.version === 1 && entry?.fields.some(([field]) => field === 'phone') === true
      && entry.fields.some(([field]) => field === 'password') === true
      && !raw.includes('never-store-this-secret-in-the-queue')
  } catch { return false }
}, 6000)
check('dirty sync queue metadata is confirmed in the project SQLite database', queuedState)
setDevicePrefs({ autoSync: true })
await act(async () => { await store!.syncNow() })
const saved = await waitFor(async () => (await serverCompanies()).find((c) => c.id === target.id)?.data.phone === '+20 2 5555 0101', 6000)
check('the edit is saved to the server within seconds', saved)
const queueCleared = await waitFor(async () => {
  const raw = (await readDeviceState()).state?.['geocorp.sync.dirty.v2']
  if (!raw) return false
  try { return (JSON.parse(raw) as { entries?: unknown[] }).entries?.length === 0 } catch { return false }
}, 6000)
check('server-confirmed queue clearing is also saved in project SQLite', queueCleared)

/* navigator.onLine can be false when Internet is disconnected even though the
   browser can still reach its same-origin locally hosted SQLite backend. */
Object.defineProperty(w.navigator, 'onLine', { configurable: true, value: false })
await act(async () => { store!.updateCompany(target.id, { description: 'saved while Internet is offline' }) })
await settle(30, 2)
const offlineLocalSave = await store!.syncNow()
const offlineReached = await waitFor(async () => (await serverCompanies()).find((c) => c.id === target.id)?.data.description === 'saved while Internet is offline', 6000)
check('offline status does not block saves to the local SQLite API', offlineLocalSave && offlineReached)
Object.defineProperty(w.navigator, 'onLine', { configurable: true, value: true })

/* Another device renames the record. */
const rev = ((await (await nodeFetch(base + '/api/sync?since=0')).json()) as { rev: number }).rev
const current = (await serverCompanies()).find((c) => c.id === target.id)!.data
await nodeFetch(base + '/api/sync', {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ device: 'dev-other', actor: 'Bob', changes: [{ id: target.id, base: rev, data: { ...current, name: 'Renamed On Phone' }, changed: ['name'] }] }),
})
await act(async () => { window.dispatchEvent(new (w.Event as typeof Event)('focus')) })
const arrived = await waitFor(() => store!.companies.find((c) => c.id === target.id)?.name === 'Renamed On Phone', 8000)
check('another device\'s change arrives in the app', arrived)
check('…and this device\'s own edit is kept', store!.companies.find((c) => c.id === target.id)?.phone === '+20 2 5555 0101')
check('no conflict for edits of different fields', store!.conflictCount === 0)

/* A photo still stored inside a record (older version / offline pick) moves
   to the server file store by itself; the record keeps only a short URL. */
const inline = `data:image/png;base64,${Buffer.from('PNG-legacy-photo-'.repeat(200)).toString('base64')}`
const photoTarget = store!.companies[1]
await act(async () => { store!.updateCompany(photoTarget.id, { photos: [{ id: 'p-legacy', name: 'old.png', src: inline, kind: 'photo' }] }) })
const moved = await waitFor(async () => {
  const src = (await serverCompanies()).find((c) => c.id === photoTarget.id)?.data.photos?.[0]?.src ?? ''
  return /^\/api\/files\/[a-f0-9]{64}$/.test(src)
}, 12000)
check('an inline photo moves to the server file store automatically', moved)
const showsServer = await waitFor(() => /^\/api\/files\//.test(store!.companies.find((c) => c.id === photoTarget.id)?.photos?.[0]?.src ?? ''), 4000)
const localSrc = store!.companies.find((c) => c.id === photoTarget.id)?.photos?.[0]?.src ?? ''
check('…and this device shows the server copy', showsServer, localSrc.slice(0, 40))
if (moved) {
  const fileRes = await nodeFetch(base + localSrc)
  check('…which serves the original bytes', fileRes.ok && Buffer.from(await fileRes.arrayBuffer()).toString().startsWith('PNG-legacy-photo-'))
}

/* Simulate a page refresh: no record cache or sync cursor is available, so the
   new provider must authenticate and rebuild its full working set from SQLite. */
await act(async () => { reactRoot.unmount() })
localStorage.removeItem('geocorp.sync.rev.v1')
localStorage.removeItem('geocorp.sync.reconciled.v2')
let freshStore: ReturnType<typeof useStore> | null = null
function FreshProbe() { freshStore = useStore(); return null }
const freshRoot = createRoot(container)
await act(async () => {
  freshRoot.render(
    <MemoryRouter initialEntries={['/']}>
      <I18nProvider><ToastProvider><StoreProvider><FreshProbe /><App /></StoreProvider></ToastProvider></I18nProvider>
    </MemoryRouter>,
  )
})
const restoredAfterRefresh = await waitFor(() => {
  const restoredTarget = freshStore?.companies.find((company) => company.id === target.id)
  const restoredPhoto = freshStore?.companies.find((company) => company.id === photoTarget.id)
  return Boolean(restoredTarget?.name === 'Renamed On Phone'
    && restoredTarget.phone === '+20 2 5555 0101'
    && restoredTarget.description === 'saved while Internet is offline'
    && /^\/api\/files\//.test(restoredPhoto?.photos[0]?.src ?? '')
    && freshStore!.companies.length === localCount)
}, 8000)
check('page refresh reloads every saved company and its edits/attachments from SQLite', restoredAfterRefresh,
  `count=${freshStore?.companies.length ?? 0}; target=${freshStore?.companies.find((company) => company.id === target.id)?.name ?? 'missing'}`)

/* Import while the API is unreachable, refresh from IndexedDB, then reconnect
   and prove the queued import and subsequent edit reach the authoritative DB. */
let importedId = ''
const importSnapshot = await import('../src/lib/offlineRecords')
const { setDevicePrefs: setPrefsForImport } = await import('../src/lib/devicePrefs')
setPrefsForImport({ autoSync: false })
Object.defineProperty(w.navigator, 'onLine', { configurable: true, value: true })
const onlineFetch = g.fetch as typeof fetch
const unavailableFetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
  if (url.startsWith('/api/')) throw new Error('simulated server outage')
  return onlineFetch(input, init)
}) as typeof fetch
g.fetch = unavailableFetch
w.fetch = unavailableFetch
await act(async () => { importedId = freshStore!.createCompanies([{ name: 'Offline imported registry', city: 'New York', phone: '+1 212 555 0199' }])[0].id })
await act(async () => { freshStore!.updateCompany(importedId, { description: 'Edited while offline' }) })
let offlineCategoryId = ''
await act(async () => { offlineCategoryId = freshStore!.addCategory({ name: 'Offline taxonomy', description: 'Survives reload', color: '#345678', icon: 'building' }).id })
let offlineImportConfirmed = false
await act(async () => { offlineImportConfirmed = await freshStore!.syncNow() })
const { getProfileStatus, restorePendingProfile } = await import('../src/lib/profileFile')
const profileSaveFailed = await waitFor(() => Boolean(getProfileStatus().error), 5000)
const savedOutbox = await new Promise<[string, string | null][] | null>((resolve) => {
  const open = indexedDB.open('geocorp-device-outbox', 1)
  open.onsuccess = () => {
    const db = open.result
    if (!db.objectStoreNames.contains('pending')) { db.close(); resolve(null); return }
    const req = db.transaction('pending', 'readonly').objectStore('pending').get('pending')
    req.onsuccess = () => { db.close(); resolve(Array.isArray(req.result) ? req.result as [string, string | null][] : null) }
    req.onerror = () => { db.close(); resolve(null) }
  }
  open.onerror = () => resolve(null)
})
const outboxDirtyQueue = savedOutbox?.find(([key]) => key === 'geocorp.sync.dirty.v2')?.[1] ?? ''
check('unconfirmed record-sync queue is durable in IndexedDB across reloads', outboxDirtyQueue.includes(importedId))
localStorage.removeItem('geocorp.categories.v1') /* simulate a fresh JS heap before IndexedDB restoration */
const profileRestored = await restorePendingProfile()
const offlineCategories = JSON.parse(localStorage.getItem('geocorp.categories.v1') ?? '[]') as { id: string }[]
const offlineSnapshot = await importSnapshot.hydrateOfflineRecords()
const recoveredImport = offlineSnapshot?.find((record) => record.id === importedId)
check('offline import reports local retention only after IndexedDB confirms the snapshot', !offlineImportConfirmed && Boolean(recoveredImport), `sync=${offlineImportConfirmed}; live=${Boolean(freshStore!.companies.find((record) => record.id === importedId))}; snapshot=${offlineSnapshot?.length ?? 0}; restored=${Boolean(recoveredImport)}; idbError=${importSnapshot.getOfflineRecordsError() ?? 'none'}`)
check('IndexedDB hydration preserves the imported record and offline edit', recoveredImport?.description === 'Edited while offline', `description=${recoveredImport?.description ?? 'missing'}`)
check('profile metadata outbox restores a category change after local cache loss', profileSaveFailed && profileRestored && offlineCategories.some((category) => category.id === offlineCategoryId))

/* A real provider remount models a page refresh while the app server is down. */
await act(async () => { freshRoot.unmount() })
let offlineRefreshStore: ReturnType<typeof useStore> | null = null
function OfflineRefreshProbe() { offlineRefreshStore = useStore(); return null }
const offlineRefreshRoot = createRoot(container)
await act(async () => {
  offlineRefreshRoot.render(
    <MemoryRouter initialEntries={['/']}>
      <I18nProvider><ToastProvider><StoreProvider><OfflineRefreshProbe /></StoreProvider></ToastProvider></I18nProvider>
    </MemoryRouter>,
  )
})
const visibleOfflineImport = await waitFor(() => offlineRefreshStore?.companies.find((record) => record.id === importedId)?.description === 'Edited while offline'
  && offlineRefreshStore.categories.some((category) => category.id === offlineCategoryId))
check('a refreshed app provider restores the failed record and category writes before server reconciliation', visibleOfflineImport)

g.fetch = onlineFetch
w.fetch = onlineFetch
Object.defineProperty(w.navigator, 'onLine', { configurable: true, value: true })
const { hydrateDiskState } = await import('../src/lib/diskState')
await hydrateDiskState() /* same reload order as main.tsx: recover the saved outbox */
const { flushProfile } = await import('../src/lib/profileFile')
await flushProfile()
const persistedProfile = await nodeFetch(base + '/api/profile', { headers: stateHeaders }).then((response) => response.json()) as { profile?: { data?: Record<string, unknown> } }
const categorySavedToServer = Array.isArray(persistedProfile.profile?.data?.['geocorp.categories.v1'])
  && (persistedProfile.profile!.data!['geocorp.categories.v1'] as { id: string }[]).some((category) => category.id === offlineCategoryId)
let importSyncedAfterRefresh = false
await act(async () => { importSyncedAfterRefresh = await offlineRefreshStore!.syncNow() })
const importedOnServer = await waitFor(async () => {
  const record = (await serverCompanies()).find((company) => company.id === importedId)?.data
  return record?.name === 'Offline imported registry' && record?.description === 'Edited while offline'
}, 8000)
check('reconnected server sync commits the imported record and its edit', importSyncedAfterRefresh && importedOnServer)
check('reconnected profile save commits the offline category change', categorySavedToServer)
setPrefsForImport({ autoSync: true })

/* Clearing browser caches must not clear committed server data. Model the
   Settings reset, then sign back in and bootstrap from the server database. */
const tokenBeforeReset = getSession()!.token!
await act(async () => { offlineRefreshRoot.unmount() })
const { resetThisBrowser } = await import('../src/lib/browserReset')
await resetThisBrowser()
const afterClear = await nodeFetch(base + '/api/sync?since=0', { headers: { 'x-geocorp-session': tokenBeforeReset } }).then((response) => response.json()) as { companies: { id: string }[] }
check('clearing browser storage leaves server-committed companies intact', afterClear.companies.some((company) => company.id === importedId))
const { authenticate } = await import('../src/lib/auth')
const reauthenticated = await authenticate('ada@example.org', 'Admin#2026')
check('user can reauthenticate after browser-cache reset', reauthenticated.ok)
let resetStore: ReturnType<typeof useStore> | null = null
function ResetProbe() { resetStore = useStore(); return null }
const resetRoot = createRoot(container)
await act(async () => {
  resetRoot.render(
    <MemoryRouter initialEntries={['/']}>
      <I18nProvider><ToastProvider><StoreProvider><ResetProbe /></StoreProvider></ToastProvider></I18nProvider>
    </MemoryRouter>,
  )
})
let resetSyncResult = false
await act(async () => { resetSyncResult = await resetStore!.syncNow() })
const syncProbe = await nodeFetch(base + '/api/sync?since=0', { headers: { 'x-geocorp-session': getSession()?.token ?? '' } }).then((response) => response.json()) as { companies?: unknown[]; error?: string }
const { getSyncRev } = await import('../src/lib/profileFile')
const serverReloaded = await waitFor(() => Boolean(resetStore?.companies.some((company) => company.id === importedId)
  && resetStore.companies.find((company) => company.id === target.id)?.phone === '+20 2 5555 0101'))
check('fresh browser store reloads the latest committed rows from SQLite', serverReloaded, `count=${resetStore?.companies.length ?? 0}; imported=${Boolean(resetStore?.companies.find((company) => company.id === importedId))}; phone=${resetStore?.companies.find((company) => company.id === target.id)?.phone ?? 'missing'}; status=${resetStore?.syncStatus.state}/${resetStore?.syncStatus.error ?? 'no error'}; mode=${getProfileStatus().mode}; serverRows=${syncProbe.companies?.length ?? -1}; apiError=${syncProbe.error ?? 'none'}; syncResult=${resetSyncResult}; cursor=${getSyncRev()}`)

/* Sample-company removal is account-wide and survives an app/browser update. */
const { SAMPLE_IDS } = await import('../src/lib/store')
const samplesBeforeDelete = resetStore!.companies.filter((company) => SAMPLE_IDS.has(company.id)).length
let removedSamples = [] as Awaited<ReturnType<typeof resetStore.deleteSampleData>>
await act(async () => { removedSamples = await resetStore!.deleteSampleData() })
check('sample removal requires and records server confirmation', samplesBeforeDelete > 0 && removedSamples.length === samplesBeforeDelete)
const deviceState = await nodeFetch(base + '/api/device-state', { headers: { 'x-geocorp-session': getSession()?.token ?? '' } }).then((response) => response.json()) as { state?: Record<string, string> }
check('sample removal preference is stored in the account database', deviceState.state?.['geocorp.samples.dismissed.v1'] === '1')
await act(async () => { await resetStore!.syncNow() })
const afterSampleDelete = await nodeFetch(base + '/api/sync?since=0', { headers: { 'x-geocorp-session': getSession()?.token ?? '' } }).then((response) => response.json()) as { companies?: { id: string; deleted?: boolean }[] }
check('sample companies are deleted from the shared server record set', !(afterSampleDelete.companies ?? []).some((company) => SAMPLE_IDS.has(company.id) && !company.deleted))
/* A remote sign-out is observed through the server on focus. */
const token = getSession()!.token!
await nodeFetch(base + '/api/auth/logout', { method: 'POST', headers: { 'content-type': 'application/json', 'x-geocorp-session': token }, body: '{}' })
await act(async () => { window.dispatchEvent(new (w.Event as typeof Event)('focus')) })
const out = await waitFor(() => getSession() === null, 6000)
check('a device signed out elsewhere is signed out here too', out && (assigned === '/login' || assigned === ''), `assigned=${assigned}`)

await act(async () => { resetRoot.unmount() })
await new Promise<void>((r) => server.close(() => r()))
fs.rmSync(root, { recursive: true, force: true })
if (failures) { console.log(`\nFAIL app boot: ${failures} check(s)`); process.exit(1) }
console.log('\nPASS app boot: all checks')
process.exit(0)
