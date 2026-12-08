import assert from 'node:assert/strict'
import { readZip } from '../src/lib/zip'
import { toDocx, toPptx } from '../src/lib/officeExport'

const rows = [
  ['Company name', 'Category', 'Status'],
  ['Acme & Co', 'Technology', 'Active'],
  ['Northwind', 'Energy', 'Pending'],
]
const primary = { name: 'primary.jpg', data: new Uint8Array([0xff, 0xd8, 0xff, 0xd9]) }
const verify = async (blob: Blob, officePart: string, imagePart: string) => {
  const archive = await readZip(await blob.arrayBuffer())
  assert(archive.has('[Content_Types].xml'), 'OOXML content types are included')
  assert(archive.has('_rels/.rels'), 'package root relationship exists')
  const xml = [...archive.values()].filter((entry) => entry.name.endsWith('.xml') || entry.name.endsWith('.rels')).map((entry) => new TextDecoder().decode(entry.data)).join('\n')
  const document = new TextDecoder().decode(archive.get(officePart)!.data)
  assert(xml.includes('Acme &amp; Co'), 'company values are escaped and included')
  assert(xml.includes('Northwind'), 'all selected records are included')
  assert(xml.includes('r:embed'), 'primary image reference is embedded')
  if (officePart === 'word/document.xml') assert(document.includes('w:type="page"'), 'Word uses a separate company profile page like PowerPoint uses a slide')
  assert(archive.has(imagePart), 'primary image bytes are packaged')
}

await verify(toDocx(rows, 'Filtered company report', [primary, null]), 'word/document.xml', 'word/media/image1.jpeg')
await verify(toPptx(rows, 'Filtered company report', [primary, null]), 'ppt/slides/slide1.xml', 'ppt/media/image1.jpeg')
console.log('PASS Office exports: DOCX/PPTX contain filtered report fields and primary images')
