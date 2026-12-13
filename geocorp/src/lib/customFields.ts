/**
 * Custom-field engine for company records.
 *
 * One ordered list of *field definitions* drives everything: the Add Company
 * panel, the details panel, validation, the export column set and the import
 * mapper. Adding a field to that list makes it appear everywhere with no other
 * change — the same rule the form builder uses, and the reason nothing here is
 * hard-coded per screen.
 *
 * A definition either writes to a column on the record (`target: 'code'`) or to
 * the record's `customFields` map (`target: 'custom'`). The fields shipped with
 * the product are `builtin` — they can be renamed, reordered or hidden, but not
 * deleted, so no existing record silently loses a value.
 */
import type { AttachedFile, Company, StatusDef } from './types'
import { currentLang, translate, type Lang } from './i18n'

export type CustomFieldType =
  | 'short_text' | 'long_text' | 'integer' | 'decimal' | 'currency' | 'percentage'
  /** Free text with an editable list of suggestions. */
  | 'suggest'
  | 'date' | 'time' | 'datetime' | 'boolean'
  | 'select' | 'multiselect' | 'radio'
  | 'email' | 'phone' | 'url' | 'ip' | 'password' | 'tags'
  /** A single image that represents the company. */
  | 'logo'

export interface CustomFieldTypeMeta {
  type: CustomFieldType
  label: string
  /** Short description shown in the type picker. */
  hint: string
  /** True for types that carry an options list. */
  choice?: boolean
}

export const CUSTOM_FIELD_TYPES: CustomFieldTypeMeta[] = [
  { type: 'short_text', label: 'Text', hint: 'Single line' },
  { type: 'suggest', label: 'Text with options', hint: 'Pick from a list or type a new value', choice: true },
  { type: 'long_text', label: 'Long text', hint: 'Several lines / notes' },
  { type: 'integer', label: 'Whole number', hint: 'e.g. 12' },
  { type: 'decimal', label: 'Decimal', hint: 'e.g. 12.5' },
  { type: 'currency', label: 'Currency', hint: 'Money amount' },
  { type: 'percentage', label: 'Percentage', hint: '0–100' },
  { type: 'date', label: 'Date', hint: 'Calendar date' },
  { type: 'time', label: 'Time', hint: 'Clock time' },
  { type: 'datetime', label: 'Date & time', hint: 'Date plus time' },
  { type: 'boolean', label: 'Yes / no', hint: 'A single toggle' },
  { type: 'select', label: 'Choice — dropdown', hint: 'One option from a list', choice: true },
  { type: 'radio', label: 'Choice — buttons', hint: 'One option, all visible', choice: true },
  { type: 'multiselect', label: 'Choice — multiple', hint: 'Several options', choice: true },
  { type: 'email', label: 'Email', hint: 'Validated address' },
  { type: 'phone', label: 'Phone', hint: 'Contact number' },
  { type: 'url', label: 'Website', hint: 'Validated URL' },
  { type: 'ip', label: 'IP address', hint: 'IPv4 or IPv6' },
  { type: 'password', label: 'Password', hint: 'Shown in record views; included in exports' },
  { type: 'tags', label: 'Tags', hint: 'Comma-separated labels' },
  { type: 'logo', label: 'Logo / image', hint: 'One picture, shown on records' },
]

export const fieldTypeMeta = (type: CustomFieldType): CustomFieldTypeMeta =>
  CUSTOM_FIELD_TYPES.find((t) => t.type === type) ?? CUSTOM_FIELD_TYPES[0]

/** Every selection type offers user-defined options, in the form and in the builder. */
export const isSelectionType = (type: CustomFieldType): boolean => Boolean(fieldTypeMeta(type).choice)

export type CoreKey =
  | 'name' | 'description' | 'summary' | 'website' | 'email' | 'phone'
  | 'governorate' | 'city' | 'ipAddress' | 'username' | 'password'
  | 'importance' | 'note' | 'type' | 'lat' | 'lng' | 'port' | 'logo'
  | 'number' | 'serialNumber' | 'registerCode' | 'statusId' | 'address' | 'country'
  | 'region' | 'tags' | 'employees' | 'revenue'

export interface CustomFieldDef {
  id: string
  /** Storage key: a record column for built-ins, a `customFields` key otherwise. */
  key: string
  label: string
  type: CustomFieldType
  /** 'custom' → record.customFields[key]; anything else → record[target]. */
  target: 'custom' | CoreKey
  /** Options for the three choice types; users can add their own. */
  options?: string[]
  /** Optional label → stored-value map for options backed by an id (status). */
  optionValues?: Record<string, string>
  /** Display label overrides keyed by stored option value and interface language. */
  optionLabels?: Record<string, Partial<Record<Lang, string>>>
  required?: boolean
  help?: string
  /** Spec placeholder shown inside the control (translated via `ph.<key>`). */
  placeholder?: string
  /** Built-ins can be renamed/reordered/hidden but never deleted. */
  builtin?: boolean
  hidden?: boolean
  /** Render spanning the full form width ('all') or always half ('half'); undefined = automatic. */
  span?: 'all' | 'half'
  /** Explicit section assignment; absent = derived from `keys` per section. */
  sectionId?: string
  /** Never included in an export (secrets). */
  private?: boolean
  /** Shown but locked in the Add / Edit forms (its default value still applies to new records). */
  readOnly?: boolean
  /** Pre-filled value for newly created records (stored as text; see defaultFromDef). */
  defaultValue?: string
}

/**
 * The field set the Add Company panel shows, in order.
 *
 * The order is the project owner's: identity → description → contact → address →
 * access → classification → reference numbers. Sections are derived from this
 * list (see `SECTION_OF`), so a reorder in the field manager reorders the form
 * without a second definition anywhere.
 */
/** Built-ins added after the first release — appended once to saved field
 *  lists (see store `readFields`) so existing installs get them too. */
export const EXTRA_BUILTINS: CustomFieldDef[] = [
  { id: 'cf-region', key: 'region', label: 'Region', type: 'short_text', target: 'region', builtin: true, placeholder: 'Enter region' },
  { id: 'cf-tags', key: 'tags', label: 'Tags', type: 'tags', target: 'tags', builtin: true, placeholder: 'Comma separated', help: 'Separate tags with commas' },
  { id: 'cf-employees', key: 'employees', label: 'Employees', type: 'integer', target: 'employees', builtin: true, placeholder: 'e.g. 250' },
  { id: 'cf-revenue', key: 'revenue', label: 'Annual revenue (EUR)', type: 'currency', target: 'revenue', builtin: true, placeholder: 'e.g. 1200000' },
]

export const CORE_FIELDS: CustomFieldDef[] = [
  // Identity
  { id: 'cf-name', key: 'name', label: 'Company name', type: 'short_text', target: 'name', required: true, builtin: true, placeholder: 'e.g. Acme Corporation' },
  { id: 'cf-description', key: 'description', label: 'Company description', type: 'long_text', target: 'description', builtin: true, placeholder: 'Tell us a little about this company...' },
  { id: 'cf-website', key: 'website', label: 'Company website', type: 'url', target: 'website', builtin: true, placeholder: 'https://example.com' },
  { id: 'cf-email', key: 'email', label: 'Email address', type: 'email', target: 'email', builtin: true, placeholder: 'name@example.com' },
  { id: 'cf-phone', key: 'phone', label: 'Phone number', type: 'phone', target: 'phone', builtin: true, placeholder: '+1 212 555 0123' },
  /* The long description is the single narrative field; this one-line summary
     is what lists, the map popup and search results show. */
  { id: 'cf-summary', key: 'summary', label: 'Short summary', type: 'short_text', target: 'summary', builtin: true, help: 'One line shown in lists and on the map popup' },
  /* The logo lives in the media group next to the gallery, and can also be
     promoted from any uploaded photograph. */
  { id: 'cf-logo', key: 'logo', label: 'Company logo', type: 'logo', target: 'logo', builtin: true },

  // Location
  { id: 'cf-governorate', key: 'governorate', label: 'Governorate / Province', type: 'short_text', target: 'governorate', builtin: true, placeholder: 'Enter governorate or province' },
  /* Editable, searchable list — the user's own cities plus the ones already
     recorded — while still accepting a city nobody has entered yet. */
  { id: 'cf-city', key: 'city', label: 'City', type: 'suggest', target: 'city', required: true, builtin: true, options: [], placeholder: 'Enter city' },
  { id: 'cf-country', key: 'country', label: 'Country', type: 'short_text', target: 'country', builtin: true, placeholder: 'Enter country' },
  { id: 'cf-address', key: 'address', label: 'Street address', type: 'short_text', target: 'address', builtin: true, placeholder: 'Enter street address' },
  { id: 'cf-lat', key: 'lat', label: 'Latitude', type: 'decimal', target: 'lat', builtin: true, placeholder: 'e.g. 40.7128', help: 'Coordinates are optional. Enter both values to specify a location.' },
  { id: 'cf-lng', key: 'lng', label: 'Longitude', type: 'decimal', target: 'lng', builtin: true, placeholder: 'e.g. -74.0060' },

  // Access
  { id: 'cf-ipAddress', key: 'ipAddress', label: 'IP address', type: 'ip', target: 'ipAddress', builtin: true, placeholder: 'e.g. 192.0.2.1' },
  { id: 'cf-username', key: 'username', label: 'Username', type: 'short_text', target: 'username', builtin: true, placeholder: 'Enter username' },
  { id: 'cf-password', key: 'password', label: 'Password', type: 'password', target: 'password', help: 'Stored with this record — shown in record views and included in exports.', private: true, builtin: true, placeholder: 'Enter password' },

  // Classification
  { id: 'cf-importance', key: 'importance', label: 'Importance', type: 'select', target: 'importance', options: ['Critical', 'High', 'Low', 'Medium'], builtin: true, placeholder: 'Select importance' },
  { id: 'cf-type', key: 'type', label: 'Type', type: 'select', target: 'type', options: ['Customer', 'Partner', 'Supplier'], builtin: true, placeholder: 'Select type' },
  {
    id: 'cf-status', key: 'statusId', label: 'Status', type: 'select', target: 'statusId', builtin: true, placeholder: 'Select status',
    options: ['Active', 'Under Review', 'In Preparation', 'Inactive', 'Needs Review'],
    /* The record stores the status id, the user sees the label. */
    optionValues: { Active: 'active', 'Under Review': 'pending', 'In Preparation': 'onboarding', Inactive: 'inactive', 'Needs Review': 'flagged' },
  },
  { id: 'cf-note', key: 'note', label: 'Note', type: 'long_text', target: 'note', builtin: true, placeholder: 'Add a note or reminder' },
  /* The internal description is a built-in custom field, so it travels through
     the same machinery as user fields (form, details panel, export) without
     needing a column of its own. */
  { id: 'cf-internal', key: 'internal_description', label: 'Internal description', type: 'long_text', target: 'custom', builtin: true, placeholder: 'Add an internal description', help: 'Use this for internal operational details.' },

  /* The gallery is a pseudo-field: it renders the photo manager rather than a
     single control, so it has no column of its own. */
  { id: 'cf-photos', key: 'photos', label: 'Images and attachments', type: 'tags', target: 'custom', builtin: true },

  // Reference numbers
  { id: 'cf-number', key: 'number', label: 'Number', type: 'short_text', target: 'number', builtin: true, placeholder: 'Enter number' },
  { id: 'cf-serial', key: 'serialNumber', label: 'Serial number', type: 'short_text', target: 'serialNumber', builtin: true, placeholder: 'Enter serial number' },
  { id: 'cf-register', key: 'registerCode', label: 'Registration code', type: 'short_text', target: 'registerCode', builtin: true, placeholder: 'Enter registration code' },
  { id: 'cf-port', key: 'port', label: 'Port', type: 'integer', target: 'port', builtin: true, placeholder: 'e.g. 443' },

  /* Record properties every company carries (lists, exports, details) —
     editable in the form like everything else. */
  ...EXTRA_BUILTINS,
]

export interface FormSectionDef {
  /** Stable id (kebab-case); 'custom' is reserved as the catch-all and can never be deleted. */
  id: string
  /** User-facing title; built-ins have i18n keys (`formSection.<id>`) that win when present. */
  title: string
  /** Icon name from the design system icon set. */
  icon: string
  hint?: string
  /** Built-in field keys claimed by this section, in render order. */
  keys: string[]
  /** Hidden sections collapse from the details/company views but keep their fields. */
  hidden?: boolean
}

/** The seven shipped sections. A field belongs to the first one that claims its key. */
export const DEFAULT_SECTIONS: FormSectionDef[] = [
  {
    id: 'details', title: 'Company details', icon: 'file',
    hint: 'Start with the essentials about the company.',
    keys: ['name', 'website', 'description', 'summary', 'registerCode', 'number', 'serialNumber', 'employees', 'revenue'],
  },
  {
    id: 'contact', title: 'Contact information', icon: 'mail',
    hint: 'How can this company be reached?',
    keys: ['email', 'phone'],
  },
  {
    id: 'location', title: 'Location', icon: 'pin',
    hint: 'Where is this company based?',
    keys: ['country', 'governorate', 'region', 'city', 'address', 'lat', 'lng'],
  },
  {
    id: 'access', title: 'Technical & access details', icon: 'command',
    hint: 'Optional network and account information.',
    keys: ['ipAddress', 'port', 'username', 'password'],
  },
  {
    id: 'classification', title: 'Classification & notes', icon: 'diamond',
    hint: 'Add context to keep your records organized.',
    keys: ['importance', 'type', 'statusId', 'tags', 'internal_description', 'note', 'categoryId'],
  },
  {
    id: 'media', title: 'Images & attachments', icon: 'image',
    hint: 'Give your company profile a little more character.',
    keys: ['logo', 'photos'],
  },
  {
    id: 'custom', title: 'Custom fields', icon: 'grid',
    hint: 'Make this profile work the way you do.',
    keys: [],
  },
]

export type SectionId = 'details' | 'contact' | 'location' | 'access' | 'classification' | 'media' | 'custom' | (string & {})

const visibleSections = (sections?: FormSectionDef[]): FormSectionDef[] =>
  (sections ?? DEFAULT_SECTIONS).filter((section) => !section.hidden)

/** Which section a definition is displayed in — explicit assignment wins over key claims. */
export function sectionOf(def: CustomFieldDef, sections: FormSectionDef[] = DEFAULT_SECTIONS): string {
  if (def.sectionId && sections.some((section) => section.id === def.sectionId)) return def.sectionId
  for (const section of sections) {
    if (section.keys.includes(def.key)) return section.id
  }
  /* Saved section lists predate newer built-ins — use the shipped claim when
     that section still exists, instead of dumping the field in «Custom». */
  const shipped = DEFAULT_SECTIONS.find((section) => section.keys.includes(def.key))
  if (shipped && sections.some((section) => section.id === shipped.id)) return shipped.id
  return sections.some((section) => section.id === 'custom') ? 'custom' : (sections[0]?.id ?? 'custom')
}

/** Sections with the fields that belong to them, in definition order. Hidden sections are omitted. */
export function groupFields(
  defs: CustomFieldDef[],
  include?: (d: CustomFieldDef) => boolean,
  sections: FormSectionDef[] = DEFAULT_SECTIONS,
) {
  return visibleSections(sections)
    .map((section) => {
      const order = section.keys
      const fields = defs
        .filter((d) => (!include || include(d)) && sectionOf(d, sections) === section.id)
        .sort((a, b) => {
          const ia = order.indexOf(a.key)
          const ib = order.indexOf(b.key)
          if (ia === -1 && ib === -1) return 0
          if (ia === -1) return 1
          if (ib === -1) return -1
          return ia - ib
        })
      return { ...section, fields }
    })
    .filter((g) => g.fields.length > 0)
}

/** Fields that ship with the product but are not on the create form by default. */
export const OPTIONAL_BUILTINS: CustomFieldDef[] = [
  {
    id: 'cf-asset-class', key: 'asset_class', label: 'Asset class', type: 'select', target: 'custom',
    options: ['Owned', 'Leased', 'Managed'], help: 'How the site is held', hidden: true,
  },
  {
    id: 'cf-confidence', key: 'data_confidence', label: 'Data confidence', type: 'radio', target: 'custom',
    options: ['Verified', 'Reported', 'Estimated'], hidden: true,
  },
]

export const SEED_FIELD_DEFS: CustomFieldDef[] = [...CORE_FIELDS, ...OPTIONAL_BUILTINS]

/* ------------------------------- Utilities -------------------------------- */
export const slugify = (label: string): string =>
  label
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40) || 'field'

export function uniqueKey(label: string, existing: CustomFieldDef[]): string {
  const base = slugify(label)
  const taken = new Set(existing.map((f) => f.key))
  if (!taken.has(base)) return base
  let n = 2
  while (taken.has(`${base}_${n}`)) n += 1
  return `${base}_${n}`
}

export interface FieldDraft {
  label: string
  type: CustomFieldType
  options: string[]
  required: boolean
  help: string
  /** Existing definition when editing rather than creating. */
  id?: string
  span?: 'all' | 'half'
  sectionId?: string
  /** Pre-filled value for new records, stored as text. */
  defaultValue?: string
  /** Locked in the forms. */
  readOnly?: boolean
  /** Left out of every export. */
  private?: boolean
}

/** Validates a draft before it is committed; returns messages per field. */
export function validateDraft(draft: FieldDraft, existing: CustomFieldDef[], editingId?: string): Record<string, string> {
  const errors: Record<string, string> = {}
  const label = draft.label.trim()
  if (!label) errors.label = 'Give the field a name'
  else if (existing.some((f) => f.id !== editingId && f.label.toLowerCase() === label.toLowerCase())) {
    errors.label = 'A field with this name already exists'
  }
  if (fieldTypeMeta(draft.type).choice) {
    const cleaned = draft.options.map((o) => o.trim()).filter(Boolean)
    if (cleaned.length === 0) errors.options = 'Add at least one option'
    else if (new Set(cleaned.map((o) => o.toLowerCase())).size !== cleaned.length) errors.options = 'Options must be unique'
  }
  return errors
}

export function makeField(draft: FieldDraft, existing: CustomFieldDef[]): CustomFieldDef {
  const options = fieldTypeMeta(draft.type).choice ? draft.options.map((o) => o.trim()).filter(Boolean) : undefined
  const defaultValue = draft.defaultValue?.trim() || undefined
  return {
    id: `cf-user-${Date.now()}-${Math.round(Math.random() * 1e4)}`,
    key: uniqueKey(draft.label, existing),
    label: draft.label.trim(),
    type: draft.type,
    target: 'custom',
    options,
    required: draft.required,
    help: draft.help.trim() || undefined,
    /* A choice default that is not (or no longer) one of the options is dropped. */
    defaultValue: defaultValue && options && !options.includes(defaultValue) ? undefined : defaultValue,
    span: draft.span,
    sectionId: draft.sectionId,
    ...(draft.readOnly ? { readOnly: true } : {}),
    ...(draft.private ? { private: true } : {}),
  }
}

/**
 * Parse a definition's stored default into the shape its control expects
 * (booleans, numbers, multi-values), or null when there is no default.
 */
export function defaultFromDef(def: Pick<CustomFieldDef, 'type' | 'defaultValue'>): FieldValue {
  const raw = def.defaultValue
  if (raw === null || raw === undefined || raw === '') return null
  switch (def.type) {
    case 'boolean':
      return raw === 'true' || raw === '1'
    case 'multiselect':
    case 'tags':
      return raw.split(',').map((s) => s.trim()).filter(Boolean)
    case 'integer':
    case 'decimal':
    case 'currency':
    case 'percentage': {
      const n = Number(raw)
      return Number.isFinite(n) ? n : raw
    }
    default:
      return raw
  }
}

/** Coerce a control value back into the storable default string. */
export function defaultToStored(type: CustomFieldType, value: FieldValue): string | undefined {
  if (value === null || value === undefined || value === '') return undefined
  if (Array.isArray(value)) return value.length ? value.join(', ') : undefined
  if (typeof value === 'boolean') return value ? 'true' : undefined
  if (typeof value === 'object') return undefined /* images have no default */
  const text = String(value).trim()
  if (!text) return undefined
  if (type === 'boolean') return text === 'true' || text === '1' ? 'true' : undefined
  return text
}

/**
 * Choice options as label / stored-value pairs.
 *
 * Most fields store what the user typed; the status field stores an id so the
 * rest of the app can key off it. `optionValues` bridges the two without a
 * second code path in every screen.
 */
export function optionPairs(def: CustomFieldDef): { label: string; value: string }[] {
  return (def.options ?? []).map((label) => ({ label, value: def.optionValues?.[label] ?? label }))
}

/**
 * How many records currently hold `option` for this field. Used to warn
 * before an in-use option is removed: the value stays on those records, it
 * just stops being offered for new selections.
 */
export function optionUsage(companies: Company[], def: CustomFieldDef, option: string): number {
  const stored = def.optionValues?.[option] ?? option
  let count = 0
  for (const company of companies) {
    const value = readField(company, def)
    if (Array.isArray(value)) {
      if (value.includes(stored) || value.includes(option)) count += 1
    } else if (value === stored || value === option) {
      count += 1
    }
  }
  return count
}

/** Adds an option to a choice field, ignoring blanks and duplicates. */
export function withOption(def: CustomFieldDef, option: string): CustomFieldDef {
  const value = option.trim()
  if (!value) return def
  const options = def.options ?? []
  if (options.some((o) => o.toLowerCase() === value.toLowerCase())) return def
  return { ...def, options: [...options, value] }
}

export function withoutOption(def: CustomFieldDef, option: string): CustomFieldDef {
  return { ...def, options: (def.options ?? []).filter((o) => o !== option) }
}

/* ------------------------------ Value access ------------------------------ */
/** A logo is stored as an attached file, so it is part of the value union. */
export type FieldValue = string | number | boolean | string[] | AttachedFile | null | undefined

export function readField(company: Partial<Company>, def: CustomFieldDef): FieldValue {
  if (def.target === 'custom') return (company.customFields?.[def.key] ?? null) as FieldValue
  const value = (company as Record<string, unknown>)[def.target]
  return value as FieldValue
}

/** True only when a company has a meaningful value to show for this field. */
export function hasDisplayValue(value: FieldValue): boolean {
  if (value === null || value === undefined) return false
  if (typeof value === 'string') return value.trim().length > 0
  if (typeof value === 'number') return Number.isFinite(value)
  if (typeof value === 'boolean') return true
  if (Array.isArray(value)) return value.some((item) => String(item).trim().length > 0)
  return Boolean(value.src || value.name || value.caption)
}

/** Display string used by the details panel, lists and exports.
 *  `t` localises Yes/No, option labels and units; `locale` formats numbers
 *  and dates (exports keep the stable English defaults). */
export function formatFieldValue(
  def: CustomFieldDef,
  value: FieldValue,
  t: (key: string, fallback: string) => string = (_k, fallback) => fallback,
  locale = 'en-GB',
): string {
  if (value === null || value === undefined || value === '') return '—'
  if (typeof value === 'object' && !Array.isArray(value)) {
    const file = value as AttachedFile
    return file.src ? (file.caption || file.name || t('field.imageAttached', 'Image attached')) : '—'
  }
  /* Passwords are shown verbatim in record views — the product requirement is
     that every company data view displays the stored value. */
  if (Array.isArray(value)) return value.map((v) => optionDisplayLabel(t, def, String(v), String(v))).join(', ')
  /* Stored ids are shown as the option label the user picked. */
  const labelled = optionPairs(def).find((p) => p.value === String(value))
  if (labelled) return optionDisplayLabel(t, def, labelled.label, labelled.value)
  if (typeof value === 'boolean') return value ? t('common.yes', 'Yes') : t('common.no', 'No')
  if (def.type === 'currency') return `${Number(value).toLocaleString(locale)} ${t('unit.eur', 'EUR')}`
  if (def.type === 'percentage') return `${Number(value).toLocaleString(locale)}%`
  if (def.type === 'integer' || def.type === 'decimal') return Number(value).toLocaleString(locale)
  if (def.type === 'date') {
    const d = new Date(String(value))
    return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleDateString(locale)
  }
  return String(value)
}

/**
 * Client-side validation for a single field, mirroring the form rules.
 * `t` lets the caller localise the messages; keys are `valid.*`.
 */
export function validateValue(
  def: CustomFieldDef,
  value: FieldValue,
  t: (key: string, fallback: string) => string = (_k, fallback) => fallback,
  label?: string,
): string | null {
  const empty = value === null || value === undefined || value === ''
    || (Array.isArray(value) && value.length === 0)
    || (typeof value === 'object' && !Array.isArray(value) && !(value as AttachedFile).src)
  if (empty) {
    if (def.key === 'name') return t('valid.companyName', 'Enter a company name.')
    return def.required ? t('valid.required', '{name} is required').replace('{name}', label ?? def.label) : null
  }
  if (def.type === 'logo') return null
  const text = String(value)
  /* Type checks run first; the column bounds below still apply afterwards. */
  switch (def.type) {
    case 'email':
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(text)) return t('valid.email', 'Enter a valid email address')
      break
    case 'url':
      if (!/^(https?:\/\/)?[\w-]+(\.[\w-]+)+([/?#].*)?$/.test(text)) return t('valid.url', 'Enter a valid web address')
      break
    case 'ip':
      if (!/^((\d{1,3}\.){3}\d{1,3}|[0-9a-f:]+)$/i.test(text)) return t('valid.ip', 'Enter a valid IPv4 or IPv6 address')
      break
    case 'integer':
      if (!Number.isInteger(Number(text))) return t('valid.integer', 'Enter a whole number')
      break
    case 'decimal':
    case 'currency':
    case 'percentage':
      if (!Number.isFinite(Number(text))) return t('valid.number', 'Enter a number')
      break
    default:
      break
  }
  /* Bounds that depend on which column the field writes to. */
  if (def.key === 'lat') return Math.abs(Number(text)) <= 90 ? null : t('valid.lat', 'Latitude must be between −90 and 90')
  if (def.key === 'lng') return Math.abs(Number(text)) <= 180 ? null : t('valid.lng', 'Longitude must be between −180 and 180')
  if (def.key === 'port') {
    const n = Number(text)
    return Number.isInteger(n) && n >= 1 && n <= 65535 ? null : t('valid.port', 'Port must be between 1 and 65535')
  }
  return null
}

/** Ordering helpers used by the field list UI. */
export function moveField(defs: CustomFieldDef[], id: string, delta: number): CustomFieldDef[] {
  const index = defs.findIndex((d) => d.id === id)
  const target = index + delta
  if (index < 0 || target < 0 || target >= defs.length) return defs
  const next = [...defs]
  const [item] = next.splice(index, 1)
  next.splice(target, 0, item)
  return next
}

/* ----------------------- Live property options (filters) -------------------
   Filters and dropdowns read the CURRENT definition options, so editing an
   option list in the field editor updates every screen at once, in order. */

/** Options of the select field with this key, in definition order; null when absent. */
export function selectOptionsFor(defs: CustomFieldDef[], key: string): string[] | null {
  const def = defs.find((d) => d.key === key && !d.hidden)
  return def?.options?.length ? [...def.options] : null
}

/** Labels for a configured option in a particular interface language. */
export function localizedOptionLabel(def: CustomFieldDef, value: string, lang: Lang): string {
  const explicit = def.optionLabels?.[value]?.[lang]
  if (explicit?.trim()) return explicit.trim()
  const pair = optionPairs(def).find((option) => option.value === value)
  const label = pair?.label ?? value
  const key = def.key === 'statusId' ? `status.${value}`
    : def.key === 'importance' || def.key === 'type' ? `${def.key}.${label}`
      : `opt.${def.key}.${label}`
  const translated = translate(lang, key, undefined, label)
  if (def.key === 'statusId') {
    const canonicalEnglish = translate('en', key, undefined, label)
    return label === canonicalEnglish ? translated : label
  }
  return translated
}

/** Status choices for filters: value = stored id, label = the live localized option label. */
export function statusChoices(
  defs: CustomFieldDef[],
  fallback: { id: string; name: string }[],
  t: (key: string, fallback?: string) => string,
): { id: string; label: string }[] {
  const def = defs.find((d) => d.key === 'statusId')
  if (def?.options?.length) {
    const byLabel = def.optionValues ?? {}
    const seen = new Set<string>()
    const pairs: { id: string; label: string }[] = []
    for (const option of def.options) {
      const id = byLabel[option] ?? option.toLowerCase().replace(/\s+/g, '-')
      if (seen.has(id)) continue
      seen.add(id)
      const explicit = def.optionLabels?.[id]?.[currentLang()]
      const canonical = fallback.find((status) => status.id === id)?.name
      const label = explicit?.trim() || (option === canonical ? t(`status.${id}`, option) : option)
      pairs.push({ id, label })
    }
    if (pairs.length) return pairs
  }
  return fallback.map((status) => ({ id: status.id, label: t(`status.${status.id}`, status.name) }))
}

/** Live status definitions for badges/charts/maps; field options are canonical. */
export function liveStatusDefinitions(
  defs: CustomFieldDef[],
  fallback: StatusDef[],
  t: (key: string, fallback?: string) => string,
): StatusDef[] {
  return statusChoices(defs, fallback, t).map(({ id, label }) => {
    const current = fallback.find((status) => status.id === id)
    return current ? { ...current, name: label } : { id, name: label, tone: 'neutral' }
  })
}

/* ------------------------- Translated option labels -----------------------
   Property values are stored as data but render through their i18n
   namespace everywhere — filters, dropdowns, choice pills. Values the user
   typed themselves show exactly as typed (the category rule). */
export function optionDisplayLabel(
  t: (key: string, fallback: string) => string,
  def: Pick<CustomFieldDef, 'key' | 'optionLabels' | 'options' | 'optionValues'>,
  label: string,
  value?: string,
): string {
  const identity = value ?? label
  const override = def.optionLabels?.[identity]?.[currentLang()]
  if (override?.trim()) return override.trim()
  switch (def.key) {
    case 'importance': return t(`importance.${label}`, label)
    case 'type': return t(`type.${label}`, label)
    case 'statusId': {
      const key = `status.${identity}`
      const canonical = translate('en', key, undefined, label)
      return label === canonical ? t(key, label) : label
    }
    /* Built-in option lists (asset class, data confidence…) translate via
       `opt.<field>.<option>`; options the user added have no key and show
       exactly as typed. */
    default: return t(`opt.${def.key}.${label}`, label)
  }
}

/** Resolve a configured classification label from its shared field definition. */
export function fieldOptionLabel(
  defs: CustomFieldDef[],
  key: string,
  value: string,
  t: (key: string, fallback: string) => string,
): string {
  const def = defs.find((item) => item.key === key)
  if (!def) return t(`${key}.${value}`, value)
  const pair = optionPairs(def).find((option) => option.value === value)
  return optionDisplayLabel(t, def, pair?.label ?? value, value)
}
