/**
 * Photo intake.
 *
 * Picked images are normalised (BMP → PNG) and uploaded to the GeoCorp
 * server's file store; the record keeps the short `/api/files/<sha256>` URL
 * and this browser keeps a cached copy for offline viewing. Without a
 * connection the image is kept inside the record (data URL) and moved to the
 * server automatically once it is back (see fileStore.ts).
 * Formats the browser renders natively (PNG/JPEG/WebP/GIF/AVIF) are stored
 * as-is; BMP (and its MIME aliases) is decoded and re-encoded to PNG so the
 * record renders everywhere.
 *
 * No count or per-file size cap: you add as many photos as you want. Quota
 * pressure is handled where it belongs — every persistence layer (localStorage
 * mirror, IndexedDB, profile flush) degrades gracefully instead of blocking
 * the pick — and the profile API keeps its own large server-side ceiling.
 */
import type { AttachedFile } from './types'
import { uploadInline } from './fileStore'

/** Server copy when reachable (record keeps a short URL); otherwise the
 *  picture stays inline and moves to the server automatically later. */
const toServer = async (src: string): Promise<string> => (await uploadInline(src)) ?? src

/** Formats accepted as-is: they render directly from a data URL. */
const ACCEPTED = /^image\/(png|jpe?g|webp|gif|avif)$/
/** Formats the browser can decode that we re-encode to PNG before storing. */
const TRANSCODE = /^image\/(bmp|x-ms-bmp|x-bmp|x-windows-bmp)$/
/** Windows sometimes sends an empty MIME type — fall back to the extension. */
const EXT_MIME: Record<string, string> = {
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif',
  webp: 'image/webp', avif: 'image/avif', bmp: 'image/bmp',
}

export type PhotoResult = { photo: AttachedFile } | { error: string }

const readAsDataUrl = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('read'))
    reader.onload = () => {
      const src = typeof reader.result === 'string' ? reader.result : ''
      if (!src.startsWith('data:image/')) reject(new Error('format'))
      else resolve(src)
    }
    reader.readAsDataURL(blob)
  })

/** Decode via <img> + canvas — the most compatible BMP path across browsers. */
const reEncodeToPng = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    const fail = () => { URL.revokeObjectURL(url); reject(new Error('decode')) }
    img.onerror = fail
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas')
        canvas.width = img.naturalWidth || 1
        canvas.height = img.naturalHeight || 1
        const ctx = canvas.getContext('2d')
        if (!ctx) return fail()
        ctx.drawImage(img, 0, 0)
        URL.revokeObjectURL(url)
        resolve(canvas.toDataURL('image/png'))
      } catch {
        fail()
      }
    }
    img.src = url
  })

const asAttachment = (file: File, position: number, src: string): AttachedFile => ({
  id: `p-${Date.now()}-${position}-${Math.round(Math.random() * 1e4)}`,
  name: file.name,
  src,
  kind: 'photo',
  caption: file.name.replace(/\.[a-z0-9]+$/i, '').replace(/[-_]+/g, ' '),
  takenAt: new Date(file.lastModified || Date.now()).toISOString(),
  size: `${Math.max(1, Math.round(file.size / 1024))} KB`,
})

export async function fileToAttachment(file: File, position: number): Promise<PhotoResult> {
  try {
    const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
    const mime = file.type || EXT_MIME[ext] || ''
    if (!ACCEPTED.test(mime) && !TRANSCODE.test(mime)) {
      return { error: `${file.type || 'unsupported type'} is not an image` }
    }

    if (TRANSCODE.test(mime)) {
      /* BMP: decode → PNG first so the record renders everywhere and the
         uncompressed original doesn't sit in storage. */
      let src: string
      try {
        src = await reEncodeToPng(file)
      } catch {
        return { error: 'the file is not a readable image' }
      }
      return { photo: asAttachment(file, position, await toServer(src)) }
    }

    let src: string
    try {
      src = await readAsDataUrl(file)
    } catch {
      return { error: 'the file could not be read' }
    }
    return { photo: asAttachment(file, position, await toServer(src)) }
  } catch {
    return { error: 'the file could not be read' }
  }
}

/** Total bytes held by a record's photographs (data URLs are base64: 4/3 ratio). */
export function photoBytes(photos: AttachedFile[]): number {
  return photos.reduce((sum, p) => sum + (p.src.startsWith('data:') ? Math.round(p.src.length * 0.75) : 0), 0)
}
