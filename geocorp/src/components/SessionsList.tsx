import { useCallback, useEffect, useState } from 'react'
import { Badge, Button, useToast } from './ui/primitives'
import { Icon } from './ui/Icon'
import { useT } from '../lib/i18n'
import { relative } from '../lib/format'
import { listSessions, revokeSession, type DeviceSession } from '../lib/auth'

/**
 * Signed-in devices of one account (own sessions without `accountId`).
 * Each row can be signed out; that device returns to the sign-in page within
 * moments (live event + session check).
 */
export function SessionsList({ accountId }: { accountId?: string }) {
  const t = useT()
  const toast = useToast()
  const [sessions, setSessions] = useState<DeviceSession[] | null | undefined>(undefined)
  const [busy, setBusy] = useState<string | null>(null)

  const load = useCallback(async () => {
    setSessions(await listSessions(accountId))
  }, [accountId])
  useEffect(() => { void load() }, [load])

  const signOut = async (s: DeviceSession) => {
    setBusy(s.id)
    const ok = await revokeSession(s.id)
    setBusy(null)
    if (!ok) { toast(t('pwd.offline', 'The GeoCorp server is not reachable. Check the connection and try again.'), 'error'); return }
    toast(t('sessions.signedOut', 'That device was signed out.'), 'success')
    void load()
  }

  if (sessions === undefined) return <p className="t-sm t-muted">{t('common.loading', 'Loading…')}</p>
  if (sessions === null) return <p className="t-sm t-muted"><Icon name="cloudOff" size={13} /> {t('sessions.unavailable', 'The device list needs a connection to the GeoCorp server.')}</p>
  if (!sessions.length) return <p className="t-sm t-muted">{t('sessions.none', 'No device is signed in.')}</p>

  return (
    <div className="stack-2" role="list">
      {sessions.map((s) => (
        <div key={s.id} role="listitem" className="row-between" style={{ gap: 8, padding: '8px 0', borderBottom: '1px solid var(--line-subtle)', flexWrap: 'wrap' }}>
          <span className="row" style={{ gap: 8, minWidth: 0 }}>
            <Icon name="globe" size={15} />
            <span className="stack-1" style={{ minWidth: 0 }}>
              <span className="t-sm fw-550">{s.device || t('sessions.unknownDevice', 'Unknown device')} {s.current && <Badge tone="success">{t('sessions.thisDevice', 'This device')}</Badge>}</span>
              <span className="t-2xs t-subtle">{t('sessions.since', 'Signed in {when}').replace('{when}', relative(s.createdAt))} · {t('sessions.lastSeen', 'last active {when}').replace('{when}', relative(s.lastSeen))}</span>
            </span>
          </span>
          {!s.current && (
            <Button size="sm" variant="ghost" icon="logout" loading={busy === s.id} onClick={() => void signOut(s)}>{t('sessions.signOut', 'Sign out')}</Button>
          )}
        </div>
      ))}
    </div>
  )
}
