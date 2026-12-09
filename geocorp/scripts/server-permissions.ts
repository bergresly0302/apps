import type { IncomingMessage } from 'node:http'
import type { PermissionCode } from '../src/lib/permissions'
import { PERMISSION_CODES, SEEDED_ROLES } from '../src/lib/permissions'
import { sessionAccount } from './account-store'
import { openDb } from './profile-store'

/** Resolve role rights from the shared server role table, with seeded defaults. */
export function sessionPermissions(root: string, req: IncomingMessage): Set<string> {
  const account = sessionAccount(root, req)
  if (!account) return new Set()
  if (account.roleId === 'admin') return new Set(PERMISSION_CODES)
  let roles: { id: string; permissions?: string[] }[] = []
  try {
    const row = openDb(root).prepare('SELECT value FROM meta WHERE key = ?').get('geocorp.roles.v1') as { value?: string } | undefined
    const saved = row?.value ? JSON.parse(row.value) as unknown : null
    if (Array.isArray(saved)) roles = saved as typeof roles
  } catch { /* use known seeded role policy below */ }
  const savedRole = roles.find((role) => role.id === account.roleId)
  const seeded = SEEDED_ROLES.find((role) => role.id === account.roleId)
  return new Set(savedRole?.permissions ?? seeded?.permissions ?? [])
}

export function sessionHasPermission(root: string, req: IncomingMessage, code: PermissionCode): boolean {
  return sessionPermissions(root, req).has(code)
}

export const hasAnySessionPermission = (root: string, req: IncomingMessage, codes: PermissionCode[]): boolean =>
  codes.some((code) => sessionHasPermission(root, req, code))
