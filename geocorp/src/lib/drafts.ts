/**
 * Autosaved form drafts. An unfinished form survives a reload, a closed tab
 * or a crash: while the user types, the draft is written to this browser
 * every couple of seconds (and immediately when the page is hidden). When the
 * same form opens again, the draft is offered back. Saving or discarding the
 * form removes it.
 *
 * Drafts are per member and per record (`new` for a record being created) and
 * expire after 30 days. They never leave this device — the saved record is
 * what syncs.
 */
import { getSession } from './auth'

const PREFIX = 'geocorp.draft.'
const MAX_AGE_MS = 30 * 86_400_000

export interface StoredDraft<T> { at: string; data: T; base?: string }

const keyOf = (form: string, id: string) => `${PREFIX}${form}.${getSession()?.accountId ?? 'anon'}.${id}.v1`

export function readDraft<T>(form: string, id: string): StoredDraft<T> | null {
  try {
    const raw = localStorage.getItem(keyOf(form, id))
    if (!raw) return null
    const parsed = JSON.parse(raw) as StoredDraft<T>
    if (!parsed || typeof parsed.at !== 'string' || Date.now() - Date.parse(parsed.at) > MAX_AGE_MS) {
      localStorage.removeItem(keyOf(form, id))
      return null
    }
    return parsed
  } catch {
    return null
  }
}

/**
 * Write a draft. When browser storage is full, `lighten` may return a smaller
 * version (e.g. without inline pictures) that is tried next. Returns whether
 * a draft was stored.
 */
export function writeDraft<T>(form: string, id: string, data: T, opts: { base?: string; lighten?: (d: T) => T } = {}): boolean {
  const entry = (d: T): string => JSON.stringify({ at: new Date().toISOString(), data: d, ...(opts.base ? { base: opts.base } : {}) })
  try {
    localStorage.setItem(keyOf(form, id), entry(data))
    return true
  } catch {
    if (!opts.lighten) return false
    try { localStorage.setItem(keyOf(form, id), entry(opts.lighten(data))); return true } catch { return false }
  }
}

export function clearDraft(form: string, id: string): void {
  try { localStorage.removeItem(keyOf(form, id)) } catch { /* private mode */ }
}

/** Remove expired drafts (called at start-up). */
export function pruneDrafts(now = Date.now()): number {
  let removed = 0
  try {
    for (let i = localStorage.length - 1; i >= 0; i -= 1) {
      const key = localStorage.key(i)
      if (!key || !key.startsWith(PREFIX)) continue
      try {
        const at = (JSON.parse(localStorage.getItem(key) ?? '{}') as { at?: string }).at
        if (!at || now - Date.parse(at) > MAX_AGE_MS) { localStorage.removeItem(key); removed += 1 }
      } catch { localStorage.removeItem(key); removed += 1 }
    }
  } catch { /* storage unavailable */ }
  return removed
}
