import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Sidebar, MobileDrawer } from './Sidebar'
import { UiInspector } from '../inspector/UiInspector'
import { Header } from './Header'
import { SyncBanner } from './SyncBanner'
import { DeviceWatchers } from './DeviceWatchers'
import { useStore } from '../../lib/store'
import { ErrorBoundary } from '../ui/ErrorBoundary'
import { useT } from '../../lib/i18n'

export function AppShell() {
  const { sidebarCollapsed, density } = useStore()
  const t = useT()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const { pathname } = useLocation()

  /* Every route change closes the mobile drawer and returns to the top */
  useEffect(() => {
    setDrawerOpen(false)
    window.scrollTo({ top: 0 })
  }, [pathname])

  return (
    <div className="app-shell" data-collapsed={sidebarCollapsed} data-density={density}>
      <a className="skip-link" href="#main-content">{t('a11y.skipToContent', 'Skip to main content')}</a>
      <Sidebar />
      <div className="main-col">
        <Header onOpenDrawer={() => setDrawerOpen(true)} />
        <SyncBanner />
        {/* Route content is contained: a screen that throws still leaves the
            navigation, header and account controls usable. The boundary resets
            when the route changes so one broken screen cannot poison the next. */}
        <ErrorBoundary key={pathname} scope="This screen">
          <div id="main-content" tabIndex={-1} style={{ outline: 'none' }}>
            <Outlet />
          </div>
        </ErrorBoundary>
      </div>
      <MobileDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
      <UiInspector />
      <DeviceWatchers />
    </div>
  )
}
