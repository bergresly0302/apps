/**
 * The GeoCorp meridian mark — a circle with a meridian ellipse, a horizon
 * line and a fixed centre point. Cartographic rather than cerebral: one
 * symbol for "every place, one registry". Used by the sidebar, the login
 * screen and anywhere the brand appears.
 */
export function BrandMark({ size = 17, title, className }: {
  size?: number
  /** Accessible name; omit for decorative use. */
  title?: string
  className?: string
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      role={title ? 'img' : 'presentation'}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <circle cx="12" cy="12" r="8.4" stroke="currentColor" strokeWidth="1.7" />
      <ellipse cx="12" cy="12" rx="3.5" ry="8.4" stroke="currentColor" strokeWidth="1.7" />
      <path d="M4 12h16" stroke="currentColor" strokeWidth="1.15" opacity=".55" />
      <circle cx="12" cy="12" r="1.55" fill="currentColor" />
    </svg>
  )
}
