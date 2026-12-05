/**
 * The Add / Edit company panel, loaded on first open. The form brings the
 * coordinate picker (map code, proj4, world outline), so list and detail
 * pages stay light until someone actually adds or edits a record. Once loaded
 * it stays mounted, so closing animations and autosaved drafts behave as before.
 */
import { lazy, Suspense, useEffect, useState, type ComponentProps } from 'react'
import type { CompanyForm as CompanyFormType } from './CompanyForm'

const CompanyForm = lazy(() => import('./CompanyForm').then((m) => ({ default: m.CompanyForm })))

/** Warm the chunk ahead of a likely open (hover / focus on an Add or Edit button). */
export const preloadCompanyForm = () => { void import('./CompanyForm') }

export function LazyCompanyForm(props: ComponentProps<typeof CompanyFormType>) {
  const [wanted, setWanted] = useState(props.open)
  useEffect(() => { if (props.open) setWanted(true) }, [props.open])
  if (!wanted && !props.open) return null
  return (
    <Suspense fallback={null}>
      <CompanyForm {...props} />
    </Suspense>
  )
}
