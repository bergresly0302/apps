import { useRef, useState } from 'react'
import { Icon } from './ui/Icon'
import { ALL_SAMPLE_PHOTOS, CATEGORY_PHOTOS, SHARED_PHOTOS } from '../lib/samplePhotos'
import { fileToAttachment } from '../lib/photoStore'
import { placeholderFor } from '../lib/placeholder'
import type { AttachedFile } from '../lib/types'
import { useGuardedAction } from './ui/PermissionGate'
import { useT } from '../lib/i18n'

/**
 * Multi-image manager for a company.
 *
 * Two sources, one list:
 *  - **Upload from this device** — reads the file into the local photo store so it
 *    survives a reload and is available offline (the spec's "images must be stored
 *    on this device").
 *  - **Sample library** — bundled photographs, so any record can demonstrate the
 *    gallery without the user having to find files first.
 *
 * The order of the list *is* the gallery order, so reordering here changes what
 * Previous / Next step through on the map.
 */
export function PhotoManager({ photos, onChange, name, onPromote, logoId, primaryId, onSetPrimary }: {
  photos: AttachedFile[]
  onChange: (next: AttachedFile[]) => void
  /** Company name used in the camera-roll alt text. */
  name: string
  /** Promote a photo to the company logo (records only, not the draft form). */
  onPromote?: (photo: AttachedFile) => void
  /** Marks the row that is currently the logo. */
  logoId?: string
  /** The record's one main / primary image — exported into manifests and archives. */
  primaryId?: string | null
  onSetPrimary?: (photoId: string | null) => void
}) {
  const fileRef = useRef<HTMLInputElement>(null)
  /* Images are part of the record, so every mutation is checked against the
     same permission the rest of the record edit uses. */
  const guard = useGuardedAction()
  const t = useT()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [library, setLibrary] = useState(false)
  const replaceRef = useRef<HTMLInputElement>(null)
  const replaceIndex = useRef<number>(-1)
  const [dragging, setDragging] = useState(false)
  const effectivePrimaryId = primaryId && photos.some((p) => p.id === primaryId) ? primaryId : photos[0]?.id ?? null

  /** Replace one image in place — position and caption are kept. */
  const replaceAt = async (file: File | undefined) => {
    const index = replaceIndex.current
    if (!file || index < 0 || index >= photos.length) return
    setBusy(true)
    const result = await fileToAttachment(file, index)
    setBusy(false)
    if ('error' in result) {
      setError(`${file.name} (${result.error})`)
      return
    }
    setError(null)
    onChange(photos.map((p, i) => (i === index ? { ...result.photo, caption: p.caption } : p)))
  }

  const addFiles = async (files: FileList | null) => {
    if (!files?.length) return
    setBusy(true)
    setError(null)
    const next = [...photos]
    const rejected: string[] = []
    for (const file of Array.from(files)) {
      const result = await fileToAttachment(file, next.length)
      if ('error' in result) {
        rejected.push(`${file.name} (${result.error})`)
        continue
      }
      next.push(result.photo)
    }
    onChange(next)
    setBusy(false)
    if (rejected.length) setError(`Not added: ${rejected.join(', ')}`)
  }

  const addSample = (src: string, fileName: string, caption: string, takenAt: string) => {
    onChange([
      ...photos,
      {
        id: `p-${Date.now()}-${photos.length}`,
        name: fileName,
        src,
        kind: 'photo',
        caption,
        takenAt,
        size: 'Bundled',
      },
    ])
    setError(null)
  }

  const move = (index: number, delta: number) => {
    const target = index + delta
    if (target < 0 || target >= photos.length) return
    const next = [...photos]
    const [item] = next.splice(index, 1)
    next.splice(target, 0, item)
    onChange(next)
  }

  const remove = (id: string) => {
    const next = photos.filter((p) => p.id !== id)
    if (primaryId === id) onSetPrimary?.(next[0]?.id ?? null)
    onChange(next)
  }

  const rename = (id: string, caption: string) =>
    onChange(photos.map((p) => (p.id === id ? { ...p, caption } : p)))

  return (
    <div
      className="photo-manager"
      data-dragging={dragging || undefined}
      onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault()
        setDragging(false)
        void addFiles(e.dataTransfer.files)
      }}
    >
      <div className="photo-manager__bar">
        <button type="button" className="btn btn--secondary btn--sm" onClick={() => guard('companies.edit', () => fileRef.current?.click())} disabled={busy}>
          <Icon name="upload" size={14} />
          {busy ? t('photos.reading') : t('photos.upload')}
        </button>
        <button
          type="button"
          className="btn btn--secondary btn--sm"
          onClick={() => setLibrary((v) => !v)}
          aria-expanded={library}
        >
          <Icon name="image" size={14} />
          {library ? t('photos.hideSamples') : t('photos.samples')}
        </button>
        <span className="t-2xs t-subtle" style={{ marginLeft: 'auto' }}>
          {t('photos.count', { n: photos.length })}
        </span>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        aria-label={t('photos.uploadPhotos')}
        onChange={(e) => {
          void addFiles(e.target.files)
          e.target.value = ''
        }}
      />

      <input
        ref={replaceRef}
        type="file"
        accept="image/*"
        hidden
        aria-label={t('photos.replace', 'Replace')}
        onChange={(e) => {
          void replaceAt(e.target.files?.[0])
          e.target.value = ''
        }}
      />

      {error && (
        <p className="photo-manager__error" role="alert">
          <Icon name="info" size={13} /> {error}
        </p>
      )}

      {library && (
        <div className="photo-library">
          <div className="photo-library__group">
            <span className="photo-library__label">{t('photos.libraryShared')}</span>
            <div className="photo-library__grid">
              {SHARED_PHOTOS.map((p) => (
                <button
                  key={p.src}
                  type="button"
                  className="photo-library__item"
                  onClick={() => addSample(p.src, p.name, p.caption, p.takenAt)}
                  title={t('photos.addCaption', { caption: p.caption })}
                >
                  <img src={p.src} alt={p.caption} loading="lazy" />
                  <span>{p.caption}</span>
                </button>
              ))}
            </div>
          </div>
          {Object.entries(CATEGORY_PHOTOS).map(([category, list]) => (
            <div key={category} className="photo-library__group">
              <span className="photo-library__label">{category}</span>
              <div className="photo-library__grid">
                {list.map((p) => (
                  <button
                    key={p.src}
                    type="button"
                    className="photo-library__item"
                    onClick={() => addSample(p.src, `${category}-${p.name}`, p.caption, p.takenAt)}
                    title={t('photos.addCaption', { caption: p.caption })}
                  >
                    <img src={p.src} alt={p.caption} loading="lazy" />
                    <span>{p.caption}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
          <p className="t-2xs t-subtle">
            {t('photos.bundled', { n: ALL_SAMPLE_PHOTOS.length })}
          </p>
        </div>
      )}

      {photos.length === 0 ? (
        <button
          type="button"
          className="photo-manager__empty photo-manager__drop"
          onClick={() => guard('companies.edit', () => fileRef.current?.click())}
        >
          <Icon name="upload" size={20} />
          <span className="t-sm" style={{ fontWeight: 550, color: 'var(--fg)' }}>{t('photos.dropTitle', 'Drop images here or click to upload')}</span>
          <span className="t-xs t-muted">{t('photos.empty')}</span>
        </button>
      ) : (
        <ol className="photo-manager__list">
          {photos.map((p, i) => (
            <li key={p.id} className="photo-manager__row">
              <span className="photo-manager__index t-num">{i + 1}</span>
              <img
                className="photo-manager__thumb"
                src={p.src || placeholderFor(p.caption ?? p.name)}
                alt={p.caption ?? `${name} photograph ${i + 1}`}
                onError={(e) => {
                  const img = e.currentTarget
                  if (img.dataset.fallback) return
                  img.dataset.fallback = '1'
                  img.src = placeholderFor(p.caption ?? p.name, 200, 140)
                }}
              />
              <div className="photo-manager__meta">
                <input
                  className="input input--sm"
                  value={p.caption ?? ''}
                  placeholder={t('photos.caption')}
                  aria-label={t('photos.caption')}
                  onChange={(e) => rename(p.id, e.target.value)}
                />
                <span className="t-2xs t-subtle">
                  {p.name}{p.size ? ` · ${p.size}` : ''}{effectivePrimaryId === p.id ? ` · ${t('photos.primary', 'primary image')}` : ''}{i === 0 ? ` · ${t('photos.cover')}` : ''}{logoId === p.src ? ` · ${t('photos.logo')}` : ''}
                </span>
              </div>
              <div className="photo-manager__actions">
                <button type="button" className="icon-btn" onClick={() => guard('companies.edit', () => move(i, -1))} disabled={i === 0} aria-label={t('photos.moveEarlier', { n: i + 1 })}>
                  <Icon name="chevronUp" size={14} />
                </button>
                <button type="button" className="icon-btn" onClick={() => guard('companies.edit', () => move(i, 1))} disabled={i === photos.length - 1} aria-label={t('photos.moveLater', { n: i + 1 })}>
                  <Icon name="chevronDown" size={14} />
                </button>
                {onSetPrimary && (
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => guard('companies.edit', () => onSetPrimary(effectivePrimaryId === p.id && primaryId ? null : p.id))}
                    aria-pressed={effectivePrimaryId === p.id}
                    aria-label={t('photos.setPrimary', 'Set as primary (main) image')}
                    title={effectivePrimaryId === p.id ? t('photos.unsetPrimary', 'Unset primary image') : t('photos.setPrimary', 'Set as primary (main) image')}
                    data-active={effectivePrimaryId === p.id || undefined}
                  >
                    <Icon name="star" size={14} />
                  </button>
                )}
                {onPromote && (
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => guard('companies.edit', () => onPromote(p))}
                    aria-label={t('photos.promote', { n: i + 1 })}
                    title={logoId === p.src ? t('photos.promoted') : t('photos.raise')}
                    data-active={logoId === p.src || undefined}
                  >
                    <Icon name="target" size={14} />
                  </button>
                )}
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => guard('companies.edit', () => { replaceIndex.current = i; replaceRef.current?.click() })}
                  aria-label={t('photos.replaceOne', { n: i + 1 })}
                  title={t('photos.replace', 'Replace')}
                >
                  <Icon name="refresh" size={14} />
                </button>
                <button type="button" className="icon-btn" onClick={() => guard('companies.edit', () => remove(p.id))} aria-label={t('photos.remove', { n: i + 1 })} title={t('action.delete', 'Delete')}>
                  <Icon name="trash" size={14} />
                </button>
              </div>
            </li>
          ))}
        </ol>
      )}

      <p className="t-2xs t-subtle">
        {t('photos.stored')}
      </p>
    </div>
  )
}
