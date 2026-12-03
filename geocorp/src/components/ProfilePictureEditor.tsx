import { useEffect, useRef, useState } from 'react'
import { Button, Field, Modal } from './ui/primitives'
import { Icon } from './ui/Icon'
import { useT } from '../lib/i18n'

/**
 * Profile-picture editor — crop, rotate and zoom before saving.
 *
 * The image is drawn into a square crop box. The user drags to reposition,
 * uses the zoom slider and rotates in 90° steps. "Save Changes" renders the
 * visible region to a canvas and hands the resulting blob to the caller.
 * Everything is computed from a single transform so the preview and the export
 * stay in lock-step.
 */
export function ProfilePictureEditor({
  open,
  onClose,
  onSave,
  initialUrl,
}: {
  open: boolean
  onClose: () => void
  onSave: (blob: Blob) => void
  /** Existing picture to re-crop; when omitted the user must upload first. */
  initialUrl?: string | null
}) {
  const t = useT()
  const boxRef = useRef<HTMLDivElement>(null)
  const imgRef = useRef<HTMLImageElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const objectUrlRef = useRef<string | null>(null)

  const [src, setSrc] = useState<string | null>(initialUrl ?? null)
  const [loaded, setLoaded] = useState(false)
  const [rotation, setRotation] = useState(0)
  const [zoom, setZoom] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 }) // fractions of the box
  const [error, setError] = useState<string | null>(null)
  const [dimensions, setDimensions] = useState({ w: 320, h: 320 })

  /* Reset to a clean state whenever the editor opens. */
  useEffect(() => {
    if (!open) return
    setSrc(initialUrl ?? null)
    setLoaded(false)
    setRotation(0)
    setZoom(1)
    setOffset({ x: 0, y: 0 })
    setError(null)
  }, [open, initialUrl])

  /* Measure the crop box for the export maths. */
  useEffect(() => {
    if (!open || !boxRef.current) return
    const measure = () => {
      const r = boxRef.current!.getBoundingClientRect()
      setDimensions({ w: Math.round(r.width), h: Math.round(r.height) })
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(boxRef.current)
    return () => ro.disconnect()
  }, [open])

  /* Release the object URL when the editor closes or the source changes. */
  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current)
        objectUrlRef.current = null
      }
    }
  }, [])

  const loadFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError(t('photo.notImage', 'Choose an image file (JPG, PNG or WebP).'))
      return
    }
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current)
    const url = URL.createObjectURL(file)
    objectUrlRef.current = url
    setSrc(url)
    setLoaded(false)
    setError(null)
  }

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) loadFile(file)
    e.target.value = ''
  }

  const clampOffset = (x: number, y: number) => {
    // Keep the image overlapping the box so the crop is never empty.
    const maxX = Math.max(0, (dimensions.w * (zoom - 1)) / 2)
    const maxY = Math.max(0, (dimensions.h * (zoom - 1)) / 2)
    return {
      x: Math.min(maxX, Math.max(-maxX, x)),
      y: Math.min(maxY, Math.max(-maxY, y)),
    }
  }

  const onDrag = (e: React.PointerEvent) => {
    if (!loaded) return
    const box = boxRef.current
    if (!box) return
    const r = box.getBoundingClientRect()
    setOffset((prev) => clampOffset(prev.x + (e.movementX / r.width), prev.y + (e.movementY / r.height)))
  }

  const rotate = () => {
    setRotation((r) => (r + 90) % 360)
  }

  const reset = () => {
    setRotation(0)
    setZoom(1)
    setOffset({ x: 0, y: 0 })
  }

  const transformStyle = () => {
    const px = offset.x * dimensions.w
    const py = offset.y * dimensions.h
    return { transform: `translate(${px}px, ${py}px) rotate(${rotation}deg) scale(${zoom})` }
  }

  const apply = () => {
    if (!loaded || !imgRef.current || !boxRef.current) return
    const img = imgRef.current
    const { w: W, h: H } = dimensions
    const rotated = rotation % 180 !== 0
    // Cover-fit size for the (possibly rotated) bounding box.
    const effW = rotated ? img.naturalHeight : img.naturalWidth
    const effH = rotated ? img.naturalWidth : img.naturalHeight
    const baseScale = Math.max(W / effW, H / effH)

    const crop = document.createElement('canvas')
    crop.width = W
    crop.height = H
    const ctx = crop.getContext('2d')
    if (!ctx) return
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    ctx.translate(W / 2 + offset.x * W, H / 2 + offset.y * H)
    ctx.rotate((rotation * Math.PI) / 180)
    ctx.scale(baseScale * zoom, baseScale * zoom)
    ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2)

    // Export at a fixed, sharp resolution.
    const out = document.createElement('canvas')
    const OUT = 320
    out.width = OUT
    out.height = OUT
    const octx = out.getContext('2d')
    if (!octx) return
    octx.drawImage(crop, 0, 0, OUT, OUT)
    out.toBlob((blob) => {
      if (blob) onSave(blob)
    }, 'image/png')
  }

  const canSave = loaded

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('photo.editorTitle', 'Edit profile picture')}
      description={t('photo.editorDesc', 'Crop, rotate and zoom your photo before saving.')}
      size="md"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>{t('action.cancel', 'Cancel')}</Button>
          <Button variant="primary" icon="check" disabled={!canSave} onClick={apply}>
            {t('photo.saveChanges', 'Save Changes')}
          </Button>
        </>
      }
    >
      <div className="stack-4">
        <Field label={t('photo.crop', 'Crop area')}>
          <div
            ref={boxRef}
            className="photo-crop"
            onPointerMove={onDrag}
            onPointerDown={(e) => { (e.target as HTMLElement).setPointerCapture(e.pointerId); onDrag(e) }}
            onPointerUp={(e) => { try { (e.target as HTMLElement).releasePointerCapture(e.pointerId) } catch { /* ignore */ } }}
          >
            {src ? (
              <img
                ref={imgRef}
                src={src}
                alt=""
                draggable={false}
                className="photo-crop__img"
                style={transformStyle()}
                onLoad={() => setLoaded(true)}
                onError={() => setLoaded(false)}
              />
            ) : (
              <div className="photo-crop__empty">
                <Icon name="image" size={26} />
                <span>{t('photo.dropHint', 'Upload a photo to begin')}</span>
              </div>
            )}
          </div>
        </Field>

        {loaded && (
          <div className="stack-2">
            <Field label={t('photo.zoom', 'Zoom')}>
              <input
                type="range"
                min={1}
                max={3}
                step={0.05}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                aria-label={t('photo.zoom', 'Zoom')}
              />
            </Field>
            <div className="row gap-2">
              <Button size="sm" variant="secondary" icon="rotate" onClick={rotate}>
                {t('photo.rotate', 'Rotate')}
              </Button>
              <Button size="sm" variant="ghost" icon="refresh" onClick={reset}>
                {t('photo.reset', 'Reset')}
              </Button>
            </div>
          </div>
        )}

        <input ref={fileRef} type="file" hidden accept="image/*" onChange={onFileChange} aria-label={t('photo.upload', 'Upload photo')} />
        <Button variant="secondary" icon="upload" onClick={() => fileRef.current?.click()} block>
          {t('photo.upload', 'Upload Photo')}
        </Button>

        {error && <p className="auth-error" role="alert"><Icon name="warning" size={14} /> {error}</p>}
      </div>
    </Modal>
  )
}
