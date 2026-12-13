import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type { AttachedFile, Category, Company, FormDef } from './types'
import { companies as seedCompanies, seedForm, categories as TAXONOMY_CATEGORIES, statuses as TAXONOMY_STATUSES } from './seed'
import { useToast } from '../components/ui/primitives'
import { normalizeCompany, registerCategoryId, unregisterCategoryId, registerStatusId } from './normalize'
import { markCategoryCustomized, unmarkCategoryCustomized } from './categoryLabels'
import {
  SEED_FIELD_DEFS,
  EXTRA_BUILTINS,
  moveField,
  type CustomFieldDef,
  type FieldDraft,
  makeField,
  withOption,
  withoutOption,
  optionPairs,
} from './customFields'
import {
  DEFAULT_ACTOR,
  SEEDED_ROLES,
  canAny,
  permissionsFor,
  type Actor,
  type PermissionCode,
  type RoleDef,
} from './permissions'
import {
  approveAccount,
  changePassword as changeAccountPassword,
  checkSession,
  countPendingAccounts,
  endSession,
  getAccount,
  getSession,
  refreshAccounts,
  rejectAccount,
  serverKnown,
  startSession,
  subscribeAccounts,
  updateAccount,
  type ChangePasswordResult,
  type PhotoVisibility,
} from './auth'
import {
  PROFILE_PHOTO_EVENT,
  clearProfilePhotoCache,
  deleteProfilePhoto,
  getProfilePhotoUrl,
  saveProfilePhoto,
} from './profilePicture'
import { recordHistory, flushHistory } from './recordHistory'
import { readDevicePrefs, subscribeDevicePrefs } from './devicePrefs'
import { mergeAudit, recordAudit, readAudit, subscribeAudit, type AuditEntry } from './audit'
import { currentLang, translate } from './i18n'
import { applyUiOverrides, pruneOverrides, type UiOverrides, type ElementStyleOverride } from './uiOverrides'
import { PROFILE_KEYS, getProfileForm, getProfileStatus, markProfileOnline, scheduleProfileSave, setProfileForm } from './profileFile'
import { listServerRecords, pullChanges, pushTombstones, queueTombstones } from './serverSync'
import { fetchServerInstance } from './browserReset'
import { getSyncRev } from './profileFile'
import { JOURNAL_PULL_EVENT, RASTER_EVENT, SESSION_CHECK_EVENT } from './events'
import {
  adoptLegacyPending,
  adoptCachedPending,
  applyServerConflicts,
  beaconQueued,
  clearQueue,
  dirtyEntry,
  dirtyIds,
  getConflicts,
  getSyncStatus,
  mergePulled,
  noteError as noteSyncError,
  noteReceived,
  onSyncStatus,
  pendingCount as queuedCount,
  pushQueued,
  queueWhole,
  relabel,
  resolveConflictOnServer,
  setSyncState,
  trackChanges,
  type PulledRecord,
  type SyncConflict,
  type SyncStatus,
} from './recordSync'
import { DEVICE_VIEW_KEYS } from './deviceView'
import { BACKUP_EVENT } from './backup'
import { collectInline, offloadInline, replaceInline } from './fileStore'
import { fetchReads, markReadOnServer, pullJournal, queueJournal, type JournalEntry } from './journal'
import { browserStoreSet } from './browserStore'
import { DEFAULT_SECTIONS, type FormSectionDef } from './customFields'
import { getOfflineRecords, saveOfflineRecords, flushOfflineRecords } from './offlineRecords'
import { flushDiskState, getDiskStateStatus, hydrateDiskState } from './diskState'

const tx = (key: string, fallback: string, vars?: Record<string, string | number>) =>
  translate(currentLang(), key, vars, fallback)

/* --------------------------- Persisted preferences ------------------------- */
export type Theme = 'dark' | 'light'

/** Navigation customization: hidden entries, pinned entries and a manual order. */
export interface NavPrefs {
  hidden: string[]
  pinned: string[]
  order: string[]
}
const DEFAULT_NAV: NavPrefs = { hidden: [], pinned: [], order: [] }

/** Add / edit company panel layout — columns, field size, spacing, label position,
 *  field ordering and the visibility of required markers and helper text. */
export interface FormLayout {
  columns: 1 | 2 | 3
  fieldSize: 'sm' | 'md' | 'lg'
  spacing: 'compact' | 'comfortable' | 'relaxed'
  labelPosition: 'top' | 'inline'
  /** Field display order in the panel: definition order, required-first, or A–Z. */
  fieldOrder: 'builder' | 'required' | 'alphabetical'
  /** Show the asterisk next to mandatory fields. */
  showRequired: boolean
  /** Show the helper hint under each field when one is defined. */
  showHints: boolean
  /** Group fields under their section headings in the Add / edit panel. */
  groupBySections: boolean
}

/** App-wide customization — every element reads these through CSS custom properties. */
export interface AppearanceSettings {
  accent: 'teal' | 'ocean' | 'violet' | 'amber' | 'rose' | 'emerald' | 'brass'
  radius: 'sharp' | 'default' | 'round'
  uiscale: 'sm' | 'md' | 'lg'
  /** Whole-window zoom, percent — 90 / 100 / 110 / 125. */
  zoom: '90' | '100' | '110' | '125'
  motion: 'full' | 'reduced'
  elevation: 'flat' | 'default' | 'deep'
  contrast: boolean
  touch: boolean
  followSystem: boolean
}

interface Prefs {
  theme: Theme
  sidebarCollapsed: boolean
  density: 'comfortable' | 'compact'
  formLayout: FormLayout
  appearance: AppearanceSettings
  /** Whole-app element overrides, keyed by UiTarget key (see lib/uiOverrides). */
  uiOverrides: UiOverrides
  /** Add/edit company sections, ordered; user may create, rename, reorder, hide. */
  formSections: FormSectionDef[]
  nav: NavPrefs
}

export const DEFAULT_FORM_LAYOUT: FormLayout = {
  columns: 1, fieldSize: 'md', spacing: 'comfortable', labelPosition: 'top',
  fieldOrder: 'builder', showRequired: true, showHints: true, groupBySections: true,
}
export const DEFAULT_APPEARANCE: AppearanceSettings = {
  accent: 'brass', radius: 'default', uiscale: 'md', zoom: '100', motion: 'full', elevation: 'default',
  contrast: false, touch: false, followSystem: false,
}

const PREFS_KEY = PROFILE_KEYS.prefs
const ACTOR_KEY = 'geocorp.actor.v1'

/** Validate a stored section list: unique kebab-case ids, non-empty titles,
 *  'custom' always present as the catch-all. Anything invalid falls back to defaults. */
const sanitizeSections = (input?: FormSectionDef[] | null): FormSectionDef[] => {
  if (!Array.isArray(input) || !input.length) return DEFAULT_SECTIONS
  const seen = new Set<string>()
  const out: FormSectionDef[] = []
  for (const raw of input) {
    if (!raw || typeof raw.id !== 'string' || typeof raw.title !== 'string') continue
    const id = raw.id.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
    if (!id || id === 'custom' || seen.has(id)) continue
    seen.add(id)
    out.push({
      id,
      title: raw.title.trim().slice(0, 60) || id,
      icon: typeof raw.icon === 'string' ? raw.icon : 'grid',
      hint: typeof raw.hint === 'string' && raw.hint.trim() ? raw.hint.trim().slice(0, 80) : undefined,
      keys: Array.isArray(raw.keys) ? raw.keys.filter((k): k is string => typeof k === 'string') : [],
      hidden: raw.hidden === true,
    })
  }
  /* The built-ins are re-derived (fresh icon/keys) so stale storage never loses a shipped section. */
  for (const builtin of DEFAULT_SECTIONS) {
    if (builtin.id === 'custom') continue
    if (!out.some((s) => s.id === builtin.id)) out.push({ ...builtin })
  }
  const custom = DEFAULT_SECTIONS.find((s) => s.id === 'custom') as FormSectionDef
  out.push({ ...custom, hidden: false })
  return out
}

/** The signed-in identity survives reloads, like a real session. */
function readActor(): Actor {
  try {
    const session = getSession()
    const raw = localStorage.getItem(ACTOR_KEY)
    const parsed = raw ? (JSON.parse(raw) as Partial<Actor>) : null
    if (session) {
      /* The session is the identity; the stored actor only adds an
         administrator's "preview as role" choice for the same account. */
      const sameAccount = parsed?.id === session.accountId
      return { id: session.accountId, name: session.name, email: session.email, roleId: sameAccount && parsed?.roleId ? parsed.roleId : session.roleId }
    }
    return parsed ? { ...DEFAULT_ACTOR, ...parsed } : DEFAULT_ACTOR
  } catch {
    return DEFAULT_ACTOR
  }
}

const defaultPrefs: Prefs = {
  theme: 'dark',
  sidebarCollapsed: false,
  density: 'comfortable',
  formLayout: DEFAULT_FORM_LAYOUT,
  appearance: DEFAULT_APPEARANCE,
  uiOverrides: {},
  formSections: DEFAULT_SECTIONS,
  nav: DEFAULT_NAV,
}

function readPrefs(): Prefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY)
    if (!raw) return defaultPrefs
    const parsed = JSON.parse(raw) as Partial<Prefs>
    /* Deep-merge the nested preference blocks so older stored prefs pick up new keys. */
    return {
      ...defaultPrefs,
      ...parsed,
      formLayout: { ...DEFAULT_FORM_LAYOUT, ...(parsed.formLayout ?? {}) },
      appearance: { ...DEFAULT_APPEARANCE, ...(parsed.appearance ?? {}) },
      uiOverrides: pruneOverrides(parsed.uiOverrides ?? {}),
      formSections: sanitizeSections(parsed.formSections),
      nav: { ...DEFAULT_NAV, ...(parsed.nav ?? {}), hidden: parsed.nav?.hidden ?? [], pinned: parsed.nav?.pinned ?? [], order: parsed.nav?.order ?? [] },
    }
  } catch {
    return defaultPrefs
  }
}

/** Persisted server-defined field configuration (company rows are server-only). */
const FIELD_KEY = PROFILE_KEYS.fields

/**
 * Field definitions are part of the user's data, not of the build: a field the
 * user adds in the Add Company panel must be there after a reload, and must
 * follow the same storage rules as the records themselves.
 */
/** Built-ins shipped after a list was saved are appended ONCE per device
 *  (remembered in OFFERED_KEY), so a built-in the user later removes on
 *  purpose is not resurrected on every load. */
const OFFERED_KEY = 'geocorp.fields.extraOffered.v1'
function withExtraBuiltins(defs: CustomFieldDef[]): CustomFieldDef[] {
  let offered: string[] = []
  try { offered = JSON.parse(localStorage.getItem(OFFERED_KEY) ?? '[]') as string[] } catch { offered = [] }
  const have = new Set(defs.map((d) => d.id))
  const haveKeys = new Set(defs.map((d) => d.key))
  const add = EXTRA_BUILTINS.filter((d) => !have.has(d.id) && !haveKeys.has(d.key) && !offered.includes(d.id))
  const mark = EXTRA_BUILTINS.map((d) => d.id)
  try { localStorage.setItem(OFFERED_KEY, JSON.stringify(mark)) } catch { /* private mode */ }
  if (!add.length) return defs
  /* Insert next to related built-ins rather than at the very end. */
  const out = [...defs]
  const after: Record<string, string> = { region: 'governorate', tags: 'note', employees: 'registerCode', revenue: 'employees' }
  for (const def of add) {
    const anchor = out.findIndex((d) => d.key === after[def.key])
    const copy = { ...def }
    if (anchor >= 0) out.splice(anchor + 1, 0, copy)
    else out.push(copy)
  }
  return out
}

function registerConfiguredStatusIds(defs: CustomFieldDef[]) {
  for (const def of defs) {
    if (def.key !== 'statusId') continue
    optionPairs(def).forEach((pair) => registerStatusId(pair.value))
    Object.values(def.optionValues ?? {}).forEach(registerStatusId)
  }
  return defs
}

function readFields(): CustomFieldDef[] {
  try {
    const raw = localStorage.getItem(FIELD_KEY)
    if (!raw) return registerConfiguredStatusIds(SEED_FIELD_DEFS)
    const parsed = JSON.parse(raw) as CustomFieldDef[]
    if (!Array.isArray(parsed) || !parsed.length) return registerConfiguredStatusIds(SEED_FIELD_DEFS)
    return registerConfiguredStatusIds(withExtraBuiltins(parsed.filter((d) => d && typeof d.id === 'string' && typeof d.key === 'string')))
  } catch {
    return registerConfiguredStatusIds(SEED_FIELD_DEFS)
  }
}

/* Category is store-managed (rename / add / remove from the form's field or the
   Categories screen) and persisted like the records. Status stays a closed
   taxonomy: a patch carrying an unknown id (hand-edited storage, a stale
   import) is dropped rather than written — the badge depends on it. */
const STATUS_IDS = new Set(TAXONOMY_STATUSES.map((s) => s.id))

const CAT_KEY = PROFILE_KEYS.categories

/**
 * The user's category list. Stored as the full list (not a diff) so a category
 * created, renamed or reordered anywhere survives a reload; absent or corrupt
 * storage falls back to the bundled taxonomy. Stored ids are registered with
 * the normalize registry so records referencing them survive load.
 */
function readCategories(): Category[] {
  try {
    const raw = localStorage.getItem(CAT_KEY)
    if (!raw) return TAXONOMY_CATEGORIES
    const parsed = JSON.parse(raw) as Category[]
    if (!Array.isArray(parsed) || !parsed.length) return TAXONOMY_CATEGORIES
    const clean = parsed.filter(
      (c) => c && typeof c.id === 'string' && typeof c.name === 'string'
        && typeof c.color === 'string' && typeof c.icon === 'string',
    )
    if (!clean.length) return TAXONOMY_CATEGORIES
    for (const c of clean) {
      registerCategoryId(c.id)
      const seed = TAXONOMY_CATEGORIES.find((s) => s.id === c.id)
      if (!seed || seed.name !== c.name || (seed.description ?? '') !== (c.description ?? '')) {
        markCategoryCustomized(c.id)
      }
    }
    return clean
  } catch {
    return TAXONOMY_CATEGORIES
  }
}

/* -------------------------------- Store API ------------------------------- */
interface Store {
  /* preferences */
  theme: Theme
  setTheme: (t: Theme) => void
  toggleTheme: () => void
  sidebarCollapsed: boolean
  setSidebarCollapsed: (v: boolean) => void
  density: Prefs['density']
  setDensity: (d: Prefs['density']) => void
  formLayout: FormLayout
  setFormLayout: (patch: Partial<FormLayout>) => void
  appearance: AppearanceSettings
  setAppearance: (patch: Partial<AppearanceSettings>) => void
  uiOverrides: UiOverrides
  setUiOverride: (key: string, patch: import('./uiOverrides').ElementStyleOverride) => void
  resetUiOverride: (key: string) => void
  resetUiOverrides: () => void
  formSections: FormSectionDef[]
  setFormSections: (sections: FormSectionDef[]) => void
  resetFormSections: () => void
  /* Navigation customization: which top-level entries are pinned / hidden and their manual order. */
  nav: NavPrefs
  setNav: (patch: Partial<NavPrefs>) => void
  resetNav: () => void

  /* connectivity */
  online: boolean
  setOnline: (v: boolean) => void
  syncing: boolean
  lastSyncAt: string | null

  /* data */
  companies: Company[]
  updateCompany: (id: string, patch: Partial<Company>) => void
  /** Apply a batch of import updates in one registry write. */
  updateCompanies: (updates: { id: string; patch: Partial<Company> }[]) => void
  addPhoto: (id: string, photo: AttachedFile) => void
  removePhoto: (id: string, photoId: string) => void
  createCompany: (input: Partial<Company>, opts?: { silent?: boolean }) => Company
  /** Add a validated batch in a single state update, used for large imports. */
  createCompanies: (inputs: Partial<Company>[]) => Company[]
  /** Revert the registry to a captured snapshot (used to roll back a failed import). */
  restoreCompanies: (snapshot: Company[]) => void
  archiveCompany: (id: string) => void
  restoreCompany: (id: string) => void
  /** Permanent, irreversible removal — offered only on the archive screen. */
  deleteCompany: (id: string) => void
  duplicateCompany: (id: string) => void
  /** Put deleted records back exactly as they were (Undo). Records still present are left alone. */
  reinstateCompanies: (records: Company[]) => void
  /** True while any shipped sample company is still in the registry. */
  hasSampleData: boolean
  /** Remove every shipped sample company (archived ones too). Returns what was removed, for Undo. */
  deleteSampleData: () => Promise<Company[]>
  categories: Category[]
  addCategory: (draft: { name: string; description?: string; color: string; icon: Category['icon']; labels?: Category['labels'] }) => Category
  updateCategory: (id: string, patch: Partial<Pick<Category, 'name' | 'description' | 'color' | 'icon' | 'labels'>>) => void
  /** Returns false (and changes nothing) while any record references the category. */
  removeCategory: (id: string) => boolean
  pendingCount: number
  conflictCount: number
  /** Live save / sync state for the header indicator and the error banner. */
  syncStatus: SyncStatus
  /** Open conflicts (same field changed differently on two devices). */
  conflicts: SyncConflict[]
  resolveConflict: (id: string, keep: 'local' | 'server') => Promise<{ ok: boolean; error?: string }>
  retrySync: () => void
  /** Throw away this device's unsent edits and reload the saved (server) copy. */
  discardPending: () => Promise<boolean>
  organization: Organization
  setOrganization: (next: Organization) => void

  /* forms */
  form: FormDef
  setForm: (f: FormDef) => void

  /* company fields — one ordered definition list drives every screen */
  fieldDefs: CustomFieldDef[]
  addField: (draft: FieldDraft) => CustomFieldDef
  updateField: (id: string, patch: Partial<CustomFieldDef>) => void
  /** Rename configured choice labels, preserving stable status IDs and migrating record values. */
  updateFieldOptions: (id: string, options: string[], renames: Record<string, string>, localizedLabels: Record<string, Partial<Record<'en' | 'ar', string>>>) => void
  removeField: (id: string) => void
  reorderField: (id: string, delta: number) => void
  addOption: (fieldId: string, option: string) => void
  removeOption: (fieldId: string, option: string) => void
  setFieldHidden: (id: string, hidden: boolean) => void
  /** Replace the whole definition list (visual editor "Apply"). */
  replaceFieldDefs: (defs: CustomFieldDef[]) => void
  /** Restore the shipped built-in field set. Company data is never touched. */
  restoreDefaultFieldDefs: () => void

  /* access control */
  actor: Actor
  /** Apply a signed-in identity (id/name/email/role) from the auth session. */
  applyActor: (actor: Actor) => void
  /** End the session and release any cached profile-picture URLs. */
  signOut: () => void
  /**
   * Role switching is administrator-only. A non-administrator call is refused
   * at the data layer — even if the UI is bypassed — so no regular user can
   * switch to another account or role. Returns a result the caller can report.
   */
  switchRole: (roleId: string) => Promise<{ ok: boolean; reason?: string }>
  roles: RoleDef[]
  setRolePermissions: (roleId: string, permissions: PermissionCode[]) => void
  can: (code: PermissionCode) => boolean
  canAny: (codes: PermissionCode[]) => boolean
  permissions: Set<PermissionCode>
  /** True when the signed-in member may manage accounts (administrators). */
  canManageAccounts: boolean
  /** Ownership-safe account lookup: a member sees only their own account, an
   *  administrator sees any. Returns null when the caller may not access it. */
  viewAccount: (id: string) => ReturnType<typeof getAccount>

  /* profile */
  profilePhotoUrl: string | null
  setProfilePhoto: (blob: Blob) => Promise<void>
  clearProfilePhoto: () => Promise<void>
  setPhotoVisibility: (visibility: PhotoVisibility) => void

  /* password */
  changePassword: (currentPassword: string, newPassword: string) => Promise<ChangePasswordResult>

  /* audit */
  audit: AuditEntry[]

  syncNow: () => Promise<boolean>

  /* notifications */
  notifications: NotificationItem[]
  markAllRead: () => void
  pushNotification: (n: { title: string; body: string; action?: NotificationAction; audience?: 'admin' }) => void
  /** Pending self-registration accounts awaiting administrator review. */
  pendingUsers: number
  /** Approve or reject a pending registration; keeps bell notifications in step. */
  reviewAccount: (accountId: string, decision: 'approve' | 'reject') => Promise<{ ok: boolean; name?: string }>
}

export type NotificationAction =
  | { kind: 'account-approval'; accountId: string; name: string; email: string; roleId: string }
  | { kind: 'company-added'; companyId: string; name: string }

export interface NotificationItem {
  id: string
  title: string
  body: string
  at: string
  read: boolean
  /** Present while an action is pending (e.g. account approval); cleared once resolved. */
  action?: NotificationAction
  /** 'admin' = addressed to administrators (hidden from other roles). Absent = everyone. */
  audience?: 'admin'
}

const NOTIFICATIONS_KEY = 'geocorp.notifications.v1'

/** Sync runs whenever a GeoCorp server is (or was) available. */
const syncEnabled = (): boolean => getProfileStatus().mode === 'file' || serverKnown()

/** New ids never collide across devices (two devices offline could pick the same 4-digit id before). */
export const newCompanyId = (): string => `c-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

function buildCompanyRecord(input: Partial<Company>, actorName: string, options: { preserveImportedBlanks?: boolean } = {}): Company {
  const id = newCompanyId()
  const preserveImportedBlanks = options.preserveImportedBlanks === true
  const now = new Date().toISOString()
  return normalizeCompany({
    id,
    name: preserveImportedBlanks ? input.name ?? '' : input.name || 'Untitled company',
    categoryId: preserveImportedBlanks ? input.categoryId ?? '' : input.categoryId || 'technology',
    statusId: preserveImportedBlanks ? input.statusId ?? '' : input.statusId || 'active',
    country: input.country || '',
    region: input.region || '',
    city: input.city || '',
    address: input.address || '',
    lat: input.lat ?? null,
    lng: input.lng ?? null,
    phone: input.phone || '',
    email: input.email || '',
    website: input.website || '',
    employees: preserveImportedBlanks ? input.employees ?? null : input.employees ?? 0,
    revenue: preserveImportedBlanks ? input.revenue ?? null : input.revenue ?? 0,
    description: input.description || '',
    tags: input.tags || [],
    contacts: input.contacts || [],
    formVersion: 3,
    syncState: 'pending',
    updatedAt: input.updatedAt || now,
    createdAt: input.createdAt || now,
    createdBy: input.createdBy || actorName,
    healthScore: input.healthScore ?? 60,
    photos: input.photos ?? [],
    documents: input.documents ?? [],
    primaryPhotoId: input.primaryPhotoId ?? null,
    recordVersion: input.recordVersion ?? 1,
    customFields: input.customFields ?? {},
    summary: input.summary || '',
    governorate: input.governorate || '',
    port: input.port || '',
    ipAddress: input.ipAddress || '',
    username: input.username || '',
    password: input.password || '',
    importance: input.importance || '',
    type: input.type || '',
    note: input.note || '',
    number: input.number || '',
    serialNumber: input.serialNumber || '',
    registerCode: input.registerCode || '',
    logo: input.logo ?? null,
  }, id, { preserveImportedBlanks })
}

export interface Organization { name: string; country: string; currency: string; timezone: string; units?: 'metric' | 'imperial'; dateFormat?: string }
export const DEFAULT_ORGANIZATION: Organization = { name: '', country: '', currency: 'USD', timezone: '' }
const readOrganization = (): Organization => {
  try {
    const raw = localStorage.getItem(PROFILE_KEYS.organization)
    return raw ? { ...DEFAULT_ORGANIZATION, ...(JSON.parse(raw) as Partial<Organization>) } : DEFAULT_ORGANIZATION
  } catch { return DEFAULT_ORGANIZATION }
}

/** Stored role list, with the administrator always holding every permission. */
const sanitizeRoles = (input: RoleDef[] | null | undefined): RoleDef[] => {
  if (!Array.isArray(input) || !input.length) return SEEDED_ROLES
  const byId = new Map(input.filter((r) => r && typeof r.id === 'string').map((r) => [r.id, r]))
  return SEEDED_ROLES.map((seed) => {
    const stored = byId.get(seed.id)
    if (!stored || seed.id === 'admin') return seed
    return { ...seed, permissions: Array.isArray(stored.permissions) ? stored.permissions : seed.permissions }
  })
}
const readRoles = (): RoleDef[] => {
  try {
    const raw = localStorage.getItem(PROFILE_KEYS.roles)
    return sanitizeRoles(raw ? (JSON.parse(raw) as RoleDef[]) : null)
  } catch { return SEEDED_ROLES }
}

/** Ids of the companies that ship with the app (sample data until real data is imported). */
export const SAMPLE_IDS: ReadonlySet<string> = new Set(seedCompanies.map((c) => c.id))
const SAMPLE_DISMISSED_KEY = 'geocorp.samples.dismissed.v1'
const samplesDismissed = (): boolean => {
  try { return localStorage.getItem(SAMPLE_DISMISSED_KEY) === '1' } catch { return false }
}

const StoreCtx = createContext<Store | null>(null)

export const useStore = () => {
  const ctx = useContext(StoreCtx)
  if (!ctx) throw new Error('useStore must be used inside <StoreProvider>')
  return ctx
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const toast = useToast()
  const [prefs, setPrefs] = useState<Prefs>(readPrefs)
  const [online, setOnlineState] = useState(() => navigator.onLine)
  const [syncing, setSyncing] = useState(false)
  const [lastSyncAt, setLastSyncAt] = useState<string | null>(() => {
    try { return localStorage.getItem('geocorp.sync.lastAt.v1') } catch { return null }
  })
  useEffect(() => {
    try { if (lastSyncAt) localStorage.setItem('geocorp.sync.lastAt.v1', lastSyncAt) } catch { /* private mode */ }
  }, [lastSyncAt])
  /* Categories register themselves with the normalize registry inside readCategories,
     and MUST run before the records are normalised below. */
  const [categoryList, setCategoryList] = useState<Category[]>(readCategories)
  const [fieldDefs, setFieldDefs] = useState<CustomFieldDef[]>(readFields)
  const [companies, setCompanies] = useState<Company[]>(() => {
    /* A server-backed session starts blank and hydrates from paged sync. The
       seed registry is only for an offline/browser-only demo. */
    /* The server is authoritative for synced rows. Still seed unconfirmed rows
       from IndexedDB so an acknowledged-looking browser refresh cannot drop
       edits that failed to reach SQLite during the previous session. */
    const saved = getOfflineRecords()
    const recoverable = getProfileStatus().mode === 'file'
      ? saved?.filter((company) => company.syncState === 'pending')
      : saved
    /* Sample records keep the bundled credential: an older browser snapshot (or
       a redacted server copy) must not blank out the demo passwords the
       registry, record views and map display. */
    const seedPassword = (company: Company): Company => {
      if (company.password || !SAMPLE_IDS.has(company.id)) return company
      const seed = seedCompanies.find((s) => s.id === company.id)
      return seed?.password ? { ...company, password: seed.password } : company
    }
    if (recoverable) return recoverable.filter((company) => !samplesDismissed() || !SAMPLE_IDS.has(company.id)).map((company, i) => normalizeCompany(seedPassword(company), company?.id ?? `c-offline-${i}`))
    return seedCompanies.filter((company) => !samplesDismissed()).map((company, i) => normalizeCompany(company, company?.id ?? `c-seed-${i}`))
  })
  const [form, setForm] = useState<FormDef>(() => getProfileForm(seedForm))
  const companiesRef = useRef<Company[]>(companies)
  useEffect(() => { companiesRef.current = companies }, [companies])
  useEffect(() => { void saveOfflineRecords(companies) }, [companies])
  const schedulePushRef = useRef<(delay?: number) => void>(() => undefined)
  const [actor, setActor] = useState<Actor>(readActor)
  const actorRef = useRef(actor)
  useEffect(() => { actorRef.current = actor }, [actor])
  const [roles, setRoles] = useState<RoleDef[]>(readRoles)
  useEffect(() => {
    try {
      const next = JSON.stringify(roles)
      if (localStorage.getItem(PROFILE_KEYS.roles) !== next) {
        localStorage.setItem(PROFILE_KEYS.roles, next)
        scheduleProfileSave()
      }
    } catch { /* storage unavailable — roles stay in memory */ }
  }, [roles])
  const [organization, setOrganizationState] = useState<Organization>(readOrganization)
  const setOrganization = useCallback((next: Organization) => {
    setOrganizationState(next)
    try { localStorage.setItem(PROFILE_KEYS.organization, JSON.stringify(next)) } catch { /* private mode */ }
    scheduleProfileSave()
  }, [])
  /* The signed-in member's profile picture (object URL) and the audit trail. */
  const [profilePhotoUrl, setProfilePhotoUrl] = useState<string | null>(null)
  const [audit, setAudit] = useState<AuditEntry[]>(readAudit)

  /* First run: materialise the seeded accounts (hashed with PBKDF2) before any
     sign-in, and load this member's profile picture. */
  useEffect(() => { setPendingUsers(countPendingAccounts()) }, [])
  useEffect(() => { void loadProfilePhoto(actor.id) }, [actor.id])
  /* Keep every profile-picture view in sync with the IndexedDB store. */
  useEffect(() => {
    const sync = () => void loadProfilePhoto(actorRef.current.id)
    window.addEventListener(PROFILE_PHOTO_EVENT, sync)
    return () => window.removeEventListener(PROFILE_PHOTO_EVENT, sync)
  }, [])
  useEffect(() => subscribeAudit(() => setAudit(readAudit())), [])
  const [notifications, setNotifications] = useState<NotificationItem[]>(() => {
    try {
      const raw = localStorage.getItem(NOTIFICATIONS_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as NotificationItem[]
        if (Array.isArray(parsed)) return parsed
      }
    } catch {
      /* private mode — fall through to seeds */
    }
    return []
  })
  useEffect(() => {
    try {
      localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(notifications))
    } catch {
      /* storage unavailable — notifications stay in memory */
    }
  }, [notifications])

  const [pendingUsers, setPendingUsers] = useState(() => {
    try {
      return countPendingAccounts()
    } catch {
      return 0
    }
  })
  useEffect(() => subscribeAccounts(() => setPendingUsers(countPendingAccounts())), [])

  /* Follow the OS color scheme when requested (live listener). */
  const [systemTheme, setSystemTheme] = useState<Theme>(() =>
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark',
  )
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: light)')
    const onChange = (e: MediaQueryListEvent) => setSystemTheme(e.matches ? 'light' : 'dark')
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  const resolvedTheme: Theme = prefs.appearance.followSystem ? systemTheme : prefs.theme

  /* Theme + customization data attributes on <html>; portalled overlays inherit them too */
  useEffect(() => {
    const el = document.documentElement
    const a = prefs.appearance
    el.dataset.theme = resolvedTheme
    el.dataset.accent = a.accent
    el.dataset.radius = a.radius
    el.dataset.uiscale = a.uiscale
    /* Interface zoom scales the whole window; invalid legacy values fall back to 100%. */
    const zoomPct = Number(a.zoom)
    el.style.setProperty('zoom', Number.isFinite(zoomPct) && zoomPct !== 100 ? String(zoomPct / 100) : '')
    el.dataset.motion = a.motion
    el.dataset.elevation = a.elevation
    if (a.contrast) el.dataset.contrast = 'high'
    else delete el.dataset.contrast
    el.dataset.touch = a.touch ? 'on' : 'off'
    applyUiOverrides(prefs.uiOverrides)
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs))
      /* Preferences sync like any other envelope key — a change here is a
         change worth flushing to the profile store. */
      scheduleProfileSave()
    } catch {
      /* storage may be unavailable — preferences stay in memory */
    }
  }, [prefs, resolvedTheme])

  /* Queue every user edit for the field-level sync (all mutation paths land
     here), relabel the badges and schedule the automatic send. */
  const trackedRef = useRef<Company[]>(companies)
  const historyReady = useRef(false)
  useEffect(() => {
    const flush = () => flushHistory()
    window.addEventListener('pagehide', flush)
    return () => window.removeEventListener('pagehide', flush)
  }, [])
  const legacyAdopted = useRef(false)
  useEffect(() => {
    if (!legacyAdopted.current) {
      legacyAdopted.current = true
      if (syncEnabled()) {
        adoptLegacyPending(companies)
        adoptCachedPending(companies)
      }
    }
    const prev = trackedRef.current
    trackedRef.current = companies
    if (historyReady.current) { try { recordHistory(prev, companies, actorRef.current.name) } catch { /* history is best effort */ } }
    historyReady.current = true
    if (!syncEnabled()) return
    if (trackChanges(prev, companies)) {
      setCompanies((list) => relabel(list))
      schedulePushRef.current(0)
    }
  }, [companies])

  /* Photos / documents still stored inside records (older versions, offline
     uploads, archive imports) move to the server file store automatically:
     uploaded once, then the record keeps only the short /api/files URL. The
     replacement is applied to the CURRENT list, so an edit made meanwhile is
     never overwritten; it syncs like any other field change. */
  const offloadBusy = useRef(false)
  useEffect(() => {
    if (!syncEnabled() || !getSession()?.token || offloadBusy.current) return
    const timer = window.setTimeout(() => {
      if (!navigator.onLine) return
      const candidates = companiesRef.current.filter((c) => collectInline(c).size > 0)
      if (!candidates.length) return
      offloadBusy.current = true
      void offloadInline(candidates)
        .then((map) => {
          if (!map.size) return
          setCompanies((list) => list.map((c) => replaceInline(c, map)))
        })
        .catch(() => { /* retried on the next change */ })
        .finally(() => { offloadBusy.current = false })
    }, 2500)
    return () => window.clearTimeout(timer)
  }, [companies, online])

  useEffect(() => {
    /* Keep form metadata in runtime memory and send it to the server; do not
       persist company or form data in browser storage. */
    setProfileForm(form)
    scheduleProfileSave()
  }, [form])

  useEffect(() => {
    registerConfiguredStatusIds(fieldDefs)
    const json = JSON.stringify(fieldDefs)
    try {
      localStorage.setItem(FIELD_KEY, json)
    } catch {
      /* quota exceeded — definitions stay in memory for this session */
    }
    void browserStoreSet(FIELD_KEY, json)
    scheduleProfileSave()
  }, [fieldDefs])

  useEffect(() => {
    const json = JSON.stringify(categoryList)
    try {
      localStorage.setItem(CAT_KEY, json)
    } catch {
      /* quota exceeded — categories stay in memory */
    }
    void browserStoreSet(CAT_KEY, json)
    scheduleProfileSave()
  }, [categoryList])

  useEffect(() => {
    const on = () => setOnlineState(true)
    const off = () => setOnlineState(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])

  const setTheme = useCallback((theme: Theme) => setPrefs((p) => ({ ...p, theme })), [])
  const toggleTheme = useCallback(
    () => setPrefs((p) => ({ ...p, theme: p.theme === 'dark' ? 'light' : 'dark' })),
    [],
  )
  const setSidebarCollapsed = useCallback(
    (sidebarCollapsed: boolean) => setPrefs((p) => ({ ...p, sidebarCollapsed })),
    [],
  )
  const setDensity = useCallback(
    (density: Prefs['density']) => setPrefs((p) => ({ ...p, density })),
    [],
  )
  const setFormLayout = useCallback(
    (patch: Partial<FormLayout>) => setPrefs((p) => ({ ...p, formLayout: { ...p.formLayout, ...patch } })),
    [],
  )
  const setAppearance = useCallback(
    (patch: Partial<AppearanceSettings>) => setPrefs((p) => ({ ...p, appearance: { ...p.appearance, ...patch } })),
    [],
  )
  const setUiOverride = useCallback((key: string, patch: ElementStyleOverride) => {
    setPrefs((p) => {
      const current = p.uiOverrides[key] ?? {}
      const merged: ElementStyleOverride = { ...current, ...patch }
      return { ...p, uiOverrides: { ...p.uiOverrides, [key]: merged } }
    })
  }, [])
  const resetUiOverride = useCallback((key: string) => {
    setPrefs((p) => {
      if (!(key in p.uiOverrides)) return p
      const next = { ...p.uiOverrides }
      delete next[key]
      return { ...p, uiOverrides: next }
    })
  }, [])
  const resetUiOverrides = useCallback(() => setPrefs((p) => ({ ...p, uiOverrides: {} })), [])
  const setFormSections = useCallback((sections: FormSectionDef[]) => {
    setPrefs((p) => ({ ...p, formSections: sanitizeSections(sections) }))
  }, [])
  const resetFormSections = useCallback(() => setPrefs((p) => ({ ...p, formSections: DEFAULT_SECTIONS.map((s) => ({ ...s, keys: [...s.keys] })) })), [])
  const setNav = useCallback(
    (patch: Partial<NavPrefs>) => setPrefs((p) => ({ ...p, nav: { ...p.nav, ...patch } })),
    [],
  )
  const resetNav = useCallback(() => setPrefs((p) => ({ ...p, nav: { ...DEFAULT_NAV } })), [])

  const setOnline = useCallback(
    (v: boolean) => {
      setOnlineState(v)
      toast(v ? 'Back online — changes will synchronize' : 'Offline — changes are saved locally', v ? 'success' : 'warning')
    },
    [toast],
  )

  const knownCategoryIds = useMemo(() => new Set(categoryList.map((c) => c.id)), [categoryList])

  const addCategory = useCallback((draft: { name: string; description?: string; color: string; icon: Category['icon']; labels?: Category['labels'] }): Category => {
    const name = draft.name.trim()
    const cat: Category = {
      id: `cat-${Date.now().toString(36)}`,
      name,
      description: draft.description?.trim() ?? '',
      color: draft.color,
      icon: draft.icon,
      count: 0,
      ...(draft.labels ? { labels: { ...draft.labels } } : {}),
    }
    registerCategoryId(cat.id)
    markCategoryCustomized(cat.id)
    setCategoryList((l) => [...l, cat])
    return cat
  }, [])

  const updateCategory = useCallback((id: string, patch: Partial<Pick<Category, 'name' | 'description' | 'color' | 'icon' | 'labels'>>) => {
    if (patch.name !== undefined || patch.description !== undefined || patch.labels !== undefined) markCategoryCustomized(id)
    setCategoryList((l) => l.map((c) => (c.id === id ? { ...c, ...patch, id: c.id } : c)))
  }, [])

  const removeCategory = useCallback((id: string): boolean => {
    if (companiesRef.current.some((c) => c.categoryId === id)) return false
    setCategoryList((l) => l.filter((c) => c.id !== id))
    unregisterCategoryId(id)
    unmarkCategoryCustomized(id)
    return true
  }, [])

  const updateCompany = useCallback((id: string, patch: Partial<Company>) => {
    const configuredStatus = fieldDefs.find((def) => def.key === 'statusId')
    const allowedStatuses = new Set(STATUS_IDS)
    if (configuredStatus) optionPairs(configuredStatus).forEach((pair) => allowedStatuses.add(pair.value))
    setCompanies((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c
        const next = { ...c, ...patch }
        if (patch.categoryId !== undefined && !knownCategoryIds.has(patch.categoryId)) next.categoryId = c.categoryId
        if (patch.statusId !== undefined && !allowedStatuses.has(patch.statusId)) next.statusId = c.statusId
        return { ...next, updatedAt: new Date().toISOString(), syncState: 'pending' }
      }),
    )
  }, [knownCategoryIds, fieldDefs])

  const updateCompanies = useCallback((updates: { id: string; patch: Partial<Company> }[]) => {
    if (!updates.length) return
    const byId = new Map(updates.map(({ id, patch }) => [id, patch]))
    const configuredStatus = fieldDefs.find((def) => def.key === 'statusId')
    const allowedStatuses = new Set(STATUS_IDS)
    if (configuredStatus) optionPairs(configuredStatus).forEach((pair) => allowedStatuses.add(pair.value))
    setCompanies((prev) => prev.map((company) => {
      const patch = byId.get(company.id)
      if (!patch) return company
      const next = { ...company, ...patch }
      if (patch.categoryId !== undefined && !knownCategoryIds.has(patch.categoryId)) next.categoryId = company.categoryId
      if (patch.statusId !== undefined && !allowedStatuses.has(patch.statusId)) next.statusId = company.statusId
      return { ...next, updatedAt: new Date().toISOString(), syncState: 'pending' }
    }))
  }, [knownCategoryIds, fieldDefs])

  const pushNotification = useCallback((draft: { title: string; body: string; action?: NotificationAction; audience?: 'admin' }) => {
    const item: NotificationItem = { id: `n-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, at: new Date().toISOString(), read: false, ...draft }
    setNotifications((prev) => [item, ...prev])
    /* Every device (and every administrator) sees it through the server journal. */
    const { read: _read, ...shared } = item
    queueJournal({ ...shared, kind: 'notification' } as unknown as JournalEntry)
  }, [])

  /* Pull the shared journal: audit entries and notifications from every device. */
  const pullJournalNow = useCallback(async () => {
    const entries = await pullJournal()
    if (!entries) return
    if (entries.length) {
      mergeAudit(entries.filter((e) => e.kind === 'audit'))
      const incoming = entries.filter((e) => e.kind === 'notification')
      if (incoming.length) {
        setNotifications((prev) => {
          const known = new Set(prev.map((n) => n.id))
          const fresh: NotificationItem[] = incoming
            .filter((e) => !known.has(e.id))
            .map((e) => ({
              id: e.id, at: e.at, read: false,
              title: String(e.title ?? ''), body: String(e.body ?? ''),
              action: e.action as NotificationAction | undefined,
              audience: e.audience === 'admin' ? 'admin' : undefined,
            }))
          return fresh.length ? [...fresh, ...prev].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 300) : prev
        })
      }
    }
    const reads = await fetchReads(actorRef.current.id)
    if (reads && reads.size) setNotifications((prev) => (prev.some((n) => !n.read && reads.has(n.id)) ? prev.map((n) => (reads.has(n.id) ? { ...n, read: true } : n)) : prev))
  }, [])
  useEffect(() => {
    void pullJournalNow()
    const onPull = () => void pullJournalNow()
    window.addEventListener(JOURNAL_PULL_EVENT, onPull)
    window.addEventListener('focus', onPull)
    window.addEventListener('online', onPull)
    const id = window.setInterval(onPull, 60_000)
    return () => {
      window.removeEventListener(JOURNAL_PULL_EVENT, onPull)
      window.removeEventListener('focus', onPull)
      window.removeEventListener('online', onPull)
      window.clearInterval(id)
    }
  }, [pullJournalNow])
  /* Another member (or role) signing in sees their own journal at once. */
  useEffect(() => { void pullJournalNow() }, [actor.id, actor.roleId, pullJournalNow])

  const createCompany = useCallback((input: Partial<Company>, opts?: { silent?: boolean }) => {
    const actorSnapshot = actorRef.current
    const company = buildCompanyRecord(input, actorSnapshot.name)
    setCompanies((prev) => [company, ...prev])
    /* Bulk imports use createCompanies so large files only schedule one React update. */
    if (!opts?.silent) try {
      const lang = currentLang()
      const locale = lang === 'ar' ? 'ar' : 'en-GB'
      const stamp = new Date().toLocaleString(locale, { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })
      const shortName = (input.name || 'Untitled company').trim()
      pushNotification({
        title: translate(lang, 'notif.companyAddedTitle', { name: shortName }, `Company added — ${shortName}`),
        body: translate(lang, 'notif.companyAddedBody', { actor: actorSnapshot.name, name: shortName, date: stamp }, `${actorSnapshot.name} added ${shortName} on ${stamp}.`),
        action: { kind: 'company-added', companyId: company.id, name: shortName },
        audience: 'admin',
      })
    } catch {
      /* i18n unavailable — skip the notification rather than break creation */
    }
    return company
  }, [pushNotification])

  const createCompanies = useCallback((inputs: Partial<Company>[]) => {
    if (!inputs.length) return []
    const actorName = actorRef.current.name
    const records = inputs.map((input) => buildCompanyRecord(input, actorName, { preserveImportedBlanks: true }))
    setCompanies((prev) => [...records, ...prev])
    return records
  }, [])

  const restoreCompanies = useCallback((snapshot: Company[]) => {
    setCompanies(() => snapshot)
  }, [])

  const addPhoto = useCallback((id: string, attached: AttachedFile) => {
    setCompanies((prev) =>
      prev.map((c) =>
        c.id === id
          ? { ...c, photos: [...c.photos, attached], updatedAt: new Date().toISOString() }
          : c,
      ),
    )
  }, [])

  const removePhoto = useCallback((id: string, photoId: string) => {
    setCompanies((prev) =>
      prev.map((c) =>
        c.id === id
          ? { ...c, photos: c.photos.filter((p) => p.id !== photoId), updatedAt: new Date().toISOString() }
          : c,
      ),
    )
  }, [])

  const archiveCompany = useCallback((id: string) => {
    setCompanies((prev) =>
      prev.map((c) => (c.id === id ? { ...c, archived: true, updatedAt: new Date().toISOString() } : c)),
    )
  }, [])

  const restoreCompany = useCallback((id: string) => {
    setCompanies((prev) =>
      prev.map((c) => (c.id === id ? { ...c, archived: false, updatedAt: new Date().toISOString() } : c)),
    )
  }, [])

  const deleteCompany = useCallback((id: string) => {
    /* The sync queue records the deletion (trackChanges) and tells the
       server — and through it every other device — even when made offline. */
    setCompanies((prev) => prev.filter((c) => c.id !== id))
  }, [])

  const reinstateCompanies = useCallback((records: Company[]) => {
    if (!records.length) return
    if (records.some((record) => SAMPLE_IDS.has(record.id))) {
      try { localStorage.removeItem(SAMPLE_DISMISSED_KEY) } catch { /* local state sync will retry */ }
    }
    const now = new Date().toISOString()
    setCompanies((prev) => {
      const present = new Set(prev.map((c) => c.id))
      const back = records.filter((c) => !present.has(c.id)).map((c) => ({ ...c, updatedAt: now, syncState: 'pending' as const }))
      return back.length ? [...back, ...prev] : prev
    })
  }, [])

  const hasSampleData = useMemo(() => companies.some((c) => SAMPLE_IDS.has(c.id)), [companies])
  const deleteSampleData = useCallback(async () => {
    const removed = companiesRef.current.filter((c) => SAMPLE_IDS.has(c.id))
    if (!removed.length) return removed
    /* Persist the account-wide opt-out before removing the bundled records.
       A browser refresh/update or another device can then never seed them back. */
    if (!getDiskStateStatus().ready) await hydrateDiskState()
    if (!getDiskStateStatus().ready) throw new Error('Could not load the server database before removing sample data')
    try { localStorage.setItem(SAMPLE_DISMISSED_KEY, '1') }
    catch { throw new Error('Could not save the sample-data removal preference') }
    /* Tombstone the whole bundled id set, even ids never uploaded before, so
       other devices cannot re-seed stale bundled records after this delete. */
    queueTombstones([...SAMPLE_IDS])
    let disk = getDiskStateStatus()
    for (let attempt = 0; attempt < 10 && disk.ready && (disk.pending > 0 || disk.error); attempt++) {
      await flushDiskState()
      disk = getDiskStateStatus()
      if (disk.pending > 0 && !disk.error) await new Promise((resolve) => setTimeout(resolve, 25))
    }
    if (!disk.ready || disk.pending > 0 || disk.error) {
      throw new Error(disk.error ?? `Sample-data removal is not yet confirmed by the server database (ready=${disk.ready}, pending=${disk.pending})`)
    }
    setCompanies((prev) => prev.filter((c) => !SAMPLE_IDS.has(c.id)))
    recordAudit({ actor: actorRef.current.name, action: 'Deleted sample data', target: `${removed.length} records`, kind: 'data', tone: 'warning' })
    return removed
  }, [])

  const duplicateCompany = useCallback((id: string) => {
    setCompanies((prev) => {
      const src = prev.find((c) => c.id === id)
      if (!src) return prev
      const copy: Company = {
        ...src,
        id: newCompanyId(),
        name: `${src.name} (copy)`,
        createdBy: actorRef.current.name,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        syncState: 'pending',
      }
      return [copy, ...prev]
    })
  }, [])

  const markAllRead = useCallback(() => {
    setNotifications((prev) => {
      void markReadOnServer(actorRef.current.id, prev.filter((n) => !n.read).map((n) => n.id))
      return prev.map((n) => ({ ...n, read: true }))
    })
  }, [])

  /**
   * Administrator decision from the bell notification (or the Users screen).
   * Flips the account status, resolves every notification pointing at the
   * account and pushes a short result notification so the trail stays auditable.
   */
  const reviewAccount = useCallback(async (accountId: string, decision: 'approve' | 'reject') => {
    const reviewed = decision === 'approve' ? await approveAccount(accountId) : await rejectAccount(accountId)
    if (!reviewed) return { ok: false }
    setNotifications((prev) => prev.map((n) => (n.action?.kind === 'account-approval' && n.action.accountId === accountId ? { ...n, read: true, action: undefined } : n)))
    pushNotification({
      title: decision === 'approve'
        ? tx('notif.accountApprovedTitle', 'Account approved')
        : tx('notif.accountRejectedTitle', 'Registration rejected'),
      body: decision === 'approve'
        ? tx('notif.accountApprovedBody', '{name} can now sign in.', { name: reviewed.name })
        : tx('notif.accountRejectedBody', '{name} was not granted access.', { name: reviewed.name }),
      audience: 'admin',
    })
    recordAudit({ actor: actorRef.current.name, action: decision === 'approve' ? 'Approved registration' : 'Rejected registration', target: reviewed.name, kind: 'access', tone: decision === 'approve' ? 'success' : 'warning' })
    return { ok: true, name: reviewed.name }
  }, [pushNotification])

  /* ---------------------------- Field definitions --------------------------- */
  const addField = useCallback((draft: FieldDraft) => {
    let created: CustomFieldDef | null = null
    setFieldDefs((prev) => {
      created = makeField(draft, prev)
      return [...prev, created]
    })
    /* `created` is assigned synchronously inside the updater above */
    return created as unknown as CustomFieldDef
  }, [])

  const updateField = useCallback((id: string, patch: Partial<CustomFieldDef>) => {
    setFieldDefs((prev) => prev.map((d) => (d.id === id ? { ...d, ...patch, id: d.id, builtin: d.builtin } : d)))
  }, [])

  const updateFieldOptions = useCallback((id: string, options: string[], renames: Record<string, string>, localizedLabels: Record<string, Partial<Record<'en' | 'ar', string>>>) => {
    const currentDef = fieldDefs.find((def) => def.id === id)
    if (!currentDef) return
    const optionValues = { ...(currentDef.optionValues ?? {}) }
    if (currentDef.key === 'statusId') {
      for (const [previous, next] of Object.entries(renames)) {
        const stableId = currentDef.optionValues?.[previous]
        if (stableId) optionValues[next] = stableId
      }
      const used = new Set([...STATUS_IDS, ...Object.values(optionValues)])
      for (const label of options) {
        if (optionValues[label]) continue
        const base = label.trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-') || 'status'
        let candidate = base
        let suffix = 2
        while (used.has(candidate)) candidate = `${base}-${suffix++}`
        optionValues[label] = candidate
        used.add(candidate)
      }
      Object.values(optionValues).forEach(registerStatusId)
    }
    const optionLabels: NonNullable<CustomFieldDef['optionLabels']> = {}
    for (const label of options) {
      const storedValue = currentDef.key === 'statusId' ? optionValues[label] ?? label : label
      const translations = localizedLabels[label] ?? {}
      if (translations.en?.trim() || translations.ar?.trim()) {
        optionLabels[storedValue] = {
          ...(translations.en?.trim() ? { en: translations.en.trim() } : {}),
          ...(translations.ar?.trim() ? { ar: translations.ar.trim() } : {}),
        }
      }
    }
    setFieldDefs((prev) => prev.map((def) => def.id === id ? {
      ...def,
      options,
      optionValues: Object.keys(optionValues).length ? optionValues : undefined,
      optionLabels: Object.keys(optionLabels).length ? optionLabels : undefined,
    } : def))
    if (currentDef.key === 'statusId' || !Object.keys(renames).length) return
    setCompanies((prev) => prev.map((company) => {
      let value: unknown
      if (currentDef.target === 'custom') {
        value = company.customFields[currentDef.key]
      } else {
        value = company[currentDef.target]
      }
      const renameValue = (item: unknown) => typeof item === 'string' && renames[item] ? renames[item] : item
      const nextValue = Array.isArray(value) ? value.map(renameValue) : renameValue(value)
      if (JSON.stringify(nextValue) === JSON.stringify(value)) return company
      const patch = currentDef.target === 'custom'
        ? { customFields: { ...company.customFields, [currentDef.key]: nextValue as Company['customFields'][string] } }
        : { [currentDef.target]: nextValue }
      return { ...company, ...patch, updatedAt: new Date().toISOString(), syncState: 'pending' }
    }))
  }, [fieldDefs])

  /**
   * Removing a field drops its definition, so it stops appearing on company
   * forms — but values already saved on records are kept, so nothing a user
   * entered is lost. Any field can be removed; re-adding a field under the
   * same name restores its saved values.
   */
  const removeField = useCallback((id: string) => {
    setFieldDefs((prev) => {
      const def = prev.find((d) => d.id === id)
      if (!def) return prev
      return prev.filter((d) => d.id !== id)
    })
  }, [])

  const reorderField = useCallback((id: string, delta: number) => {
    setFieldDefs((prev) => moveField(prev, id, delta))
  }, [])

  const addOption = useCallback((fieldId: string, option: string) => {
    setFieldDefs((prev) => prev.map((d) => (d.id === fieldId ? withOption(d, option) : d)))
  }, [])

  const removeOption = useCallback((fieldId: string, option: string) => {
    setFieldDefs((prev) => prev.map((d) => (d.id === fieldId ? withoutOption(d, option) : d)))
  }, [])

  const setFieldHidden = useCallback((id: string, hidden: boolean) => {
    setFieldDefs((prev) => prev.map((d) => (d.id === id ? { ...d, hidden } : d)))
  }, [])

  const replaceFieldDefs = useCallback((defs: CustomFieldDef[]) => {
    /* Preserve identity of untouched defs implicitly via JSON-serialized draft;
       wholesale replace is what makes "Discard to saved" deterministic. */
    registerConfiguredStatusIds(defs)
    setFieldDefs(defs.map((d) => ({ ...d })))
  }, [])

  const restoreDefaultFieldDefs = useCallback(() => {
    /* SEED_FIELD_DEFS carries the shipped built-ins (static). Clone so later
       mutations never leak back into the module-level constant. */
    setFieldDefs(SEED_FIELD_DEFS.map((d) => ({ ...d, options: d.options ? [...d.options] : undefined })))
  }, [])

  /* ---------------------------- record sync v2 ----------------------------
     Field-level, conflict-safe and fully automatic (see lib/recordSync.ts):
     every edit is queued per field the moment it is made, sent within ~0.4 s,
     retried with growing pauses when the server is unreachable, and merged
     into other devices live. Nothing here depends on device clocks. */
  const [syncStatus, setSyncStatusState] = useState<SyncStatus>(getSyncStatus)
  const [conflicts, setConflicts] = useState<SyncConflict[]>(getConflicts)
  useEffect(() => onSyncStatus(() => {
    setSyncStatusState(getSyncStatus())
    setConflicts(getConflicts())
  }), [])

  /** Merge server records (+ relabel sync badges) into the live list. */
  const applyMerged = useCallback((incoming: PulledRecord[]): boolean => {
    const { merged, changed } = mergePulled(companiesRef.current, incoming)
    const labelled = relabel(changed ? merged : companiesRef.current)
    if (labelled !== companiesRef.current) {
      companiesRef.current = labelled
      setCompanies(labelled)
    }
    return changed
  }, [])

  const pushTimer = useRef<number | undefined>(undefined)
  const pushing = useRef(false)
  const pushAgain = useRef(false)
  const pushFailures = useRef(0)
  const runPushRef = useRef<() => Promise<boolean>>(async () => true)
  const schedulePush = useCallback((delay = 400) => {
    window.clearTimeout(pushTimer.current)
    /* Automatic sync switched off on this device: edits stay safely queued
       until “Sync now” (or the switch goes back on). */
    if (!readDevicePrefs().autoSync) return
    pushTimer.current = window.setTimeout(() => { void runPushRef.current() }, delay)
  }, [])
  schedulePushRef.current = schedulePush

  /** Send the queued edits now. Resolves true when nothing is left to send. */
  const runPush = useCallback(async (): Promise<boolean> => {
    if (!syncEnabled()) return true
    if (!queuedCount()) {
      if (getSyncStatus().state !== 'saved') setSyncState('saved', { error: null, nextRetryAt: null })
      return true
    }
    if (pushing.current) { pushAgain.current = true; return false }
    pushing.current = true
    setSyncState('saving')
    try {
      /* Imported images/documents may otherwise balloon every record-sync
         request. Offload pending inline media first with bounded parallelism,
         then sync compact file URLs. Update the dirty snapshot before push so
         these URL substitutions are included in the same request. */
      if (getSession()?.token) {
        const mediaCandidates = companiesRef.current.filter((company) => dirtyEntry(company.id) && collectInline(company).size > 0)
        if (mediaCandidates.length) {
          const uploadedFiles = await offloadInline(mediaCandidates, 2_000)
          if (uploadedFiles.size) {
            const next = companiesRef.current.map((company) => replaceInline(company, uploadedFiles))
            if (next.some((company, index) => company !== companiesRef.current[index])) {
              trackChanges(trackedRef.current, next)
              trackedRef.current = next
              companiesRef.current = next
              setCompanies(next)
            }
          }
          const stillInline = companiesRef.current.some((company) => dirtyEntry(company.id) && collectInline(company).size > 0)
          if (stillInline) {
            pushFailures.current += 1
            const delay = [1, 2, 5, 10, 20, 30][Math.min(pushFailures.current - 1, 5)] * 1000
            const error = 'Some attachments could not be uploaded; they remain saved locally and will be retried.'
            setSyncState(navigator.onLine ? 'error' : 'offline', { error, nextRetryAt: navigator.onLine ? Date.now() + delay : null })
            if (navigator.onLine) schedulePush(delay)
            return false
          }
        }
      }
      const out = await pushQueued(companiesRef.current, actorRef.current.name)
      if (out.ok) {
        pushFailures.current = 0
        applyMerged(out.results.map((r) => ({ data: r.record ?? ({ id: r.id } as Company), deleted: r.deleted, writeRev: r.writeRev })))
        markProfileOnline()
        setLastSyncAt(new Date().toISOString())
        setSyncState(queuedCount() ? 'saving' : 'saved', { error: null, nextRetryAt: null })
        if (queuedCount()) schedulePush(60)
        return !queuedCount()
      }
      /* Earlier batches may already be confirmed by the database even if a
         later request failed; reflect only those confirmed writes locally. */
      if (out.results?.length) {
        applyMerged(out.results.map((r) => ({ data: r.record ?? ({ id: r.id } as Company), deleted: r.deleted, writeRev: r.writeRev })))
        markProfileOnline()
        setLastSyncAt(new Date().toISOString())
      }
      pushFailures.current += 1
      const delay = [1, 2, 5, 10, 20, 30][Math.min(pushFailures.current - 1, 5)] * 1000
      const offline = out.offline || !navigator.onLine
      setSyncState(offline ? 'offline' : 'error', { error: out.error, nextRetryAt: offline && !navigator.onLine ? null : Date.now() + delay })
      if (!out.offline) noteSyncError(out.error)
      /* Do not spin while the browser is offline. The queued work is retained;
         the online/focus wake-up sends it immediately when connectivity returns. */
      if (!(offline && !navigator.onLine)) schedulePush(delay)
      return false
    } finally {
      pushing.current = false
      if (pushAgain.current) { pushAgain.current = false; schedulePush(60) }
    }
  }, [applyMerged, schedulePush])
  runPushRef.current = runPush

  /**
   * Once per device and server data folder: compare the full record lists.
   * Records the server has never seen (sample data on a fresh server, edits
   * made before this build) are queued for sending; server records and
   * deletions are merged in. Afterwards only deltas travel.
   */
  const reconciledInThisMount = useRef(false)
  const reconcileOnce = useCallback(async () => {
    const KEY = 'geocorp.sync.reconciled.v2'
    if (reconciledInThisMount.current) return
    const instance = await fetchServerInstance()
    if (!instance) return
    /* A local cursor/marker cannot prove this runtime has the corresponding
       rows. In particular, a cleared browser can retain account-level device
       state while its record snapshot is empty. Rebuild from SQLite once per
       StoreProvider lifetime, then use bounded delta sync for the session. */
    const listing = await listServerRecords()
    if (!listing) return
    reconciledInThisMount.current = true
    const dismissed = samplesDismissed()
    if (dismissed) queueTombstones([...SAMPLE_IDS])
    const liveServerSamples = dismissed
      ? listing.records.filter((record) => !record.deleted && record.data?.id && SAMPLE_IDS.has(record.data.id))
      : []
    if (liveServerSamples.length) queueTombstones(liveServerSamples.map((record) => record.data!.id))
    const known = new Set(listing.records.map((r) => r.data?.id))
    const serverRecords = dismissed
      ? listing.records.filter((record) => !record.data || !SAMPLE_IDS.has(record.data.id) || record.deleted)
      : listing.records
    applyMerged(serverRecords)
    /* The bundled sample registry is only a first-run fallback. Once the
       server has records, remove unpersisted samples instead of re-uploading
       them into the user's database. */
    if (listing.records.length || dismissed) {
      const serverOnly = companiesRef.current.filter((company) =>
        SAMPLE_IDS.has(company.id) ? !dismissed && (known.has(company.id) || listing.records.length === 0) : true)
      if (serverOnly.length !== companiesRef.current.length) {
        companiesRef.current = relabel(serverOnly)
        setCompanies(companiesRef.current)
      }
    }
    const missing = companiesRef.current.filter((company) => !known.has(company.id)
      && (!SAMPLE_IDS.has(company.id) || (!dismissed && listing.records.length === 0)))
    if (missing.length) {
      queueWhole(missing)
      setCompanies((list) => relabel(list))
    }
    try { localStorage.setItem(KEY, instance.id) } catch { /* private mode */ }
  }, [applyMerged])

  /**
   * Pull other devices' changes (and send ours first unless told not to).
   * Resolves ok:false when no server answers.
   */
  const syncInFlight = useRef(false)
  const syncAgain = useRef(false)
  const syncWaiters = useRef<(() => void)[]>([])
  const runSync = useCallback(async (opts?: { push?: boolean }): Promise<{ ok: boolean }> => {
    if (syncInFlight.current) {
      syncAgain.current = true
      return { ok: true }
    }
    syncInFlight.current = true
    try {
      await reconcileOnce()
      await pushTombstones() /* deletions queued by earlier builds */
      if (opts?.push !== false) await runPush()
      const pulled = await pullChanges()
      if (!pulled) return { ok: false }
      applyServerConflicts(pulled.conflicts)
      const changed = applyMerged(pulled.records)
      if (changed) noteReceived(pulled.records.length)
      /* Meta written by another device since our cursor — adopt it. */
      for (const entry of pulled.meta) {
        try {
          if (DEVICE_VIEW_KEYS.has(entry.key)) continue /* each device keeps its own map view */
          if (entry.key === PROFILE_KEYS.fields && Array.isArray(entry.value)) {
            setFieldDefs(entry.value as CustomFieldDef[])
          } else if (entry.key === PROFILE_KEYS.categories && Array.isArray(entry.value)) {
            setCategoryList(entry.value as Category[])
          } else if (entry.key === PROFILE_KEYS.roles && Array.isArray(entry.value)) {
            setRoles(sanitizeRoles(entry.value as RoleDef[]))
          } else if (entry.key === PROFILE_KEYS.organization && entry.value && typeof entry.value === 'object') {
            setOrganizationState({ ...DEFAULT_ORGANIZATION, ...(entry.value as Partial<Organization>) })
          } else if (entry.key === PROFILE_KEYS.records && entry.value && typeof entry.value === 'object') {
            const form = (entry.value as { form?: FormDef }).form
            if (form && typeof form === 'object' && form.id) setForm(form)
          } else if (entry.key === PREFS_KEY && entry.value && typeof entry.value === 'object') {
            const incoming = entry.value as Partial<Prefs>
            if (incoming.appearance && typeof incoming.appearance === 'object') {
              setPrefs((prev) => ({ ...prev, ...incoming, appearance: { ...prev.appearance, ...incoming.appearance } }) as Prefs)
            }
          } else {
            /* Layer tombstones, imagery-kind overrides — straight to browser
               storage; the owning modules re-read on their next render. */
            const before = localStorage.getItem(entry.key)
            const after = JSON.stringify(entry.value)
            if (before !== after) {
              localStorage.setItem(entry.key, after)
              if (entry.key.startsWith('geocorp.raster.')) {
                window.dispatchEvent(new Event(RASTER_EVENT))
                window.dispatchEvent(new Event('geocorp:raster-stack'))
              }
              if (entry.key.startsWith('geocorp.basemap.')) window.dispatchEvent(new Event('geocorp:basemap'))
            }
          }
        } catch {
          /* a malformed server value never blocks the rest of the sync */
        }
      }
      setLastSyncAt(new Date().toISOString())
      return { ok: true }
    } finally {
      syncInFlight.current = false
      for (const resolve of syncWaiters.current.splice(0)) resolve()
      if (syncAgain.current) {
        syncAgain.current = false
        window.setTimeout(() => { void runSyncRef.current?.({ push: false }) }, 0)
      }
    }
  }, [runPush, applyMerged, reconcileOnce])
  const runSyncRef = useRef<typeof runSync | null>(null)
  runSyncRef.current = runSync

  /* Live updates from every device on the network (Server-Sent Events). The
     30 s poll below stays as a backup; EventSource reconnects by itself. */
  useEffect(() => {
    if (typeof EventSource === 'undefined') return
    let source: EventSource | null = null
    let timer: number | undefined
    try {
      source = new EventSource('/api/events')
    } catch {
      return
    }
    source.onmessage = (e) => {
      let msg: { type?: string; rev?: number; id?: string; collection?: string } = {}
      try { msg = JSON.parse(e.data) } catch { return }
      switch (msg.type) {
        case 'maps': window.dispatchEvent(new Event(RASTER_EVENT)); return
        case 'shared': window.dispatchEvent(new Event(msg.collection === 'basemaps' ? 'geocorp:basemap' : 'geocorp:vector-layers')); return
        case 'accounts': void refreshAccounts(); return
        case 'sessions': window.dispatchEvent(new Event(SESSION_CHECK_EVENT)); return
        case 'journal': window.dispatchEvent(new Event(JOURNAL_PULL_EVENT)); return
        case 'backups': window.dispatchEvent(new Event(BACKUP_EVENT)); return
        default: break
      }
      if (msg.type !== 'records' && msg.type !== 'hello' && msg.type !== 'reset' && msg.type !== 'restored') return
      if (!readDevicePrefs().autoSync && msg.type !== 'restored') return
      if (msg.type === 'records' && typeof msg.rev === 'number' && msg.rev <= getSyncRev()) return
      window.clearTimeout(timer)
      timer = window.setTimeout(() => { void runSyncRef.current?.({ push: false }) }, 120)
    }
    return () => {
      window.clearTimeout(timer)
      source?.close()
    }
  }, [])

  const syncNow = useCallback(async (): Promise<boolean> => {
    /* navigator.onLine reports internet reachability, not same-origin/local
       backend reachability. Always try the project API first so a locally
       hosted SQLite database continues saving changes without Internet. */
    setSyncing(true)
    try {
      if (syncInFlight.current) await new Promise<void>((resolve) => syncWaiters.current.push(resolve))
      const result = await runSync()
      if (!result.ok) {
        /* An offline result is only described as retained after IndexedDB confirms it. */
        const localSaved = await saveOfflineRecords(companiesRef.current)
        if (!localSaved || !(await flushOfflineRecords())) {
          toast(tx('sync.toastOfflineCopyFailed', 'Sync failed and the offline recovery copy could not be saved. Check browser storage and retry.'), 'error')
          return false
        }
        toast(syncEnabled()
          ? tx('sync.toastUnreachable', 'The GeoCorp server is not reachable — changes remain on this device and are not yet synchronized.')
          : tx('sync.toastLocalOnly', 'This copy runs without a server — changes remain only in this browser.'), 'warning')
        return false
      }
      const left = queuedCount()
      toast(left
        ? tx('sync.toastPartial', '{n} changes are still waiting — they remain on this device.', { n: left })
        : tx('sync.toastDone', 'All changes are synchronized'), left ? 'warning' : 'success')
      return left === 0
    } catch {
      toast(tx('sync.toastFailed', 'Synchronization failed — changes remain on this device and are not yet saved on the server.'), 'warning')
      return false
    } finally {
      setSyncing(false)
    }
  }, [toast, runSync])

  const discardPending = useCallback(async (): Promise<boolean> => {
    const listing = await listServerRecords()
    if (!listing) return false
    const createdOnly = new Set(dirtyIds().filter((id) => dirtyEntry(id)?.created))
    clearQueue()
    const kept = companiesRef.current.filter((c) => !createdOnly.has(c.id))
    const byId = new Map(listing.records.filter((r) => !r.deleted && r.data).map((r) => [r.data!.id, r.data as Company]))
    const restored = kept.map((c) => byId.get(c.id) ?? c)
    for (const [id, data] of byId) if (!restored.some((c) => c.id === id)) restored.push(data)
    const next = relabel(restored.map((c) => ({ ...c, syncState: 'synced' as const })))
    trackedRef.current = next
    companiesRef.current = next
    setCompanies(next)
    recordAudit({ actor: actorRef.current.name, action: 'Discarded unsent changes', target: tx('sync.thisDeviceName', 'This device'), kind: 'system', tone: 'warning' })
    return true
  }, [])

  /** Retry sending now (the error banner's "Retry now" button). */
  const retrySync = useCallback(() => {
    pushFailures.current = 0
    void runSync()
  }, [runSync])

  const resolveConflict = useCallback(async (id: string, keep: 'local' | 'server') => {
    const conflict = getConflicts().find((c) => c.id === id)
    const result = await resolveConflictOnServer(id, keep, actorRef.current.name)
    if (result.ok) {
      if (conflict) {
        const company = companiesRef.current.find((c) => c.id === conflict.companyId)
        recordAudit({
          actor: actorRef.current.name,
          action: keep === 'local' ? 'Resolved conflict — kept the proposed value' : 'Resolved conflict — kept the saved value',
          target: `${company?.name ?? conflict.companyId} · ${conflict.field}`,
          kind: 'record', tone: 'info',
        })
      }
      await runSync({ push: false })
    }
    return result
  }, [runSync])

  /* One silent pull shortly after mount (brings other devices' changes in). */
  useEffect(() => {
    if (!readDevicePrefs().autoSync) return
    const id = window.setTimeout(() => {
      setSyncing(true)
      void runSync().finally(() => setSyncing(false))
    }, 1200)
    return () => window.clearTimeout(id)
  }, [runSync])

  /* Fully automatic synchronization: a pull every 30 s while visible, an
     immediate sync on focus / network return, a last-chance send on close. */
  useEffect(() => {
    let disposed = false
    let failures = 0
    let nextAllowedAt = 0
    const tick = async (wake = false) => {
      if (wake) { failures = 0; nextAllowedAt = 0; pushFailures.current = 0 }
      if (disposed || Date.now() < nextAllowedAt) return
      if (!readDevicePrefs().autoSync) return
      if (document.visibilityState === 'hidden') return
      const result = await runSync({ push: wake })
      if (result.ok) { failures = 0; nextAllowedAt = 0 } else {
        failures += 1
        nextAllowedAt = Date.now() + Math.min(30_000 * 2 ** Math.min(failures, 5), 600_000)
      }
    }
    const interval = window.setInterval(() => void tick(), 30_000)
    const wake = () => { if (document.visibilityState === 'visible') void tick(true) }
    /* Even with no Internet, the same-origin local SQLite API may be reachable. */
    const offline = () => { if (queuedCount()) void tick(true) }
    const closing = () => { if (readDevicePrefs().autoSync) beaconQueued(companiesRef.current, actorRef.current.name) }
    window.addEventListener('focus', wake)
    window.addEventListener('online', wake)
    window.addEventListener('offline', offline)
    window.addEventListener('pagehide', closing)
    document.addEventListener('visibilitychange', wake)
    return () => {
      disposed = true
      window.clearInterval(interval)
      window.removeEventListener('focus', wake)
      window.removeEventListener('online', wake)
      window.removeEventListener('offline', offline)
      window.removeEventListener('pagehide', closing)
      document.removeEventListener('visibilitychange', wake)
    }
  }, [runSync])

  /* Automatic sync switched back on → send and receive right away. */
  useEffect(() => {
    let last = readDevicePrefs().autoSync
    return subscribeDevicePrefs(() => {
      const now = readDevicePrefs().autoSync
      if (now && !last) { pushFailures.current = 0; void runSync() }
      last = now
    })
  }, [runSync])

  const pendingCount = syncStatus.pending
  const conflictCount = syncStatus.conflicts

  /* ----------------------------- access control ---------------------------- */
  const permissions = useMemo(() => permissionsFor(actor, roles), [actor, roles])

  const setRolePermissions = useCallback((roleId: string, next: PermissionCode[]) => {
    setRoles((prev) => prev.map((r) => (r.id === roleId ? { ...r, permissions: next } : r)))
  }, [])

  const applyActor = useCallback((next: Actor) => {
    setActor(next)
    try { localStorage.setItem(ACTOR_KEY, JSON.stringify(next)) } catch { /* private mode */ }
  }, [])

  /** Load (or clear) the object URL for a member's stored profile picture. */
  const loadProfilePhoto = useCallback(async (accountId: string) => {
    const url = await getProfilePhotoUrl(accountId)
    setProfilePhotoUrl((prev) => {
      if (prev && prev !== url) URL.revokeObjectURL(prev)
      return url
    })
  }, [])

  /** Replace this member's profile picture and record the change. */
  const setProfilePhoto = useCallback(async (blob: Blob) => {
    const id = actorRef.current.id
    await saveProfilePhoto(id, blob)
    updateAccount(id, { hasPhoto: true })
    await loadProfilePhoto(id)
    recordAudit({ actor: actorRef.current.name, action: 'Updated profile picture', target: actorRef.current.name, kind: 'access', tone: 'info' })
  }, [loadProfilePhoto])

  const clearProfilePhoto = useCallback(async () => {
    const id = actorRef.current.id
    await deleteProfilePhoto(id)
    updateAccount(id, { hasPhoto: false })
    await loadProfilePhoto(id)
    recordAudit({ actor: actorRef.current.name, action: 'Removed profile picture', target: actorRef.current.name, kind: 'access', tone: 'warning' })
  }, [loadProfilePhoto])

  const setPhotoVisibility = useCallback((visibility: PhotoVisibility) => {
    const id = actorRef.current.id
    updateAccount(id, { photoVisibility: visibility })
    recordAudit({ actor: actorRef.current.name, action: `Set picture privacy to ${visibility}`, target: actorRef.current.name, kind: 'access', tone: 'neutral' })
  }, [])

  /** Change the signed-in member's own password (ownership is inherent). */
  const changePassword = useCallback(async (currentPassword: string, newPassword: string) => {
    const result = await changeAccountPassword(actorRef.current.id, currentPassword, newPassword)
    if (result.ok) {
      recordAudit({ actor: actorRef.current.name, action: 'Changed password', target: actorRef.current.email, kind: 'access', tone: 'success' })
    }
    return result
  }, [])

  /**
   * Switch the signed-in role. This is an administrator capability: the check
   * runs in the data layer, so a regular user cannot switch even by calling the
   * store directly. The action is audited.
   */
  const switchRole = useCallback(async (roleId: string) => {
    const actorNow = actorRef.current
    /* The account's real role decides (an administrator previewing a smaller
       role can always switch back). */
    const realRole = getSession()?.accountId === actorNow.id ? getSession()!.roleId : actorNow.roleId
    if (!permissionsFor({ ...actorNow, roleId: realRole }, roles).has('settings.users.manage')) {
      toast('Only administrators can switch accounts or roles', 'warning')
      return { ok: false, reason: 'forbidden' }
    }
    const role = roles.find((r) => r.id === roleId)
    const nextActor = { ...actorNow, roleId }
    setActor(nextActor)
    try { localStorage.setItem(ACTOR_KEY, JSON.stringify(nextActor)) } catch { /* private mode */ }
    recordAudit({ actor: actorNow.name, action: 'Switched account role', target: `${actorNow.name} → ${role?.name ?? roleId}`, kind: 'access', tone: 'neutral' })
    toast(`Now signed in as ${role?.name ?? 'Administrator'}`, 'info')
    const next = permissionsFor(nextActor, roles)
    /* Keep records reachable: land on a screen the new role can actually open. */
    if (!next.has('companies.view') && window.location.pathname !== '/' && window.location.pathname !== '/help' && window.location.pathname !== '/profile') {
      window.location.assign('/')
    }
    if (!next.has('settings.users.manage') && window.location.pathname === '/users') {
      window.location.assign('/settings')
    }
    return { ok: true }
  }, [roles, toast])

  /* Session watchdog: this device is signed out at once when another device
     signs it out, the password changes, or the account is suspended — and a
     name or role changed by an administrator applies without a reload. */
  useEffect(() => {
    let stopped = false
    const check = async () => {
      if (!getSession()) return
      const result = await checkSession()
      if (stopped) return
      if (result.state === 'invalid' && getSession()) {
        endSession()
        releaseProfilePhotosRef.current()
        try { localStorage.removeItem(ACTOR_KEY) } catch { /* private mode */ }
        setActor(DEFAULT_ACTOR)
        try { sessionStorage.setItem('geocorp.signedOutReason', 'remote') } catch { /* ignore */ }
        window.location.assign('/login')
        return
      }
      if (result.state === 'valid') {
        const session = getSession()
        const account = result.account
        if (!session) return
        if (session.name !== account.name || session.roleId !== account.roleId || session.email !== account.email) {
          startSession(account, session.token)
          const roleChanged = session.roleId !== account.roleId
          setActor((cur) => {
            const next = { ...cur, name: account.name, email: account.email, roleId: roleChanged ? account.roleId : cur.roleId }
            try { localStorage.setItem(ACTOR_KEY, JSON.stringify(next)) } catch { /* private mode */ }
            return next
          })
        }
      }
    }
    void check()
    const interval = window.setInterval(() => void check(), 5 * 60_000)
    const onFocus = () => void check()
    window.addEventListener('focus', onFocus)
    window.addEventListener(SESSION_CHECK_EVENT, onFocus)
    return () => {
      stopped = true
      window.clearInterval(interval)
      window.removeEventListener('focus', onFocus)
      window.removeEventListener(SESSION_CHECK_EVENT, onFocus)
    }
  }, [])
  const releaseProfilePhotosRef = useRef<() => void>(() => undefined)

  const canManageAccounts = permissions.has('settings.users.manage')

  /* Approval buttons only while the account is still waiting (it may have
     been approved on another device); admin-only alerts only for admins. */
  const visibleNotifications = useMemo(() => {
    void pendingUsers
    return notifications
      .filter((n) => n.audience !== 'admin' || canManageAccounts)
      .map((n) => (n.action?.kind === 'account-approval' && getAccount(n.action.accountId)?.status !== 'pending' ? { ...n, action: undefined } : n))
  }, [notifications, canManageAccounts, pendingUsers])

  /** Ownership-safe lookup: a member only ever sees their own account. */
  const viewAccount = useCallback((id: string) => {
    if (actorRef.current.id === id || permissionsFor(actorRef.current, roles).has('settings.users.manage')) {
      return getAccount(id)
    }
    return null
  }, [roles])

  /** Release cached profile-picture URLs when the session ends. */
  const releaseProfilePhotos = useCallback(() => {
    setProfilePhotoUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev)
      return null
    })
    clearProfilePhotoCache()
  }, [])

  releaseProfilePhotosRef.current = releaseProfilePhotos

  /** End the session: clear storage, reset the actor, free cached photos. */
  const signOut = useCallback(() => {
    endSession()
    releaseProfilePhotos()
    setActor(DEFAULT_ACTOR)
    try { localStorage.removeItem(ACTOR_KEY) } catch { /* private mode */ }
  }, [releaseProfilePhotos])

  const value = useMemo<Store>(
    () => ({
      theme: resolvedTheme,
      setTheme,
      toggleTheme,
      sidebarCollapsed: prefs.sidebarCollapsed,
      setSidebarCollapsed,
      density: prefs.density,
      setDensity,
      formLayout: prefs.formLayout,
      setFormLayout,
      appearance: prefs.appearance,
      setAppearance,
      uiOverrides: prefs.uiOverrides,
      setUiOverride,
      resetUiOverride,
      resetUiOverrides,
      formSections: prefs.formSections,
      setFormSections,
      resetFormSections,
      nav: prefs.nav,
      setNav,
      resetNav,
      online,
      setOnline,
      syncing,
      lastSyncAt,
      companies,
      updateCompany,
      updateCompanies,
      addPhoto,
      removePhoto,
      createCompany,
      createCompanies,
      restoreCompanies,
      archiveCompany,
      restoreCompany,
      deleteCompany,
      reinstateCompanies,
      hasSampleData,
      deleteSampleData,
      duplicateCompany,
      categories: categoryList.map((cat) => ({
        ...cat,
        count: companies.filter((c) => c.categoryId === cat.id && !c.archived).length,
      })),
      addCategory,
      updateCategory,
      removeCategory,
      pendingCount,
      conflictCount,
      syncStatus,
      conflicts,
      resolveConflict,
      retrySync,
      discardPending,
      organization,
      setOrganization,
      form,
      setForm,
      fieldDefs,
      addField,
      updateField,
      updateFieldOptions,
      removeField,
      reorderField,
      addOption,
      removeOption,
      setFieldHidden,
      replaceFieldDefs,
      restoreDefaultFieldDefs,
      notifications: visibleNotifications,
      markAllRead,
      pushNotification,
      pendingUsers,
      reviewAccount,
      syncNow,
      actor,
      applyActor,
      signOut,
      switchRole,
      roles,
      setRolePermissions,
      permissions,
      canManageAccounts,
      viewAccount,
      profilePhotoUrl,
      setProfilePhoto,
      clearProfilePhoto,
      setPhotoVisibility,
      changePassword,
      audit,
      can: (code: PermissionCode) => permissions.has(code),
      canAny: (codes: PermissionCode[]) => canAny(actor, codes, roles),
    }),
    [prefs, resolvedTheme, online, setOnline, syncing, lastSyncAt, companies, updateCompany, updateCompanies, addPhoto, removePhoto, createCompany, createCompanies, restoreCompanies,
      archiveCompany, restoreCompany, deleteCompany, duplicateCompany, reinstateCompanies, hasSampleData, deleteSampleData, pendingCount, conflictCount, syncStatus, conflicts, resolveConflict, retrySync, discardPending, organization, setOrganization, form, fieldDefs,
      addField, updateField, updateFieldOptions, removeField, reorderField, addOption, removeOption, setFieldHidden,
      replaceFieldDefs, restoreDefaultFieldDefs,
      setTheme, toggleTheme, setSidebarCollapsed, setDensity, setFormLayout, setAppearance, setUiOverride, resetUiOverride, resetUiOverrides, setFormSections, resetFormSections, prefs.nav, setNav, resetNav, visibleNotifications, markAllRead, pushNotification, pendingUsers, reviewAccount, syncNow,
      actor, applyActor, signOut, switchRole, roles, setRolePermissions, permissions, canManageAccounts, viewAccount,
      profilePhotoUrl, setProfilePhoto, clearProfilePhoto, setPhotoVisibility, changePassword, audit],
  )

  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>
}

export const useSync = () => useContext(StoreCtx) as Store
