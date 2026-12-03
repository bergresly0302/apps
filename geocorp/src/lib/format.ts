import { currentLang } from './i18n'

export const nf = new Intl.NumberFormat('en-GB')

export const num = (n: number) => nf.format(Math.round(n))

export function compact(n: number) {
  if (Math.abs(n) >= 1e9) return `${(n / 1e9).toFixed(n % 1e9 === 0 ? 0 : 1)}B`
  if (Math.abs(n) >= 1e6) return `${(n / 1e6).toFixed(n % 1e6 === 0 ? 0 : 1)}M`
  if (Math.abs(n) >= 1e3) return `${(n / 1e3).toFixed(n % 1e3 === 0 ? 0 : 1)}k`
  return nf.format(n)
}

export function money(n: number, currency = 'EUR') {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
    notation: Math.abs(n) >= 1e6 ? 'compact' : 'standard',
  }).format(n)
}

/**
 * Relative time in the interface language. The language is read from the
 * document (`<html lang>`), so every caller inherits it without prop drilling.
 */
export function relative(iso: string) {
  const then = new Date(iso).getTime()
  const mins = Math.round((Date.now() - then) / 60000)
  const ar = currentLang() === 'ar'
  const num = (n: number) => (ar ? new Intl.NumberFormat('ar-EG').format(n) : String(n))
  const unit = (n: number, one: string, few: string, many: string, en: string) => {
    if (!ar) return `${num(n)}${en} ago`
    // Arabic plural rules: 1 → singular, 2 → dual, 3–10 → plural, 11+ → accusative singular.
    if (n === 1) return `${one}`
    if (n === 2) return `${few}`
    if (n <= 10) return `${num(n)} ${many}`
    return `${num(n)} ${one.replace('منذ ', '')}`
  }
  if (mins < 1) return ar ? 'الآن' : 'just now'
  if (mins < 60) return ar ? `منذ ${unit(mins, 'دقيقة', 'دقيقتين', 'دقائق', 'm')}` : `${mins}m ago`
  const hours = Math.round(mins / 60)
  if (hours < 24) return ar ? `منذ ${unit(hours, 'ساعة', 'ساعتين', 'ساعات', 'h')}` : `${hours}h ago`
  const days = Math.round(hours / 24)
  if (days < 30) return ar ? `منذ ${unit(days, 'يوم', 'يومين', 'أيام', 'd')}` : `${days}d ago`
  return new Date(iso).toLocaleDateString(ar ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'short' })
}

/** Locale-aware dates: the interface language decides the month names. */
export function formatDate(iso: string, locale?: string) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString(locale ?? (currentLang() === 'ar' ? 'ar-EG' : 'en-GB'), { day: 'numeric', month: 'short', year: 'numeric' })
}

export function formatNumber(value: number, locale = 'en-GB') {
  return new Intl.NumberFormat(locale).format(value)
}

export function dateTime(iso: string, locale?: string) {
  return new Date(iso).toLocaleString(locale ?? (currentLang() === 'ar' ? 'ar-EG' : 'en-GB'), {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}

export function coord(lat: number, lng: number) {
  return `${lat.toFixed(5)}, ${lng.toFixed(5)}`
}

export function initials(name: string) {
  const parts = name.replace(/[^\p{L}\s]/gu, '').trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[1][0]).toUpperCase()
}

/** Deterministic colour from a string — used for avatars and hash-based accents. */
export function hashColor(input: string) {
  let h = 0
  for (let i = 0; i < input.length; i++) h = (h * 31 + input.charCodeAt(i)) >>> 0
  const palette = ['#2dd4bf', '#60a5fa', '#a78bfa', '#fbbf24', '#34d399', '#f87171', '#38bdf8', '#f472b6']
  return palette[h % palette.length]
}
