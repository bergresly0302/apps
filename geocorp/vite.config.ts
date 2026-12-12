import { defineConfig, type Connect, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'
import { execSync } from 'node:child_process'
import { profileMiddleware } from './scripts/profile-store'
import { liveEventsMiddleware } from './scripts/live-events'
import { mapStoreMiddleware } from './scripts/map-store'
import { sharedStoreMiddleware, instanceMiddleware } from './scripts/shared-store'
import { accountMiddleware } from './scripts/account-store'
import { apiSecurityMiddleware } from './scripts/api-security'
import { journalMiddleware } from './scripts/journal-store'
import { fileStoreMiddleware } from './scripts/file-store'
import { backupMiddleware } from './scripts/backup-store'
import { clientStateMiddleware } from './scripts/client-state-store'

/* Every GeoCorp server API, in one place for the dev and preview servers. */
const useApi = (mw: Connect.Server, root: string) => {
  const use = (fn: unknown) => mw.use(fn as Connect.NextHandleFunction)
  use(liveEventsMiddleware())
  use(accountMiddleware(root))
  use(apiSecurityMiddleware(root))
  use(clientStateMiddleware(root))
  use(mapStoreMiddleware(root))
  use(sharedStoreMiddleware(root))
  use(instanceMiddleware(root))
  use(journalMiddleware(root))
  use(fileStoreMiddleware(root))
  use(backupMiddleware(root, pkgVersion()))
  use(profileMiddleware(root))
}
const pkgVersion = () => {
  try { return (JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string }).version } catch { return '0' }
}

/** Serves the project data file (`data/profile.json`) under /api/profile. */
const profileStore = (): Plugin => ({
  name: 'geocorp-profile-store',
  configureServer(server) {
    useApi(server.middlewares, server.config.root)
  },
  configurePreviewServer(server) {
    useApi(server.middlewares, server.config.root)
  },
})

/**
 * The build targets two hosts: a normal developer machine and the sandboxed
 * preview environment (proxied under *.e2b.app). HMR is disabled so the module
 * graph does not depend on the socket client, and `allowedHosts` is open so the
 * proxied origin is accepted.
 */
const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string }
/* Build stamp shown in Settings → About, so the preview and a local run can
   be compared at a glance (same commit = same code). */
const gitCommit = (() => {
  try { return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() } catch { return 'unknown' }
})()
const buildId = `${gitCommit} · ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC`

export default defineConfig({
  plugins: [react(), profileStore()],
  define: { __APP_VERSION__: JSON.stringify(pkg.version), __BUILD_ID__: JSON.stringify(buildId) },
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    allowedHosts: true,
    hmr: false,
    watch: { usePolling: true, interval: 400, ignored: ['**/data/**'] },
  },
  preview: { host: '0.0.0.0', port: 4173, allowedHosts: true },
  /* Large JSON (world geography) is emitted as JSON.parse("…"), which engines
     parse much faster than the equivalent object literal. */
  json: { stringify: true },
  build: {
    /* dist/.vite/manifest.json — read by scripts/bundle-report.ts (size budget). */
    manifest: true,
    rollupOptions: {
      output: {
        /* React + router change only on upgrades: their own long-cached chunk. */
        manualChunks(id) {
          if (/[\\/]node_modules[\\/](react|react-dom|scheduler|react-router|react-router-dom|@remix-run)[\\/]/.test(id)) return 'vendor-react'
          return undefined
        },
      },
    },
  },
})
