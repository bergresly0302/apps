import fs from 'node:fs'
import path from 'node:path'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { profileMiddleware } from './profile-store'
import { liveEventsMiddleware } from './live-events'
import { mapStoreMiddleware } from './map-store'
import { sharedStoreMiddleware, instanceMiddleware } from './shared-store'
import { accountMiddleware } from './account-store'
import { apiSecurityMiddleware } from './api-security'
import { journalMiddleware } from './journal-store'
import { fileStoreMiddleware } from './file-store'
import { backupMiddleware } from './backup-store'
import { clientStateMiddleware } from './client-state-store'

const appRoot = path.resolve(process.cwd())
const distRoot = path.join(appRoot, 'dist')
const dataRoot = path.resolve(process.env.GEOCORP_DATA_ROOT || appRoot)
const port = Number(process.env.PORT || 5173)
const host = process.env.HOST || '0.0.0.0'
const version = (() => { try { return (JSON.parse(fs.readFileSync(path.join(appRoot, 'package.json'), 'utf8')) as { version: string }).version } catch { return '0' } })()

const middleware = [
  liveEventsMiddleware(),
  accountMiddleware(dataRoot),
  apiSecurityMiddleware(dataRoot),
  clientStateMiddleware(dataRoot),
  mapStoreMiddleware(dataRoot),
  sharedStoreMiddleware(dataRoot),
  instanceMiddleware(dataRoot),
  journalMiddleware(dataRoot),
  fileStoreMiddleware(dataRoot),
  backupMiddleware(dataRoot, version),
  profileMiddleware(dataRoot),
]

const contentTypes: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.bmp': 'image/bmp', '.ico': 'image/x-icon',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.wasm': 'application/wasm',
}

function staticHandler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.statusCode = 405
    res.setHeader('allow', 'GET, HEAD')
    res.end('Method not allowed')
    return
  }
  let pathname: string
  try { pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname) } catch { res.statusCode = 400; res.end('Bad request'); return }
  const candidate = path.resolve(distRoot, `.${pathname}`)
  if (!candidate.startsWith(`${distRoot}${path.sep}`) && candidate !== distRoot) { res.statusCode = 400; res.end('Bad path'); return }
  const file = fs.existsSync(candidate) && fs.statSync(candidate).isFile() ? candidate : path.join(distRoot, 'index.html')
  if (!fs.existsSync(file)) { res.statusCode = 503; res.end('GeoCorp build not found. Run npm run build.'); return }
  res.statusCode = 200
  res.setHeader('content-type', contentTypes[path.extname(file).toLowerCase()] ?? 'application/octet-stream')
  res.setHeader('x-content-type-options', 'nosniff')
  res.setHeader('referrer-policy', 'strict-origin-when-cross-origin')
  res.setHeader('cache-control', file.endsWith('index.html') ? 'no-cache' : 'public, max-age=31536000, immutable')
  if (req.method === 'HEAD') { res.end(); return }
  fs.createReadStream(file).on('error', () => { if (!res.headersSent) { res.statusCode = 500; res.end('Could not read file') } }).pipe(res)
}

const server = createServer((req, res) => {
  let index = 0
  const next = () => {
    const current = middleware[index++]
    if (current) current(req, res, next)
    else if ((req.url ?? '').startsWith('/api/')) { res.statusCode = 404; res.setHeader('content-type', 'application/json'); res.end('{"ok":false,"error":"not found"}') }
    else staticHandler(req, res)
  }
  try { next() } catch (error) {
    console.error('Request failed:', error)
    if (!res.headersSent) { res.statusCode = 500; res.setHeader('content-type', 'application/json'); res.end('{"ok":false,"error":"internal server error"}') }
  }
})

server.listen(port, host, () => {
  fs.mkdirSync(path.join(dataRoot, 'data'), { recursive: true })
  console.log(`GeoCorp production server listening on http://${host}:${port}`)
  console.log(`Persistent application data: ${path.join(dataRoot, 'data')}`)
})

for (const signal of ['SIGINT', 'SIGTERM'] as const) process.on(signal, () => server.close(() => process.exit(0)))
