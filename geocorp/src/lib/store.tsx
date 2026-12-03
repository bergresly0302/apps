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
import { companies as seedCompanies, seedForm, syncQueue as seedQueue, categories as TAXONOMY_CATEGORIES, statuses as TAXONOMY_STATUSES } from './seed'
import { useToast } from '../components/ui/primitives'
import { normalizeCompany, registerCategoryId, unregisterCategoryId } from './normalize'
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
  countPendingAccounts,
  ensureSeededAccounts,
  endSession,
  getAccount,
  rejectAccount,
  subscribeAccounts,
  updateAccount,
  type PhotoVisibility,
} from './auth'
import {
  PROFILE_PHOTO_EVENT,
  clearProfilePhotoCache,
  deleteProfilePhoto,
  getProfilePhotoUrl,
  saveProfilePhoto,
} from './profilePicture'
import { recordAudit, readAudit, subscribeAudit, type AuditEntry } from './audit'
import { currentLang, translate } from './i18n'
import { applyUiOverrides, pruneOverrides, type UiOverrides, type ElementStyleOverride } from './uiOverrides'
import { PROFILE_KEYS, scheduleProfileSave } from './profileFile'
import { applyServerDeletions, mergeServerCompanies, pullServerChanges, pushServerChanges, pushTombstones, queueTombstones } from './serverSync'
import { getSyncRev } from './profileFile'
import { PROFILE_FLUSHED_EVENT, RASTER_EVENT } from './events'
import { browserStoreSet } from './browserStore'
import { DEFAULT_SECTIONS, type FormSectionDef } from './customFields'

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
    const raw = localStorage.getItem(ACTOR_KEY)
    if (!raw) return DEFAULT_ACTOR
    const parsed = JSON.parse(raw) as Partial<Actor>
    return { ...DEFAULT_ACTOR, ...parsed }
  } catch {
    return DEFAULT_ACTOR
  }
}
const DATA_KEY = PROFILE_KEYS.records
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

/**
 * Records live in localStorage so the registry survives a reload — the same
 * guarantee the specification gives for the desktop build's IndexedDB store.
 * Any failure (private mode, quota) degrades to in-memory state.
 */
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

function readFields(): CustomFieldDef[] {
  try {
    const raw = localStorage.getItem(FIELD_KEY)
    if (!raw) return SEED_FIELD_DEFS
    const parsed = JSON.parse(raw) as CustomFieldDef[]
    if (!Array.isArray(parsed) || !parsed.length) return SEED_FIELD_DEFS
    return withExtraBuiltins(parsed.filter((d) => d && typeof d.id === 'string' && typeof d.key === 'string'))
  } catch {
    return SEED_FIELD_DEFS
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

function readData(): { companies: Company[]; form: FormDef } | null {
  try {
    const raw = localStorage.getItem(DATA_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as { companies?: Company[]; form?: FormDef }
    if (!parsed.companies?.length || !parsed.form) return null
    /* Older builds (and hand-edited storage) may hold rows the current model
       cannot render — normalise before anything reads them. */
    return {
      companies: parsed.companies.map((c, i) => normalizeCompany(c, c?.id ?? `c-stored-${i}`)),
      form: parsed.form,
    }
  } catch {
    return null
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
  addPhoto: (id: string, photo: AttachedFile) => void
  removePhoto: (id: string, photoId: string) => void
  createCompany: (input: Partial<Company>, opts?: { silent?: boolean }) => Company
  /** Revert the registry to a captured snapshot (used to roll back a failed import). */
  restoreCompanies: (snapshot: Company[]) => void
  archiveCompany: (id: string) => void
  restoreCompany: (id: string) => void
  /** Permanent, irreversible removal — offered only on the archive screen. */
  deleteCompany: (id: string) => void
  duplicateCompany: (id: string) => void
  categories: Category[]
  addCategory: (draft: { name: string; description?: string; color: string; icon: Category['icon'] }) => Category
  updateCategory: (id: string, patch: Partial<Pick<Category, 'name' | 'description' | 'color' | 'icon'>>) => void
  /** Returns false (and changes nothing) while any record references the category. */
  removeCategory: (id: string) => boolean
  pendingCount: number
  conflictCount: number

  /* forms */
  form: FormDef
  setForm: (f: FormDef) => void

  /* company fields — one ordered definition list drives every screen */
  fieldDefs: CustomFieldDef[]
  addField: (draft: FieldDraft) => CustomFieldDef
  updateField: (id: string, patch: Partial<CustomFieldDef>) => void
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
  changePassword: (currentPassword: string, newPassword: string) => Promise<{ ok: boolean; error?: 'current' | 'policy' | 'same' }>

  /* audit */
  audit: AuditEntry[]

  syncNow: () => void

  /* notifications */
  notifications: NotificationItem[]
  markAllRead: () => void
  pushNotification: (n: { title: string; body: string; action?: NotificationAction; audience?: 'admin' }) => void
  /** Pending self-registration accounts awaiting administrator review. */
  pendingUsers: number
  /** Approve or reject a pending registration; keeps bell notifications in step. */
  reviewAccount: (accountId: string, decision: 'approve' | 'reject') => { ok: boolean; name?: string }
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
  const [lastSyncAt, setLastSyncAt] = useState<string | null>('2026-11-22T08:04:00Z')
  /* Categories register themselves with the normalize registry inside readCategories,
     and MUST run before the records are normalised below. */
  const [categoryList, setCategoryList] = useState<Category[]>(readCategories)
  const persisted = useRef(readData()).current
  const [companies, setCompanies] = useState<Company[]>(
    () => (persisted?.companies ?? seedCompanies).map((c, i) => normalizeCompany(c, c?.id ?? `c-seed-${i}`)),
  )
  const [form, setForm] = useState<FormDef>(persisted?.form ?? seedForm)
  const [fieldDefs, setFieldDefs] = useState<CustomFieldDef[]>(readFields)
  const companiesRef = useRef<Company[]>(companies)
  useEffect(() => { companiesRef.current = companies }, [companies])
  const [actor, setActor] = useState<Actor>(readActor)
  const actorRef = useRef(actor)
  useEffect(() => { actorRef.current = actor }, [actor])
  const [roles, setRoles] = useState<RoleDef[]>(SEEDED_ROLES)
  /* The signed-in member's profile picture (object URL) and the audit trail. */
  const [profilePhotoUrl, setProfilePhotoUrl] = useState<string | null>(null)
  const [audit, setAudit] = useState<AuditEntry[]>(readAudit)

  /* First run: materialise the seeded accounts (hashed with PBKDF2) before any
     sign-in, and load this member's profile picture. */
  const seededRef = useRef(false)
  useEffect(() => {
    if (seededRef.current) return
    seededRef.current = true
    void ensureSeededAccounts().then(() => {
      setPendingUsers(countPendingAccounts())
      void loadProfilePhoto(actor.id)
    })
  }, [actor.id])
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
    return [
      { id: 'n1', title: tx('notifItem.n1.title', 'Conflict requires review'), body: tx('notifItem.n1.body', 'MediCore Labs has 2 conflicting field edits.'), at: '2026-11-22T09:10:00Z', read: false },
      { id: 'n2', title: tx('notifItem.n2.title', 'Import completed'), body: tx('notifItem.n2.body', '128 records imported into Companies with 3 skipped.'), at: '2026-11-22T07:40:00Z', read: false },
      { id: 'n3', title: tx('notifItem.n3.title', 'Backup verified'), body: tx('notifItem.n3.body', 'Overnight backup of Acme Holding passed checksum verification.'), at: '2026-11-21T02:00:00Z', read: false },
      { id: 'n4', title: tx('notifItem.n4.title', 'Storage warning'), body: tx('notifItem.n4.body', 'Offline map storage is at 78% of the device quota.'), at: '2026-11-20T19:15:00Z', read: true },
    ]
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

  useEffect(() => {
    const json = JSON.stringify({ companies, form })
    try {
      localStorage.setItem(DATA_KEY, json)
    } catch {
      /* quota exceeded — the session continues in memory */
    }
    void browserStoreSet(DATA_KEY, json)
    scheduleProfileSave()
  }, [companies, form])

  useEffect(() => {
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

  const addCategory = useCallback((draft: { name: string; description?: string; color: string; icon: Category['icon'] }): Category => {
    const name = draft.name.trim()
    const cat: Category = {
      id: `cat-${Date.now().toString(36)}`,
      name,
      description: draft.description?.trim() ?? '',
      color: draft.color,
      icon: draft.icon,
      count: 0,
    }
    registerCategoryId(cat.id)
    markCategoryCustomized(cat.id)
    setCategoryList((l) => [...l, cat])
    return cat
  }, [])

  const updateCategory = useCallback((id: string, patch: Partial<Pick<Category, 'name' | 'description' | 'color' | 'icon'>>) => {
    if (patch.name !== undefined || patch.description !== undefined) markCategoryCustomized(id)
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
    setCompanies((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c
        const next = { ...c, ...patch }
        if (patch.categoryId !== undefined && !knownCategoryIds.has(patch.categoryId)) next.categoryId = c.categoryId
        if (patch.statusId !== undefined && !STATUS_IDS.has(patch.statusId)) next.statusId = c.statusId
        return { ...next, updatedAt: new Date().toISOString(), syncState: navigator.onLine ? 'synced' : 'pending' }
      }),
    )
  }, [knownCategoryIds])

  const pushNotification = useCallback((draft: { title: string; body: string; action?: NotificationAction; audience?: 'admin' }) => {
    setNotifications((prev) => [
      { id: `n-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, at: new Date().toISOString(), read: false, ...draft },
      ...prev,
    ])
  }, [])

  const createCompany = useCallback((input: Partial<Company>, opts?: { silent?: boolean }) => {
    const actorSnapshot = actorRef.current
    const id = `c-${Math.floor(Math.random() * 9000) + 1000}`
    const company: Company = normalizeCompany({
      id,
      name: input.name || 'Untitled company',
      categoryId: input.categoryId || 'technology',
      statusId: input.statusId || 'active',
      country: input.country || '',
      region: input.region || '',
      city: input.city || '',
      address: input.address || '',
      lat: input.lat ?? null,
      lng: input.lng ?? null,
      phone: input.phone || '',
      email: input.email || '',
      website: input.website || '',
      employees: input.employees ?? 0,
      revenue: input.revenue ?? 0,
      description: input.description || '',
      tags: input.tags || [],
      contacts: input.contacts || [],
      formVersion: 3,
      syncState: navigator.onLine ? 'synced' : 'pending',
      updatedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      createdBy: actorSnapshot.name,
      healthScore: 60,
      photos: input.photos ?? [],
      documents: input.documents ?? [],
      recordVersion: 1,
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
    }, id)
    setCompanies((prev) => [company, ...prev])
    /* Alert administrators that a record was added — includes who and when.
       Bulk imports pass { silent: true } so a 30-row import doesn't post 30 alerts. */
    if (!opts?.silent) try {
      const lang = currentLang()
      const locale = lang === 'ar' ? 'ar' : 'en-GB'
      const stamp = new Date().toLocaleString(locale, { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })
      const shortName = (input.name || 'Untitled company').trim()
      pushNotification({
        title: translate(lang, 'notif.companyAddedTitle', { name: shortName }, `Company added — ${shortName}`),
        body: translate(lang, 'notif.companyAddedBody', { actor: actorSnapshot.name, name: shortName, date: stamp }, `${actorSnapshot.name} added ${shortName} on ${stamp}.`),
        action: { kind: 'company-added', companyId: id, name: shortName },
        audience: 'admin',
      })
    } catch {
      /* i18n unavailable — skip the notification rather than break creation */
    }
    return company
  }, [pushNotification])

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
    setCompanies((prev) => prev.filter((c) => c.id !== id))
    /* Tell the server (and through it every other device) — queued so a
       deletion made offline still propagates later. */
    queueTombstones([id])
    void pushTombstones()
  }, [])

  const duplicateCompany = useCallback((id: string) => {
    setCompanies((prev) => {
      const src = prev.find((c) => c.id === id)
      if (!src) return prev
      const copy: Company = {
        ...src,
        id: `c-${Math.floor(Math.random() * 9000) + 1000}`,
        name: `${src.name} (copy)`,
        createdBy: actorRef.current.name,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        syncState: navigator.onLine ? 'synced' : 'pending',
      }
      return [copy, ...prev]
    })
  }, [])

  const markAllRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
  }, [])

  /**
   * Administrator decision from the bell notification (or the Users screen).
   * Flips the account status, resolves every notification pointing at the
   * account and pushes a short result notification so the trail stays auditable.
   */
  const reviewAccount = useCallback((accountId: string, decision: 'approve' | 'reject') => {
    const reviewed = decision === 'approve' ? approveAccount(accountId) : rejectAccount(accountId)
    if (!reviewed) return { ok: false }
    setNotifications((prev) => [
      {
        id: `n-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        at: new Date().toISOString(),
        read: false,
        title: decision === 'approve'
          ? tx('notif.accountApprovedTitle', 'Account approved')
          : tx('notif.accountRejectedTitle', 'Registration rejected'),
        body: decision === 'approve'
          ? tx('notif.accountApprovedBody', '{name} can now sign in.', { name: reviewed.name })
          : tx('notif.accountRejectedBody', '{name} was not granted access.', { name: reviewed.name }),
      },
      ...prev.map((n) => (n.action?.kind === 'account-approval' && n.action.accountId === accountId ? { ...n, read: true, action: undefined } : n)),
    ])
    return { ok: true, name: reviewed.name }
  }, [])

  /* Simulated sync: flips pending records to synced and stamps the clock */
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
    setFieldDefs(defs.map((d) => ({ ...d })))
  }, [])

  const restoreDefaultFieldDefs = useCallback(() => {
    /* SEED_FIELD_DEFS carries the shipped built-ins (static). Clone so later
       mutations never leak back into the module-level constant. */
    setFieldDefs(SEED_FIELD_DEFS.map((d) => ({ ...d, options: d.options ? [...d.options] : undefined })))
  }, [])

  /**
   * Real server sync: pull other devices' records/meta (per-record
   * last-write-wins), push the local set, then flip queued records to
   * synced. Resolves ok:false when no API answers (static hosting) so the
   * caller can keep the legacy simulated behaviour.
   */
  const syncInFlight = useRef(false)
  const syncAgain = useRef(false)
  const runSync = useCallback(async (opts?: { push?: boolean }): Promise<{ ok: boolean }> => {
    /* Single-flight: the boot tick, the 30 s cadence, focus/online wakes and
       the manual button all coalesce into one in-progress sync. */
    if (syncInFlight.current) {
      /* A change landed while we were syncing — run once more afterwards
         so a live notification is never swallowed. */
      syncAgain.current = true
      return { ok: true }
    }
    syncInFlight.current = true
    try {
      await pushTombstones()
      const pulled = await pullServerChanges()
      let next = companiesRef.current
      if (pulled) {
        const { merged, changed } = mergeServerCompanies(next, pulled.companies)
        if (changed) next = merged
        const dropped = applyServerDeletions(next, pulled.deleted)
        if (dropped.changed) next = dropped.merged
        if (changed || dropped.changed) setCompanies(next)
        /* Meta written by another device since our cursor — adopt it wholesale. */
        for (const entry of pulled.meta) {
          try {
            if (entry.key === PROFILE_KEYS.fields && Array.isArray(entry.value)) {
              setFieldDefs(entry.value as CustomFieldDef[])
            } else if (entry.key === PROFILE_KEYS.categories && Array.isArray(entry.value)) {
              setCategoryList(entry.value as Category[])
            } else if (entry.key === PROFILE_KEYS.records && entry.value && typeof entry.value === 'object') {
              const form = (entry.value as { form?: FormDef }).form
              if (form && typeof form === 'object' && form.id) setForm(form)
            } else if (entry.key === PREFS_KEY && entry.value && typeof entry.value === 'object') {
              /* Preferences apply live (the theme/layout effect re-runs);
                 merge over the previous value so missing fields keep defaults. */
              const incoming = entry.value as Partial<Prefs>
              if (incoming.appearance && typeof incoming.appearance === 'object') {
                setPrefs((prev) => ({ ...prev, ...incoming, appearance: { ...prev.appearance, ...incoming.appearance } }) as Prefs)
              }
            } else {
              /* Everything else in the envelope (layer tombstones, imagery-kind
                 overrides) lands straight in browser storage — the modules that
                 own those keys re-read them on their next render. */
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
      }
      /* Pushing rides the profile flush (debounced on every change); the
         explicit push stays available for "Synchronize now". */
      const pushed = opts?.push === false ? null : await pushServerChanges(next)
      if (pushed !== null) {
        setCompanies((prev) =>
          prev.some((c) => c.syncState === 'pending' || c.syncState === 'syncing')
            ? prev.map((c) => (c.syncState === 'pending' || c.syncState === 'syncing' ? { ...c, syncState: 'synced' } : c))
            : prev,
        )
        setLastSyncAt(new Date().toISOString())
        return { ok: true }
      }
      if (pulled !== null) {
        /* Received other devices' changes — record the contact, but do not
           flip pending records: only a push (or a flush) proves ours landed. */
        setLastSyncAt(new Date().toISOString())
        return { ok: true }
      }
      return { ok: false }
    } finally {
      syncInFlight.current = false
      if (syncAgain.current) {
        syncAgain.current = false
        window.setTimeout(() => { void runSyncRef.current?.({ push: false }) }, 0)
      }
    }
  }, [])
  const runSyncRef = useRef<typeof runSync | null>(null)
  runSyncRef.current = runSync

  /* Live updates from every device on the network: the server pushes a
     notification the moment anything is saved or deleted, and this device
     pulls right away — the map, lists and details update within a second.
     EventSource reconnects by itself; the 30 s poll below stays as backup. */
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
      let msg: { type?: string; rev?: number } = {}
      try { msg = JSON.parse(e.data) } catch { return }
      if (msg.type === 'maps') {
        window.dispatchEvent(new Event(RASTER_EVENT))
        return
      }
      if (msg.type === 'shared') {
        /* A layer was added / changed / removed on some device — every open
           page re-reads its list (overlays + basemaps reconcile with the server). */
        const collection = (msg as { collection?: string }).collection
        window.dispatchEvent(new Event(collection === 'basemaps' ? 'geocorp:basemap' : 'geocorp:vector-layers'))
        return
      }
      if (msg.type !== 'records' && msg.type !== 'hello') return
      /* Our own write echoes back with a rev we already hold — skip it. */
      if (msg.type === 'records' && typeof msg.rev === 'number' && msg.rev <= getSyncRev()) return
      window.clearTimeout(timer)
      timer = window.setTimeout(() => { void runSyncRef.current?.({ push: false }) }, 120)
    }
    return () => {
      window.clearTimeout(timer)
      source?.close()
    }
  }, [])

  const syncNow = useCallback(() => {
    if (!online) {
      toast('Cannot synchronize while offline', 'warning')
      return
    }
    setSyncing(true)
    void runSync()
      .then((result) => {
        if (!result.ok) {
          /* No API — keep the demo behaviour: queued records flip locally. */
          setCompanies((prev) =>
            prev.map((c) => (c.syncState === 'pending' || c.syncState === 'syncing' ? { ...c, syncState: 'synced' } : c)),
          )
          setLastSyncAt(new Date().toISOString())
        }
        toast('All changes synchronized')
      })
      .catch(() => toast('Synchronization failed — changes stay on this device', 'warning'))
      .finally(() => setSyncing(false))
  }, [online, toast, runSync])

  /* One silent pull shortly after mount: when IndexedDB already had a local
     working set the profile-file pull is skipped (apply:false), so this is
     what brings in another device's records without any user action. */
  useEffect(() => {
    if (!navigator.onLine) return
    const id = window.setTimeout(() => {
      setSyncing(true)
      void runSync({ push: false }).finally(() => setSyncing(false))
    }, 1500)
    return () => window.clearTimeout(id)
  }, [runSync])

  /* Fully automatic synchronization: a delta pull every 30 seconds while the
     tab is visible, plus an immediate sync when the tab regains focus or the
     network comes back. Pushes ride the profile flush (debounced on every
     change), so these ticks only receive other devices' changes. Without a
     server the cadence backs off (30 s → 10 min) until a focus/online wake
     resets it — static hosting stays quiet. */
  useEffect(() => {
    if (!online) return
    let disposed = false
    let running = false
    let failures = 0
    let nextAllowedAt = 0
    const tick = async (wake = false) => {
      if (wake) {
        failures = 0
        nextAllowedAt = 0
      }
      if (disposed || running || Date.now() < nextAllowedAt) return
      if (document.visibilityState === 'hidden' || !navigator.onLine) return
      running = true
      setSyncing(true)
      try {
        const result = await runSync({ push: false })
        if (result.ok) {
          failures = 0
          nextAllowedAt = 0
        } else {
          failures += 1
          nextAllowedAt = Date.now() + Math.min(30_000 * 2 ** Math.min(failures, 5), 600_000)
        }
      } finally {
        running = false
        if (!disposed) setSyncing(false)
      }
    }
    const interval = window.setInterval(() => void tick(), 30_000)
    const wake = () => {
      if (document.visibilityState === 'visible') void tick(true)
    }
    window.addEventListener('focus', wake)
    window.addEventListener('online', wake)
    document.addEventListener('visibilitychange', wake)
    return () => {
      disposed = true
      window.clearInterval(interval)
      window.removeEventListener('focus', wake)
      window.removeEventListener('online', wake)
      document.removeEventListener('visibilitychange', wake)
    }
  }, [online, runSync])

  /* The profile flush IS the automatic push: every change reaches the server
     within ~400 ms, so a successful flush means queued records are synced —
     flip them and stamp "last sync" with no manual step. */
  useEffect(() => {
    const onFlushed = () => {
      setCompanies((prev) =>
        prev.some((c) => c.syncState === 'pending' || c.syncState === 'syncing')
          ? prev.map((c) => (c.syncState === 'pending' || c.syncState === 'syncing' ? { ...c, syncState: 'synced' } : c))
          : prev,
      )
      setLastSyncAt(new Date().toISOString())
    }
    window.addEventListener(PROFILE_FLUSHED_EVENT, onFlushed)
    return () => window.removeEventListener(PROFILE_FLUSHED_EVENT, onFlushed)
  }, [])

  const pendingCount = useMemo(
    () =>
      seedQueue.filter((q) => q.state === 'pending' || q.state === 'syncing').length +
      companies.filter((c) => c.syncState === 'pending').length,
    [companies],
  )
  const conflictCount = useMemo(() => companies.filter((c) => c.syncState === 'conflict').length + 1, [companies])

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
    if (!permissionsFor(actorNow, roles).has('settings.users.manage')) {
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

  const canManageAccounts = permissions.has('settings.users.manage')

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
      addPhoto,
      removePhoto,
      createCompany,
      restoreCompanies,
      archiveCompany,
      restoreCompany,
      deleteCompany,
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
      form,
      setForm,
      fieldDefs,
      addField,
      updateField,
      removeField,
      reorderField,
      addOption,
      removeOption,
      setFieldHidden,
      replaceFieldDefs,
      restoreDefaultFieldDefs,
      notifications,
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
    [prefs, resolvedTheme, online, setOnline, syncing, lastSyncAt, companies, updateCompany, addPhoto, removePhoto, createCompany, restoreCompanies,
      archiveCompany, restoreCompany, deleteCompany, duplicateCompany, pendingCount, conflictCount, form, fieldDefs,
      addField, updateField, removeField, reorderField, addOption, removeOption, setFieldHidden,
      replaceFieldDefs, restoreDefaultFieldDefs,
      setTheme, toggleTheme, setSidebarCollapsed, setDensity, setFormLayout, setAppearance, setUiOverride, resetUiOverride, resetUiOverrides, setFormSections, resetFormSections, prefs.nav, setNav, resetNav, notifications, markAllRead, pushNotification, pendingUsers, reviewAccount, syncNow,
      actor, applyActor, signOut, switchRole, roles, setRolePermissions, permissions, canManageAccounts, viewAccount,
      profilePhotoUrl, setProfilePhoto, clearProfilePhoto, setPhotoVisibility, changePassword, audit],
  )

  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>
}

export const useSync = () => useContext(StoreCtx) as Store
