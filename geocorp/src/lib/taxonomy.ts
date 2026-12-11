/**
 * Centralized taxonomy — the single source of truth for every configurable value.
 *
 * Categories, importance levels, statuses and type options all originate here.
 * The store, forms, filters, exports, import mapper and reports all read from
 * this one module, so changing a label or adding an option updates every screen
 * without a second edit anywhere.
 *
 * == Standard categories (spec §4.1) =========================================
 * Manufacturing · Logistics · Retail · Technology · Energy · Healthcare
 *
 * == Importance (spec §4.2) ================================================
 * Critical · High · Medium · Low
 *
 * == Statuses (spec §4.4) ================================================
 * Active · Under Review · In Preparation · Inactive · Needs Review
 *
 * == Types (spec §4.3) ====================================================
 * Types are defined and controlled by the user. The app never invents or
 * auto-assigns a Type. Built-in starter options can be removed/replaced by
 * the user at any time through the field editor.
 */

import type { IconName } from '../components/ui/Icon'

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------

/** Standard category ids and their human-readable labels. */
export const STANDARD_CATEGORIES: ReadonlyArray<{
  id: string
  name: string
  color: string
  icon: IconName
  description: string
}> = [
  { id: 'manufacturing', name: 'Manufacturing', color: '#2dd4bf', icon: 'building', description: 'Production plants and industrial facilities' },
  { id: 'logistics',     name: 'Logistics',     color: '#60a5fa', icon: 'layers',   description: 'Freight, warehousing and distribution' },
  { id: 'retail',        name: 'Retail',        color: '#fbbf24', icon: 'tags',     description: 'Store networks and consumer outlets' },
  { id: 'technology',    name: 'Technology',    color: '#a78bfa', icon: 'command',  description: 'Software, hardware and IT services' },
  { id: 'energy',        name: 'Energy',        color: '#34d399', icon: 'trend',    description: 'Generation, utilities and renewables' },
  { id: 'healthcare',    name: 'Healthcare',    color: '#f87171', icon: 'shield',   description: 'Clinics, labs and medical suppliers' },
]

// ---------------------------------------------------------------------------
// Importance
// ---------------------------------------------------------------------------

export const IMPORTANCE_LEVELS: ReadonlyArray<{ value: string; label: string }> = [
  { value: 'Critical', label: 'Critical' },
  { value: 'High',     label: 'High' },
  { value: 'Medium',   label: 'Medium' },
  { value: 'Low',      label: 'Low' },
]

// ---------------------------------------------------------------------------
// Statuses  (spec §4.4 — note: "Needs Review" not "Requires Review")
// ---------------------------------------------------------------------------

export const STATUS_DEFS: ReadonlyArray<{
  id: string
  name: string
  tone: 'success' | 'warning' | 'info' | 'neutral' | 'danger' | 'violet'
}> = [
  { id: 'active',     name: 'Active',           tone: 'success' },
  { id: 'pending',    name: 'Under Review',     tone: 'warning' },
  { id: 'onboarding', name: 'In Preparation',   tone: 'info'    },
  { id: 'inactive',   name: 'Inactive',         tone: 'neutral' },
  { id: 'flagged',    name: 'Needs Review',     tone: 'danger'  },
]

// ---------------------------------------------------------------------------
// Type — user-defined. Starter set only; the app never assigns automatically.
// ---------------------------------------------------------------------------

/** Initial type options that the user may keep, remove or replace entirely. */
export const DEFAULT_TYPE_OPTIONS: string[] = ['Customer', 'Partner', 'Supplier']

// ---------------------------------------------------------------------------
// Import interpretation (spec §4.5)
// ---------------------------------------------------------------------------

/** Maps free-text import values for Status and Open/Closed semantics. */
export const IMPORT_STATUS_MAP: Record<string, string> = {
  // Open → Active  (spec §4.5)
  open:     'active',
  'open':   'active',
  // Closed → Inactive  (spec §4.5)
  closed:   'inactive',
  'closed': 'inactive',
  // Direct status labels → ids
  active:   'active',
  'under review': 'pending',
  'in preparation': 'onboarding',
  inactive: 'inactive',
  'needs review': 'flagged',
  'requires review': 'flagged', // backward-compat with older exports
  pending:  'pending',
  onboarding: 'onboarding',
  flagged:  'flagged',
}

/** Maps free-text import values for Importance. */
export const IMPORT_IMPORTANCE_MAP: Record<string, string> = {
  critical: 'Critical',
  high:     'High',
  medium:   'Medium',
  low:      'Low',
}

/** Maps free-text import values for Type — only resolves user-defined options. */
export const IMPORT_TYPE_MAP: Record<string, string> = {}
// Type values are NOT auto-assigned; see resolveImportType below.

/**
 * Resolve a type value from an import row.
 * Returns the raw value unchanged ONLY if it matches a known option.
 * Returns '' (empty) for anything unknown — never invents a type.
 */
export function resolveImportType(
  raw: string,
  availableOptions: string[] = DEFAULT_TYPE_OPTIONS,
): string {
  const n = raw.trim()
  if (!n) return ''
  const found = availableOptions.find((opt) => opt.toLowerCase() === n.toLowerCase())
  return found ?? '' // empty = leave field empty (spec §4.5)
}

/**
 * Resolve a status value from an import row.
 * Open → Active, Closed → Inactive, other recognised values → their id.
 * Unknown values are left as-is (stored verbatim) — never silently dropped.
 */
export function resolveImportStatus(raw: string): string {
  const n = raw.trim().toLowerCase()
  if (!n) return ''
  return IMPORT_STATUS_MAP[n] ?? raw.trim()
}

/**
 * Resolve an importance value from an import row.
 */
export function resolveImportImportance(raw: string): string {
  const n = raw.trim().toLowerCase()
  if (!n) return ''
  return IMPORT_IMPORTANCE_MAP[n] ?? raw.trim()
}

// ---------------------------------------------------------------------------
// Label lookup helpers (used by UI, filters, exports)
// ---------------------------------------------------------------------------

/**
 * Category label — prefers the user's custom name when the category was renamed.
 */
export function categoryDisplayName(
  id: string,
  userCategories: Array<{ id: string; name: string }>,
  t: (key: string, fallback: string) => string,
): string {
  const custom = userCategories.find((c) => c.id === id)
  if (custom) return custom.name
  const std = STANDARD_CATEGORIES.find((c) => c.id === id)
  return std ? t(`cat.${id}`, std.name) : id
}

/**
 * Status label.
 */
export function statusDisplayName(
  id: string,
  t: (key: string, fallback: string) => string,
): string {
  const def = STATUS_DEFS.find((s) => s.id === id)
  return def ? t(`status.${id}`, def.name) : id
}

/**
 * Importance label — rendered through the i18n dictionary so it flips in Arabic.
 */
export function importanceDisplayName(
  value: string,
  t: (key: string, fallback: string) => string,
): string {
  if (!value) return ''
  return t(`importance.${value}`, value)
}

/**
 * Type label — user-defined options render exactly as typed.
 */
export function typeDisplayName(value: string, t: (key: string, fallback: string) => string): string {
  if (!value) return ''
  return t(`type.${value}`, value)
}
