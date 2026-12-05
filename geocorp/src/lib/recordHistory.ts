/**
 * Record history — what THIS device's user changed on each company, written
 * to the shared audit journal so every device shows the same History tab.
 *
 * Fed from the store's persistence effect (every mutation path lands there).
 * Changes that arrived from the server are skipped (the device that made
 * them recorded them). Bulk changes (imports, restores, sample-data removal)
 * record their own single summary entry, so lists of more than BULK records
 * are not itemised. Quick successive edits to one record (typing tags,
 * several contacts) are merged into one entry.
 */
import type { Company } from './types'
import { recordAudit } from './audit'
import { remoteObjects, remoteRemovals } from './recordSync'

const BULK = 20
const MERGE_MS = 1500
/* Book-keeping fields — never “an edit”. */
const IGNORED = new Set(['syncState', 'updatedAt', 'recordVersion', 'healthScore'])

const sameFiles = (a: unknown, b: unknown) => {
  const key = (v: unknown) => (Array.isArray(v) ? v.map((f) => `${(f as { id?: string }).id}|${(f as { name?: string }).name}|${(f as { caption?: string }).caption ?? ''}`).join(',') : '')
  return key(a) === key(b)
}
const same = (field: string, a: unknown, b: unknown) =>
  a === b || (field === 'photos' || field === 'documents' || field === 'logo' ? sameFiles(field === 'logo' ? [a] : a, field === 'logo' ? [b] : b) : JSON.stringify(a ?? null) === JSON.stringify(b ?? null))

export type HistoryEvent =
  | { type: 'created'; record: Company }
  | { type: 'deleted'; record: Company }
  | { type: 'archived' | 'restored'; record: Company }
  | { type: 'edited'; record: Company; fields: string[] }

/** Pure diff of two renders (exported for tests). */
export function historyEvents(prev: Company[], next: Company[]): HistoryEvent[] {
  if (prev === next) return []
  const before = new Map(prev.map((c) => [c.id, c]))
  const out: HistoryEvent[] = []
  const seen = new Set<string>()
  for (const c of next) {
    seen.add(c.id)
    const old = before.get(c.id)
    if (old === c || remoteObjects.has(c)) continue
    if (!old) { out.push({ type: 'created', record: c }); continue }
    if (Boolean(old.archived) !== Boolean(c.archived)) { out.push({ type: c.archived ? 'archived' : 'restored', record: c }); continue }
    const fields: string[] = []
    for (const k of new Set([...Object.keys(old), ...Object.keys(c)])) {
      if (IGNORED.has(k)) continue
      if (!same(k, (old as unknown as Record<string, unknown>)[k], (c as unknown as Record<string, unknown>)[k])) fields.push(k)
    }
    if (fields.length) out.push({ type: 'edited', record: c, fields })
  }
  for (const [id, old] of before) if (!seen.has(id) && !remoteRemovals.has(id)) out.push({ type: 'deleted', record: old })
  return out
}

const pendingEdits = new Map<string, { record: Company; fields: Set<string>; actor: string; timer: ReturnType<typeof setTimeout> }>()

const flushEdit = (id: string) => {
  const p = pendingEdits.get(id)
  if (!p) return
  pendingEdits.delete(id)
  clearTimeout(p.timer)
  const fields = [...p.fields]
  recordAudit({ actor: p.actor, action: 'Edited record', target: p.record.name, kind: 'record', tone: 'info', recordId: id, fields })
}

/** Write the entries for one state change. Call BEFORE trackChanges (it consumes remoteRemovals). */
export function recordHistory(prev: Company[], next: Company[], actor: string): void {
  const events = historyEvents(prev, next)
  if (!events.length || events.length > BULK) return
  for (const e of events) {
    const id = e.record.id
    if (e.type === 'edited') {
      const p = pendingEdits.get(id)
      if (p) {
        e.fields.forEach((f) => p.fields.add(f))
        p.record = e.record
        clearTimeout(p.timer)
        p.timer = setTimeout(() => flushEdit(id), MERGE_MS)
      } else {
        pendingEdits.set(id, { record: e.record, fields: new Set(e.fields), actor, timer: setTimeout(() => flushEdit(id), MERGE_MS) })
      }
      continue
    }
    flushEdit(id)
    const action = e.type === 'created' ? 'Created record' : e.type === 'deleted' ? 'Deleted record' : e.type === 'archived' ? 'Archived record' : 'Restored record'
    const tone = e.type === 'created' || e.type === 'restored' ? 'success' : e.type === 'deleted' ? 'danger' : 'warning'
    recordAudit({ actor, action, target: e.record.name, kind: 'record', tone, recordId: id })
  }
}

/** Write merged edits now (before unload). */
export function flushHistory(): void {
  for (const id of [...pendingEdits.keys()]) flushEdit(id)
}
