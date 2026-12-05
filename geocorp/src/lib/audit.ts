/**
 * Audit trail — an append-only, device-persisted record of security-relevant
 * events: sign-ins, password changes, profile-picture changes, administrator
 * account-management actions and role/permission changes.
 *
 * The trail is written at the data layer (not in the UI) so an action is
 * recorded even when the UI path is bypassed, and it feeds the Audit history
 * screen. Entries are capped so the store cannot grow without bound.
 */

import { queueJournal, type JournalEntry } from './journal'

export type AuditKind = 'record' | 'form' | 'data' | 'access' | 'system'
export type AuditTone = 'success' | 'info' | 'warning' | 'danger' | 'neutral'

export interface AuditEntry {
  id: string
  actor: string
  action: string
  target: string
  at: string
  kind: AuditKind
  tone: AuditTone
  /** Company the entry is about (record history on the company page). */
  recordId?: string
  /** Field keys an edit changed. */
  fields?: string[]
}

const KEY = 'geocorp.audit.v1'
const CAP = 600

export const AUDIT_EVENT = 'geocorp:audit'

export function readAudit(): AuditEntry[] {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as AuditEntry[]
    if (!Array.isArray(parsed)) return []
    /* Demo entries of earlier builds (ids a1…a8) are dropped. */
    return parsed.filter((e) => e && typeof e.id === 'string' && !/^a\d$/.test(e.id)).slice(0, CAP)
  } catch {
    return []
  }
}

function write(entries: AuditEntry[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(entries.slice(0, CAP)))
  } catch {
    /* private mode / quota — the trail stays in memory */
  }
  try { window.dispatchEvent(new Event(AUDIT_EVENT)) } catch { /* non-DOM */ }
}

/** Append a single event. Called from the data layer on every security action. */
export function recordAudit(entry: Omit<AuditEntry, 'id' | 'at'>): void {
  const full: AuditEntry = {
    ...entry,
    id: `a-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    at: new Date().toISOString(),
  }
  write([full, ...readAudit()])
  /* Shared with every device through the server journal. */
  queueJournal({ ...full, kind: 'audit', auditKind: full.kind } as unknown as JournalEntry)
}

/** Merge audit entries from the shared journal (newest first, no duplicates). */
export function mergeAudit(entries: Array<Record<string, unknown>>): boolean {
  const current = readAudit()
  const known = new Set(current.map((e) => e.id))
  const fresh: AuditEntry[] = []
  for (const e of entries) {
    const id = String(e.id ?? '')
    if (!id || known.has(id)) continue
    known.add(id)
    fresh.push({
      id,
      actor: String(e.actor ?? ''),
      action: String(e.action ?? ''),
      target: String(e.target ?? ''),
      at: String(e.at ?? new Date().toISOString()),
      kind: (e.auditKind as AuditKind) ?? 'system',
      tone: (e.tone as AuditTone) ?? 'neutral',
      ...(typeof e.recordId === 'string' ? { recordId: e.recordId } : {}),
      ...(Array.isArray(e.fields) ? { fields: (e.fields as unknown[]).map(String).slice(0, 40) } : {}),
    })
  }
  if (!fresh.length) return false
  write([...fresh, ...current].sort((a, b) => b.at.localeCompare(a.at)))
  return true
}

export function subscribeAudit(listener: () => void): () => void {
  const onStorage = (event: StorageEvent) => { if (event.key === KEY) listener() }
  const onEvent = () => listener()
  window.addEventListener('storage', onStorage)
  window.addEventListener(AUDIT_EVENT, onEvent)
  return () => {
    window.removeEventListener('storage', onStorage)
    window.removeEventListener(AUDIT_EVENT, onEvent)
  }
}
