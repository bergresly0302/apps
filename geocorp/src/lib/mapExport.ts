/**
 * «Export image» for the map screen.
 *
 * The raster viewer (TileMap) renders its own PNG through an exporter
 * callback. The vector world map is an SVG styled by the app's CSS (theme
 * variables, classes), which a serialised copy would lose — so computed
 * styles are inlined into a clone before it is rasterised, then the DOM
 * markers are painted on top at their on-screen positions.
 */

const STYLE_PROPS = [
  'fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-linejoin', 'stroke-linecap',
  'opacity', 'font-family', 'font-size', 'font-weight', 'paint-order', 'display', 'visibility',
  'stop-color', 'stop-opacity', 'text-anchor', 'dominant-baseline',
] as const

const loadImage = (url: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('The map could not be rendered to an image'))
    img.src = url
  })

/** Rasterise the vector map inside `host` (its `svg.map-canvas` + markers) to a PNG. */
export const rasterizeSvgMap = async (host: HTMLElement): Promise<Blob | null> => {
  const svg = host.querySelector<SVGSVGElement>('svg.map-canvas')
  if (!svg) return null
  const rect = svg.getBoundingClientRect()
  if (!rect.width || !rect.height) return null
  const clone = svg.cloneNode(true) as SVGSVGElement
  const src = [svg, ...Array.from(svg.querySelectorAll<SVGElement>('*'))]
  const dst = [clone, ...Array.from(clone.querySelectorAll<SVGElement>('*'))]
  for (let i = 0; i < src.length && i < dst.length; i++) {
    const cs = getComputedStyle(src[i])
    const decl = STYLE_PROPS.map((p) => `${p}:${cs.getPropertyValue(p)}`).join(';')
    dst[i].setAttribute('style', decl)
  }
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  clone.setAttribute('width', String(Math.round(rect.width)))
  clone.setAttribute('height', String(Math.round(rect.height)))
  const text = new XMLSerializer().serializeToString(clone)
  const url = URL.createObjectURL(new Blob([text], { type: 'image/svg+xml;charset=utf-8' }))
  try {
    const img = await loadImage(url)
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(rect.width * dpr)
    canvas.height = Math.round(rect.height * dpr)
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    ctx.scale(dpr, dpr)
    ctx.drawImage(img, 0, 0, rect.width, rect.height)
    drawDomMarkers(ctx, host, rect)
    return await new Promise<Blob | null>((resolve) => {
      try { canvas.toBlob((b) => resolve(b), 'image/png') } catch { resolve(null) }
    })
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** Paint the map's DOM markers/clusters onto an export canvas (CSS px space). */
const drawDomMarkers = (ctx: CanvasRenderingContext2D, host: HTMLElement, frame: DOMRect) => {
  const nodes = host.querySelectorAll<HTMLElement>('.marker-layer .marker, .marker-layer .cluster')
  for (const el of Array.from(nodes)) {
    const r = el.getBoundingClientRect()
    const x = r.left + r.width / 2 - frame.left
    const y = r.top + r.height / 2 - frame.top
    if (x < -20 || y < -20 || x > frame.width + 20 || y > frame.height + 20) continue
    const cluster = el.classList.contains('cluster')
    const cs = getComputedStyle(el)
    const color = cs.getPropertyValue('--marker-color').trim() || cs.getPropertyValue('--accent').trim() || '#14b8a6'
    ctx.beginPath()
    ctx.arc(x, y, cluster ? 13 : 9, 0, Math.PI * 2)
    ctx.fillStyle = color
    ctx.fill()
    ctx.lineWidth = 2
    ctx.strokeStyle = 'rgba(255,255,255,0.95)'
    ctx.stroke()
    const label = (el.querySelector('.cluster__count, .marker__dot')?.textContent ?? '').trim()
    if (label) {
      ctx.fillStyle = '#ffffff'
      ctx.font = '700 10px "IBM Plex Sans", system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(label, x, y + 0.5)
    }
  }
}
