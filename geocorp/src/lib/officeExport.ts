/**
 * Office export — Word (.docx) and PowerPoint (.pptx).
 *
 * Both formats are valid OOXML packages built as ZIP archives (reusing the
 * project's existing ZIP writer). No runtime library is required.
 *
 * == Word (.docx) — one company per page ============================
 * Each company occupies its own page: a page break separates them.
 * Layout per company:
 *   - Header: company name (large, bold, accent colour)
 *   - Logo image (inline, centred)
 *   - A two-column table of selected fields
 *   - Notes/importance/type/category lines
 *
 * == PowerPoint (.pptx) — one company per slide =====================
 * Each company occupies one slide using a simple title + content layout.
 * Layout per slide:
 *   - Title: company name
 *   - Logo image (left)
 *   - Text box with selected fields (right)
 *
 * Both formats:
 *  - Respect the selected fields (same as CSV/XLSX/JSON).
 *  - Apply all active filters (caller passes the already-filtered list).
 *  - Exclude internal_description (spec §9.2).
 *  - Include the main/logo image where available.
 *  - Attachment hyperlinks are NOT a PowerPoint/Word feature — the spec's
 *    hyperlink requirement (§9.1) applies to Excel only.
 *  - Column headers and labels are localised to the current interface language.
 */

import type { Company } from './types'
import { createZip, entryToDataUrl } from './zip'
import { imageNameBase, slugNamePart } from './dataExchange'
import { currentLang, loadLanguage, translate } from './i18n'
import type { CustomFieldDef } from './customFields'
import type { ImagePlan, ImageNaming } from './dataExchange'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const tx = (key: string, fallback: string, vars?: Record<string, string | number>) =>
  translate(currentLang(), key, vars, fallback)

function escXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function escXmlAttr(s: string): string {
  return escXml(s).replace(/\t/g, '&#9;')
}

/** Chunk a string into <w:t> runs, breaking long runs for compatibility. */
function xmlText(s: string): string {
  if (!s) return ''
  // Keep simple strings inline; break only when needed.
  if (s.length <= 1000) return escXml(s)
  const chunks: string[] = []
  for (let i = 0; i < s.length; i += 900) chunks.push(escXml(s.slice(i, i + 900)))
  return chunks.join('')
}

// ---------------------------------------------------------------------------
// DOCX — Word document
// ---------------------------------------------------------------------------

/** Build a .docx with one company per page. */
export async function buildDocx(
  companies: Company[],
  fields: string[],
  fieldDefs: CustomFieldDef[],
  imagePlan?: ImagePlan,
  naming?: ImageNaming,
): Promise<{ blob: Blob; filename: string }> {
  await loadLanguage('ar').catch(() => undefined)

  const lang = currentLang()
  const entries: { name: string; data: Uint8Array }[] = []

  // ---- [Content_Types].xml ----
  entries.push({
    name: '[Content_Types].xml',
    data: new TextEncoder().encode(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
      `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
      `<Default Extension="xml" ContentType="application/xml"/>` +
      `<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>` +
      `<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>` +
      `<Override PartName="/word/_rels/document.xml.rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
      `<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>` +
      `<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>` +
      `</Types>`,
    ),
  })

  // ---- _rels/.rels ----
  entries.push({
    name: '_rels/.rels',
    data: new TextEncoder().encode(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
      `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>` +
      `<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>` +
      `<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>` +
      `</Relationships>`,
    ),
  })

  // ---- docProps/core.xml ----
  const created = new Date().toISOString()
  entries.push({
    name: 'docProps/core.xml',
    data: new TextEncoder().encode(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties"` +
      ` xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/"` +
      ` xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">` +
      `<dc:title>${escXml(tx('export.datasetName', 'GeoCorp companies'))}</dc:title>` +
      `<dc:creator>GeoCorp GIS</dc:creator>` +
      `<dcterms:created xsi:type="dcterms:W3CDTF">${escXml(created)}</dcterms:created>` +
      `<dcterms:modified xsi:type="dcterms:W3CDTF">${escXml(created)}</dcterms:modified>` +
      `</cp:coreProperties>`,
    ),
  })

  // ---- docProps/app.xml ----
  entries.push({
    name: 'docProps/app.xml',
    data: new TextEncoder().encode(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties">` +
      `<Application>GeoCorp GIS</Application>` +
      `<Company>${escXml(tx('app.org', 'Acme Holding'))}</Company>` +
      `</Properties>`,
    ),
  })

  // ---- word/styles.xml (minimal but valid) ----
  entries.push({
    name: 'word/styles.xml',
    data: new TextEncoder().encode(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">` +
      `<w:style w:type="paragraph" w:styleId="Normal">` +
      `<w:name w:val="Normal"/>` +
      `<w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:sz w:val="22"/></w:rPr>` +
      `<w:pPr><w:spacing w:after="60" w:line="276" w:lineRule="auto"/></w:pPr>` +
      `</w:style>` +
      `<w:style w:type="paragraph" w:styleId="Heading1">` +
      `<w:name w:val="heading 1"/>` +
      `<w:basedOn w:val="Normal"/>` +
      `<w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:b/><w:sz w:val="32"/></w:rPr>` +
      `<w:pPr><w:keepNext/><w:spacing w:before="240" w:after="120"/></w:pPr>` +
      `</w:style>` +
      `<w:style w:type="paragraph" w:styleId="CompanyHeader">` +
      `<w:name w:val="Company header"/>` +
      `<w:basedOn w:val="Normal"/>` +
      `<w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:b/><w:sz w:val="36"/><w:color w:val="1F4E79"/></w:rPr>` +
      `<w:pPr><w:jc w:val="center"/><w:spacing w:after="120"/></w:pPr>` +
      `</w:style>` +
      `<w:style w:type="paragraph" w:styleId="CompanyField">` +
      `<w:name w:val="Company field"/>` +
      `<w:basedOn w:val="Normal"/>` +
      `<w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:sz w:val="22"/></w:rPr>` +
      `</w:style>` +
      `<w:style w:type="table" w:styleId="TableGrid">` +
      `<w:name w:val="Table Grid"/>` +
      `<w:basedOn w:val="TableNormal"/>` +
      `<w:tblPr><w:tblBorders>` +
      `<w:top w:val="single" w:sz="4" w:space="0" w:color="BFBFBF"/>` +
      `<w:left w:val="single" w:sz="4" w:space="0" w:color="BFBFBF"/>` +
      `<w:bottom w:val="single" w:sz="4" w:space="0" w:color="BFBFBF"/>` +
      `<w:right w:val="single" w:sz="4" w:space="0" w:color="BFBFBF"/>` +
      `<w:insideH w:val="single" w:sz="4" w:space="0" w:color="BFBFBF"/>` +
      `<w:insideV w:val="single" w:sz="4" w:space="0" w:color="BFBFBF"/>` +
      `</w:tblBorders></w:tblPr>` +
      `</w:style>` +
      `</w:styles>`,
    ),
  })

  // ---- word/_rels/document.xml.rels ----
  // Count images we'll embed
  const imageEntries: { name: string; data: Uint8Array }[] = []
  let imageId = 1

  for (const c of companies) {
    const logoSrc = c.logo?.src
    const primaryId = (c as unknown as { primaryPhotoId?: string | null }).primaryPhotoId ?? null
    const primaryPhoto = primaryId ? c.photos.find((p) => p.id === primaryId) ?? null : null
    const coverSrc = logoSrc ?? (primaryPhoto?.src ?? null)
    if (coverSrc) {
      const ext = /\.(png|jpe?g|webp|gif)$/i.exec(c.logo?.name ?? primaryPhoto?.name ?? '')?.[1]?.toLowerCase() ?? 'png'
      const dataUrl = coverSrc.startsWith('data:') ? coverSrc : await entryToDataUrl({ name: `logo-${c.id}.${ext}`, data: new Uint8Array(0) })
      // Only data URLs work here; real deployments resolve via /api/files — skip if not inline.
      if (coverSrc.startsWith('data:')) {
        imageEntries.push({ name: `word/media/image${imageId}.${ext}`, data: new Uint8Array(0) })
        // We'll fill image data later
      }
      imageId++
    }
  }

  const relsParts: string[] = []
  relsParts.push(
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
    `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>`,
  )
  let imgRelIdx = 1
  for (const c of companies) {
    const logoSrc = c.logo?.src
    const primaryId = (c as unknown as { primaryPhotoId?: string | null }).primaryPhotoId ?? null
    const primaryPhoto = primaryId ? c.photos.find((p) => p.id === primaryId) ?? null : null
    const coverSrc = logoSrc ?? (primaryPhoto?.src ?? null)
    if (coverSrc?.startsWith('data:')) {
      const ext = /\.(png|jpe?g|webp|gif)$/i.exec(c.logo?.name ?? primaryPhoto?.name ?? '')?.[1]?.toLowerCase() ?? 'png'
      relsParts.push(
        `<Relationship Id="rId${imgRelIdx + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/image${imgRelIdx}.${ext}"/>`,
      )
      imgRelIdx++
    }
  }
  relsParts.push(`</Relationships>`)
  entries.push({ name: 'word/_rels/document.xml.rels', data: new TextEncoder().encode(relsParts.join('')) })

  // ---- word/document.xml (the content) ----
  const docParts: string[] = []
  docParts.push(
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"` +
    ` xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"` +
    ` xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"` +
    ` xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"` +
    ` xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006">`,
  )

  docParts.push(`<w:body>`)

  let imgCounter = 0
  for (let ci = 0; ci < companies.length; ci++) {
    const c = companies[ci]
    const logoSrc = c.logo?.src
    const primaryId = (c as unknown as { primaryPhotoId?: string | null }).primaryPhotoId ?? null
    const primaryPhoto = primaryId ? c.photos.find((p) => p.id === primaryId) ?? null : null
    const coverSrc = logoSrc ?? (primaryPhoto?.src ?? null)
    const coverName = c.logo?.name ?? primaryPhoto?.name ?? ''
    const ext = /\.(png|jpe?g|webp|gif)$/i.exec(coverName)?.[1]?.toLowerCase() ?? 'png'

    // ---- Company header ----
    docParts.push(`<w:p><w:pPr><w:pStyle w:val="CompanyHeader"/></w:pPr>`)
    docParts.push(`<w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:b/><w:sz w:val="36"/></w:rPr>`)
    docParts.push(`<w:t xml:space="preserve">${xmlText(c.name)}</w:t></w:r>`)
    docParts.push(`</w:p>`)

    // ---- Logo image (if present) ----
    if (coverSrc?.startsWith('data:')): {
      imgCounter++
      const imageId = `rId${imgCounter + 1}`
      const imageExt = ext
      docParts.push(
        `<w:p><w:pPr><w:jc w:val="center"/><w:spacing w:after="120"/></w:pPr>` +
        `<w:r>` +
        `<w:drawing>` +
        `<wp:inline distT="0" distB="0" distL="0" distR="0">` +
        `<wp:extent cx="${Math.round(1800000)}" cy="${Math.round(1200000)}"/>` +
        `<wp:effectExtent l="0" t="0" r="0" b="0"/>` +
        `<wp:docPr id="${imgCounter}" name="Logo ${escXml(c.name)}"/>` +
        `<wp:cNvGraphicFramePr/>` +
        `<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">` +
        `<a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">` +
        `<pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">` +
        `<pic:nvPicPr><pic:cNvPr id="${imgCounter}" name="Logo ${escXml(c.name)}"/><pic:cNvPicSpPr/></pic:nvPicPr>` +
        `<pic:blipFill><a:blip r:embed="${imageId}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>` +
        `<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${Math.round(1800000)}" cy="${Math.round(1200000)}"/></a:xfrm>` +
        `<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>` +
        `</pic:pic>` +
        `</a:graphicData>` +
        `</a:graphic>` +
        `</wp:inline>` +
        `</w:drawing>` +
        `</w:r>` +
        `</w:p>`,
      )
      // Store image data
      const base64 = coverSrc.slice(coverSrc.indexOf(',') + 1)
      const binary = atob(base64)
      const bytes = new Uint8Array(binary.length)
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
      imageEntries.push({ name: `word/media/image${imgCounter}.${imageExt}`, data: bytes })
    }

    // ---- Field table ----
    const tableFields = fields.filter((f) => f !== 'id' && f !== 'name' && f !== 'password')
    if (tableFields.length) {
      docParts.push(`<w:p><w:pPr><w:spacing w:before="200" w:after="60"/></w:pPr>`)
      docParts.push(`<w:r><w:rPr><w:b/><w:sz w:val="24"/></w:rPr><w:t>${escXml(tx('detail.overview', 'Overview'))}</w:t></w:r>`)
      docParts.push(`</w:p>`)

      docParts.push(`<w:tbl>`)
      docParts.push(`<w:tblPr><w:tblStyle w:val="TableGrid"/><w:tblW w:w="5000" w:type="pct"/><w:tblBorders>`)
      docParts.push(`<w:top w:val="single" w:sz="4" w:space="0" w:color="BFBFBF"/><w:left w:val="single" w:sz="4" w:space="0" w:color="BFBFBF"/>`)
      docParts.push(`<w:bottom w:val="single" w:sz="4" w:space="0" w:color="BFBFBF"/><w:right w:val="single" w:sz="4" w:space="0" w:color="BFBFBF"/>`)
      docParts.push(`<w:insideH w:val="single" w:sz="4" w:space="0" w:color="BFBFBF"/><w:insideV w:val="single" w:sz="4" w:space="0" w:color="BFBFBF"/>`)
      docParts.push(`</w:tblBorders></w:tblPr>`)
      docParts.push(`<w:tblGrid><w:gridCol w:w="2500"/><w:gridCol w:w="2500"/></w:tblGrid>`)

      for (let ri = 0; ri < tableFields.length; ri += 2) {
        docParts.push(`<w:tr>`)
        for (let col = 0; col < 2; col++) {
          const fi = ri + col
          const fKey = tableFields[fi]
          const label = fKey ? tx(`export.col.${fKey}`, fKey) : ''
          const value = fKey ? formatFieldValueForDocx(c, fKey, fieldDefs) : ''
          const isEven = (ri + col) % 2 === 0
          docParts.push(`<w:tc><w:tcPr><w:tcW w:w="2500" w:type="dxa"/><w:shd ${isEven ? 'w:fill="F2F7FB"' : 'w:fill="FFFFFF"'} w:val="clear"/></w:tcPr>`)
          docParts.push(`<w:p><w:pPr><w:spacing w:before="40" w:after="40"/></w:pPr>`)
          docParts.push(`<w:r><w:rPr><w:b/><w:sz w:val="20"/></w:rPr><w:t xml:space="preserve">${escXml(label)}: </w:t></w:r>`)
          docParts.push(`<w:r><w:rPr><w:sz w:val="20"/></w:rPr><w:t xml:space="preserve">${xmlText(value)}</w:t></w:r>`)
          docParts.push(`</w:p></w:tc>`)
        }
        docParts.push(`</w:tr>`)
      }
      docParts.push(`</w:tbl>`)
    }

    // ---- Notes line ----
    if (c.note) {
      docParts.push(`<w:p><w:pPr><w:spacing w:before="120" w:after="60"/></w:pPr>`)
      docParts.push(`<w:r><w:rPr><w:i/><w:sz w:val="22"/></w:rPr><w:t xml:space="preserve">${escXml(tx('common.notes', 'Notes'))}: ${xmlText(c.note)}</w:t></w:r>`)
      docParts.push(`</w:p>`)
    }

    // ---- Classification line (category / importance / type / status) ----
    const cat = c.categoryId ? tx(`cat.${c.categoryId}`, c.categoryId) : ''
    const imp = c.importance ? tx(`importance.${c.importance}`, c.importance) : ''
    const typ = c.type ? tx(`type.${c.type}`, c.type) : ''
    const st = c.statusId ? tx(`status.${c.statusId}`, c.statusId) : ''
    const classParts = [cat, imp, typ, st].filter(Boolean)
    if (classParts.length) {
      docParts.push(`<w:p><w:pPr><w:spacing w:before="60" w:after="60"/></w:pPr>`)
      docParts.push(`<w:r><w:rPr><w:sz w:val="22"/></w:rPr><w:t xml:space="preserve">${classParts.join(' · ')}</w:t></w:r>`)
      docParts.push(`</w:p>`)
    }

    // ---- Page break between companies (not after the last) ----
    if (ci < companies.length - 1) {
      docParts.push(`<w:p><w:r><w:br w:type="page"/></w:r></w:p>`)
    }
  }

  docParts.push(`<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="720" w:footer="720"/></w:sectPr>`)
  docParts.push(`</w:body>`)
  docParts.push(`</w:document>`)

  entries.push({ name: 'word/document.xml', data: new TextEncoder().encode(docParts.join('')) })

  // Add image entries to the ZIP
  for (const ie of imageEntries) {
    entries.push(ie)
  }

  const stamp = new Date().toISOString().slice(0, 10)
  const filename = `geocorp-companies-${stamp}.docx`
  return { blob: createZip(entries), filename }
}

function formatFieldValueForDocx(
  c: Company,
  key: string,
  defs: CustomFieldDef[],
): string {
  // Built-in fields
  switch (key) {
    case 'summary': return c.summary
    case 'description': return c.description
    case 'categoryId': return c.categoryId ? tx(`cat.${c.categoryId}`, c.categoryId) : ''
    case 'statusId': return c.statusId ? tx(`status.${c.statusId}`, c.statusId) : ''
    case 'importance': return c.importance ? tx(`importance.${c.importance}`, c.importance) : ''
    case 'type': return c.type ? tx(`type.${c.type}`, c.type) : ''
    case 'note': return c.note
    case 'number': return c.number
    case 'serialNumber': return c.serialNumber
    case 'registerCode': return c.registerCode
    case 'governorate': return c.governorate
    case 'city': return c.city
    case 'region': return c.region
    case 'country': return c.country
    case 'address': return c.address
    case 'lat': return c.lat != null ? c.lat.toFixed(6) : ''
    case 'lng': return c.lng != null ? c.lng.toFixed(6) : ''
    case 'email': return c.email
    case 'phone': return c.phone
    case 'website': return c.website
    case 'ipAddress': return c.ipAddress
    case 'username': return c.username
    case 'port': return c.port
    case 'employees': return String(c.employees)
    case 'revenue': return String(c.revenue)
    case 'healthScore': return `${c.healthScore}/100`
    case 'tags': return c.tags.join(', ')
    case 'createdAt': return c.createdAt
    case 'updatedAt': return c.updatedAt
    case 'logo': return c.logo?.name ?? ''
    default: {
      // Custom field
      const def = defs.find((d) => d.key === key)
      if (!def) return c.customFields?.[key] != null ? String(c.customFields[key]) : ''
      const v = c.customFields?.[key]
      if (v === null || v === undefined) return ''
      if (Array.isArray(v)) return v.join(', ')
      if (typeof v === 'object') return (v as { caption?: string; name?: string }).caption ?? (v as { name?: string }).name ?? ''
      return String(v)
    }
  }
}

// ---------------------------------------------------------------------------
// PPTX — PowerPoint presentation
// ---------------------------------------------------------------------------

/** Build a .pptx with one company per slide. */
export async function buildPptx(
  companies: Company[],
  fields: string[],
  fieldDefs: CustomFieldDef[],
  imagePlan?: ImagePlan,
  naming?: ImageNaming,
): Promise<{ blob: Blob; filename: string }> {
  await loadLanguage('ar').catch(() => undefined)

  const entries: { name: string; data: Uint8Array }[] = []

  // ---- [Content_Types].xml ----
  entries.push({
    name: '[Content_Types].xml',
    data: new TextEncoder().encode(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
      `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
      `<Default Extension="xml" ContentType="application/xml"/>` +
      `<Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>` +
      `<Override PartName="/ppt/slideLayout.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>` +
      `<Override PartName="/ppt/slideMaster.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>` +
      `<Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>` +
      `<Override PartName="/ppt/slides/slide1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>` +
      `<Override PartName="/ppt/slides/_rels/slide1.xml.rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
      `<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>` +
      `<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>` +
      `</Types>`,
    ),
  })

  // ---- _rels/.rels ----
  entries.push({
    name: '_rels/.rels',
    data: new TextEncoder().encode(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
      `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>` +
      `<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>` +
      `<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>` +
      `</Relationships>`,
    ),
  })

  // ---- ppt/presentation.xml ----
  entries.push({
    name: 'ppt/presentation.xml',
    data: new TextEncoder().encode(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<p:presentation xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"` +
      ` xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">` +
      `<p:sldIdLst>`,
      // We'll add slide entries programmatically
      `</p:sldIdLst>` +
      `<p:sldSz cx="9144000" cy="6858000"/>` +
      `<p:notesSz cx="6858000" cy="5143500"/>` +
      `<p:defaultTextStyle>` +
      `<a:lstStyle xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"/>` +
      `</p:defaultTextStyle>` +
      `</p:presentation>`,
    ),
  })

  // ---- ppt/slideMaster.xml ----
  entries.push({
    name: 'ppt/slideMaster.xml',
    data: new TextEncoder().encode(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<p:slideMaster xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"` +
      ` xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"` +
      ` xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"` +
      ` xmlns:ph="http://schemas.openxmlformats.org/presentationml/2006 PhanurbsPlaceholders">` +
      `<p:cSld><p:spTree></p:spTree></p:cSld>` +
      `<p:clrMapOvr><a:clrMap xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">` +
      `<a:srgbClr val="FFFFFF"><a:alpha val="100000"/></a:srgbClr>` +
      `</a:clrMap></p:clrMapOvr>` +
      `</p:slideMaster>`,
    ),
  })

  // ---- ppt/slideLayout.xml ----
  entries.push({
    name: 'ppt/slideLayout.xml',
    data: new TextEncoder().encode(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<p:slideLayout xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"` +
      ` xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"` +
      ` xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"` +
      ` xmlns:ph="http://schemas.openxmlformats.org/presentationml/2006/Placeholders">` +
      `<p:cSld><p:spTree/></p:cSld>` +
      `<p:clrMapOvr><a:clrMap xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">` +
      `<a:srgbClr val="FFFFFF"><a:alpha val="100000"/></a:srgbClr>` +
      `</a:clrMap></p:clrMapOvr>` +
      `</p:slideLayout>`,
    ),
  })

  // ---- ppt/theme/theme1.xml ----
  entries.push({
    name: 'ppt/theme/theme1.xml',
    data: new TextEncoder().encode(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"` +
      ` xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">` +
      `<a:themeElements>` +
      `<a:clrScheme name="Office">` +
      `<a:dk1><a:srgbClr val="1F4E79"/></a:dk1>` +
      `<a:lt1><a:srgbClr val="D6E4F0"/></a:lt1>` +
      `<a:dk2><a:srgbClr val="404040"/></a:dk2>` +
      `<a:lt2><a:srgbClr val="FFFFFF"/></a:lt2>` +
      `</a:clrScheme>` +
      `<a:fontScheme>` +
      `<a:majorFont><a:latin typeface="Calibri"/></a:majorFont>` +
      `<a:minorFont><a:latin typeface="Calibri"/></a:minorFont>` +
      `</a:fontScheme>` +
      `</a:themeElements>` +
      `<a:themeLst/>` +
      `</a:theme>`,
    ),
  })

  // ---- docProps ----
  const created = new Date().toISOString()
  entries.push({
    name: 'docProps/core.xml',
    data: new TextEncoder().encode(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties"` +
      ` xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/"` +
      ` xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">` +
      `<dc:title>${escXml(tx('export.datasetName', 'GeoCorp companies'))}</dc:title>` +
      `<dc:creator>GeoCorp GIS</dc:creator>` +
      `<dcterms:created xsi:type="dcterms:W3CDTF">${escXml(created)}</dcterms:created>` +
      `<dcterms:modified xsi:type="dcterms:W3CDTF">${escXml(created)}</dcterms:modified>` +
      `</cp:coreProperties>`,
    ),
  })
  entries.push({
    name: 'docProps/app.xml',
    data: new TextEncoder().encode(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties">` +
      `<Application>GeoCorp GIS</Application>` +
      `</Properties>`,
    ),
  })

  // ---- Build slides ----
  const slideEntries: { name: string; data: Uint8Array }[] = []
  const slideRels: { name: string; data: Uint8Array }[] = []
  let slideIndex = 0

  for (const c of companies) {
    slideIndex++
    const logoSrc = c.logo?.src
    const primaryId = (c as unknown as { primaryPhotoId?: string | null }).primaryPhotoId ?? null
    const primaryPhoto = primaryId ? c.photos.find((p) => p.id === primaryId) ?? null : null
    const coverSrc = logoSrc ?? (primaryPhoto?.src ?? null)
    const coverName = c.logo?.name ?? primaryPhoto?.name ?? ''
    const ext = /\.(png|jpe?g|webp|gif)$/i.exec(coverName)?.[1]?.toLowerCase() ?? 'png'
    const hasImage = coverSrc?.startsWith('data:')

    // ---- slideN.xml ----
    const sldParts: string[] = []
    sldParts.push(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<p:sld xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"` +
      ` xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"` +
      ` xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"` +
      ` xmlns:ph="http://schemas.openxmlformats.org/presentationml/2006/Placeholders">`,
    )

    // Slide layout reference
    sldParts.push(`<p:cSld><p:spTree>`)

    // ---- Slide background (white) ----
    sldParts.push(
      `<p:bg><p:bgPr><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill></p:bgPr></p:bg>`,
    )

    // ---- Title text box ----
    sldParts.push(
      `<p:sp>` +
      `<p:nvSpPr><p:cNvPr id="1" name="Title"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>` +
      `<p:spPr><a:xfrm><a:off x="0" y="274320"/><a:ext cx="9144000" cy="857160"/></a:xfrm>` +
      `<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>` +
      `<p:txBody><a:bodyPr/><a:lstStyle/><a:p>` +
      `<a:pPr algn="ctr"/>` +
      `<a:r><a:rPr lang="${currentLang() === 'ar' ? 'ar-SA' : 'en-US'}" sz="4000" b="1"><a:solidFill><a:srgbClr val="1F4E79"/></a:solidFill></a:rPr>` +
      `<a:t>${xmlText(c.name)}</a:t></a:r>` +
      `</a:p></p:txBody>` +
      `</p:sp>`,
    )

    // ---- Logo image (left side) ----
    if (hasImage): {
      slideIndex // already incremented
      const imgIndex = slideIndex
      const cx = 1800000
      const cy = 1200000
      sldParts.push(
        `<p:pic>` +
        `<p:nvPicPr><p:cNvPr id="2" name="Logo ${escXml(c.name)}"/><p:cNvPicPr/><p:nvPr/></p:nvPicPr>` +
        `<p:blipFill><a:blip r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></p:blipFill>` +
        `<p:spPr>` +
        `<a:xfrm><a:off x="457200" y="1200000"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm>` +
        `<a:prstGeom prst="rect"><a:avLst/></a:prstGeom>` +
        `<a:noFill/>` +
        `</p:spPr>` +
        `</p:pic>`,
      )
      // Image data
      const base64 = coverSrc!.slice(coverSrc!.indexOf(',') + 1)
      const binary = atob(base64)
      const bytes = new Uint8Array(binary.length)
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
      slideEntries.push({ name: `ppt/media/image${imgIndex}.${ext}`, data: bytes })
    }

    // ---- Content text box (right side) ----
    const contentX = hasImage ? 2600000 : 457200
    const contentW = hasImage ? 6096000 : 8229600
    const lines: string[] = []

    for (const fKey of fields) {
      if (fKey === 'id' || fKey === 'name' || fKey === 'password') continue
      const label = fKey ? tx(`export.col.${fKey}`, fKey) : ''
      const value = formatFieldValueForDocx(c, fKey, fieldDefs)
      if (!label || !value) continue
      lines.push(`${label}: ${value}`)
    }

    // Add category/importance/type/status summary
    const cat = c.categoryId ? tx(`cat.${c.categoryId}`, c.categoryId) : ''
    const imp = c.importance ? tx(`importance.${c.importance}`, c.importance) : ''
    const typ = c.type ? tx(`type.${c.type}`, c.type) : ''
    const st = c.statusId ? tx(`status.${c.statusId}`, c.statusId) : ''
    const classLine = [cat, imp, typ, st].filter(Boolean).join('  |  ')
    if (classLine) lines.push(classLine)

    const textContent = lines.join('\n')

    sldParts.push(
      `<p:sp>` +
      `<p:nvSpPr><p:cNvPr id="3" name="Content"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>` +
      `<p:spPr><a:xfrm><a:off x="${contentX}" y="2800000"/><a:ext cx="${contentW}" cy="3500000"/></a:xfrm>` +
      `<a:prstGeom prst="rect"><a:avLst/></a:prstGeom>` +
      `<a:noFill/>` +
      `</p:spPr>` +
      `<p:txBody>` +
      `<a:bodyPr wrap="square" rtlCol="${currentLang() === 'ar' ? '1' : '0'}"><a:noAutofit/></a:bodyPr>` +
      `<a:lstStyle/>` +
      `<a:p><a:pPr><a:marL w="180000"/><a:indent w="-180000"/></a:pPr>` +
      `<a:r><a:rPr lang="${currentLang() === 'ar' ? 'ar-SA' : 'en-US'}" sz="1800"><a:solidFill><a:srgbClr val="404040"/></a:solidFill></a:rPr>` +
      `<a:t>${xmlText(textContent)}</a:t></a:r>` +
      `</a:p>` +
      `</p:txBody>` +
      `</p:sp>`,
    )

    sldParts.push(`</p:spTree></p:cSld>`)
    sldParts.push(`</p:sld>`)

    const slideXml = sldParts.join('')
    entries.push({ name: `ppt/slides/slide${slideIndex}.xml`, data: new TextEncoder().encode(slideXml) })

    // ---- slideN.xml.rels ----
    const relsParts2: string[] = []
    relsParts2.push(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
      `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayout.xml"/>`,
    )
    if (hasImage) {
      relsParts2.push(
        `<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/image${slideIndex}.${ext}"/>`,
      )
    }
    relsParts2.push(`</Relationships>`)
    entries.push({ name: `ppt/slides/_rels/slide${slideIndex}.xml.rels`, data: new TextEncoder().encode(relsParts2.join('')) })
  }

  // Update presentation.xml with actual slide entries
  const sldIdList = companies.map((_, i) =>
    `<p:sldId id="${i + 2}" r:id="rId${i + 2}"/>`
  ).join('')
  const presXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<p:presentation xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"` +
    ` xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">` +
    `<p:sldIdLst>${sldIdList}</p:sldIdLst>` +
    `<p:sldSz cx="9144000" cy="6858000"/>` +
    `<p:notesSz cx="6858000" cy="5143500"/>` +
    `</p:presentation>`
  entries.push({ name: 'ppt/presentation.xml', data: new TextEncoder().encode(presXml) })

  // ---- presentation.xml.rels ----
  const presRels = companies.map((_, i) =>
    `<Relationship Id="rId${i + 2}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide${i + 1}.xml"/>`
  ).join('')
  entries.push({
    name: 'ppt/_rels/presentation.xml.rels',
    data: new TextEncoder().encode(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
      `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMaster.xml"/>` +
      `<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="theme/theme1.xml"/>` +
      presRels +
      `</Relationships>`,
    ),
  })

  const stamp = new Date().toISOString().slice(0, 10)
  const filename = `geocorp-companies-${stamp}.pptx`
  return { blob: createZip(entries), filename }
}
