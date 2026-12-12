import type { IncomingMessage, ServerResponse } from 'node:http'
import { sessionAccount } from './account-store'
import { sendJson } from './profile-store'
import { sessionPermissions } from './server-permissions'
import type { PermissionCode } from '../src/lib/permissions'
import { API_ACTOR_CONTEXT, API_PERMISSION_CONTEXT, type ApiPermissionRequest } from './api-context'

const PUBLIC_API = [/^\/api\/accounts(?:\/|$)/, /^\/api\/auth(?:\/|$)/, /^\/api\/events(?:\/|$)/]
const MUTATING = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

/** Endpoint-level permissions are repeated at the server boundary; UI guards are only UX. */
const policyFor = (path: string, method: string): PermissionCode[] => {
  const read = method === 'GET' || method === 'HEAD'
  if (path === '/api/profile' || path === '/api/sync') return read ? ['companies.view'] : ['companies.create', 'companies.edit', 'companies.archive', 'companies.delete', 'forms.edit', 'fields.edit', 'settings.categories.manage', 'settings.roles.manage', 'settings.organization.manage', 'settings.appearance.manage', 'settings.map.manage']
  if (/^\/api\/conflicts\//.test(path)) return [read ? 'companies.view' : 'companies.edit']
  if (path === '/api/device-state') return ['companies.view']
  if (path === '/api/instance') return ['companies.view']
  if (path === '/api/health' || path === '/api/verify') return ['settings.backup.manage']
  if (path === '/api/backups/settings') return ['settings.backup.manage']
  if (path === '/api/backups' || path.startsWith('/api/backups/')) {
    if (/\/restore$/.test(path) && method === 'POST') return ['backup.restore']
    if (method === 'DELETE') return ['settings.backup.manage']
    if (read) return ['backup.create', 'backup.restore', 'settings.backup.manage']
    return ['backup.create']
  }
  if (path === '/api/maps' || path === '/api/storage' || /^\/api\/maps\/[^/]+\/file$/.test(path)) {
    if (read) return ['companies.view']
    if (method === 'DELETE') return ['maps.delete']
    if (/\/file$/.test(path)) return ['maps.import', 'maps.manage']
    return ['maps.manage']
  }
  if (/^\/api\/maps\//.test(path)) {
    if (read) return ['companies.view']
    if (method === 'DELETE') return ['maps.delete']
    return ['maps.manage', 'maps.import']
  }
  if (/^\/api\/shared\//.test(path)) {
    if (read) return ['companies.view']
    if (/\/data$/.test(path)) return ['maps.import', 'maps.manage']
    if (method === 'DELETE') return ['maps.delete', 'maps.manage']
    return ['maps.manage', 'maps.import']
  }
  if (path === '/api/files' || /^\/api\/files\//.test(path)) return [read ? 'companies.view' : 'companies.edit']
  return []
}

/**
 * Authentication and permission boundary for shared APIs. Account/auth routes
 * enforce their own rules; event messages contain invalidation hints only.
 * SameSite cookies plus strict Origin checks protect cookie-authenticated writes.
 */
export function apiSecurityMiddleware(root: string) {
  return (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const path = (req.url ?? '').split('?')[0]
    if (!path.startsWith('/api/')) return next()
    res.setHeader('x-content-type-options', 'nosniff')
    res.setHeader('referrer-policy', 'strict-origin-when-cross-origin')
    res.setHeader('x-frame-options', 'DENY')
    if (PUBLIC_API.some((pattern) => pattern.test(path))) return next()
    const method = (req.method ?? 'GET').toUpperCase()
    if (MUTATING.has(method)) {
      const origin = req.headers.origin
      if (origin) {
        let originHost = ''
        try { originHost = new URL(origin).host.toLowerCase() } catch { sendJson(res, 403, { ok: false, error: 'origin' }); req.resume(); return }
        const requestHost = String(req.headers.host ?? '').split(',')[0].trim().toLowerCase()
        if (!requestHost || originHost !== requestHost) { sendJson(res, 403, { ok: false, error: 'origin' }); req.resume(); return }
      }
    }
    const account = sessionAccount(root, req)
    if (!account) {
      sendJson(res, 401, { ok: false, error: 'authentication required' })
      req.resume()
      return
    }
    const permissions = sessionPermissions(root, req)
    const authorizedRequest = req as IncomingMessage & ApiPermissionRequest
    authorizedRequest[API_PERMISSION_CONTEXT] = permissions
    authorizedRequest[API_ACTOR_CONTEXT] = { id: account.id, name: account.name, email: account.email, roleId: account.roleId }
    const required = policyFor(path, method)
    if (required.length && !required.some((code) => permissions.has(code))) {
      sendJson(res, 403, { ok: false, error: 'permission denied' })
      req.resume()
      return
    }
    next()
  }
}
