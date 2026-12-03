/* Integration test of the raster viewer component (TileMap) in jsdom:
   mounts it with the bundled satellite pack and checks the behaviour the
   spec asks for — eased whole-level button zoom, keyboard zoom/reset, the
   Satellite ⇄ Terrain switch keeping the camera, camera persistence, the
   PNG exporter, and that a missing tile never paints a dark placeholder.
   Canvas is a recording stub (jsdom has no 2D context). */
import 'fake-indexeddb/auto'
import './test-dom-env'
import { act } from 'react-dom/test-utils'
import { createRoot, type Root } from 'react-dom/client'
import { createRef } from 'react'
import { I18nProvider } from '../src/lib/i18n'
import { TileMap, type MapExporter } from '../src/components/map/TileMap'
import { bundledLayers, type RasterLayer } from '../src/lib/rasterLayers'

let failed = 0
const ok = (cond: boolean, label: string) => {
  if (cond) console.log(`  OK ${label}`)
  else { failed++; console.log(`  FAIL ${label}`) }
}

/* ---------------------------- browser stubs ---------------------------- */
const w = window as unknown as Record<string, unknown>
const g = globalThis as unknown as Record<string, unknown>
g.requestAnimationFrame = (cb: FrameRequestCallback) => setTimeout(() => cb(performance.now()), 16) as unknown as number
g.cancelAnimationFrame = (id: number) => clearTimeout(id)
w.requestAnimationFrame = g.requestAnimationFrame
w.cancelAnimationFrame = g.cancelAnimationFrame
g.sessionStorage = window.sessionStorage
g.fetch = async () => new Response(null, { status: 404 })
g.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} }
g.HTMLCanvasElement = window.HTMLCanvasElement
g.Image = window.Image
g.PointerEvent = window.MouseEvent
g.WheelEvent = window.WheelEvent
const W = 800
const H = 600
window.HTMLElement.prototype.getBoundingClientRect = function () {
  return { x: 0, y: 0, left: 0, top: 0, right: W, bottom: H, width: W, height: H, toJSON() {} } as DOMRect
}
/** Every fillStyle assigned before a fillRect — catches "dark square" placeholders. */
const fills: string[] = []
const drawCalls: string[] = []
const ctxStub = () => {
  let fillStyle = ''
  const target: Record<string, unknown> = {
    canvas: null,
    set fillStyle(v: string) { fillStyle = v },
    get fillStyle() { return fillStyle },
    fillRect: () => { fills.push(fillStyle) },
    drawImage: () => { drawCalls.push('drawImage') },
    measureText: (s: string) => ({ width: s.length * 6 }),
    getImageData: () => ({ data: new Uint8ClampedArray(4) }),
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
  }
  return new Proxy(target, {
    get: (t, k: string) => (k in t ? t[k] : () => undefined),
    set: (t, k: string, v) => { if (k === 'fillStyle') fillStyle = v; else t[k] = v; return true },
  })
}
window.HTMLCanvasElement.prototype.getContext = function () { return ctxStub() } as never
window.HTMLCanvasElement.prototype.toBlob = function (cb: BlobCallback) { cb(new Blob(['png'], { type: 'image/png' })) }

/* ------------------------------- helpers ------------------------------- */
const wait = (ms: number) => act(async () => { await new Promise((r) => setTimeout(r, ms)) })
const container = document.createElement('div')
document.body.appendChild(container)
let root: Root
const zoomText = () => {
  const readouts = [...container.querySelectorAll('.map-readout')]
  const r = readouts.find((el) => /zoom/i.test(el.textContent ?? ''))
  return Number(r?.querySelector('.fw-600')?.textContent ?? NaN)
}
const btn = (label: RegExp) =>
  [...container.querySelectorAll('button')].find((b) => label.test(b.getAttribute('aria-label') ?? '')) as HTMLButtonElement | undefined
const canvas = () => container.querySelector('canvas') as HTMLCanvasElement
const key = async (k: string) => act(async () => {
  canvas().dispatchEvent(new window.KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }))
})
const camera = () => JSON.parse(sessionStorage.getItem('geocorp.map.camera.v1') ?? 'null') as { lng: number; lat: number; zoom: number } | null

async function main() {
  /* Same geometry as the bundled Israel packs, served through the streaming
     path (fetch is stubbed to 404) so no wasm/sql.js runs under Node — every
     tile is a hole, which is exactly the "missing tile" case under test. */
  const packs = bundledLayers()
  const base = packs.find((l) => /israel/i.test(l.name + l.id)) ?? packs[0]
  const mk = (kind: 'satellite' | 'terrain'): RasterLayer => ({
    ...base, id: `test-${kind}`, name: `Test ${kind}`, kind, source: 'streaming', template: 'http://tiles.invalid/{z}/{x}/{y}.png',
  })
  const sat = mk('satellite')
  const ter = mk('terrain')
  const exportRef = createRef<MapExporter | null>() as { current: MapExporter | null }
  const render = (layer: RasterLayer) => (
    <I18nProvider>
      <TileMap
        layer={layer}
        companies={[]}
        categories={[]}
        statuses={[]}
        selectedId={null}
        onSelect={() => {}}
        labels
        height={H}
        exportRef={exportRef}
      />
    </I18nProvider>
  )

  console.log('1. mount')
  await act(async () => { root = createRoot(container); root.render(render(sat)) })
  await wait(60)
  ok(Boolean(canvas()), 'canvas rendered')
  const z0 = zoomText()
  ok(Number.isFinite(z0) && z0 >= (sat.minZoom ?? 0) - 2, `initial camera fitted to the pack (zoom ${z0})`)

  console.log('2. button zoom is eased and lands on whole levels')
  const zin = btn(/zoom in|הגדל|zoom/i)
  ok(Boolean(zin), 'zoom-in button present')
  await act(async () => { zin!.click() })
  await wait(40)
  const mid = zoomText()
  await wait(700)
  const z1 = zoomText()
  ok(Math.abs(z1 - (z0 + 1)) < 0.051, `+1 level after the animation (${z0} → ${z1})`)
  ok(mid >= z0 && mid <= z1, `intermediate frame between the two levels (${mid})`)
  await act(async () => { zin!.click() })
  await wait(30)
  await act(async () => { zin!.click() })
  await wait(800)
  ok(Math.abs(zoomText() - (z0 + 3)) < 0.051, `rapid clicks accumulate (+3 total → ${zoomText()})`)

  console.log('3. keyboard')
  await key('-')
  await wait(700)
  ok(Math.abs(zoomText() - (z0 + 2)) < 0.051, `"-" zooms out one level (${zoomText()})`)
  await key('0')
  await wait(900)
  ok(Math.abs(zoomText() - z0) < 0.051, `"0" resets to the pack fit (${zoomText()})`)

  console.log('4. camera persists for the session')
  await key('+')
  await wait(700)
  const zKept = zoomText()
  await wait(500)
  const cam = camera()
  ok(cam != null && Math.abs(cam.zoom - zKept) < 0.051, `camera saved (${cam ? cam.zoom.toFixed(2) : 'none'})`)

  console.log('5. Satellite ⇄ Terrain keeps the camera')
  await act(async () => { root.render(render(ter)) })
  await wait(700)
  const zTer = zoomText()
  ok(Math.abs(zTer - zKept) < 0.051, `switching to terrain keeps zoom (${zKept} → ${zTer})`)

  console.log('6. no dark placeholder squares for missing tiles')
  ok(!fills.some((f) => /^#16202c$/i.test(f)), `no #16202c tile placeholders painted (${fills.length} fills)`)

  console.log('7. export')
  ok(typeof exportRef.current === 'function', 'exporter registered')
  const blob = exportRef.current ? await exportRef.current() : null
  ok(blob instanceof Blob && blob.size > 0, 'exporter returns a PNG blob')

  console.log('8. unmount cleans up')
  await act(async () => { root.unmount() })
  ok(exportRef.current === null, 'exporter released on unmount')

  console.log(failed === 0 ? 'PASS tile map: all checks' : `FAIL tile map: ${failed} failed`)
  process.exit(failed === 0 ? 0 : 1)
}

main().catch((err) => { console.error(err); process.exit(1) })
