import { lazy, Suspense, useEffect, useState } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell'
import { Button, EmptyState, Skeleton } from './components/ui/primitives'
import { PermissionGate } from './components/ui/PermissionGate'

/* Route-level code splitting: only the dashboard and the shell are eagerly
   bundled; every other screen loads on first visit and is cached afterwards. */
/* Dashboard, Login and Setup are split too: a signed-in device never downloads
   the sign-in screens, and the sign-in screen never waits for the dashboard's
   map code. */
const Dashboard = lazy(() => import('./pages/Dashboard').then((m) => ({ default: m.Dashboard })))
const Login = lazy(() => import('./pages/Login').then((m) => ({ default: m.Login })))
const Setup = lazy(() => import('./pages/Setup').then((m) => ({ default: m.Setup })))
const MapView = lazy(() => import('./pages/MapView').then((m) => ({ default: m.MapView })))
const Companies = lazy(() => import('./pages/Companies').then((m) => ({ default: m.Companies })))
const CompanyDetail = lazy(() => import('./pages/CompanyDetail').then((m) => ({ default: m.CompanyDetail })))
const Categories = lazy(() => import('./pages/Categories').then((m) => ({ default: m.Categories })))
const Forms = lazy(() => import('./pages/Forms').then((m) => ({ default: m.Forms })))
const FormBuilder = lazy(() => import('./pages/FormBuilder').then((m) => ({ default: m.FormBuilder })))
const ImportExport = lazy(() => import('./pages/ImportExport').then((m) => ({ default: m.ImportExport })))
const Sync = lazy(() => import('./pages/Sync').then((m) => ({ default: m.Sync })))
const Reports = lazy(() => import('./pages/Reports').then((m) => ({ default: m.Reports })))
const Users = lazy(() => import('./pages/Users').then((m) => ({ default: m.Users })))
const AuditHistory = lazy(() => import('./pages/Users').then((m) => ({ default: m.AuditHistory })))
const Archive = lazy(() => import('./pages/Users').then((m) => ({ default: m.Archive })))
const Settings = lazy(() => import('./pages/Settings').then((m) => ({ default: m.Settings })))
const Profile = lazy(() => import('./pages/Profile').then((m) => ({ default: m.Profile })))
const OfflineMaps = lazy(() => import('./pages/Misc').then((m) => ({ default: m.OfflineMaps })))
const Backup = lazy(() => import('./pages/Misc').then((m) => ({ default: m.Backup })))
const Notifications = lazy(() => import('./pages/Misc').then((m) => ({ default: m.Notifications })))
const Help = lazy(() => import('./pages/Misc').then((m) => ({ default: m.Help })))
import { getSession, setupRequired } from './lib/auth'
import { ROUTE_PERMISSIONS, type PermissionCode } from './lib/permissions'
import { useT, translate, currentLang } from './lib/i18n'

const ROUTE_NAV_KEY: Record<string, string> = {
  '/map': 'nav.map', '/companies': 'nav.companies', '/categories': 'nav.categories',
  '/forms': 'nav.forms', '/form-builder': 'nav.builder', '/map-data': 'nav.offlineMaps',
  '/import-export': 'nav.importExport', '/sync': 'nav.sync', '/users': 'nav.users', '/reports': 'nav.reports',
  '/backup': 'nav.backup', '/audit': 'nav.audit', '/archive': 'nav.archive',
  '/settings': 'nav.settings',
}

/** Wraps a route in its G-2 permission check. */
function guard(path: string, node: React.ReactNode) {
  const codes = (ROUTE_PERMISSIONS[path] ?? []) as PermissionCode[]
  return (
    <PermissionGate codes={codes} title={translate(currentLang(), 'gate.noAccessTo', { screen: translate(currentLang(), ROUTE_NAV_KEY[path] ?? 'nav.settings') })}>
      {node}
    </PermissionGate>
  )
}

/** Global "g then d"-style navigation shortcuts. */
function useShortcuts() {
  const navigate = useNavigate()
  useEffect(() => {
    let armed = false
    let timer: number | undefined
    const onKey = (e: KeyboardEvent) => {
      const el = document.activeElement as HTMLElement | null
      const typing = el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return
      if (armed) {
        const map: Record<string, string> = { d: '/', m: '/map', c: '/companies', b: '/form-builder', s: '/settings', y: '/sync' }
        const target = map[e.key.toLowerCase()]
        if (target) {
          e.preventDefault()
          navigate(target)
        }
        armed = false
        return
      }
      if (e.key.toLowerCase() === 'g') {
        armed = true
        window.clearTimeout(timer)
        timer = window.setTimeout(() => { armed = false }, 1200)
      }
      if (e.key === 'n') {
        e.preventDefault()
        navigate('/companies?new=1')
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      window.clearTimeout(timer)
    }
  }, [navigate])
}

function NotFound() {
  const navigate = useNavigate()
  const t = useT()
  return (
    <main className="page">
      <div style={{ paddingBlock: 'var(--sp-12)' }}>
        <EmptyState
          icon="compass"
          title={t('nf.title')}
          text={t('nf.text')}
          action={<Button variant="primary" onClick={() => navigate('/')}>{t('nf.back')}</Button>}
        />
      </div>
    </main>
  )
}

export function App() {
  useShortcuts()
  const { pathname } = useLocation()
  const session = getSession()
  const [needsSetup, setNeedsSetup] = useState(() => !session && setupRequired())
  /* Re-evaluated on every navigation: signing in/out flips the gate at once. */
  void pathname
  return (
    <Suspense
      fallback={
        <main className="page" aria-busy="true" aria-live="polite">
          <div className="page-fallback">
            <Skeleton w="34%" h={30} />
            <Skeleton w="100%" h={210} />
            <Skeleton w="82%" h={120} />
          </div>
        </main>
      }
    >
    <Routes>
      <Route
        path="login"
        element={session ? <Navigate to="/" replace /> : needsSetup ? <Setup onDone={() => setNeedsSetup(false)} /> : <Login />}
      />
      <Route element={session ? <AppShell /> : <Navigate to="/login" replace />}>
        <Route index element={<Dashboard />} />
        <Route path="map" element={guard('/map', <MapView />)} />
        <Route path="companies" element={guard('/companies', <Companies />)} />
        <Route path="companies/:id" element={guard('/companies', <CompanyDetail />)} />
        <Route path="categories" element={guard('/categories', <Categories />)} />
        <Route path="forms" element={guard('/forms', <Forms />)} />
        <Route path="form-builder" element={guard('/form-builder', <FormBuilder />)} />
        <Route path="map-data" element={guard('/map-data', <OfflineMaps />)} />
        <Route path="import-export" element={guard('/import-export', <ImportExport />)} />
        <Route path="sync" element={guard('/sync', <Sync />)} />
        <Route path="users" element={guard('/users', <Users />)} />
        <Route path="backup" element={guard('/backup', <Backup />)} />
        <Route path="audit" element={guard('/audit', <AuditHistory />)} />
        <Route path="reports" element={guard('/reports', <Reports />)} />
        <Route path="archive" element={guard('/archive', <Archive />)} />
        <Route path="notifications" element={<Notifications />} />
        <Route path="profile" element={<Profile />} />
        <Route path="settings" element={guard('/settings', <Settings />)} />
        <Route path="help" element={<Help />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
    </Suspense>
  )
}
