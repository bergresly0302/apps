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

export function parseCsv(text: string): string[][] {
  const clean = text.replace(/^\ufeff/, '')
  const firstLine = clean.slice(0, clean.indexOf('\n') === -1 ? clean.length : clean.indexOf('\n'))
  const delimiter = (firstLine.match(/;/g) ?? []).length > (firstLine.match(/,/g) ?? []).length ? ';' : ','

  const rows: string[][] = []
  let row: string[] = []
  let value = ''
  let quoted = false

  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i]
    if (quoted) {
      if (ch === '"' && clean[i + 1] === '"') {
        value += '"'
        i += 1
      } else if (ch === '"') {
        quoted = false
      } else {
        value += ch
      }
      continue
    }
    if (ch === '"') {
      quoted = true
    } else if (ch === delimiter) {
      row.push(value)
      value = ''
    } else if (ch === '\n') {
      row.push(value)
      rows.push(row)
      row = []
      value = ''
    } else if (ch !== '\r') {
      value += ch
    }
  }
  if (value.length || row.length) {
    row.push(value)
    rows.push(row)
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ''))
}

/* --------------------------------- XLSX ----------------------------------- */
const esc = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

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

/** Optional hyperlinks to embed: one column, one target per row (null = no link).
 *  Used for the Attachments column — each record's cell opens its primary image. */
export interface XlsxLinks {
  col: number
  cells: (string | null)[]
}

/** Builds a one-sheet .xlsx workbook. Numbers stay numbers. */
export function toXlsx(rows: (string | number | null | undefined)[][], sheetName = 'Companies', links?: XlsxLinks): Blob {
  const linkTargets = links?.cells ?? []
  const linkRef = (r: number) => `${columnName(links!.col)}${r + 1}`
  const sheetRows = rows
    .map((row, r) => {
      const cells = row
        .map((value, c) => {
          const ref = `${columnName(c)}${r + 1}`
          const linked = links && c === links.col && Boolean(linkTargets[r])
          const style = linked ? ' s="1"' : ''
          if (value === null || value === undefined || value === '') return ''
          if (typeof value === 'number' && Number.isFinite(value)) return `<c r="${ref}"><v>${value}</v></c>`
          return `<c r="${ref}" t="inlineStr"${style}><is><t xml:space="preserve">${esc(String(value))}</t></is></c>`
        })
        .join('')
      return `<row r="${r + 1}">${cells}</row>`
    })
    .join('')

  const linkedRefs = links
    ? linkTargets.map((target, r) => (target ? { ref: linkRef(r), target } : null)).filter((x): x is { ref: string; target: string } => x !== null)
    : []
  const hyperlinksXml = linkedRefs.length
    ? `<hyperlinks>${linkedRefs.map((l, i) => `<hyperlink ref="${l.ref}" r:id="rId${i + 1}"/>`).join('')}</hyperlinks>`
    : ''
  const sheetRels = linkedRefs.length
    ? `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
${linkedRefs.map((l, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="${esc(l.target)}" TargetMode="External"/>`).join('\n')}
</Relationships>`
    : null

  const sheet = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<sheetData>${sheetRows}</sheetData>${hyperlinksXml}</worksheet>`

  const workbook = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<sheets><sheet name="${esc(sheetName)}" sheetId="1" r:id="rId1"/></sheets></workbook>`

  const workbookRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`

  const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`

  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`

  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<fonts count="2"><font><sz val="11"/><color theme="1"/><name val="Calibri"/></font><font><sz val="11"/><color rgb="FF0563C1"/><u/><name val="Calibri"/></font></fonts>
<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>
<borders count="1"><border/></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`

  const contentTypesWithStyles = contentTypes.replace(
    '</Types>',
    '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>',
  )

  const entries = [
    { name: '[Content_Types].xml', data: encoder.encode(contentTypesWithStyles) },
    { name: '_rels/.rels', data: encoder.encode(rootRels) },
    { name: 'xl/workbook.xml', data: encoder.encode(workbook) },
    { name: 'xl/_rels/workbook.xml.rels', data: encoder.encode(workbookRels) },
    { name: 'xl/worksheets/sheet1.xml', data: encoder.encode(sheet) },
    { name: 'xl/styles.xml', data: encoder.encode(styles) },
    ...(sheetRels ? [{ name: 'xl/worksheets/_rels/sheet1.xml.rels', data: encoder.encode(sheetRels) }] : []),
  ]
  return createZip(entries)
}

const decodeXml = (value: string) =>
  value.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&')

/** Reads the first worksheet of an .xlsx file into rows of strings. */
export async function parseXlsx(buffer: ArrayBuffer): Promise<string[][]> {
  const entries = await readZip(buffer)
  const decoder = new TextDecoder()

  const sharedEntry = entries.get('xl/sharedStrings.xml')
  const shared: string[] = []
  if (sharedEntry) {
    const xml = decoder.decode(sharedEntry.data)
    for (const match of xml.matchAll(/<si>([\s\S]*?)<\/si>/g)) {
      const text = [...match[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((m) => decodeXml(m[1])).join('')
      shared.push(text)
    }
  }

  const sheetEntry = entries.get('xl/worksheets/sheet1.xml')
  if (!sheetEntry) throw new Error('The workbook has no worksheet 1')
  const sheet = decoder.decode(sheetEntry.data)

  const rows: string[][] = []
  for (const rowMatch of sheet.matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)) {
    const cells: string[] = []
    for (const cellMatch of rowMatch[1].matchAll(/<c([^>]*)>([\s\S]*?)<\/c>/g)) {
      const attrs = cellMatch[1]
      const body = cellMatch[2]
      const ref = /r="([A-Z]+)\d+"/.exec(attrs)?.[1]
      if (ref) {
        /* Pad any skipped columns so cells land in the right place. */
        let index = 0
        for (const ch of ref) index = index * 26 + (ch.charCodeAt(0) - 64)
        while (cells.length < index - 1) cells.push('')
      }
      const isShared = /t="s"/.test(attrs)
      const inline = /<is>([\s\S]*?)<\/is>/.exec(body)?.[1]
      const value = /<v>([\s\S]*?)<\/v>/.exec(body)?.[1]
      if (isShared && value !== undefined) cells.push(shared[Number(value)] ?? '')
      else if (inline) cells.push([...inline.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((m) => decodeXml(m[1])).join(''))
      else cells.push(value !== undefined ? decodeXml(value) : '')
    }
    if (cells.some((c) => c !== '')) rows.push(cells)
  }
  return rows
}
