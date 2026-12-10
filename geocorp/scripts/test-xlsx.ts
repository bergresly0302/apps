/* XLSX writer/reader: the workbook must be one Excel opens WITHOUT the
   "We found a problem with some content" repair prompt, and re-import must
   read files Excel itself saved (self-closing cells, other sheet names). */
import { readZip, createZip } from '../src/lib/zip.ts'
import { toXlsx, parseXlsx, XLSX_CELL_MAX } from '../src/lib/spreadsheet.ts'

let failures = 0
const ok = (cond: boolean, label: string) => {
  if (cond) console.log('  OK ' + label)
  else { failures++; console.error('  FAIL ' + label) }
}
const dec = new TextDecoder()

console.log('1. package structure')
const rows = [
  ['Name', 'Note', 'Employees', 'Attachments'],
  ['Acme \u0001\u000B\uFFFEbell', 'x'.repeat(40000), 12, 'images/شركة الرياض #1.jpg'],
  ['Globex', '', 7, null],
]
const blob = toXlsx(rows, 'Companies: 2026/12 [all]', { col: 3, cells: [null, 'images/شركة الرياض #1.jpg', null] })
const parts = await readZip(await blob.arrayBuffer())
const part = (n: string) => dec.decode(parts.get(n)!.data)
const wbRels = part('xl/_rels/workbook.xml.rels')
ok(/relationships\/styles" Target="styles\.xml"/.test(wbRels), 'styles part is LINKED from the workbook (the cause of the repair prompt)')
const sheet = part('xl/worksheets/sheet1.xml')
const maxStyle = Math.max(...[...sheet.matchAll(/ s="(\d+)"/g)].map((m) => Number(m[1])))
const xfCount = Number(/<cellXfs count="(\d+)"/.exec(part('xl/styles.xml'))![1])
ok(maxStyle < xfCount, `every cell style id exists (max s=${maxStyle}, ${xfCount} cellXfs)`)
ok(!/theme=/.test(part('xl/styles.xml')), 'no theme colour references without a theme part')
const ct = part('[Content_Types].xml')
ok([...parts.keys()].filter((n) => n.endsWith('.xml') && !n.startsWith('[')).every((n) => ct.includes(`/${n}`)), 'every XML part has a content type override')
ok(!/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/.test(sheet), 'XML-illegal characters stripped')
const longest = Math.max(...[...sheet.matchAll(/<t xml:space="preserve">([^<]*)<\/t>/g)].map((m) => m[1].length))
ok(longest <= XLSX_CELL_MAX, `cell text within Excel's 32,767 limit (${longest})`)
const sheetRels = part('xl/worksheets/_rels/sheet1.xml.rels')
const target = /Target="([^"]+)"/.exec(sheetRels)?.[1] ?? ''
ok(sheet.includes('<hyperlink ref="D2"') && /TargetMode="External"/.test(sheetRels), 'attachment cell is an external hyperlink')
ok(target.startsWith('images/%D8') && target.includes('%23'), `hyperlink target is a valid relative URI (${target.slice(0, 40)}…)`)
ok(sheet.includes('images/شركة الرياض #1.jpg'), 'attachment paths remain visible as cell text')
const sheetName = /<sheet name="([^"]+)"/.exec(part('xl/workbook.xml'))![1]
ok(sheetName.length <= 31 && !/[:\\/?*[\]]/.test(sheetName), `sheet name valid for Excel ("${sheetName}")`)
const order = ['<dimension', '<sheetViews', '<sheetFormatPr', '<cols', '<sheetData', '</worksheet>'].map((t) => sheet.indexOf(t))
ok(order.every((v, i) => v >= 0 && (i === 0 || v > order[i - 1])), 'worksheet children in schema order')

console.log('2. round trip')
const back = await parseXlsx(await blob.arrayBuffer())
ok(back[1][0] === 'Acme bell' && back[1][2] === '12' && back[2][0] === 'Globex', 'values read back')

console.log('3. Excel-saved workbook (self-closing cells, shared strings, renamed sheet)')
const enc = new TextEncoder()
const excelLike = createZip([
  { name: 'xl/workbook.xml', data: enc.encode('<workbook xmlns:r="r"><sheets><sheet name="Data" sheetId="3" r:id="rId7"/></sheets></workbook>') },
  { name: 'xl/_rels/workbook.xml.rels', data: enc.encode('<Relationships><Relationship Id="rId7" Type="x/worksheet" Target="worksheets/sheet3.xml"/></Relationships>') },
  { name: 'xl/sharedStrings.xml', data: enc.encode('<sst><si><t>Name</t></si><si><r><t>Ac</t></r><r><t xml:space="preserve">me</t></r><rPh><t>ignored</t></rPh></si><si><t>City</t></si></sst>') },
  { name: 'xl/worksheets/sheet3.xml', data: enc.encode('<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" s="2"/><c r="C1" t="s"><v>2</v></c></row><row r="2"><c r="A2" t="s"><v>1</v></c><c r="B2" s="4"/><c r="C2" t="str"><v>Sofia</v></c><c r="D2" t="b"><v>1</v></c></row></sheetData></worksheet>') },
])
const parsed = await parseXlsx(await excelLike.arrayBuffer())
ok(parsed[0][2] === 'City' && parsed[1][2] === 'Sofia', `self-closing cells don't shift columns (${JSON.stringify(parsed[1])})`)
ok(parsed[1][0] === 'Acme', 'rich-text shared string joined, phonetic run ignored')
ok(parsed[1][3] === 'TRUE', 'boolean cell')

console.log(failures === 0 ? 'ALL PASS' : failures + ' FAILURE(S)')
process.exit(failures === 0 ? 0 : 1)
