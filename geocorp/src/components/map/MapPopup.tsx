import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Icon } from '../ui/Icon'
import { Badge, Button } from '../ui/primitives'
import { PhotoGallery } from './PhotoGallery'
import type { Company, Category, StatusDef } from '../../lib/types'
import { formatCoord } from '../../lib/normalize'
import { ErrorBoundary } from '../ui/ErrorBoundary'
import { currentLang, useT } from '../../lib/i18n'
import { categoryLabel } from '../../lib/categoryLabels'
import { formatFieldValue, hasDisplayValue, readField } from '../../lib/customFields'
import { useStore } from '../../lib/store'

/**
 * Persistent, marker-anchored popup.
 *
 * Matches the map specification's click sequence: it stays open while the mouse
 * moves, closes on the map background, another marker, or Escape, and hosts the
 * photo browser plus the two canonical actions (View Full Details / Edit).
 */
export function MapPopup({
  company,
  category,
  status,
  anchor,
  bounds,
  canEdit,
  onClose,
  onDetails,
  onEdit,
  onCenter,
}: {
  company: Company
  category?: Category
  status?: StatusDef
  /** Marker position in CSS pixels inside the map host. */
  anchor: { x: number; y: number }
  /** Map host size in CSS pixels. */
  bounds: { w: number; h: number }
  canEdit: boolean
  onClose: () => void
  onDetails: () => void
  onEdit: () => void
  onCenter: () => void
}) {
  const t = useT()
  const { fieldDefs } = useStore()
  const ref = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 302, h: 430 })

  /* Measure so the popup can pick a side that actually fits */
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const update = () => setSize({ w: el.offsetWidth, h: el.offsetHeight })
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [company.id])

  const GAP = 22
  const PAD = 10
  /* Cap the height so the popup always has a home inside the map */
  const maxHeight = Math.max(220, Math.min(430, bounds.h - PAD * 2))
  const height = Math.min(size.h, maxHeight)
  const spaceAbove = anchor.y - PAD
  const spaceBelow = bounds.h - anchor.y - PAD
  const placeAbove = spaceAbove >= height + GAP || spaceAbove > spaceBelow

  const preferredTop = placeAbove ? anchor.y - GAP - height : anchor.y + GAP
  const top = Math.min(Math.max(preferredTop, PAD), Math.max(PAD, bounds.h - height - PAD))
  const clamped = Math.abs(top - preferredTop) > 1

  const half = size.w / 2
  const left = Math.min(Math.max(anchor.x, half + PAD), Math.max(half + PAD, bounds.w - half - PAD))

  const style: React.CSSProperties = { left, top, maxHeight }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    ref.current?.focus({ preventScroll: true })
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const summaryDef = fieldDefs.find((def) => def.key === 'summary' && !def.hidden && !def.private)
  const descriptionDef = fieldDefs.find((def) => def.key === 'description' && !def.hidden && !def.private)
  const popupText = summaryDef && hasDisplayValue(company.summary)
    ? company.summary
    : descriptionDef && hasDisplayValue(company.description) ? company.description : ''
  const short = popupText.length > 80
    ? `${popupText.slice(0, 77).trimEnd()}…`
    : popupText
  const facts = fieldDefs
    .filter((def) => !def.hidden && !def.private && ![
      'name', 'description', 'summary', 'photos', 'logo', 'lat', 'lng',
      'categoryId', 'statusId',
    ].includes(def.key))
    .map((def) => ({ def, value: readField(company, def) }))
    .filter(({ def, value }) => def.type !== 'password' && hasDisplayValue(value))
  const coordinatesVisible = ['lat', 'lng'].every((key) => {
    const def = fieldDefs.find((field) => field.key === key && !field.hidden && !field.private)
    return Boolean(def && hasDisplayValue(readField(company, def)))
  })
  const locale = currentLang() === 'ar' ? 'ar-EG' : 'en-GB'

  return (
    <ErrorBoundary scope="This company's summary" compact onReset={onClose}>
    <div
      ref={ref}
      className="map-popup"
      data-place={placeAbove ? 'above' : 'below'}
      data-clamped={clamped || undefined}
      style={style}
      role="dialog"
      aria-label={t('map.summary', { name: company.name })}
      tabIndex={-1}
      onClick={(e) => e.stopPropagation()}
    >
      <button className="map-popup__close" onClick={onClose} aria-label={t('action.close')}>
        <Icon name="x" size={13} />
      </button>

      <header className="map-popup__head">
        <span className="map-popup__mark" style={{ background: category?.color ?? '#475569' }}>
          {company.name.charAt(0).toUpperCase()}
        </span>
        <div style={{ minWidth: 0 }}>
          <div className="map-popup__name">{company.name}</div>
          <div className="row" style={{ gap: 5, marginTop: 4, flexWrap: 'wrap' }}>
            <span className="badge badge--accent" style={{ fontSize: 10 }}>{categoryLabel(t, category)}</span>
            {status && <span className="badge badge--neutral" style={{ fontSize: 10 }}>{status.name}</span>}
          </div>
        </div>
      </header>

      <div className="map-popup__body">
        <PhotoGallery photos={company.photos} name={company.name} />

        {short && <p className="map-popup__desc">{short}</p>}

        {Boolean(facts.length || coordinatesVisible) && (
          <dl className="map-popup__facts">
            {facts.map(({ def, value }) => (
              <div key={def.id}>
                <dt>{t(`field.${def.key}`, def.label)}</dt>
                <dd>{formatFieldValue(def, value as never, (key, fallback) => t(key, fallback), locale)}</dd>
              </div>
            ))}
            {coordinatesVisible && (
              <div>
                <dt><Icon name="compass" size={11} /> WGS84</dt>
                <dd className="t-num">{formatCoord(company.lat, 5)}, {formatCoord(company.lng, 5)}</dd>
              </div>
            )}
          </dl>
        )}
      </div>

      <footer className="map-popup__foot">
        <Button size="sm" variant="primary" icon="expand" onClick={onDetails}>{t('action.viewDetails')}</Button>
        <Button size="sm" variant="secondary" icon="center" onClick={onCenter} aria-label={t('details.center')}>
          {t('details.center')}
        </Button>
        {canEdit && (
          <Button size="sm" variant="ghost" icon="edit" onClick={onEdit}>{t('action.edit')}</Button>
        )}
        <span className="spacer" />
        {company.syncState !== 'synced' && (
          <Badge tone={company.syncState === 'conflict' ? 'danger' : 'warning'} className="hide-sm">
            {company.syncState === 'conflict' ? t('details.conflict') : t('details.pendingSync')}
          </Badge>
        )}
      </footer>
    </div>
    </ErrorBoundary>
  )
}
