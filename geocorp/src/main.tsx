import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { App } from './App'
import { ToastProvider } from './components/ui/primitives'
import { StoreProvider } from './lib/store'
import { I18nProvider } from './lib/i18n'
import { ErrorBoundary } from './components/ui/ErrorBoundary'
import { prepareProfileStorage, PROFILE_KEYS } from './lib/profileFile'
import { browserStoreHydrate } from './lib/browserStore'
import '@fontsource-variable/ibm-plex-sans/wght.css'
import '@fontsource/ibm-plex-sans-arabic/arabic-400.css'
import '@fontsource/ibm-plex-sans-arabic/arabic-500.css'
import '@fontsource/ibm-plex-sans-arabic/arabic-600.css'
import '@fontsource/ibm-plex-sans-arabic/arabic-700.css'
import '@fontsource/ibm-plex-mono/latin-400.css'
import '@fontsource/ibm-plex-mono/latin-500.css'
import './styles/index.css'

/* The service worker is production-only so local development never serves stale bundles. */
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      /* offline shell is optional — the app still runs online */
    })
  })
}

/* Boot order: expanded browser store (IndexedDB) → project profile file →
   legacy localStorage cache. The profile file only applies when the browser
   store has nothing yet, so the freshest local working set always wins. */
void (async () => {
  const fromBrowser = await browserStoreHydrate(Object.values(PROFILE_KEYS))
  await prepareProfileStorage({ apply: !fromBrowser })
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
  /* Daily automatic backup — off the critical path, after the first paint. */
  window.setTimeout(() => {
    void import('./lib/backup').then((m) => m.maybeAutoBackup()).catch(() => { /* reported in Backup page on next manual run */ })
  }, 5000)
})
