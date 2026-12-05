/**
 * Permission model — Appendix G-2 of the consolidated specification.
 *
 * The 34 canonical codes are the authority list. Every code below is enforced
 * somewhere in the UI: if a control maps to a code, the code is checked before
 * the control is rendered or before the action runs. A code with no consumer is
 * a defect (F-P06.3), so `PERMISSION_CODES` is kept in sync with `NAV_GUARDS`,
 * the page-level `<RequirePermission>` wrappers and the per-action checks.
 */

export type PermissionCode =
  /* Companies */
  | 'companies.view' | 'companies.create' | 'companies.edit' | 'companies.archive' | 'companies.delete'
  /* Forms and fields */
  | 'forms.view' | 'forms.create' | 'forms.edit' | 'forms.publish' | 'forms.delete'
  | 'fields.archive' | 'fields.create' | 'fields.edit' | 'fields.remove'
  /* Maps */
  | 'maps.manage' | 'maps.import' | 'maps.download' | 'maps.delete'
  /* Data exchange */
  | 'data.import' | 'data.export'
  /* Synchronization */
  | 'sync.manage'
  /* Settings and administration */
  | 'settings.view' | 'settings.organization.manage' | 'settings.users.manage' | 'settings.roles.manage'
  | 'settings.categories.manage' | 'settings.statuses.manage' | 'settings.backup.manage'
  | 'backup.create' | 'backup.restore' | 'audit.view' | 'settings.audit.view'
  | 'settings.map.manage' | 'settings.sync.manage' | 'settings.appearance.manage'

export type PermissionDomain =
  | 'Companies' | 'Forms and fields' | 'Maps' | 'Data exchange' | 'Synchronization' | 'Settings'

export interface PermissionDef {
  code: PermissionCode
  label: string
  domain: PermissionDomain
  /** Where in the product the code is enforced — shown in the role editor. */
  enforcedAt: string
}

export const PERMISSIONS: PermissionDef[] = [
  { code: 'companies.view', label: 'View companies', domain: 'Companies', enforcedAt: 'Registry, map, detail, archive' },
  { code: 'companies.create', label: 'Create companies', domain: 'Companies', enforcedAt: 'Add company buttons and the create form' },
  { code: 'companies.edit', label: 'Edit companies', domain: 'Companies', enforcedAt: 'Edit actions, inline fields, photo upload' },
  { code: 'companies.archive', label: 'Archive companies', domain: 'Companies', enforcedAt: 'Archive/restore actions' },
  { code: 'companies.delete', label: 'Delete companies permanently', domain: 'Companies', enforcedAt: 'Delete in archive screen' },

  { code: 'forms.view', label: 'View forms', domain: 'Forms and fields', enforcedAt: 'Forms list, builder read mode' },
  { code: 'forms.create', label: 'Create forms', domain: 'Forms and fields', enforcedAt: 'New form action' },
  { code: 'forms.edit', label: 'Edit form drafts', domain: 'Forms and fields', enforcedAt: 'Builder canvas edits' },
  { code: 'forms.publish', label: 'Publish form versions', domain: 'Forms and fields', enforcedAt: 'Publish action, version menu' },
  { code: 'forms.delete', label: 'Delete forms', domain: 'Forms and fields', enforcedAt: 'Form row menu' },
  { code: 'fields.create', label: 'Add fields', domain: 'Forms and fields', enforcedAt: 'Builder field palette' },
  { code: 'fields.edit', label: 'Edit field definitions', domain: 'Forms and fields', enforcedAt: 'Builder inspector' },
  { code: 'fields.archive', label: 'Archive fields', domain: 'Forms and fields', enforcedAt: 'Field remove → archive' },
  { code: 'fields.remove', label: 'Remove fields permanently', domain: 'Forms and fields', enforcedAt: 'Permanent delete in field menu' },

  { code: 'maps.manage', label: 'Manage map datasets', domain: 'Maps', enforcedAt: 'Offline maps upload and layer toggles' },
  { code: 'maps.import', label: 'Import map layers', domain: 'Maps', enforcedAt: 'Upload MBTiles/GeoJSON' },
  { code: 'maps.download', label: 'Download offline packages', domain: 'Maps', enforcedAt: 'Install/download package action' },
  { code: 'maps.delete', label: 'Delete offline packages', domain: 'Maps', enforcedAt: 'Remove installed package' },

  { code: 'data.import', label: 'Import data', domain: 'Data exchange', enforcedAt: 'Import / export importer' },
  { code: 'data.export', label: 'Export data', domain: 'Data exchange', enforcedAt: 'Export actions, map image export' },

  { code: 'sync.manage', label: 'Run and resolve sync', domain: 'Synchronization', enforcedAt: 'Sync now, retry, conflict resolution' },

  { code: 'settings.view', label: 'View settings', domain: 'Settings', enforcedAt: 'Settings screen' },
  { code: 'settings.organization.manage', label: 'Manage organization', domain: 'Settings', enforcedAt: 'Organization tab' },
  { code: 'settings.users.manage', label: 'Manage users', domain: 'Settings', enforcedAt: 'Users & roles screen' },
  { code: 'settings.roles.manage', label: 'Manage roles', domain: 'Settings', enforcedAt: 'Role editor' },
  { code: 'settings.categories.manage', label: 'Manage categories', domain: 'Settings', enforcedAt: 'Categories screen' },
  { code: 'settings.statuses.manage', label: 'Manage statuses', domain: 'Settings', enforcedAt: 'Categories → statuses' },
  { code: 'settings.backup.manage', label: 'Manage backups', domain: 'Settings', enforcedAt: 'Backup screen' },
  { code: 'backup.create', label: 'Create backups', domain: 'Settings', enforcedAt: 'Create backup action' },
  { code: 'backup.restore', label: 'Restore backups', domain: 'Settings', enforcedAt: 'Restore action' },
  { code: 'audit.view', label: 'View audit trail', domain: 'Settings', enforcedAt: 'Audit history screen' },
  { code: 'settings.audit.view', label: 'View settings audit', domain: 'Settings', enforcedAt: 'Audit trail filtered to settings events' },
  { code: 'settings.map.manage', label: 'Manage map settings', domain: 'Settings', enforcedAt: 'Map defaults in Settings' },
  { code: 'settings.sync.manage', label: 'Manage sync settings', domain: 'Settings', enforcedAt: 'Sync schedule in Settings' },
  { code: 'settings.appearance.manage', label: 'Customize interface, navigation and layout', domain: 'Settings', enforcedAt: 'Appearance overrides, Navigation and Interface tabs, in-app inspector' },
]

export const PERMISSION_CODES = PERMISSIONS.map((p) => p.code)
export const PERMISSION_DOMAINS: PermissionDomain[] = [
  'Companies', 'Forms and fields', 'Maps', 'Data exchange', 'Synchronization', 'Settings',
]
export const permissionsByDomain = (domain: PermissionDomain) => PERMISSIONS.filter((p) => p.domain === domain)

/* ------------------------------- Roles ----------------------------------- */
export interface RoleDef {
  id: string
  name: string
  /** Seeded roles come from G-2.3; templates are offered but not assigned. */
  kind: 'seeded' | 'template' | 'custom'
  description: string
  permissions: PermissionCode[]
  /** Members currently assigned (seeded demo data). */
  members: number
}

export const SEEDED_ROLES: RoleDef[] = [
  {
    id: 'admin',
    name: 'Organization Administrator',
    kind: 'seeded',
    description: 'Unrestricted access to every domain, including destructive actions.',
    permissions: [...PERMISSION_CODES],
    members: 1,
  },
  {
    id: 'form-manager',
    name: 'Form Manager',
    kind: 'seeded',
    description: 'Owns the form definition; can publish versions but not touch company data beyond reading it.',
    permissions: [
      'forms.view', 'forms.create', 'forms.edit', 'forms.publish',
      'fields.create', 'fields.edit', 'fields.archive',
      'companies.view', 'audit.view',
    ],
    members: 1,
  },
  {
    id: 'company-editor',
    name: 'Company Editor',
    kind: 'seeded',
    description: 'Day-to-day data entry: create and edit records, import and export lists.',
    permissions: [
      'forms.view', 'companies.view', 'companies.create', 'companies.edit', 'companies.archive',
      'data.import', 'data.export',
    ],
    members: 2,
  },
  {
    id: 'viewer',
    name: 'Viewer',
    kind: 'seeded',
    description: 'Read-only access to the registry, map and form previews.',
    permissions: ['forms.view', 'companies.view'],
    members: 1,
  },
  {
    id: 'data-exchange',
    name: 'Data Import/Export Manager',
    kind: 'template',
    description: 'Bulk data exchange without record-level authority.',
    permissions: ['companies.view', 'data.import', 'data.export', 'forms.view'],
    members: 0,
  },
  {
    id: 'map-manager',
    name: 'Map/Data Manager',
    kind: 'template',
    description: 'Owns offline map packages and map defaults.',
    permissions: ['companies.view', 'maps.manage', 'maps.import', 'maps.download', 'maps.delete', 'settings.map.manage'],
    members: 0,
  },
  {
    id: 'auditor',
    name: 'Auditor',
    kind: 'template',
    description: 'Read-only audit and compliance access.',
    permissions: ['audit.view', 'settings.audit.view', 'companies.view', 'forms.view'],
    members: 0,
  },
]

/* --------------------------- Route / nav guards --------------------------- */
/** A route is reachable when the member holds *any* of the listed codes. */
export const ROUTE_PERMISSIONS: Record<string, PermissionCode[]> = {
  '/companies': ['companies.view'],
  '/map': ['companies.view'],
  '/categories': ['companies.view'],
  '/forms': ['forms.view'],
  '/form-builder': ['forms.view'],
  '/map-data': ['maps.manage', 'maps.download', 'settings.map.manage'],
  '/import-export': ['data.import', 'data.export'],
  '/sync': ['sync.manage'],
  '/users': ['settings.users.manage'],
  '/backup': ['settings.backup.manage', 'backup.create', 'backup.restore'],
  '/audit': ['audit.view', 'settings.audit.view'],
  '/reports': ['audit.view', 'settings.audit.view'],
  '/archive': ['companies.view'],
  '/settings': ['settings.view', 'settings.organization.manage', 'settings.map.manage', 'settings.sync.manage'],
}

/* ------------------------------ Evaluation ------------------------------- */
export interface Actor {
  /** Stable account id — the identity every account-level action is scoped to. */
  id: string
  name: string
  email: string
  roleId: string
  /** Per-user overrides win over the role (documented precedence, G-2.3). */
  allow?: PermissionCode[]
  deny?: PermissionCode[]
}

/** Placeholder identity before anyone signs in (the app shows the sign-in page). */
export const DEFAULT_ACTOR: Actor = {
  id: 'guest',
  name: 'Guest',
  email: '',
  roleId: 'viewer',
}

export function roleById(id: string): RoleDef {
  return SEEDED_ROLES.find((r) => r.id === id) ?? SEEDED_ROLES[0]
}

export function permissionsFor(actor: Actor, roles: RoleDef[] = SEEDED_ROLES): Set<PermissionCode> {
  const role = roles.find((r) => r.id === actor.roleId) ?? roleById(actor.roleId)
  const set = new Set<PermissionCode>(role.permissions)
  actor.allow?.forEach((c) => set.add(c))
  actor.deny?.forEach((c) => set.delete(c))
  return set
}

export function can(actor: Actor, code: PermissionCode, roles?: RoleDef[]): boolean {
  return permissionsFor(actor, roles).has(code)
}

export function canAny(actor: Actor, codes: PermissionCode[], roles?: RoleDef[]): boolean {
  if (codes.length === 0) return true
  const held = permissionsFor(actor, roles)
  return codes.some((c) => held.has(c))
}

/** Human-readable reason for the permission-denied screen. */
/** Permission name in the interface language (falls back to the English label). */
export function permissionLabel(t: (key: string, fallback?: string) => string, code: string): string {
  return t(`perm.${code}`, PERMISSIONS.find((p) => p.code === code)?.label ?? code)
}

export function describeRequirement(codes: PermissionCode[], t?: (key: string, fallback?: string) => string): string {
  if (codes.length === 0) return t ? t('gate.thisScreen', 'this screen') : 'this screen'
  const labels = codes.map((c) => (t ? permissionLabel(t, c) : PERMISSIONS.find((p) => p.code === c)?.label ?? c))
  const lower = (v: string) => (t ? v : v.toLowerCase())
  const or = t ? ` ${t('common.or', 'or')} ` : ' or '
  return labels.length === 1 ? lower(labels[0]) : `${labels.slice(0, -1).map(lower).join(t ? t('common.listSep', ', ') : ', ')}${or}${lower(labels.at(-1)!)}`
}
