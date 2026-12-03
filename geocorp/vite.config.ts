import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'
import { execSync } from 'node:child_process'
import { profileMiddleware } from './scripts/profile-store'
import { liveEventsMiddleware } from './scripts/live-events'
import { mapStoreMiddleware } from './scripts/map-store'
import { sharedStoreMiddleware, instanceMiddleware } from './scripts/shared-store'

/** Serves the project data file (`data/profile.json`) under /api/profile. */
const profileStore = (): Plugin => ({
  name: 'geocorp-profile-store',
  configureServer(server) {
    server.middlewares.use(liveEventsMiddleware())
    server.middlewares.use(mapStoreMiddleware(server.config.root))
    server.middlewares.use(sharedStoreMiddleware(server.config.root))
    server.middlewares.use(instanceMiddleware(server.config.root))
    server.middlewares.use(profileMiddleware(server.config.root))
  },
  configurePreviewServer(server) {
    server.middlewares.use(liveEventsMiddleware())
    server.middlewares.use(mapStoreMiddleware(server.config.root))
    server.middlewares.use(sharedStoreMiddleware(server.config.root))
    server.middlewares.use(instanceMiddleware(server.config.root))
    server.middlewares.use(profileMiddleware(server.config.root))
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
})
