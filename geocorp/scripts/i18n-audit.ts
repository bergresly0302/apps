/**
 * Translation audit: every key the UI passes to t() must exist in BOTH the
 * English and the Arabic dictionary — otherwise Arabic users see English
 * fallback text (or the raw key). Also flags Arabic entries identical to
 * English (likely untranslated) and keys with no fallback missing from `en`.
 *
 *   npx tsx scripts/i18n-audit.ts           report
 *   npx tsx scripts/i18n-audit.ts --json    machine-readable list of gaps
 *   npx tsx scripts/i18n-audit.ts --check   exit 1 when anything is missing
 */
import fs from 'node:fs'
import path from 'node:path'
import { dictionaries } from '../src/lib/i18n'
import arDict from '../src/lib/i18n-ar'

const srcDir = path.join(import.meta.dirname, '..', 'src')
const files: string[] = []
const walk = (dir: string) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) walk(p)
    else if (/\.(tsx?|jsx?)$/.test(e.name) && !p.endsWith(path.join('lib', 'i18n.tsx'))) files.push(p)
  }
}
walk(srcDir)

/* Fallback text: second argument when it is a string literal, otherwise the
   third (t(key, vars, fallback)). Literal quotes ' " ` are all handled. */
const str = `'((?:[^'\\\\\\n]|\\\\.)*)'|"((?:[^"\\\\\\n]|\\\\.)*)"|\`((?:[^\`\\\\]|\\\\.)*)\``
const callRe = new RegExp(`\\bt\\(\\s*'([a-zA-Z0-9_.-]+)'\\s*(?:,\\s*(?:${str}))?`, 'g')

type Use = { key: string; fallback: string | null; file: string }
const uses = new Map<string, Use>()
for (const file of files) {
  const text = fs.readFileSync(file, 'utf8')
  for (const m of text.matchAll(callRe)) {
    const key = m[1]
    if (key.endsWith('.')) continue /* template prefix like t(`status.${id}`) — covered by the dynamic families */
    const fallback = m[2] ?? m[3] ?? m[4] ?? null
    const prev = uses.get(key)
    if (!prev || (!prev.fallback && fallback)) {
      uses.set(key, { key, fallback: fallback?.replace(/\\'/g, "'").replace(/\\"/g, '"') ?? null, file: path.relative(srcDir, file) })
    }
  }
}

const { en } = dictionaries
const ar = arDict
const missingAr = [...uses.values()].filter((u) => !(u.key in ar))
const missingEn = [...uses.values()].filter((u) => !(u.key in en))
const noText = missingEn.filter((u) => !u.fallback)
const sameAsEn = Object.keys(ar).filter((k) => k in en && ar[k] === en[k] && /[A-Za-z]{3,}/.test(en[k]) && !/^[{}\s\w./:@-]*$/.test(en[k]) === false && en[k].split(' ').length > 1)

if (process.argv.includes('--json')) {
  console.log(JSON.stringify({ missingAr, missingEn }, null, 1))
} else {
  console.log(`keys used: ${uses.size}`)
  console.log(`missing in ar: ${missingAr.length}`)
  console.log(`missing in en: ${missingEn.length} (of which without any fallback text: ${noText.length})`)
  console.log(`ar identical to en (multi-word): ${sameAsEn.length}`)
  for (const u of noText.slice(0, 50)) console.log(`  NO TEXT  ${u.key}  (${u.file})`)
}
if (process.argv.includes('--check') && (missingAr.length || noText.length)) process.exit(1)

/* ------------------------- dynamic key families --------------------------
   Keys built at runtime (`field.${key}`, `formSection.${id}`, option labels…)
   cannot be found by scanning the source — enumerate their real value sets. */
const { SEED_FIELD_DEFS, EXTRA_BUILTINS, DEFAULT_SECTIONS, CUSTOM_FIELD_TYPES } = await import('../src/lib/customFields')
const dynamic: { key: string; fallback: string }[] = []
for (const f of [...SEED_FIELD_DEFS, ...EXTRA_BUILTINS]) {
  dynamic.push({ key: `field.${f.key}`, fallback: f.label })
  for (const o of f.options ?? []) {
    const ns = f.key === 'importance' ? 'importance' : f.key === 'type' ? 'type' : f.key === 'statusId' ? 'status' : `opt.${f.key}`
    const id = f.key === 'statusId' ? (f.optionValues?.[o] ?? o.toLowerCase().replace(/\s+/g, '-')) : o
    dynamic.push({ key: `${ns}.${id}`, fallback: o })
  }
}
for (const s of DEFAULT_SECTIONS) {
  dynamic.push({ key: `formSection.${s.id}`, fallback: s.title })
  if (s.hint) dynamic.push({ key: `formSectionHint.${s.id}`, fallback: s.hint })
}
for (const ty of CUSTOM_FIELD_TYPES) dynamic.push({ key: `fieldType.${ty.type}`, fallback: ty.label })
const dynMissing = dynamic.filter((d) => !(d.key in ar))
console.log(`dynamic keys: ${dynamic.length}, missing in ar: ${dynMissing.length}`)
if (process.argv.includes('--json')) console.log(JSON.stringify(dynMissing, null, 1))
else for (const d of dynMissing) console.log(`  DYN  ${d.key} = ${d.fallback}`)
if (process.argv.includes('--check') && dynMissing.length) process.exit(1)

/* ------------------------ runtime message translation --------------------- */
const { localizeMessage } = await import('../src/lib/messages')
const samples: [string, RegExp][] = [
  ['Not enough free disk space: the file needs 12.4 GB, 3.1 GB is free.', /12\.4 GB.*3\.1 GB/],
  ['The archive contains no tiles', /بلاطات/],
  ['3 records moved to archive', /^نُقل 3 /],
  ['Use at least 8 characters.', /8 أحرف/],
  ['Browser storage is full — the restore stopped. Your previous data is safe in “Before restore”.', /«Before restore»/],
  ['Failed to fetch', /الاتصال/],
]
let msgFail = 0
for (const [en, expect] of samples) {
  const out = localizeMessage(en, 'ar')
  if (!expect.test(out) || !/[\u0600-\u06FF]/.test(out)) { msgFail += 1; console.log(`  MSG not translated: ${en} -> ${out}`) }
  if (localizeMessage(en, 'en') !== en) { msgFail += 1; console.log(`  MSG changed in English: ${en}`) }
}
if (localizeMessage('Something brand new', 'ar') !== 'Something brand new') { msgFail += 1; console.log('  unknown messages must pass through unchanged') }
console.log(`runtime messages: ${samples.length} samples, ${msgFail} failed`)
if (process.argv.includes('--check') && msgFail) process.exit(1)
if (process.argv.includes('--check')) console.log('PASS i18n audit')
