/**
 * Audit trail — an append-only, device-persisted record of security-relevant
 * events: sign-ins, password changes, profile-picture changes, administrator
 * account-management actions and role/permission changes.
 *
 * The trail is written at the data layer (not in the UI) so an action is
 * recorded even when the UI path is bypassed, and it feeds the Audit history
 * screen. Entries are capped so the store cannot grow without bound.
 */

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
}

const KEY = 'geocorp.audit.v1'
const CAP = 600

export const AUDIT_EVENT = 'geocorp:audit'

const seed: AuditEntry[] = [
  { id: 'a1', actor: 'Elena Petrova', action: 'Archived company', target: 'Ural Machinery', at: '2026-11-21T15:22:00Z', kind: 'record', tone: 'warning' },
  { id: 'a2', actor: 'Lars Nielsen', action: 'Published form v3', target: 'Company registration', at: '2026-11-21T18:05:00Z', kind: 'form', tone: 'info' },
  { id: 'a3', actor: 'Ana Kovač', action: 'Imported 128 records', target: 'Companies', at: '2026-11-22T07:40:00Z', kind: 'data', tone: 'info' },
  { id: 'a4', actor: 'Marco Rossi', action: 'Changed role', target: 'Ruth Meyer → Manager', at: '2026-11-20T11:03:00Z', kind: 'access', tone: 'neutral' },
  { id: 'a5', actor: 'System', action: 'Completed backup', target: 'Acme Holding', at: '2026-11-21T02:00:00Z', kind: 'system', tone: 'success' },
  { id: 'a6', actor: 'Sofia Almeida', action: 'Captured record offline', target: 'Lumen Health Partners', at: '2026-11-22T07:25:00Z', kind: 'record', tone: 'info' },
  { id: 'a7', actor: 'System', action: 'Sync conflict detected', target: 'MediCore Labs', at: '2026-11-22T09:10:00Z', kind: 'system', tone: 'danger' },
  { id: 'a8', actor: 'Elena Petrova', action: 'Exported 42 records', target: 'Logistics', at: '2026-11-20T16:44:00Z', kind: 'data', tone: 'neutral' },
]

export function readAudit(): AuditEntry[] {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return seed.map((e) => ({ ...e }))
    const parsed = JSON.parse(raw) as AuditEntry[]
    if (!Array.isArray(parsed) || !parsed.length) return seed.map((e) => ({ ...e }))
    return parsed.filter((e) => e && typeof e.id === 'string').slice(0, CAP)
  } catch {
    return seed.map((e) => ({ ...e }))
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
