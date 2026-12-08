/**
 * Offline warm-up (D1/D5). Pages are code-split, and the service worker caches
 * a chunk the first time it is fetched — so a page never opened while online
 * would be missing offline. Shortly after start, when the device is idle and
 * not on a data-saver connection, every page chunk is fetched once in the
 * background (one at a time), filling the offline cache and making the first
 * visit to each page instant.
 */
const PAGES: (() => Promise<unknown>)[] = [
  () => import('../pages/Companies'),
  () => import('../pages/CompanyDetail'),
  () => import('../components/CompanyForm'),
  () => import('../pages/MapView'),
  () => import('./worldAtlas').then((m) => m.loadDetailedWorld()),
  () => import('../pages/ImportExport'),
  () => import('../pages/Sync'),
  () => import('../pages/Settings'),
  () => import('../pages/Users'),
  () => import('../pages/Forms'),
  () => import('../pages/FormBuilder'),
  () => import('../pages/Categories'),
  () => import('../pages/Reports'),
  () => import('../pages/Profile'),
  () => import('../pages/Misc'),
  () => import('../pages/Dashboard'),
  () => import('./i18n-ar'),
]

const idle = () => new Promise<void>((resolve) => {
  const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }
  if (w.requestIdleCallback) w.requestIdleCallback(() => resolve(), { timeout: 3000 })
  else window.setTimeout(resolve, 300)
})

export async function warmOfflineCache(): Promise<void> {
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection
  if (conn?.saveData || conn?.effectiveType === '2g' || conn?.effectiveType === 'slow-2g') return
  if (!navigator.onLine) return
  for (const load of PAGES) {
    await idle()
    if (!navigator.onLine) return
    try { await load() } catch { /* one missing chunk must not stop the rest */ }
  }
}
