import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../../lib/store'
import { useToast } from '../ui/primitives'
import { useT } from '../../lib/i18n'
import { useDevicePrefs } from '../../lib/devicePrefs'

const ACTIVITY_KEY = 'geocorp.lastActivity.v1'

/**
 * Applies the per-device settings that act in the background:
 *  - a pop-up when a new conflicting edit needs a decision (Settings → Notifications);
 *  - a warning when browser storage passes 80 % of its quota;
 *  - sign-out after the chosen idle time (Settings → Security).
 */
export function DeviceWatchers() {
  const t = useT()
  const toast = useToast()
  const navigate = useNavigate()
  const prefs = useDevicePrefs()
  const { conflicts, signOut, actor } = useStore()

  /* New conflicts → one pop-up with a shortcut to the Sync screen. */
  const seen = useRef<Set<string> | null>(null)
  useEffect(() => {
    const open = conflicts.filter((c) => !c.resolved)
    if (seen.current === null) { seen.current = new Set(open.map((c) => c.id)); return }
    const fresh = open.filter((c) => !seen.current!.has(c.id))
    open.forEach((c) => seen.current!.add(c.id))
    if (fresh.length && prefs.conflictNotify) {
      toast(t('notif.conflictNew', '{n} conflicting edit(s) need your decision').replace('{n}', String(fresh.length)), 'warning', {
        action: { label: t('notif.conflictOpen', 'Review'), onClick: () => navigate('/sync') },
      })
    }
  }, [conflicts, prefs.conflictNotify, toast, t, navigate])

  /* Storage above 80 % of the quota → warn once per session. */
  const warned = useRef(false)
  useEffect(() => {
    if (!prefs.storageWarn || warned.current) return
    const id = window.setTimeout(async () => {
      try {
        /* Loaded on demand — the map storage code is not part of the first screen. */
        const info = await (await import('../../lib/rasterLayers')).storageInfo()
        if (info.usage && info.quota && info.usage / info.quota >= 0.8) {
          warned.current = true
          toast(t('notif.storageHigh', 'This browser’s storage is {pct}% full — free space or move maps to the device disk').replace('{pct}', String(Math.round((info.usage / info.quota) * 100))), 'warning', {
            action: { label: t('notif.storageOpen', 'Open storage'), onClick: () => navigate('/settings?section=offline') },
            duration: 12_000,
          })
        }
      } catch { /* estimate unavailable */ }
    }, 4000)
    return () => window.clearTimeout(id)
  }, [prefs.storageWarn, toast, t, navigate])

  /* Idle sign-out (activity is shared between tabs of this browser). */
  useEffect(() => {
    if (prefs.idleSignOut === 'never' || !actor.id) return
    const limit = Number(prefs.idleSignOut) * 60_000
    let last = Date.now()
    const mark = () => {
      const now = Date.now()
      if (now - last < 5000) return
      last = now
      try { localStorage.setItem(ACTIVITY_KEY, String(now)) } catch { /* private mode */ }
    }
    mark()
    const events = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const
    events.forEach((e) => window.addEventListener(e, mark, { passive: true }))
    const id = window.setInterval(() => {
      let latest = last
      try { latest = Math.max(latest, Number(localStorage.getItem(ACTIVITY_KEY)) || 0) } catch { /* ignore */ }
      if (Date.now() - latest >= limit) {
        signOut()
        navigate('/login')
        toast(t('notif.idleSignedOut', 'Signed out after {n} minutes without activity').replace('{n}', prefs.idleSignOut), 'info')
      }
    }, 20_000)
    return () => {
      events.forEach((e) => window.removeEventListener(e, mark))
      window.clearInterval(id)
    }
  }, [prefs.idleSignOut, actor.id, signOut, navigate, toast, t])

  return null
}
