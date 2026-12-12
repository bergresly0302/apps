import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import clsx from 'clsx'
import { Icon } from '../ui/Icon'
import type { AttachedFile } from '../../lib/types'
import { placeholderFor } from '../../lib/placeholder'
import { currentLang, useT } from '../../lib/i18n'

/**
 * Photo browser used inside the map popup.
 *
 * - One image at a time with Previous / Next controls, a "3 of 5" counter and
 *   filmstrip dots.
 * - Left / Right arrow keys step through images; Home / End jump to the ends.
 *   The handler is scoped to the gallery while it has focus, so page-level
 *   shortcuts are untouched.
 * - Swipe works on touch devices (horizontal drag past a threshold).
 * - Clicking the image opens the full-size lightbox.
 *
 * Keyboard focus is trapped only inside the lightbox, never the popup, so the
 * map underneath remains usable.
 */

interface Props {
  photos: AttachedFile[]
  /** Company name used for alt text and the lightbox caption. */
  name: string
  /** Optional callback so the popup can show the current index. */
  onIndexChange?: (index: number) => void
  /** Hide the thumbnail strip when there is no room (used in the details panel). */
  compact?: boolean
}

export function PhotoGallery({ photos, name, onIndexChange, compact = false }: Props) {
  const t = useT()
  const [index, setIndex] = useState(0)
  const [lightbox, setLightbox] = useState(false)
  const [broken, setBroken] = useState<Record<string, boolean>>({})
  const rootRef = useRef<HTMLDivElement>(null)
  const touch = useRef<{ x: number; y: number } | null>(null)
  const count = photos.length

  const go = useCallback(
    (next: number) => {
      if (count === 0) return
      const wrapped = ((next % count) + count) % count
      setIndex(wrapped)
      onIndexChange?.(wrapped)
    },
    [count, onIndexChange],
  )

  /* Keep the parent (and the lightbox) in step when the list changes */
  useEffect(() => {
    if (index > count - 1) setIndex(0)
  }, [count, index])

  /* Arrow-key navigation, scoped to keyboard focus inside the gallery */
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (count < 2 && e.key !== 'Escape') return
    switch (e.key) {
      case 'ArrowLeft':
        e.preventDefault()
        e.stopPropagation()
        go(index - 1)
        break
      case 'ArrowRight':
        e.preventDefault()
        e.stopPropagation()
        go(index + 1)
        break
      case 'Home':
        e.preventDefault()
        go(0)
        break
      case 'End':
        e.preventDefault()
        go(count - 1)
        break
      default:
        break
    }
  }

  if (count === 0) {
    return (
      <div className="gallery gallery--empty">
        <Icon name="image" size={16} />
        <span className="t-xs">{t('gallery.empty')}</span>
      </div>
    )
  }

  const current = photos[index]
  const isBroken = broken[current.id]

  return (
    <div
      className={clsx('gallery', compact && 'gallery--compact')}
      ref={rootRef}
      tabIndex={0}
      role="group"
      aria-roledescription={t('photos.roleDescription')}
      aria-label={`${name} — ${t('common.photographs')}`}
      onKeyDown={onKeyDown}
    >
      <div
        className="gallery__stage"
        onTouchStart={(e) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY } }}
        onTouchEnd={(e) => {
          if (!touch.current) return
          const dx = e.changedTouches[0].clientX - touch.current.x
          const dy = e.changedTouches[0].clientY - touch.current.y
          if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy)) go(index + (dx < 0 ? 1 : -1))
          touch.current = null
        }}
      >
        {isBroken ? (
          /* A bundled placeholder keeps the gallery usable even if a file is
             missing from the device; "retry" re-attempts the original source. */
          <button
            className="gallery__image-btn"
            onClick={() => setBroken((b) => ({ ...b, [current.id]: false }))}
            aria-label={`${current.caption ?? current.name} — ${t('gallery.loadError')}`}
            title={t('gallery.loadError')}
          >
            <img
              className="gallery__img"
              src={placeholderFor(current.caption ?? current.name)}
              alt={t('photos.placeholder', { caption: current.caption ?? current.name })}
              draggable={false}
            />
            <span className="gallery__fallback-note">{t('gallery.loadError')}</span>
          </button>
        ) : (
          <button
            className="gallery__image-btn"
            onClick={() => setLightbox(true)}
            aria-label={`${current.caption ?? current.name} — ${t('gallery.fullSize')}`}
            title={t('gallery.fullSize')}
          >
            <img
              key={current.id}
              className="gallery__img"
              src={current.src}
              alt={current.caption ?? name}
              loading="lazy"
              draggable={false}
              onError={() => setBroken((b) => ({ ...b, [current.id]: true }))}
            />
          </button>
        )}

        {count > 1 && (
          <>
            <button
              className="gallery__nav gallery__nav--prev"
              onClick={() => go(index - 1)}
              aria-label={t('action.previous')}
              title={`${t('action.previous')} (←)`}
            >
              <Icon name="chevronLeft" size={15} strokeWidth={2.2} />
            </button>
            <button
              className="gallery__nav gallery__nav--next"
              onClick={() => go(index + 1)}
              aria-label={t('action.next')}
              title={`${t('action.next')} (→)`}
            >
              <Icon name="chevronRight" size={15} strokeWidth={2.2} />
            </button>
            <div className="gallery__counter" aria-live="polite">
              {index + 1} / {count}
            </div>
          </>
        )}
      </div>

      <div className="gallery__meta">
        <span className="t-xs t-truncate" style={{ color: 'var(--fg-muted)' }}>
          {current.caption ?? current.name}
        </span>
        {current.path && <span className="t-2xs t-subtle t-truncate" title={current.path}>{current.path}</span>}
        {current.takenAt && (
          <span className="t-2xs t-subtle nowrap">
            {new Date(current.takenAt).toLocaleDateString(currentLang() === 'ar' ? 'ar-EG' : 'en-GB', { month: 'short', year: 'numeric' })}
          </span>
        )}
      </div>

      {count > 1 && (
        <div className="gallery__dots" role="tablist" aria-label={t('gallery.choose')}>
          {photos.map((p, i) => (
            <button
              key={p.id}
              role="tab"
              aria-selected={i === index}
              aria-label={t('photos.photograph', { n: i + 1, caption: p.caption ?? p.name })}
              className="gallery__dot"
              onClick={() => go(i)}
            />
          ))}
        </div>
      )}

      {lightbox && (
        <Lightbox
          photos={photos}
          index={index}
          name={name}
          onIndex={go}
          onClose={() => {
            setLightbox(false)
            rootRef.current?.focus()
          }}
        />
      )}
    </div>
  )
}

/* --------------------------------- Lightbox -------------------------------- */
function Lightbox({
  photos, index, name, onIndex, onClose,
}: {
  photos: AttachedFile[]
  index: number
  name: string
  onIndex: (i: number) => void
  onClose: () => void
}) {
  const t = useT()
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); onClose() }
      if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); onIndex(index - 1) }
      if (e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); onIndex(index + 1) }
    }
    document.addEventListener('keydown', onKey, true)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey, true)
      document.body.style.overflow = prev
    }
  }, [index, onClose, onIndex])

  const current = photos[index]
  /* Portalled to <body>: the popup lives inside a transformed map surface, which
     would otherwise clip a position:fixed dialog. */
  return createPortal(
    <div
      className="lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={t('map.photoCounter', { n: index + 1, total: photos.length })}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <button ref={closeRef} className="lightbox__close" onClick={onClose} aria-label={t('action.close')}>
        <Icon name="x" size={18} />
      </button>
      {photos.length > 1 && (
        <button className="lightbox__nav lightbox__nav--prev" onClick={() => onIndex(index - 1)} aria-label={t('action.previous')}>
          <Icon name="chevronLeft" size={20} strokeWidth={2.2} />
        </button>
      )}
      <figure className="lightbox__figure">
        <img src={current.src} alt={current.caption ?? name} />
        <figcaption className="lightbox__caption">
          <span>{current.caption ?? current.name}</span>
          <span className="t-num">{index + 1} / {photos.length}</span>
        </figcaption>
      </figure>
      {photos.length > 1 && (
        <button className="lightbox__nav lightbox__nav--next" onClick={() => onIndex(index + 1)} aria-label={t('action.next')}>
          <Icon name="chevronRight" size={20} strokeWidth={2.2} />
        </button>
      )}
    </div>,
    document.body,
  )
}
