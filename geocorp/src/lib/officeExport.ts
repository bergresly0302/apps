import { createZip } from './zip'

const esc = (value: unknown) => String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;')
const textRun = (value: unknown, style = '') => `<w:r>${style ? `<w:rPr>${style}</w:rPr>` : ''}<w:t xml:space="preserve">${esc(value)}</w:t></w:r>`
type ReportRows = (string | number | null)[][]
export interface OfficeImage { name: string; data: Uint8Array }
const imageExt = (name: string) => /\.(png|gif|bmp|tiff?|jpe?g)$/i.exec(name)?.[1].toLowerCase().replace('jpg', 'jpeg') ?? 'jpeg'
const imageContentType = (ext: string) => ext === 'png' ? 'image/png' : ext === 'gif' ? 'image/gif' : ext === 'bmp' ? 'image/bmp' : ext.startsWith('tif') ? 'image/tiff' : 'image/jpeg'
const wordDrawing = (rid: string, index: number) => `<w:p><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="1000000" cy="700000"/><wp:docPr id="${index + 1}" name="Company primary image ${index + 1}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${index + 1}" name="Company image ${index + 1}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="1000000" cy="700000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`

/** Build an editable Word report with one company profile per page, mirroring the one-company-per-slide PowerPoint layout. */
export function toDocx(rows: ReportRows, title = 'GeoCorp company report', images: (OfficeImage | null)[] = []): Blob {
  const [header = [], ...records] = rows
  const namedColumn = header.findIndex((value) => /company name/i.test(String(value)))
  const nameIndex = namedColumn >= 0 ? namedColumn : Math.min(1, Math.max(0, header.length - 1))
  const media: OfficeImage[] = []
  const imageRefs: string[] = []
  const recordPages = records.map((record, recordIndex) => {
    const image = images[recordIndex] ?? null
    let imageMarkup = ''
    if (image) {
      const mediaIndex = media.push(image) - 1
      const rid = `rId${mediaIndex + 2}`
      imageRefs[mediaIndex] = rid
      imageMarkup = wordDrawing(rid, mediaIndex)
    }
    const companyName = String(record[nameIndex >= 0 ? nameIndex : 0] ?? `Record ${recordIndex + 1}`)
    const details = header.map((label, index) => `<w:tr><w:tc><w:tcPr><w:tcW w:w="3200" w:type="dxa"/><w:shd w:fill="EEF4F2"/></w:tcPr><w:p>${textRun(label, '<w:b/><w:color w:val="173B37"/><w:sz w:val="18"/>')}</w:p></w:tc><w:tc><w:tcPr><w:tcW w:w="9000" w:type="dxa"/></w:tcPr><w:p>${textRun(record[index] ?? '—', '<w:sz w:val="18"/>')}</w:p></w:tc></w:tr>`).join('')
    return `${recordIndex ? '<w:p><w:r><w:br w:type="page"/></w:r></w:p>' : ''}<w:p><w:pPr><w:pStyle w:val="Heading1"/><w:spacing w:after="160"/></w:pPr>${textRun(companyName)}</w:p>${imageMarkup}<w:tbl><w:tblPr><w:tblW w:w="0" w:type="auto"/><w:tblBorders><w:top w:val="single" w:sz="4" w:color="DCE5E2"/><w:left w:val="single" w:sz="4" w:color="DCE5E2"/><w:bottom w:val="single" w:sz="4" w:color="DCE5E2"/><w:right w:val="single" w:sz="4" w:color="DCE5E2"/><w:insideH w:val="single" w:sz="4" w:color="DCE5E2"/><w:insideV w:val="nil"/></w:tblBorders></w:tblPr><w:tblGrid><w:gridCol w:w="3200"/><w:gridCol w:w="9000"/></w:tblGrid>${details}</w:tbl>`
  }).join('')
  const document = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><w:body><w:p><w:pPr><w:pStyle w:val="Title"/><w:spacing w:after="100"/></w:pPr>${textRun(title)}</w:p><w:p><w:pPr><w:spacing w:after="320"/></w:pPr>${textRun(`${records.length} records · Generated ${new Date().toLocaleDateString()}`, '<w:color w:val="64748B"/><w:sz w:val="18"/>')}</w:p>${recordPages}<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="900" w:right="900" w:bottom="900" w:left="900"/></w:sectPr></w:body></w:document>`
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:rPr><w:rFonts w:ascii="Aptos" w:hAnsi="Aptos"/><w:sz w:val="20"/><w:color w:val="24333A"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:rPr><w:rFonts w:ascii="Aptos Display" w:hAnsi="Aptos Display"/><w:b/><w:sz w:val="36"/><w:color w:val="173B37"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:rPr><w:rFonts w:ascii="Aptos Display" w:hAnsi="Aptos Display"/><w:b/><w:sz w:val="30"/><w:color w:val="173B37"/></w:rPr></w:style></w:styles>`
  const mediaTypes = [...new Set(media.map((image) => imageExt(image.name)))].map((ext) => `<Default Extension="${ext}" ContentType="${imageContentType(ext)}"/>`).join('')
  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${mediaTypes}<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>`
  const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`
  const docRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>${media.map((image, i) => `<Relationship Id="${imageRefs[i]}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/image${i + 1}.${imageExt(image.name)}"/>`).join('')}</Relationships>`
  const entries = [
    { name: '[Content_Types].xml', data: new TextEncoder().encode(contentTypes) },
    { name: '_rels/.rels', data: new TextEncoder().encode(rels) },
    { name: 'word/document.xml', data: new TextEncoder().encode(document) },
    { name: 'word/styles.xml', data: new TextEncoder().encode(styles) },
    { name: 'word/_rels/document.xml.rels', data: new TextEncoder().encode(docRels) },
    ...media.map((image, i) => ({ name: `word/media/image${i + 1}.${imageExt(image.name)}`, data: image.data })),
  ]
  return createZip(entries)
}

const a = (value: unknown) => esc(value)
const shape = (id: number, name: string, x: number, y: number, cx: number, cy: number, value: string, title = false) => `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="${a(name)}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="${x}" y="${y}"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:solidFill><a:srgbClr val="${title ? '173B37' : 'FFFFFF'}"/></a:solidFill><a:ln><a:noFill/></a:ln></p:spPr><p:txBody><a:bodyPr wrap="square"/><a:lstStyle/>${value.split('\n').map((line) => `<a:p><a:pPr/><a:r><a:rPr lang="en-US" sz="${title ? '2200' : '1400'}" b="${title ? '1' : '0'}"><a:solidFill><a:srgbClr val="${title ? 'FFFFFF' : '24333A'}"/></a:solidFill><a:latin typeface="Aptos"/></a:rPr><a:t>${a(line)}</a:t></a:r><a:endParaRPr lang="en-US"/></a:p>`).join('')}</p:txBody></p:sp>`

const pptxPicture = (rid: string, index: number) => `<p:pic><p:nvPicPr><p:cNvPr id="4" name="Company primary image ${index + 1}"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr><a:xfrm><a:off x="8200000" y="1500000"/><a:ext cx="3500000" cy="3000000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>`

/** Build a compact editable PowerPoint: one record per slide (field groups split across slides if needed). */
export function toPptx(rows: ReportRows, title = 'GeoCorp company report', images: (OfficeImage | null)[] = []): Blob {
  const headers = rows[0] ?? []
  const items = rows.slice(1)
  const slides: string[] = []
  const slideImageTargets: (string | null)[] = []
  const media: OfficeImage[] = []
  const perSlide = 14
  items.forEach((record, recordIndex) => {
    const values = headers.map((header, i) => `${header}: ${record[i] ?? '—'}`)
    const chunks = Array.from({ length: Math.max(1, Math.ceil(values.length / perSlide)) }, (_, i) => values.slice(i * perSlide, (i + 1) * perSlide))
    chunks.forEach((chunk, chunkIndex) => {
      const slideTitle = `${record[headers.findIndex((h) => String(h).toLowerCase().includes('company name'))] ?? record[1] ?? `Record ${recordIndex + 1}`}${chunks.length > 1 ? ` · ${chunkIndex + 1}/${chunks.length}` : ''}`
      const content = chunk.map((line) => String(line).slice(0, 160)).join('\n') || 'No fields selected'
      const image = chunkIndex === 0 ? images[recordIndex] : null
      const imageTarget = image ? (media.push(image), `../media/image${media.length}.${imageExt(image.name)}`) : null
      const shapes = shape(2, 'Report title', 550000, 360000, 11200000, 900000, chunkIndex === 0 ? slideTitle : `${slideTitle} — continued`, true)
        + shape(3, 'Company details', 700000, 1500000, image ? 7000000 : 10900000, 5200000, content)
        + (image ? pptxPicture('rId2', recordIndex) : '')
      slides.push(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>${shapes}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`)
      slideImageTargets.push(imageTarget)
    })
  })
  if (!slides.length) {
    slides.push(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>${shape(2, 'Report title', 550000, 360000, 11200000, 900000, title, true)}${shape(3, 'Empty report', 700000, 1500000, 10900000, 1000000, 'No records match the selected criteria.')}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`)
    slideImageTargets.push(null)
  }
  const enc = (s: string) => new TextEncoder().encode(s)
  const slideOverrides = slides.map((_, i) => `<Override PartName="/ppt/slides/slide${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`).join('')
  const mediaTypes = [...new Set(media.map((image) => imageExt(image.name)))].map((ext) => `<Default Extension="${ext}" ContentType="${imageContentType(ext)}"/>`).join('')
  const types = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${mediaTypes}<Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/><Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/><Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/><Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>${slideOverrides}</Types>`
  const presRels = `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>${slides.map((_, i) => `<Relationship Id="rId${i + 2}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide${i + 1}.xml"/>`).join('')}`
  const presentation = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst>${slides.map((_, i) => `<p:sldId id="${256 + i}" r:id="rId${i + 2}"/>`).join('')}</p:sldIdLst><p:sldSz cx="12192000" cy="6858000" type="wide"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>`
  const packageRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/></Relationships>`
  const masterRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/></Relationships>`
  const layoutRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/></Relationships>`
  const layout = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sldLayout xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" type="blank" preserve="1"><p:cSld name="Blank"><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`
  const master = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sldMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree></p:cSld><p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/><p:sldLayoutIdLst><p:sldLayoutId id="1" r:id="rId1"/></p:sldLayoutIdLst><p:txStyles><p:titleStyle><a:lvl1pPr/></p:titleStyle><p:bodyStyle><a:lvl1pPr/></p:bodyStyle><p:otherStyle><a:lvl1pPr/></p:otherStyle></p:txStyles></p:sldMaster>`
  const theme = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="GeoCorp"><a:themeElements><a:clrScheme name="GeoCorp"><a:dk1><a:srgbClr val="24333A"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1><a:dk2><a:srgbClr val="173B37"/></a:dk2><a:lt2><a:srgbClr val="F5F8F7"/></a:lt2><a:accent1><a:srgbClr val="173B37"/></a:accent1><a:accent2><a:srgbClr val="36877B"/></a:accent2><a:accent3><a:srgbClr val="D99A32"/></a:accent3><a:accent4><a:srgbClr val="4388A8"/></a:accent4><a:accent5><a:srgbClr val="7659A6"/></a:accent5><a:accent6><a:srgbClr val="C45B57"/></a:accent6><a:hlink><a:srgbClr val="0563C1"/></a:hlink><a:folHlink><a:srgbClr val="954F72"/></a:folHlink></a:clrScheme><a:fontScheme name="Aptos"><a:majorFont><a:latin typeface="Aptos Display"/></a:majorFont><a:minorFont><a:latin typeface="Aptos"/></a:minorFont></a:fontScheme><a:fmtScheme name="GeoCorp"><a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst><a:lnStyleLst><a:ln w="6350"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst><a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst><a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>`
  const entries: { name: string; data: Uint8Array }[] = [
    { name: '[Content_Types].xml', data: enc(types) }, { name: '_rels/.rels', data: enc(packageRels) },
    { name: 'ppt/presentation.xml', data: enc(presentation) }, { name: 'ppt/_rels/presentation.xml.rels', data: enc(`<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${presRels}</Relationships>`) },
    { name: 'ppt/slideLayouts/slideLayout1.xml', data: enc(layout) }, { name: 'ppt/slideLayouts/_rels/slideLayout1.xml.rels', data: enc(layoutRels) },
    { name: 'ppt/slideMasters/slideMaster1.xml', data: enc(master) }, { name: 'ppt/slideMasters/_rels/slideMaster1.xml.rels', data: enc(masterRels) },
    { name: 'ppt/theme/theme1.xml', data: enc(theme) },
  ]
  slides.forEach((slide, i) => {
    const imageRel = slideImageTargets[i] ? `<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="${slideImageTargets[i]}"/>` : ''
    const slideRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>${imageRel}</Relationships>`
    entries.push({ name: `ppt/slides/slide${i + 1}.xml`, data: enc(slide) }, { name: `ppt/slides/_rels/slide${i + 1}.xml.rels`, data: enc(slideRels) })
  })
  media.forEach((image, i) => entries.push({ name: `ppt/media/image${i + 1}.${imageExt(image.name)}`, data: image.data }))
  return createZip(entries)
}
