/**
 * Duplicate protection for records entered by hand: the same name + city, or
 * the same registration code, as another active record. A warning, never a
 * block — two branches of one company can legitimately share a name.
 * (Imports match by Record ID, then name + city; a repeated save is detected
 * by the server's idempotent field merge.)
 */
import type { Company } from './types'

export type DuplicateReason = 'name-city' | 'register'
export interface DuplicateHit { company: Company; reason: DuplicateReason }

const norm = (v: unknown): string =>
  String(v ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0640]/g, '') /* Arabic diacritics / tatweel */
    .replace(/[\s\-_.]+/g, ' ')
    .trim()

export function findDuplicate(
  companies: Company[],
  candidate: { name?: unknown; city?: unknown; registerCode?: unknown },
  selfId?: string | null,
): DuplicateHit | null {
  const name = norm(candidate.name)
  const city = norm(candidate.city)
  const reg = norm(candidate.registerCode).replace(/ /g, '')
  for (const c of companies) {
    if (c.archived || (selfId && c.id === selfId)) continue
    if (reg && norm(c.registerCode).replace(/ /g, '') === reg) return { company: c, reason: 'register' }
  }
  if (!name) return null
  for (const c of companies) {
    if (c.archived || (selfId && c.id === selfId)) continue
    if (norm(c.name) === name && (!city || norm(c.city) === city)) return { company: c, reason: 'name-city' }
  }
  return null
}
