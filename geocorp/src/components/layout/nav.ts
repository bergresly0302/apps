import type { IconName } from '../ui/Icon'

export interface NavItem {
  to: string
  label: string
  /** Dictionary key for the label (`nav.*`), so navigation follows the language. */
  i18n: string
  icon: IconName
  badge?: 'pending' | 'conflict' | 'pendingUsers'
  /** Permission codes this destination requires (G-2). */
  permissions: string[]
}

export interface NavGroup {
  id: string
  label: string
  i18n: string
  items: NavItem[]
}

/** Sidebar information architecture — mirrors the specification's grouped navigation. */
/** Groups with every item filtered out are dropped by the sidebar. */
export const navGroups: NavGroup[] = [
  {
    id: 'overview',
    i18n: 'nav.overview',
    label: 'Overview',
    items: [
      { to: '/', label: 'Dashboard', i18n: 'nav.dashboard', icon: 'dashboard', permissions: [] },
      { to: '/map', label: 'Interactive map', i18n: 'nav.map', icon: 'map', permissions: ['companies.view'] },
      { to: '/companies', label: 'Companies', i18n: 'nav.companies', icon: 'building', permissions: ['companies.view'] },
      { to: '/categories', label: 'Categories', i18n: 'nav.categories', icon: 'tags', permissions: ['companies.view'] },
    ],
  },
  {
    id: 'build',
    i18n: 'nav.build',
    label: 'Build & data',
    items: [
      { to: '/forms', label: 'Forms', i18n: 'nav.forms', icon: 'list', permissions: ['forms.view'] },
      { to: '/form-builder', label: 'Form builder', i18n: 'nav.builder', icon: 'split', permissions: ['forms.view'] },
      { to: '/map-data', label: 'Offline maps', i18n: 'nav.offlineMaps', icon: 'layers', permissions: ['maps.manage', 'maps.download', 'settings.map.manage'] },
      { to: '/import-export', label: 'Import / export', i18n: 'nav.importExport', icon: 'upload', permissions: ['data.import', 'data.export'] },
    ],
  },
  {
    id: 'operations',
    i18n: 'nav.operations',
    label: 'Operations',
    items: [
      { to: '/sync', label: 'Sync centre', i18n: 'nav.sync', icon: 'sync', badge: 'pending', permissions: ['sync.manage'] },
      { to: '/users', label: 'Users & roles', i18n: 'nav.users', icon: 'users', badge: 'pendingUsers', permissions: ['settings.users.manage'] },
      { to: '/reports', label: 'Reports', i18n: 'nav.reports', icon: 'trend', permissions: ['audit.view', 'settings.audit.view'] },
      { to: '/backup', label: 'Backup & restore', i18n: 'nav.backup', icon: 'backup', permissions: ['settings.backup.manage', 'backup.create', 'backup.restore'] },
      { to: '/audit', label: 'Audit history', i18n: 'nav.audit', icon: 'history', permissions: ['audit.view', 'settings.audit.view'] },
      { to: '/archive', label: 'Archive', i18n: 'nav.archive', icon: 'archive', permissions: ['companies.view'] },
    ],
  },
  {
    id: 'system',
    i18n: 'nav.system',
    label: 'System',
    items: [
      { to: '/profile', label: 'My account', i18n: 'nav.profile', icon: 'user', permissions: [] },
      { to: '/notifications', label: 'Notifications', i18n: 'nav.notifications', icon: 'bell', badge: 'conflict', permissions: [] },
      { to: '/settings', label: 'Settings', i18n: 'nav.settings', icon: 'settings', permissions: ['settings.view', 'settings.organization.manage', 'settings.map.manage', 'settings.sync.manage'] },
      { to: '/help', label: 'Help', i18n: 'nav.help', icon: 'help', permissions: [] },
    ],
  },
]
