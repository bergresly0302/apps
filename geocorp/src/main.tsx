import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { App } from './App'
import { ToastProvider } from './components/ui/primitives'
import { StoreProvider } from './lib/store'
import { I18nProvider, loadLanguage, preferredLang } from './lib/i18n'
import { ErrorBoundary } from './components/ui/ErrorBoundary'
import { prepareProfileStorage, PROFILE_KEYS } from './lib/profileFile'
import { browserStoreHydrate } from './lib/browserStore'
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

/* The service worker is production-only so local development never serves stale bundles. */
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  /* A newer build took over (after git pull + npm run build): reload once so
     the page runs the new code instead of the one already in memory. */
  const hadController = Boolean(navigator.serviceWorker.controller)
  let reloaded = false
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloaded) return
    reloaded = true
    window.location.reload()
  })
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' })
      .then((reg) => reg.update())
      .catch(() => {
        /* offline shell is optional — the app still runs online */
      })
  })
} else if (import.meta.env.DEV && 'serviceWorker' in navigator) {
  /* Development never uses the offline shell — remove one left behind by an
     earlier `npm run preview` on the same address, so it cannot serve old files. */
  void navigator.serviceWorker.getRegistrations().then((regs) => regs.forEach((r) => void r.unregister())).catch(() => {})
}

/* Boot order:
   1. Ask the GeoCorp server which data folder it serves (/api/instance).
      If this browser's cache belongs to another folder (or it has never
      seen this server) the cache is dropped — old data from a previous
      session never comes back, and is never pushed into the new folder.
   2. Otherwise the browser store (IndexedDB) supplies the working set and
      the delta sync brings other devices' changes; without a server the
      app runs from the browser cache alone (offline). */
void (async () => {
  /* The Arabic dictionary is its own chunk: fetch it alongside the boot work. */
  const lang = loadLanguage(preferredLang()).catch(() => undefined)
  const mode = await reconcileBrowserWithServer()
  const fromBrowser = mode === 'server' ? false : await browserStoreHydrate(Object.values(PROFILE_KEYS))
  await prepareProfileStorage({ apply: !fromBrowser })
  /* Accounts live on the server: learn whether the first administrator must
     still be created, and bring browser-only accounts of older builds over. */
  await initAccounts().catch(() => undefined)
  /* Autosaved form drafts older than 30 days are dropped. */
  void import('./lib/drafts').then((m) => m.pruneDrafts()).catch(() => undefined)
  await lang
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
            </StoreProvider>
          </ToastProvider>
        </I18nProvider>
      </ErrorBoundary>
    </BrowserRouter>
  </React.StrictMode>,
  )
  /* Production: fetch every page chunk once in the background so the whole
     app opens offline (the service worker caches what is fetched). */
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    window.setTimeout(() => { void import('./lib/warmCache').then((m) => m.warmOfflineCache()).catch(() => undefined) }, 8000)
  }
  /* Daily automatic backup — off the critical path, after the first paint. */
  window.setTimeout(() => {
    void import('./lib/backup').then((m) => m.maybeAutoBackup()).catch(() => { /* reported in Backup page on next manual run */ })
  }, 5000)
})
