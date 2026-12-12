/**
 * Shared journal — the audit trail and in-app notifications, kept on the
 * GeoCorp server so every device sees the same history and alerts.
 *
 *   GET  /api/journal?since=<seq>          entries after a cursor (both kinds)
 *   POST /api/journal { entries }          append (idempotent by entry id)
 *   GET  /api/journal/reads?accountId=     ids this member has read
 *   POST /api/journal/reads { accountId, ids }
 *
 * Entries are append-only and de-duplicated by id, so a device that retries
 * after a dropped connection never creates a duplicate. The journal is capped
 * (latest 5 000 audit entries, 1 000 notifications).
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { DatabaseSync } from 'node:sqlite'
import { broadcast } from './live-events'
import { sessionAccount } from './account-store'
import { openDb, readBody, sendJson } from './profile-store'
import { API_ACTOR_CONTEXT, API_PERMISSION_CONTEXT, type ApiPermissionRequest } from './api-context'

const CAPS: Record<string, number> = { audit: 5000, notification: 1000 }
const prepared = new WeakSet<DatabaseSync>()

function db(root: string): DatabaseSync {
  const d = openDb(root)
  if (!prepared.has(d)) {
    d.exec(`
      CREATE TABLE IF NOT EXISTS journal (
        seq INTEGER PRIMARY KEY AUTOINCREMENT,
        id TEXT NOT NULL UNIQUE,
        kind TEXT NOT NULL,
        at TEXT NOT NULL,
        data TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS journal_reads (
        account_id TEXT NOT NULL,
        entry_id TEXT NOT NULL,
        PRIMARY KEY (account_id, entry_id)
      );
    `)
    prepared.add(d)
  }
  return d
}

/** Append entries (used by the HTTP route and by other server modules). Returns how many were new. */
export function appendJournal(root: string, entries: Record<string, unknown>[]): number {
  const d = db(root)
  let added = 0
  d.exec('BEGIN')
  try {
    for (const e of entries) {
      const id = typeof e.id === 'string' && e.id ? e.id.slice(0, 120) : null
      const kind = e.kind === 'audit' || e.kind === 'notification' ? e.kind : null
      if (!id || !kind) continue
      const at = typeof e.at === 'string' && !Number.isNaN(Date.parse(e.at)) ? e.at : new Date().toISOString()
      const text = JSON.stringify(e)
      if (text.length > 64 * 1024) continue
      const r = d.prepare('INSERT OR IGNORE INTO journal (id, kind, at, data) VALUES (?, ?, ?, ?)').run(id, kind, at, text)
      added += Number(r.changes ?? 0)
    }
    for (const [kind, cap] of Object.entries(CAPS)) {
      d.prepare('DELETE FROM journal WHERE kind = ? AND seq NOT IN (SELECT seq FROM journal WHERE kind = ? ORDER BY seq DESC LIMIT ?)').run(kind, kind, cap)
    }
    d.exec('COMMIT')
  } catch (err) {
    d.exec('ROLLBACK')
    throw err
  }
  if (added) broadcast({ type: 'journal' })
  return added
}

export function journalMiddleware(root: string) {
  return (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const [urlPath, query = ''] = (req.url ?? '').split('?')
    if (urlPath !== '/api/journal' && urlPath !== '/api/journal/reads') return next()
    const params = new URLSearchParams(query)
    const d = db(root)
    const run = async () => {
      /* Reading the shared log needs a signed-in member; writing stays open so
         entries queued before sign-in (e.g. a registration) are not lost. */
      const me = req.method === 'GET' || urlPath === '/api/journal/reads' ? sessionAccount(root, req) : null
      if ((req.method === 'GET' || urlPath === '/api/journal/reads') && !me) return sendJson(res, 401, { ok: false, error: 'session' })
      if (urlPath === '/api/journal' && req.method === 'GET') {
        const since = Number.parseInt(params.get('since') ?? '0', 10) || 0
        const rows = d.prepare('SELECT seq, data FROM journal WHERE seq > ? ORDER BY seq ASC LIMIT 6000').all(since) as { seq: number; data: string }[]
        const max = Number((d.prepare('SELECT COALESCE(MAX(seq), 0) AS m FROM journal').get() as { m: number }).m)
        const isAdmin = me!.roleId === 'admin'
        const permissions = (req as IncomingMessage & ApiPermissionRequest)[API_PERMISSION_CONTEXT]
        const canReadAudit = isAdmin || Boolean(permissions?.has('audit.view') || permissions?.has('settings.audit.view'))
        const entries = rows.flatMap((r) => { try { return [{ ...JSON.parse(r.data), seq: r.seq }] } catch { return [] } })
          /* Audit entries require audit permission; administrator notifications stay private. */
          .filter((e) => (canReadAudit || e.kind !== 'audit') && (isAdmin || !(e.kind === 'notification' && e.audience === 'admin')))
        return sendJson(res, 200, { ok: true, seq: max, entries })
      }
      if (urlPath === '/api/journal' && req.method === 'POST') {
        const body = JSON.parse((await readBody(req)) || '{}') as { entries?: unknown }
        const list = Array.isArray(body.entries) ? (body.entries as Record<string, unknown>[]) : []
        const actor = (req as IncomingMessage & ApiPermissionRequest)[API_ACTOR_CONTEXT]
        const trusted = list.flatMap((entry) => {
          if (entry.kind === 'audit') return [{ ...entry, actor: actor?.name ?? 'Member' }]
          if (entry.kind === 'notification' && entry.audience === 'admin' && actor?.roleId !== 'admin') return []
          return [entry]
        })
        const added = appendJournal(root, trusted.slice(0, 2000))
        return sendJson(res, 200, { ok: true, added })
      }
      if (urlPath === '/api/journal/reads' && req.method === 'GET') {
        const accountId = me!.id
        void params
        const ids = (d.prepare('SELECT entry_id FROM journal_reads WHERE account_id = ?').all(accountId) as { entry_id: string }[]).map((r) => r.entry_id)
        return sendJson(res, 200, { ok: true, ids })
      }
      if (urlPath === '/api/journal/reads' && req.method === 'POST') {
        const body = JSON.parse((await readBody(req)) || '{}') as { accountId?: unknown; ids?: unknown }
        const accountId = me!.id
        const ids = Array.isArray(body.ids) ? (body.ids as unknown[]).filter((x): x is string => typeof x === 'string').slice(0, 5000) : []
        d.exec('BEGIN')
        try {
          for (const id of ids) d.prepare('INSERT OR IGNORE INTO journal_reads (account_id, entry_id) VALUES (?, ?)').run(accountId, id)
          d.exec('COMMIT')
        } catch (err) { d.exec('ROLLBACK'); throw err }
        broadcast({ type: 'journal', id: accountId })
        return sendJson(res, 200, { ok: true })
      }
      return sendJson(res, 405, { ok: false, error: 'method not allowed' })
    }
    run().catch((err: Error) => sendJson(res, 400, { ok: false, error: err.message }))
  }
}
