/**
 * Shared journal client — the audit trail and in-app notifications live on
 * the GeoCorp server (`/api/journal`) so every device shows the same history
 * and alerts.
 *
 *  - New entries go to an outbox in browser storage first, then to the
 *    server (idempotent by id — a retry never duplicates anything).
 *  - Other devices' entries are pulled after a cursor (`seq`) on every live
 *    "journal" event, on focus and with the regular sync.
 *  - Without a server the outbox simply stays local (browser-only copy).
 */
import { getSession, serverKnown, sessionHeaders } from './auth'

const OUTBOX_KEY = 'geocorp.journal.outbox.v1'
const SEQ_KEY = 'geocorp.journal.seq.v1'

export type JournalEntry = Record<string, unknown> & { id: string; kind: 'audit' | 'notification'; at: string }

const readOutbox = (): JournalEntry[] => {
  try {
    const raw = localStorage.getItem(OUTBOX_KEY)
    const v = raw ? (JSON.parse(raw) as JournalEntry[]) : []
    return Array.isArray(v) ? v : []
  } catch { return [] }
}
const writeOutbox = (list: JournalEntry[]) => {
  try { localStorage.setItem(OUTBOX_KEY, JSON.stringify(list.slice(-2000))) } catch { /* quota */ }
}

let flushTimer: ReturnType<typeof setTimeout> | undefined
let flushing = false

/** Queue an entry for the shared journal (sent within a second, retried until it lands). */
export function queueJournal(entry: JournalEntry): void {
  writeOutbox([...readOutbox(), entry])
  if (flushTimer) clearTimeout(flushTimer)
  flushTimer = setTimeout(() => { void flushJournal() }, 800)
}

/** Send the outbox. Entries are removed only after the server confirmed them. */
export async function flushJournal(): Promise<boolean> {
  if (flushing) return false
  const batch = readOutbox()
  if (!batch.length) return true
  flushing = true
  try {
    const res = await fetch('/api/journal', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...sessionHeaders() },
      body: JSON.stringify({ entries: batch }),
    })
    if (!res.ok || !(res.headers.get('content-type') ?? '').includes('json')) return false
    const sent = new Set(batch.map((e) => e.id))
    writeOutbox(readOutbox().filter((e) => !sent.has(e.id)))
    return true
  } catch {
    return false
  } finally {
    flushing = false
  }
}

/* The cursor belongs to the signed-in member and role: what the server sends
   depends on it (administrator-only notifications), so another member signing
   in on this device starts from the beginning (merging is idempotent by id). */
const viewer = (): string => { const s = getSession(); return s ? `${s.accountId}:${s.roleId}` : '' }
const getSeq = (): number => {
  try {
    const raw = localStorage.getItem(SEQ_KEY)
    const v = raw ? (JSON.parse(raw) as { who?: string; seq?: number } | number) : 0
    return typeof v === 'object' && v && v.who === viewer() ? Number(v.seq) || 0 : 0
  } catch { return 0 }
}

/** Entries written by any device after our cursor. Null = no server. */
export async function pullJournal(): Promise<JournalEntry[] | null> {
  await flushJournal()
  try {
    const res = await fetch(`/api/journal?since=${getSeq()}`, { headers: { accept: 'application/json', ...sessionHeaders() } })
    if (!res.ok || !(res.headers.get('content-type') ?? '').includes('json')) return null
    const body = (await res.json()) as { ok?: boolean; seq?: number; entries?: JournalEntry[] }
    if (!body.ok) return null
    if (typeof body.seq === 'number') {
      try { localStorage.setItem(SEQ_KEY, JSON.stringify({ who: viewer(), seq: body.seq })) } catch { /* private mode */ }
    }
    return Array.isArray(body.entries) ? body.entries.filter((e) => e && typeof e.id === 'string') : []
  } catch {
    return null
  }
}

/** Notification ids this member has read on any device. */
export async function fetchReads(accountId: string): Promise<Set<string> | null> {
  try {
    const res = await fetch(`/api/journal/reads?accountId=${encodeURIComponent(accountId)}`, { headers: { accept: 'application/json', ...sessionHeaders() } })
    if (!res.ok || !(res.headers.get('content-type') ?? '').includes('json')) return null
    const body = (await res.json()) as { ok?: boolean; ids?: string[] }
    return body.ok && Array.isArray(body.ids) ? new Set(body.ids) : null
  } catch {
    return null
  }
}

export async function markReadOnServer(accountId: string, ids: string[]): Promise<void> {
  if (!ids.length || !serverKnown()) return
  try {
    await fetch('/api/journal/reads', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...sessionHeaders() },
      body: JSON.stringify({ accountId, ids }),
    })
  } catch { /* the next "mark all read" retries */ }
}

/** Forget the cursor (after a server data-folder change). */
export function resetJournalCursor(): void {
  try { localStorage.removeItem(SEQ_KEY) } catch { /* private mode */ }
}
