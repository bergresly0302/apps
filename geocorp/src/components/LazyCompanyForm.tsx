/**
 * The Add / Edit company panel, loaded on first open. The form brings the
 * coordinate picker (map code, proj4, world outline), so list and detail
 * pages stay light until someone actually adds or edits a record. Once loaded
 * it stays mounted, so closing animations and autosaved drafts behave as before.
 */
import { lazy, Suspense, useEffect, useState, type ComponentProps } from 'react'
import type { CompanyForm as CompanyFormType } from './CompanyForm'

const CompanyForm = lazy(() => import('./CompanyForm').then((m) => ({ default: m.CompanyForm })))

/** Warm the chunk ahead of a likely open. */
export const preloadCompanyForm = () => { void import('./CompanyForm') }

export function LazyCompanyForm(props: ComponentProps<typeof CompanyFormType>) {
  const [wanted, setWanted] = useState(props.open)
  useEffect(() => { if (props.open) setWanted(true) }, [props.open])
  /* Pages that can open the form fetch it once the browser is idle after
     first paint — so the first click opens instantly (phones have no hover). */
  useEffect(() => {
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void }
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(preloadCompanyForm, { timeout: 4000 })
      return () => w.cancelIdleCallback?.(id)
    }
    const id = window.setTimeout(preloadCompanyForm, 2000)
    return () => window.clearTimeout(id)
  }, [])
  if (!wanted && !props.open) return null
  return (
    <Suspense fallback={null}>
      <CompanyForm {...props} />
    </Suspense>
  )
}
