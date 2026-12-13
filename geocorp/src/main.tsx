import React, { useSyncExternalStore } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { App } from './App'
import { ToastProvider } from './components/ui/primitives'
import { StoreProvider } from './lib/store'
import { I18nProvider, loadLanguage, preferredLang } from './lib/i18n'
import { ErrorBoundary } from './components/ui/ErrorBoundary'
import { prepareProfileStorage, PROFILE_KEYS } from './lib/profileFile'
import { browserStoreHydrate, disableBrowserStorePersistence, purgeBrowserStore } from './lib/browserStore'
import { installVolatileStorage } from './lib/volatileStorage'
import { flushDiskState, getDiskStateStatus, hydrateDiskState, subscribeDiskState } from './lib/diskState'
import { reconcileBrowserWithServer } from './lib/browserReset'
import '@fontsource-variable/ibm-plex-sans/wght.css'
import '@fontsource/ibm-plex-sans-arabic/arabic-400.css'
import '@fontsource/ibm-plex-sans-arabic/arabic-500.css'
import '@fontsource/ibm-plex-sans-arabic/arabic-600.css'
import '@fontsource/ibm-plex-sans-arabic/arabic-700.css'
import '@fontsource/ibm-plex-mono/latin-400.css'
import '@fontsource/ibm-plex-mono/latin-500.css'
import './styles/index.css'
import { initAccounts } from './lib/auth'
import { hydrateOfflineRecords } from './lib/offlineRecords'

function DiskSaveNotice() {
  const status = useSyncExternalStore(subscribeDiskState, getDiskStateStatus, getDiskStateStatus)
  if (!status.ready || (!status.error && status.pending === 0)) return null
  const failed = Boolean(status.error)
  return <aside role={failed ? 'alert' : 'status'} style={{ position: 'fixed', zIndex: 10000, right: 20, bottom: 20, maxWidth: 440, padding: '14px 16px', borderRadius: 12, background: failed ? '#7f1d1d' : '#1e3a5f', color: '#fff', boxShadow: '0 8px 32px #0003', font: '500 14px/1.45 system-ui, sans-serif' }}>
    <div>{failed ? `Could not save to the GeoCorp server database. ${status.error}` : `Saving ${status.pending} change${status.pending === 1 ? '' : 's'} to the project database…`}</div>
    {failed && <button onClick={() => void flushDiskState()} style={{ marginTop: 10, padding: '6px 10px', border: 0, borderRadius: 6, cursor: 'pointer' }}>Retry save</button>}
  </aside>
}

/* The application server owns persistence. Keep a volatile compatibility
   layer for legacy synchronous reads, unregister old offline workers, and
   never re-create browser caches. */
installVolatileStorage()
if ('serviceWorker' in navigator) {
  void navigator.serviceWorker.getRegistrations().then((regs) => regs.forEach((r) => void r.unregister())).catch(() => {})
}
if ('caches' in window) {
  void caches.keys().then((names) => Promise.all(names.filter((n) => n.startsWith('geocorp')).map((n) => caches.delete(n)))).catch(() => {})
}

/* Boot from the local server's SQLite profile and per-account state. Legacy
   browser values are only kept in memory long enough to reconcile/migrate. */
void (async () => {
  await browserStoreHydrate(Object.values(PROFILE_KEYS).filter((key) => key !== PROFILE_KEYS.records))
  disableBrowserStorePersistence()
  const mode = await reconcileBrowserWithServer()
  if (mode !== 'offline') {
    /* One-way cleanup: the authenticated server database is now the source of
       record data. Remove legacy whole-registry browser caches and never
       hydrate them again. */
    try {
      localStorage.removeItem(PROFILE_KEYS.records)
      /* Rebuild the in-memory registry from the server rather than trusting a
         revision cursor that assumed a browser-side snapshot still exists. */
      localStorage.removeItem('geocorp.sync.reconciled.v2')
    } catch { /* storage may be blocked */ }
    await purgeBrowserStore()
  }
  /* The server profile is authoritative whenever this URL can reach the
     project database. Legacy browser values remain available only for an
     offline boot or as an explicit first-run migration into the DB. */
  await prepareProfileStorage({ apply: mode !== 'offline' })
  await initAccounts().catch(() => undefined)
  await hydrateDiskState()
  /* Offline browser snapshot is ready before StoreProvider initializes. */
  await hydrateOfflineRecords()
  /* Language preference is loaded after SQLite-backed state hydration. */
  await loadLanguage(preferredLang()).catch(() => undefined)
  void import('./lib/drafts').then((m) => m.pruneDrafts()).catch(() => undefined)
})().finally(() => {
  createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      {/* Outermost boundary: a failure anywhere still leaves the user a way out. */}
      <ErrorBoundary scope="The application">
        <I18nProvider>
          <ToastProvider>
            <StoreProvider>
              <App />
              <DiskSaveNotice />
            </StoreProvider>
          </ToastProvider>
        </I18nProvider>
      </ErrorBoundary>
    </BrowserRouter>
  </React.StrictMode>,
  )
  /* Daily automatic backup — off the critical path, after the first paint. */
  window.setTimeout(() => {
    void import('./lib/backup').then((m) => m.maybeAutoBackup()).catch(() => { /* reported in Backup page on next manual run */ })
  }, 5000)
})
