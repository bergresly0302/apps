/**
 * Inline SVG placeholders.
 *
 * Used when a photograph cannot be loaded from the device: instead of the broken
 * image icon the gallery shows a labelled card that states what the photo was,
 * so the record still reads correctly offline. Generated as a data URI, so it
 * needs no network and no extra request.
 */
const palette = ['#0d9488', '#2563eb', '#7c3aed', '#d97706', '#be185d', '#475569']

function hash(input: string): number {
  let h = 0
  for (let i = 0; i < input.length; i += 1) h = (h * 31 + input.charCodeAt(i)) >>> 0
  return h
}

function escapeXml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

/** Landscape placeholder with the photo caption and a mountain glyph. */
export function placeholderFor(label: string, width = 640, height = 400): string {
  const hue = palette[hash(label) % palette.length]
  const caption = escapeXml(label.length > 42 ? `${label.slice(0, 40)}…` : label)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${hue}" stop-opacity="0.42"/>
      <stop offset="1" stop-color="#0e141c" stop-opacity="0.95"/>
    </linearGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="#131b25"/>
  <rect width="${width}" height="${height}" fill="url(#g)"/>
  <g fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="3" stroke-linejoin="round">
    <rect x="${width / 2 - 46}" y="${height / 2 - 52}" width="92" height="70" rx="8"/>
    <path d="M${width / 2 - 34} ${height / 2 + 4} l18 -22 l14 15 l12 -12 l20 25 z"/>
    <circle cx="${width / 2 + 24}" cy="${height / 2 - 32}" r="7"/>
  </g>
  <text x="${width / 2}" y="${height / 2 + 56}" text-anchor="middle" font-family="Inter, system-ui, sans-serif"
        font-size="17" fill="rgba(255,255,255,0.82)">${caption}</text>
  <text x="${width / 2}" y="${height / 2 + 82}" text-anchor="middle" font-family="Inter, system-ui, sans-serif"
        font-size="12" fill="rgba(255,255,255,0.45)">Sample image placeholder</text>
</svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}
