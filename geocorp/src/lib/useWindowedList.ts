/**
 * D3 — render only the rows near the screen.
 *
 * Long lists (Companies, Archive, Audit) render a window of rows around the
 * visible area, with spacer elements standing in for the rest, so 5,000
 * records scroll as smoothly as 50. Rows may differ in height (expanded
 * details, phone card layout): the average height of the rendered rows is
 * measured as you scroll and used for the spacers. Grids are handled too —
 * the number of columns is read from the layout.
 *
 * Short lists (≤ threshold) are rendered in full, exactly as before.
 *
 * Usage: put `ref={containerRef}` on the element whose direct children are
 * the rows (tbody, grid, timeline), mark each row element `data-row`, render
 * `visible`, and put spacers of `padTop` / `padBottom` px before and after.
 */
import { useCallback, useEffect, useRef, useState } from 'react'

const findScroller = (el: HTMLElement): HTMLElement | Window => {
  for (let p = el.parentElement; p; p = p.parentElement) {
    const oy = getComputedStyle(p).overflowY
    if ((oy === 'auto' || oy === 'scroll') && p.scrollHeight > p.clientHeight + 1) return p
  }
  return window
}

export interface WindowedList<T> {
  containerRef: (el: HTMLElement | null) => void
  visible: T[]
  /** Index of visible[0] in the full list. */
  start: number
  padTop: number
  padBottom: number
  active: boolean
}

export function useWindowedList<T>(items: T[], opts: { threshold?: number; overscan?: number; estimate?: number } = {}): WindowedList<T> {
  const { threshold = 150, overscan = 12, estimate = 56 } = opts
  const active = items.length > threshold
  const [el, setEl] = useState<HTMLElement | null>(null)
  const containerRef = useCallback((node: HTMLElement | null) => setEl(node), [])
  const lineH = useRef(estimate)
  const cols = useRef(1)
  const [range, setRange] = useState({ start: 0, end: Math.min(items.length, 60) })
  const count = items.length

  useEffect(() => {
    if (!active || !el) return
    const scroller = findScroller(el)
    let frame = 0
    const measure = () => {
      frame = 0
      const rows = el.querySelectorAll<HTMLElement>(':scope > [data-row]')
      /* Only measure rows that have been laid out: in a hidden tab (display:none)
         every row reports top 0 / height 0 and would look like one huge line. */
      const first = rows.length ? rows[0].getBoundingClientRect() : null
      if (first && first.height > 0) {
        /* Columns = rendered rows sharing the first row's top (1 for tables). */
        const top0 = rows[0].offsetTop
        let c = 0
        for (const r of rows) { if (Math.abs(r.offsetTop - top0) < 2) c += 1; else break }
        cols.current = Math.max(1, c)
        const last = rows[rows.length - 1].getBoundingClientRect()
        const lines = Math.ceil(rows.length / cols.current)
        const h = lines > 1 ? (last.bottom - first.top) / lines : first.height
        if (h > 8) lineH.current = h
      }
      const rect = el.getBoundingClientRect()
      const viewTop = scroller === window ? 0 : (scroller as HTMLElement).getBoundingClientRect().top
      const viewH = scroller === window ? window.innerHeight : (scroller as HTMLElement).clientHeight
      const scrolledPast = Math.max(0, viewTop - rect.top)
      const firstLine = Math.floor(scrolledPast / lineH.current)
      const linesInView = Math.ceil((viewH || 800) / lineH.current)
      const c = cols.current
      const start = Math.max(0, (firstLine - overscan) * c)
      const end = Math.min(count, (firstLine + linesInView + overscan) * c)
      setRange((r) => (r.start === start && r.end === end ? r : { start, end }))
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(measure) }
    measure()
    /* A second pass once the first window has been laid out and measured. */
    const settle = requestAnimationFrame(schedule)
    scroller.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      cancelAnimationFrame(settle)
      if (frame) cancelAnimationFrame(frame)
      scroller.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [active, el, count, overscan])

  if (!active) return { containerRef, visible: items, start: 0, padTop: 0, padBottom: 0, active }
  const end = Math.min(Math.max(range.end, Math.min(count, 30)), count)
  const start = Math.min(range.start, end)
  const c = cols.current
  return {
    containerRef,
    visible: items.slice(start, end),
    start,
    padTop: Math.ceil(start / c) * lineH.current,
    padBottom: Math.ceil((count - end) / c) * lineH.current,
    active,
  }
}
