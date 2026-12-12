/**
 * Spreadsheet and delimited-text codecs.
 *
 * - `toCsv` / `parseCsv`: RFC-4180 quoting, embedded newlines, BOM handling and
 *   `;`-delimited files (common in European exports).
 * - `toXlsx`: a valid single-sheet OOXML workbook built with the ZIP writer, so
 *   Excel, Numbers and LibreOffice open it with no library at runtime.
 * - `parseXlsx`: reads sheet1 back through the ZIP reader (shared + inline
 *   strings), which covers what other tools and our own exporter produce.
 */
import { createZip, readZip } from './zip'

const encoder = new TextEncoder()

/* ---------------------------------- CSV ----------------------------------- */
export function toCsv(rows: (string | number | null | undefined)[][], delimiter = ','): string {
  const cell = (value: string | number | null | undefined) => {
    const text = value === null || value === undefined ? '' : String(value)
    return /[",\n\r]|;/.test(text) || text.includes(delimiter)
      ? `"${text.replace(/"/g, '""')}"`
      : text
  }
  return rows.map((row) => row.map(cell).join(delimiter)).join('\r\n')
}

const CSV_YIELD_CHARS = 256 * 1024

/** Slice-based CSV scanner. It avoids appending one character at a time (which
 * makes large registries disproportionately expensive) and yields a progress
 * marker every 256 KiB so browser callers can keep rendering controls. */
function* scanCsv(text: string): Generator<number, string[][]> {
  const clean = text.replace(/^\ufeff/, '')
  const newline = clean.indexOf('\n')
  const firstLine = clean.slice(0, newline < 0 ? clean.length : newline)
  const delimiter = (firstLine.match(/;/g) ?? []).length > (firstLine.match(/,/g) ?? []).length ? ';' : ','
  const rows: string[][] = []
  let row: string[] = []
  let quoted = false
  let fieldStart = 0
  let chunkStart = 0
  let chunks: string[] | null = null
  let nextYield = CSV_YIELD_CHARS

  const valueUntil = (end: number) => {
    if (!chunks) return clean.slice(fieldStart, end).replace(/\r/g, '')
    chunks.push(clean.slice(chunkStart, end).replace(/\r/g, ''))
    const value = chunks.join('')
    chunks = null
    return value
  }

  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i]
    if (quoted) {
      if (ch === '"' && clean[i + 1] === '"') {
        chunks ??= []
        chunks.push(clean.slice(chunkStart, i), '"')
        i += 1
        chunkStart = i + 1
      } else if (ch === '"') {
        chunks ??= []
        chunks.push(clean.slice(chunkStart, i))
        quoted = false
        chunkStart = i + 1
      }
    } else if (ch === '"') {
      chunks ??= []
      chunks.push(clean.slice(fieldStart, i).replace(/\r/g, ''))
      quoted = true
      chunkStart = i + 1
    } else if (ch === delimiter) {
      row.push(valueUntil(i))
      fieldStart = i + 1
      chunkStart = fieldStart
    } else if (ch === '\n') {
      row.push(valueUntil(i))
      rows.push(row)
      row = []
      fieldStart = i + 1
      chunkStart = fieldStart
    }
    if (i >= nextYield) {
      yield i
      nextYield = i + CSV_YIELD_CHARS
    }
  }
  if (fieldStart < clean.length || row.length || chunks) {
    row.push(valueUntil(clean.length))
    rows.push(row)
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ''))
}

export function parseCsv(text: string): string[][] {
  const scanner = scanCsv(text)
  let step = scanner.next()
  while (!step.done) step = scanner.next()
  return step.value
}

/** Async variant used by the import UI to yield to paint/input on very large files. */
export async function parseCsvAsync(text: string, onProgress?: (ratio: number) => void): Promise<string[][]> {
  const scanner = scanCsv(text)
  while (true) {
    const step = scanner.next()
    if (step.done) return step.value
    onProgress?.(text.length ? Math.min(1, step.value / text.length) : 1)
    await new Promise<void>((resolve) => setTimeout(resolve, 0))
  }
}

/* --------------------------------- XLSX ----------------------------------- */
/** Excel's hard limit for the text in one cell. */
export const XLSX_CELL_MAX = 32767

/** Characters XML 1.0 forbids (C0 controls except TAB/LF/CR, lone surrogates,
 *  U+FFFE/U+FFFF). Excel refuses a workbook containing any of them and offers
 *  to "recover" it, so they are stripped from every value. */
const INVALID_XML = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g

export const xmlSafe = (value: string) => value.replace(INVALID_XML, '')

const esc = (value: string) =>
  xmlSafe(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** Cell text within Excel's limit — truncation is marked rather than silent. */
const cellText = (value: string): string => {
  const clean = xmlSafe(value)
  return clean.length <= XLSX_CELL_MAX ? clean : `${clean.slice(0, XLSX_CELL_MAX - 1)}…`
}

function columnName(index: number): string {
  let name = ''
  let n = index + 1
  while (n > 0) {
    const rem = (n - 1) % 26
    name = String.fromCharCode(65 + rem) + name
    n = Math.floor((n - 1) / 26)
  }
  return name
}

/** Excel sheet names: ≤ 31 chars, none of : \ / ? * [ ], not blank. */
const sheetNameSafe = (name: string) =>
  xmlSafe(name).replace(/[:\\/?*[\]]/g, ' ').replace(/^'+|'+$/g, '').trim().slice(0, 31) || 'Sheet1'

/** External hyperlinks: one column, one target per row (null = no link).
 * Used by the Attachments column to open the exported relative file path. */
export interface XlsxLinks {
  col: number
  cells: (string | null)[]
}

const XML_HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'

/**
 * Builds a one-sheet .xlsx workbook. Numbers stay numbers; the header row is
 * bold and frozen. Every part Excel resolves through relationships (styles,
 * document properties) is linked — an unlinked styles part makes Excel report
 * "We found a problem with some content" because cells reference style ids
 * that, from its point of view, don't exist.
 */
const linkTarget = (target: string): string => {
  /* OOXML external hyperlink targets are URIs. Preserve slashes so relative
     links resolve beside the workbook; encode spaces, Unicode, and # safely. */
  return target.split('/').map((segment) => encodeURIComponent(segment)).join('/')
}

export function toXlsx(rows: (string | number | null | undefined)[][], sheetName = 'Companies', links?: XlsxLinks | XlsxLinks[]): Blob {
  const width = rows.reduce((m, r) => Math.max(m, r.length), 0)
  const linkedRefs: { ref: string; target: string }[] = []
  const linksByColumn = new Map((Array.isArray(links) ? links : links ? [links] : []).map((link) => [link.col, link.cells]))
  const sheetRows = rows
    .map((row, r) => {
      const cells = row
        .map((value, c) => {
          const ref = `${columnName(c)}${r + 1}`
          const target = linksByColumn.get(c)?.[r] ?? null
          /* Style ids: 0 normal, 1 hyperlink, 2 bold header. */
          const styleId = r === 0 ? 2 : target ? 1 : 0
          const style = styleId ? ` s="${styleId}"` : ''
          if (value === null || value === undefined || value === '') return ''
          if (target) linkedRefs.push({ ref, target })
          if (typeof value === 'number') {
            return Number.isFinite(value) ? `<c r="${ref}"${style}><v>${value}</v></c>` : ''
          }
          return `<c r="${ref}" t="inlineStr"${style}><is><t xml:space="preserve">${esc(cellText(String(value)))}</t></is></c>`
        })
        .join('')
      return `<row r="${r + 1}">${cells}</row>`
    })
    .join('')

  const lastRef = `${columnName(Math.max(0, width - 1))}${Math.max(1, rows.length)}`
  const colWidths = Array.from({ length: width }, (_, c) => {
    let longest = 6
    for (let r = 0; r < Math.min(rows.length, 200); r++) {
      const v = rows[r][c]
      if (v !== null && v !== undefined) longest = Math.max(longest, String(v).length)
    }
    return `<col min="${c + 1}" max="${c + 1}" width="${Math.min(60, longest + 2)}" customWidth="1"/>`
  }).join('')

  const hyperlinksXml = linkedRefs.length
    ? `<hyperlinks>${linkedRefs.map((link, index) => `<hyperlink ref="${link.ref}" r:id="rId${index + 1}"/>`).join('')}</hyperlinks>`
    : ''
  const sheetRels = linkedRefs.length
    ? `${XML_HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${linkedRefs
        .map((link, index) => `<Relationship Id="rId${index + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="${esc(linkTarget(link.target))}" TargetMode="External"/>`)
        .join('')}</Relationships>`
    : null

  /* Element order is fixed by the schema: dimension, sheetViews, sheetFormatPr,
     cols, sheetData, …, hyperlinks. */
  const sheet = `${XML_HEAD}<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">`
    + `<dimension ref="A1:${lastRef}"/>`
    + `<sheetViews><sheetView workbookViewId="0">${rows.length > 1 ? '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>' : ''}</sheetView></sheetViews>`
    + `<sheetFormatPr defaultRowHeight="15"/>`
    + (width ? `<cols>${colWidths}</cols>` : '')
    + `<sheetData>${sheetRows}</sheetData>${hyperlinksXml}</worksheet>`

  const workbook = `${XML_HEAD}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">`
    + `<bookViews><workbookView/></bookViews><sheets><sheet name="${esc(sheetNameSafe(sheetName))}" sheetId="1" r:id="rId1"/></sheets></workbook>`

  const workbookRels = `${XML_HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">`
    + `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>`
    + `<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>`
    + `</Relationships>`

  const rootRels = `${XML_HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">`
    + `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>`
    + `<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>`
    + `<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>`
    + `</Relationships>`

  const contentTypes = `${XML_HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">`
    + `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>`
    + `<Default Extension="xml" ContentType="application/xml"/>`
    + `<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>`
    + `<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
    + `<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>`
    + `<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>`
    + `<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>`
    + `</Types>`

  /* No theme part ships, so fonts use explicit colours (a theme colour
     reference without a theme is another thing Excel "repairs"). */
  const styles = `${XML_HEAD}<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">`
    + `<fonts count="3"><font><sz val="11"/><color rgb="FF000000"/><name val="Calibri"/><family val="2"/></font>`
    + `<font><u/><sz val="11"/><color rgb="FF0563C1"/><name val="Calibri"/><family val="2"/></font>`
    + `<font><b/><sz val="11"/><color rgb="FF000000"/><name val="Calibri"/><family val="2"/></font></fonts>`
    + `<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>`
    + `<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>`
    + `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>`
    + `<cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>`
    + `<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>`
    + `<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs>`
    + `<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>`
    + `</styleSheet>`

  const now = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z')
  const core = `${XML_HEAD}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">`
    + `<dc:title>${esc(sheetNameSafe(sheetName))}</dc:title><dc:creator>GeoCorp GIS</dc:creator>`
    + `<dcterms:created xsi:type="dcterms:W3CDTF">${now}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${now}</dcterms:modified>`
    + `</cp:coreProperties>`
  const app = `${XML_HEAD}<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>GeoCorp GIS</Application></Properties>`

  const entries = [
    { name: '[Content_Types].xml', data: encoder.encode(contentTypes) },
    { name: '_rels/.rels', data: encoder.encode(rootRels) },
    { name: 'docProps/core.xml', data: encoder.encode(core) },
    { name: 'docProps/app.xml', data: encoder.encode(app) },
    { name: 'xl/workbook.xml', data: encoder.encode(workbook) },
    { name: 'xl/_rels/workbook.xml.rels', data: encoder.encode(workbookRels) },
    { name: 'xl/styles.xml', data: encoder.encode(styles) },
    { name: 'xl/worksheets/sheet1.xml', data: encoder.encode(sheet) },
    ...(sheetRels ? [{ name: 'xl/worksheets/_rels/sheet1.xml.rels', data: encoder.encode(sheetRels) }] : []),
  ]
  return createZip(entries)
}

const decodeXml = (value: string) =>
  value.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&')

/** Text of a shared/inline string item: its <t> runs, minus phonetic (<rPh>) runs. */
const runText = (xml: string) =>
  [...xml.replace(/<rPh\b[\s\S]*?<\/rPh>/g, '').matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => decodeXml(m[1])).join('')

/** Path of the first worksheet, resolved through workbook.xml + its rels
 *  (Excel/Numbers/Google Sheets don't always call it sheet1.xml). */
const firstSheetPath = (entries: Map<string, { data: Uint8Array }>, decoder: TextDecoder): string => {
  const fallback = 'xl/worksheets/sheet1.xml'
  const wb = entries.get('xl/workbook.xml')
  const rels = entries.get('xl/_rels/workbook.xml.rels')
  if (!wb || !rels) return fallback
  const rid = /<sheet\b[^>]*\br:id="([^"]+)"/.exec(decoder.decode(wb.data))?.[1]
  if (!rid) return fallback
  for (const m of decoder.decode(rels.data).matchAll(/<Relationship\b([^>]*)\/?>/g)) {
    const attrs = m[1]
    if (new RegExp(`\\bId="${rid.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`).test(attrs)) {
      const target = /\bTarget="([^"]+)"/.exec(attrs)?.[1]
      if (!target) break
      const path = target.startsWith('/') ? target.slice(1) : `xl/${target.replace(/^\.\//, '')}`
      return entries.has(path) ? path : fallback
    }
  }
  return fallback
}

/** Reads the first worksheet of an .xlsx file into rows of strings. */
export async function parseXlsx(buffer: ArrayBuffer, onProgress?: (ratio: number) => void): Promise<string[][]> {
  const entries = await readZip(buffer)
  const decoder = new TextDecoder()

  const sharedEntry = entries.get('xl/sharedStrings.xml')
  const shared: string[] = []
  if (sharedEntry) {
    const xml = decoder.decode(sharedEntry.data)
    let count = 0
    for (const match of xml.matchAll(/<si>([\s\S]*?)<\/si>|<si\/>/g)) {
      shared.push(match[1] ? runText(match[1]) : '')
      if (++count % 1000 === 0) {
        onProgress?.(xml.length ? 0.3 * ((match.index ?? 0) / xml.length) : 0.3)
        await new Promise<void>((resolve) => setTimeout(resolve, 0))
      }
    }
  }

  const sheetEntry = entries.get(firstSheetPath(entries, decoder))
  if (!sheetEntry) throw new Error('The workbook has no worksheet')
  const sheet = decoder.decode(sheetEntry.data)

  const rows: string[][] = []
  let rowCount = 0
  for (const rowMatch of sheet.matchAll(/<row\b[^>]*?(?:\/>|>([\s\S]*?)<\/row>)/g)) {
    const cells: string[] = []
    /* Cells are either <c …>…</c> or self-closing <c …/> (styled but empty —
       Excel writes these constantly; missing them shifts every later column). */
    for (const cellMatch of (rowMatch[1] ?? '').matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const attrs = cellMatch[1]
      const body = cellMatch[2] ?? ''
      const ref = /\br="([A-Z]+)\d+"/.exec(attrs)?.[1]
      if (ref) {
        /* Pad any skipped columns so cells land in the right place. */
        let index = 0
        for (const ch of ref) index = index * 26 + (ch.charCodeAt(0) - 64)
        while (cells.length < index - 1) cells.push('')
      }
      const type = /\bt="([^"]+)"/.exec(attrs)?.[1]
      const inline = /<is>([\s\S]*?)<\/is>/.exec(body)?.[1]
      const value = /<v>([\s\S]*?)<\/v>/.exec(body)?.[1]
      if (type === 's' && value !== undefined) cells.push(shared[Number(value)] ?? '')
      else if (inline !== undefined) cells.push(runText(inline))
      else if (type === 'b' && value !== undefined) cells.push(value === '1' ? 'TRUE' : 'FALSE')
      else cells.push(value !== undefined ? decodeXml(value) : '')
    }
    if (cells.some((c) => c !== '')) rows.push(cells)
    if (++rowCount % 500 === 0) {
      onProgress?.(0.3 + (sheet.length ? 0.4 * ((rowMatch.index ?? 0) / sheet.length) : 0.4))
      await new Promise<void>((resolve) => setTimeout(resolve, 0))
    }
  }
  onProgress?.(0.7)
  return rows
}
