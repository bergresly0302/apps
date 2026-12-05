/**
 * Guard against "fake" buttons (Round 4 spec §2): an event handler whose only
 * effect is a message ("Exported as PDF", "Saved") without doing the work.
 *
 * Every JSX `on*={…}` handler in src/ is parsed with the TypeScript compiler.
 * If the only calls it makes are message/plumbing calls — toast(…), t(…),
 * close(), guard('perm', () => …) — it is reported.  Handlers that change
 * state, call the store, navigate, download, etc. pass.
 *
 * A self-test first runs the detector on the real fake handlers that existed
 * before Round 4 (copied verbatim below) so the guard cannot silently rot.
 *
 * Run: npx tsx scripts/test-no-fake-buttons.ts [src-folder]
 */
import fs from 'node:fs'
import path from 'node:path'
import ts from 'typescript'

/** Calls that only show something / wrap something — never "the work". */
const MESSAGE_ONLY = new Set(['toast', 'toast.success', 'toast.info', 'toast.error', 'toast.warning', 'toast.show', 't', 'tr', 'close', 'guard', 'alert', 'console.log', 'e.stopPropagation', 'e.preventDefault', 'event.stopPropagation', 'event.preventDefault'])

function calleeName(expr: ts.Expression): string {
  if (ts.isIdentifier(expr)) return expr.text
  if (ts.isPropertyAccessExpression(expr)) return `${calleeName(expr.expression)}.${expr.name.text}`
  return '?'
}

/** Returns the names of every call made in the handler (including nested callbacks). */
function callsIn(node: ts.Node): string[] {
  const out: string[] = []
  const visit = (n: ts.Node) => {
    if (ts.isCallExpression(n)) out.push(calleeName(n.expression))
    /* Any assignment, `new`, `await` of something, or a non-call statement is real work too. */
    if (ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.EqualsToken) out.push('=')
    if (ts.isNewExpression(n)) out.push('new')
    ts.forEachChild(n, visit)
  }
  visit(node)
  return out
}

interface Finding { file: string; line: number; text: string }

function scan(file: string, source: string): Finding[] {
  const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const found: Finding[] = []
  const visit = (n: ts.Node) => {
    if (ts.isJsxAttribute(n) && /^on[A-Z]/.test(n.name.getText(sf)) && n.initializer && ts.isJsxExpression(n.initializer) && n.initializer.expression) {
      const fn = n.initializer.expression
      if (ts.isArrowFunction(fn) || ts.isFunctionExpression(fn)) {
        const calls = callsIn(fn.body)
        const hasMessage = calls.some((c) => c === 'toast' || c.startsWith('toast.') || c === 'alert')
        if (hasMessage && calls.every((c) => MESSAGE_ONLY.has(c))) {
          const { line } = sf.getLineAndCharacterOfPosition(n.getStart(sf))
          found.push({ file, line: line + 1, text: n.getText(sf).replace(/\s+/g, ' ').slice(0, 140) })
        }
      }
    }
    ts.forEachChild(n, visit)
  }
  visit(sf)
  return found
}

let failures = 0
function ok(name: string, cond: boolean, detail = '') {
  console.log(`  ${cond ? 'OK  ' : 'FAIL'} ${name}${cond || !detail ? '' : `\n       ${detail}`}`)
  if (!cond) failures++
}

/* ---- 1. self-test on the pre-Round-4 fakes (verbatim from main e141590) ---- */
console.log('1. detector recognises the old fake buttons')
const FAKES = `
const a = <>
  <Button variant="primary" icon="download" onClick={() => guard('data.export', () => toast(t('detail.exportedPdf', 'Company record exported as PDF')))}>x</Button>
  <button className="menu__item" onClick={() => { close(); toast(t('detail.shareCopied', 'Share link copied to clipboard')) }}>x</button>
  <button className="tag-add" onClick={() => toast(t('detail.tagEditorOpened'))}>x</button>
  <Button variant="primary" icon="check" onClick={() => guard('settings.organization.manage', () => toast(t('settings.saved')))}>x</Button>
  <Switch onChange={() => toast.success(t('settings.saved'))} />
</>`
const REAL = `
const b = <>
  <button className="menu__item" onClick={() => { close(); duplicateCompany(company.id); toast(t('list.duplicatedOne', 'Record duplicated')) }}>x</button>
  <Button onClick={() => { setAppearance({ ...DEFAULT_APPEARANCE }); toast(t('settings.saved')) }}>x</Button>
  <Button onClick={() => guard('data.export', () => exportSummary('xlsx'))}>x</Button>
  <Button onClick={() => toast({ title: t('x'), action: { label: t('undo'), onClick: () => restoreCompanies(ids) } })}>x</Button>
  <Button onClick={() => { flag = true; toast(t('saved')) }}>x</Button>
</>`
const fakeHits = scan('fixture-fake.tsx', FAKES)
ok('all 5 fake handlers are flagged', fakeHits.length === 5, JSON.stringify(fakeHits))
const realHits = scan('fixture-real.tsx', REAL)
ok('handlers that do real work are not flagged', realHits.length === 0, JSON.stringify(realHits))

/* ---- 2. the app itself ---- */
console.log('2. no message-only handlers in src/')
/* Optional argument: another source folder (e.g. an old checkout) to scan instead. */
const root = process.argv[2] ? path.resolve(process.argv[2]) : path.resolve(path.dirname(new URL(import.meta.url).pathname), '../src')
const files: string[] = []
const walk = (dir: string) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) walk(p)
    else if (/\.tsx$/.test(e.name)) files.push(p)
  }
}
walk(root)
const hits = files.flatMap((f) => scan(path.relative(root, f), fs.readFileSync(f, 'utf8')))
ok(`${files.length} component files scanned, 0 fake handlers`, hits.length === 0, hits.map((h) => `${h.file}:${h.line}  ${h.text}`).join('\n       '))

if (failures) {
  console.error(`\nFAIL no fake buttons: ${failures} check(s) failed`)
  process.exit(1)
}
console.log('\nPASS no fake buttons')
