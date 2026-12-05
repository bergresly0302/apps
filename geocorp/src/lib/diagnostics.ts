/**
 * Settings → About → Diagnostics: a real connection test and a support file.
 * The file holds versions, sync state, storage figures and recent errors —
 * never passwords, session tokens or record contents.
 */
import { getSession, serverKnown, sessionHeaders } from './auth'
import { deviceId, getConflicts, getHistory, getSyncStatus, pendingCount } from './recordSync'
import { readDevicePrefs } from './devicePrefs'
import { sizeLabel } from './recordActions'

export interface ConnectionReport {
  ok: boolean
  ms: number
  live: boolean | null
  liveMs: number | null
  session: boolean | null
  diskFree: string | null
  server?: Record<string, unknown>
}

const timed = async <T,>(fn: () => Promise<T>): Promise<[T | null, number]> => {
  const t0 = performance.now()
  try { const v = await fn(); return [v, Math.round(performance.now() - t0)] } catch { return [null, Math.round(performance.now() - t0)] }
}

/** Live-updates channel: connects and waits for the server's first message. */
function testLive(timeoutMs = 5000): Promise<[boolean, number]> {
  return new Promise((resolve) => {
    if (typeof EventSource === 'undefined') { resolve([false, 0]); return }
    const t0 = performance.now()
    let done = false
    let es: EventSource | null = null
    const finish = (ok: boolean) => { if (done) return; done = true; es?.close(); resolve([ok, Math.round(performance.now() - t0)]) }
    try { es = new EventSource('/api/events') } catch { finish(false); return }
    es.onmessage = () => finish(true)
    es.onopen = () => window.setTimeout(() => finish(true), 300)
    es.onerror = () => finish(false)
    window.setTimeout(() => finish(false), timeoutMs)
  })
}

export async function testConnection(): Promise<ConnectionReport> {
  const [health, ms] = await timed(async () => {
    const r = await fetch(`/api/health?ts=${Date.now()}`, { cache: 'no-store' })
    if (!(r.headers.get('content-type') ?? '').includes('json')) throw new Error('no server')
    return (await r.json()) as Record<string, unknown>
  })
  if (!health || health.ok !== true) return { ok: false, ms, live: null, liveMs: null, session: null, diskFree: null }
  const [[live, liveMs], session] = await Promise.all([
    testLive(),
    getSession()?.token
      ? fetch('/api/sessions/ping', { method: 'POST', headers: { ...sessionHeaders(), 'content-type': 'application/json' }, body: '{}' })
        .then(async (r) => Boolean(((await r.json()) as { valid?: boolean }).valid))
        .catch(() => null)
      : Promise.resolve(null),
  ])
  const disk = health.disk as { free?: number } | null
  return { ok: true, ms, live, liveMs, session, diskFree: disk && typeof disk.free === 'number' ? sizeLabel(disk.free) : null, server: health }
}

export async function buildDiagnostics(): Promise<Record<string, unknown>> {
  const conn = await testConnection().catch(() => null)
  let storage: Record<string, unknown> | null = null
  try {
    const est = await navigator.storage?.estimate?.()
    const persisted = await navigator.storage?.persisted?.()
    storage = est ? { usage: est.usage ?? null, quota: est.quota ?? null, persisted: persisted ?? null } : null
  } catch { /* not supported */ }
  const session = getSession()
  const server = conn?.server
  return {
    format: 'geocorp-diagnostics',
    createdAt: new Date().toISOString(),
    app: {
      version: typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'dev',
      build: typeof __BUILD_ID__ === 'string' ? __BUILD_ID__ : 'dev',
      url: `${location.origin}${location.pathname}`,
      language: document.documentElement.lang || null,
    },
    device: {
      id: deviceId(),
      userAgent: navigator.userAgent,
      online: navigator.onLine,
      screen: `${screen.width}x${screen.height}@${window.devicePixelRatio}`,
      serviceWorker: Boolean(navigator.serviceWorker?.controller),
      storage,
      settings: readDevicePrefs(),
    },
    signedIn: session ? { role: session.roleId ?? null, hasServerSession: Boolean(session.token) } : null,
    sync: {
      serverKnown: serverKnown(),
      status: (() => { const st = getSyncStatus(); return { state: st.state, pending: st.pending, error: st.error ?? null, nextRetryAt: st.nextRetryAt ?? null } })(),
      queued: pendingCount(),
      openConflicts: getConflicts().filter((c) => !c.resolved).length,
      recent: getHistory().slice(0, 30),
    },
    server: conn
      ? {
        reachable: conn.ok, responseMs: conn.ms, liveUpdates: conn.live, liveMs: conn.liveMs, sessionValid: conn.session,
        ...(server ? { version: server.version, node: server.node, uptimeSeconds: server.uptimeSeconds, rev: server.rev, records: server.records, accounts: server.accounts, liveDevices: server.liveDevices, openConflicts: server.openConflicts, disk: server.disk, usage: server.usage, backups: server.backups } : {}),
      }
      : null,
  }
}
