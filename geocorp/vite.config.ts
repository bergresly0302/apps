import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { profileMiddleware } from './scripts/profile-store'
import { liveEventsMiddleware } from './scripts/live-events'
import { mapStoreMiddleware } from './scripts/map-store'

/** Serves the project data file (`data/profile.json`) under /api/profile. */
const profileStore = (): Plugin => ({
  name: 'geocorp-profile-store',
  configureServer(server) {
    server.middlewares.use(liveEventsMiddleware())
    server.middlewares.use(mapStoreMiddleware(server.config.root))
    server.middlewares.use(profileMiddleware(server.config.root))
  },
  configurePreviewServer(server) {
    server.middlewares.use(liveEventsMiddleware())
    server.middlewares.use(mapStoreMiddleware(server.config.root))
    server.middlewares.use(profileMiddleware(server.config.root))
  },
})

/**
 * The build targets two hosts: a normal developer machine and the sandboxed
 * preview environment (proxied under *.e2b.app). HMR is disabled so the module
 * graph does not depend on the socket client, and `allowedHosts` is open so the
 * proxied origin is accepted.
 */
export default defineConfig({
  plugins: [react(), profileStore()],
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
