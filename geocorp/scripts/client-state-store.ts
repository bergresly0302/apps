import type { IncomingMessage, ServerResponse } from 'node:http'
import { sessionAccount } from './account-store'
import { openDb, sendJson } from './profile-store'

const MAX_BODY = 8 * 1024 * 1024
const RESERVED = new Set([
  'geocorp.records.v1', 'geocorp.fields.v1', 'geocorp.categories.v1', 'geocorp.prefs.v1',
  'geocorp.raster.hidden.v1', 'geocorp.raster.hiddenStreaming.v1', 'geocorp.raster.kindOverrides.v1',
  'geocorp.roles.v1', 'geocorp.organization.v1',
])
const allowedKey = (key: string) => /^geocorp\.[a-zA-Z0-9._:-]{1,180}$/.test(key) && !/^geocorp\.(?:accounts|session|resets|auth)(?:\.|$)/i.test(key)
const containsSecret = (value: unknown): boolean => {
  if (!value || typeof value !== 'object') return false
  if (Array.isArray(value)) return value.some(containsSecret)
  return Object.entries(value as Record<string, unknown>).some(([key, child]) =>
    /password|passhash|credential|secret|token/i.test(key) || containsSecret(child))
}

function readJson(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    let size = 0
    req.on('data', (chunk: Buffer) => {
      size += chunk.length
      if (size > MAX_BODY) { reject(new Error('state payload too large')); req.destroy(); return }
      chunks.push(chunk)
    })
    req.on('end', () => {
      try {
        const value = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}') as unknown
        if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('invalid state payload')
        resolve(value as Record<string, unknown>)
      } catch (error) { reject(error) }
    })
    req.on('error', reject)
  })
}

/** Account-scoped persistent UI/device state. Business records stay in the normalized profile tables. */
export function clientStateMiddleware(root: string) {
  const db = openDb(root)
  db.exec(`CREATE TABLE IF NOT EXISTS client_state (
    account_id TEXT NOT NULL,
    key TEXT NOT NULL,
    value TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    PRIMARY KEY (account_id, key)
  )`)
  return (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const url = new URL(req.url ?? '/', 'http://localhost')
    if (url.pathname !== '/api/device-state') return next()
    const account = sessionAccount(root, req)
    if (!account) { sendJson(res, 401, { ok: false, error: 'authentication required' }); req.resume(); return }
    if (req.method === 'GET') {
      const rows = db.prepare('SELECT key, value FROM client_state WHERE account_id = ? ORDER BY key').all(account.id) as { key: string; value: string }[]
      const state: Record<string, string> = {}
      for (const row of rows) state[row.key] = row.value
      sendJson(res, 200, { ok: true, state })
      return
    }
    if (req.method !== 'PUT' && req.method !== 'POST') {
      res.statusCode = 405; res.setHeader('allow', 'GET, PUT, POST'); res.end(); return
    }
    void readJson(req).then((body) => {
      const changes = body.changes
      if (!changes || typeof changes !== 'object' || Array.isArray(changes)) { sendJson(res, 400, { ok: false, error: 'changes must be an object' }); return }
      const pairs = Object.entries(changes as Record<string, unknown>)
      if (pairs.length > 5000) { sendJson(res, 413, { ok: false, error: 'too many state keys' }); return }
      const invalid = pairs.find(([key, value]) => !allowedKey(key) || RESERVED.has(key) || (value !== null && typeof value !== 'string'))
      if (invalid) { sendJson(res, 400, { ok: false, error: `invalid state key: ${invalid[0]}` }); return }
      for (const [key, value] of pairs) {
        if (typeof value === 'string') {
          try { if (containsSecret(JSON.parse(value))) { sendJson(res, 400, { ok: false, error: `secret-bearing state is not stored: ${key}` }); return } }
          catch { /* plain text preferences are valid */ }
        }
      }
      const put = db.prepare('INSERT INTO client_state (account_id, key, value, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(account_id, key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at')
      const remove = db.prepare('DELETE FROM client_state WHERE account_id = ? AND key = ?')
      const now = new Date().toISOString()
      db.exec('BEGIN')
      try {
        for (const [key, value] of pairs) value === null ? remove.run(account.id, key) : put.run(account.id, key, value, now)
        db.exec('COMMIT')
      } catch (error) { db.exec('ROLLBACK'); throw error }
      sendJson(res, 200, { ok: true, saved: pairs.length, savedAt: now })
    }).catch((error: Error) => {
      if (!res.headersSent) sendJson(res, 400, { ok: false, error: error.message || 'invalid state payload' })
    })
  }
}
