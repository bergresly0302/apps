/**
 * Script weight per first screen, from the production build manifest
 * (run `npm run build` first). D1 budget: the first screen a signed-in user
 * sees (shell + dashboard) must stay under 300 KB of compressed script.
 *
 *   npx tsx scripts/bundle-report.ts          table
 *   npx tsx scripts/bundle-report.ts --check  also fail when over budget
 */
import { readFileSync, existsSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { join } from 'node:path'

const DIST = join(import.meta.dirname, '..', 'dist')
const manifestPath = join(DIST, '.vite', 'manifest.json')
if (!existsSync(manifestPath)) { console.error('No build manifest — run npm run build first.'); process.exit(1) }
type Entry = { file: string; imports?: string[]; dynamicImports?: string[]; isEntry?: boolean; src?: string }
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as Record<string, Entry>

const size = new Map<string, { raw: number; gz: number }>()
const weigh = (file: string) => {
  if (!size.has(file)) {
    const buf = readFileSync(join(DIST, file))
    size.set(file, { raw: buf.length, gz: gzipSync(buf, { level: 9 }).length })
  }
  return size.get(file)!
}
/** A chunk plus everything it imports statically (what the browser must fetch). */
const closure = (key: string, into = new Set<string>()) => {
  if (into.has(key) || !manifest[key]) return into
  into.add(key)
  for (const k of manifest[key].imports ?? []) closure(k, into)
  return into
}
const keyFor = (src: string) => Object.keys(manifest).find((k) => k === src || manifest[k].src === src)
const entry = Object.keys(manifest).find((k) => manifest[k].isEntry)!
const shell = closure(entry)

const scenarios: [string, string[]][] = [
  ['Signed in → Dashboard (first screen)', ['src/pages/Dashboard.tsx']],
  ['Signed out → Sign-in', ['src/pages/Login.tsx']],
  ['Companies', ['src/pages/Companies.tsx']],
  ['Map', ['src/pages/MapView.tsx']],
  ['Arabic dictionary (only when Arabic)', ['src/lib/i18n-ar.ts']],
]
const kb = (n: number) => `${(n / 1024).toFixed(0)} KB`
const total = (keys: Set<string>) => [...keys].reduce((a, k) => { const s = weigh(manifest[k].file); return { raw: a.raw + s.raw, gz: a.gz + s.gz } }, { raw: 0, gz: 0 })

const shellSize = total(shell)
console.log(`App shell (entry + its imports): ${kb(shellSize.raw)} raw · ${kb(shellSize.gz)} gzip`)
const results: Record<string, { raw: number; gz: number }> = {}
for (const [label, srcs] of scenarios) {
  const keys = new Set(shell)
  for (const src of srcs) { const k = keyFor(src); if (k) closure(k, keys) }
  const t = total(keys)
  results[label] = t
  console.log(`${label.padEnd(40)} ${kb(t.raw).padStart(8)} raw · ${kb(t.gz).padStart(7)} gzip`)
}
const biggest = Object.values(manifest).map((e) => ({ file: e.file, ...weigh(e.file) })).filter((e) => e.file.endsWith('.js')).sort((a, b) => b.raw - a.raw).slice(0, 6)
console.log('\nLargest chunks:')
for (const b of biggest) console.log(`  ${b.file.padEnd(46)} ${kb(b.raw).padStart(8)} · ${kb(b.gz).padStart(7)} gzip`)

if (process.argv.includes('--check')) {
  const first = results['Signed in → Dashboard (first screen)']
  const BUDGET = 300 * 1024
  if (first.gz > BUDGET) { console.error(`\nFAIL first screen ${kb(first.gz)} gzip > 300 KB budget`); process.exit(1) }
  console.log(`\nPASS first screen ${kb(first.gz)} gzip ≤ 300 KB budget`)
}
