/**
 * Real actions behind the company buttons (Round 4 · Phase 3):
 * call / e-mail / website links, attachment upload & download, the printable
 * record (Export → PDF through the print dialog) and the record history.
 */
import type { AttachedFile, Company } from './types'
import type { AuditEntry } from './audit'
import { uploadFile, isServerFile } from './fileStore'

/** `tel:` link for a phone number, or null when there is nothing to dial. */
export function telHref(phone: unknown): string | null {
  const raw = String(phone ?? '').trim()
  if (!raw) return null
  const dial = raw.replace(/(?!^\+)[^\d*#,;]/g, '')
  return dial.replace(/\D/g, '').length >= 3 ? `tel:${dial}` : null
}

/** `mailto:` link, or null for an empty / invalid address. */
export function mailHref(email: unknown): string | null {
  const raw = String(email ?? '').trim()
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(raw) ? `mailto:${raw}` : null
}

/** Absolute http(s) URL for a website value (adds https:// when missing), or null. */
export function websiteHref(value: unknown): string | null {
  const raw = String(value ?? '').trim()
  if (!raw) return null
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`
  try {
    const u = new URL(withScheme)
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.href : null
  } catch {
    return null
  }
}

export const sizeLabel = (bytes: number): string =>
  bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`

const readDataUrl = (file: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onerror = () => reject(new Error('read'))
    r.onload = () => resolve(String(r.result ?? ''))
    r.readAsDataURL(file)
  })

/** Largest document kept inside the record when the server cannot be reached (it is uploaded later). */
export const OFFLINE_DOC_MAX = 8 * 1024 * 1024

export type DocumentResult = { file: AttachedFile; offline?: boolean } | { error: string }

/**
 * A picked file → a document attachment stored on the server file store.
 * Offline (or on static hosting) small files are kept inside the record and
 * moved to the server automatically once it is reachable again.
 */
export async function documentFromFile(file: File): Promise<DocumentResult> {
  const base: Omit<AttachedFile, 'src'> = {
    id: `d-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    name: file.name || 'document',
    kind: 'document',
    size: sizeLabel(file.size),
    takenAt: new Date().toISOString(),
  }
  const up = await uploadFile(file)
  if ('url' in up) return { file: { ...base, src: up.url } }
  if (up.error === 'session') return { error: 'Your session has ended — sign in again to upload files.' }
  if (up.error === 'too-large') return { error: `${file.name} is too large for the server.` }
  if (up.error === 'full') return { error: 'The server disk is full — the file could not be saved.' }
  if (file.size > OFFLINE_DOC_MAX) return { error: 'The server is not reachable — files over 8 MB can only be added online.' }
  try {
    return { file: { ...base, src: await readDataUrl(file) }, offline: true }
  } catch {
    return { error: `${file.name} could not be read.` }
  }
}

/** Save an attachment under its own name. Returns false when the file has no data. */
export function downloadAttachment(file: Pick<AttachedFile, 'src' | 'name'>): boolean {
  if (!file.src) return false
  const a = document.createElement('a')
  a.href = file.src
  a.download = file.name || 'download'
  const local = file.src.startsWith('data:') || file.src.startsWith('blob:')
  if (!local && !isServerFile(file.src)) a.target = '_blank'
  a.rel = 'noopener'
  document.body.appendChild(a)
  a.click()
  a.remove()
  return true
}

/** Audit entries about one company, newest first (the History tab). */
export function companyHistory(audit: AuditEntry[], company: Pick<Company, 'id' | 'name'>): AuditEntry[] {
  const name = company.name.trim().toLowerCase()
  return audit
    .filter((e) => {
      if (e.recordId) return e.recordId === company.id
      if (e.kind !== 'record') return false
      const target = String(e.target ?? '').trim().toLowerCase()
      return target === name || target.startsWith(`${name} · `)
    })
    .sort((a, b) => b.at.localeCompare(a.at))
}

const esc = (v: unknown) =>
  String(v ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch] as string)

export interface PrintSection { title: string; rows: [string, string][] }

/** Build the printable record (also used by tests). */
export function recordPrintHtml(opts: { title: string; subtitle?: string; sections: PrintSection[]; dir: 'ltr' | 'rtl'; lang: string; footer?: string; image?: string | null }): string {
  const sections = opts.sections
    .map((s) => {
      const rows = s.rows.filter(([, v]) => String(v ?? '').trim() !== '')
      if (!rows.length) return ''
      return `<section><h2>${esc(s.title)}</h2><table>${rows.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v).replace(/\n/g, '<br>')}</td></tr>`).join('')}</table></section>`
    })
    .join('')
  return `<!doctype html><html lang="${esc(opts.lang)}" dir="${opts.dir}"><head><meta charset="utf-8"><title>${esc(opts.title)}</title>
<style>
  @page { margin: 16mm; }
  body { font: 12px/1.5 system-ui, -apple-system, "Segoe UI", Tahoma, "Noto Sans Arabic", Arial, sans-serif; color: #111; margin: 0; }
  header { display: flex; gap: 16px; align-items: center; border-bottom: 2px solid #222; padding-bottom: 10px; margin-bottom: 14px; }
  header img { width: 72px; height: 72px; object-fit: cover; border-radius: 6px; }
  h1 { font-size: 20px; margin: 0; } .sub { color: #555; margin-top: 2px; }
  h2 { font-size: 13px; text-transform: uppercase; letter-spacing: .04em; color: #333; margin: 16px 0 6px; border-bottom: 1px solid #ccc; padding-bottom: 3px; }
  table { width: 100%; border-collapse: collapse; } th, td { text-align: start; vertical-align: top; padding: 4px 6px; border-bottom: 1px solid #eee; }
  th { width: 32%; color: #555; font-weight: 600; } section { break-inside: avoid; }
  footer { margin-top: 18px; color: #777; font-size: 10px; }
</style></head><body>
<header>${opts.image ? `<img src="${esc(opts.image)}" alt="">` : ''}<div><h1>${esc(opts.title)}</h1>${opts.subtitle ? `<div class="sub">${esc(opts.subtitle)}</div>` : ''}</div></header>
${sections}
${opts.footer ? `<footer>${esc(opts.footer)}</footer>` : ''}
</body></html>`
}

/** Open the print dialog for the record (choose “Save as PDF” there). */
export function printHtml(html: string): void {
  const frame = document.createElement('iframe')
  frame.setAttribute('aria-hidden', 'true')
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden'
  document.body.appendChild(frame)
  const doc = frame.contentDocument
  if (!doc) { frame.remove(); return }
  doc.open()
  doc.write(html)
  doc.close()
  const go = () => {
    try { frame.contentWindow?.focus(); frame.contentWindow?.print() } catch { /* print blocked */ }
    window.setTimeout(() => frame.remove(), 60_000)
  }
  const imgs = Array.from(doc.images)
  if (!imgs.length) { window.setTimeout(go, 50); return }
  let left = imgs.length
  const done = () => { left -= 1; if (left <= 0) go() }
  imgs.forEach((img) => (img.complete ? done() : (img.onload = img.onerror = done)))
  window.setTimeout(() => { if (left > 0) { left = 0; go() } }, 3000)
}

/* ------------------------------ table export ------------------------------ */
export type TableFormat = 'csv' | 'xlsx'
type Cell = string | number | null | undefined

/** Save a header + rows table as CSV (UTF-8 with BOM, opens correctly in Excel) or XLSX. */
export async function downloadTable(header: string[], rows: Cell[][], baseName: string, format: TableFormat, sheetName = 'Sheet1'): Promise<void> {
  const { toCsv, toXlsx } = await import('./spreadsheet')
  const stamp = new Date().toISOString().slice(0, 10)
  const name = `${baseName}-${stamp}.${format}`
  const blob = format === 'csv'
    ? new Blob(['\ufeff' + toCsv([header, ...rows])], { type: 'text/csv;charset=utf-8' })
    : toXlsx([header, ...rows], sheetName.slice(0, 31))
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}
