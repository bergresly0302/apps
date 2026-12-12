/**
 * Export → import round trip of everything attached to a company:
 * gallery photos (+ primary), the company logo, documents (real file bytes),
 * image values of custom fields, and typed custom values (numbers, yes/no,
 * options, lists) — through the real ZIP writer/reader and import helpers.
 *
 * Covered paths: JSON / XLSX / CSV inside the ZIP, with and without the
 * Record ID column (rows then match by name + city), Attachments column
 * fallback, private fields never exported, Arabic option labels.
 *
 * Run: npx tsx scripts/test-import-attachments.ts
 */
import assert from 'node:assert/strict'

const store = new Map<string, string>()
;(globalThis as Record<string, unknown>).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, String(v)),
  removeItem: (k: string) => void store.delete(k),
}
/* Exercise the same BMP downsample/re-encode path a browser provides. */
;(globalThis as Record<string, unknown>).createImageBitmap = async () => ({ width: 2, height: 2, close() {} })
;(globalThis as Record<string, unknown>).OffscreenCanvas = class {
  constructor(public width: number, public height: number) {}
  getContext() { return { drawImage() {} } }
  async convertToBlob() { return new Blob(['compressed bmp'], { type: 'image/webp' }) }
}
;(globalThis as Record<string, unknown>).FileReader = class {
  result: string | ArrayBuffer | null = null
  onload: (() => void) | null = null
  onerror: (() => void) | null = null
  readAsDataURL(blob: Blob) {
    this.result = `data:${blob.type};base64,Y29tcHJlc3NlZA==`
    this.onload?.()
  }
}

const {
  buildExport, parseImportFile, parseImportFiles, autoMapColumns, bundleForRow, coerceImportValue, parseCustomFieldsCell, resolveOptionValue, resolveImportedType, resolveImportExisting, normKey, importStatusAlias,
} = await import('../src/lib/dataExchange')
const { SEED_FIELD_DEFS } = await import('../src/lib/customFields')
const { normalizeCompany } = await import('../src/lib/normalize')
const { loadLanguage } = await import('../src/lib/i18n')
const { toXlsx, parseCsvAsync, parseCsv } = await import('../src/lib/spreadsheet')
const { readZip, createZip, entryToDataUrl } = await import('../src/lib/zip')
/* The app loads the Arabic dictionary before importing (parseImportFile / Import page). */
await loadLanguage('ar')
type Company = import('../src/lib/types').Company
type CustomFieldDef = import('../src/lib/customFields').CustomFieldDef

let passed = 0
const ok = async (label: string, fn: () => void | Promise<void>) => {
  await fn()
  passed += 1
  console.log(`  OK ${label}`)
}

/* Tiny distinct images / document as data URLs. */
const png = (seed: number) => {
  const bytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, seed, seed + 1, seed + 2, 7, 7, 7])
  return `data:image/png;base64,${Buffer.from(bytes).toString('base64')}`
}
const pdf = `data:application/pdf;base64,${Buffer.from('%PDF-1.4 hello geocorp').toString('base64')}`

const defs: CustomFieldDef[] = [
  ...SEED_FIELD_DEFS,
  { id: 'cf-staff', key: 'staff', label: 'Staff on site', type: 'integer', target: 'custom' },
  { id: 'cf-iso', key: 'iso_certified', label: 'ISO certified', type: 'boolean', target: 'custom' },
  { id: 'cf-badge', key: 'badge', label: 'Site badge', type: 'logo', target: 'custom' },
  { id: 'cf-zones', key: 'zones', label: 'Zones', type: 'multiselect', target: 'custom', options: ['North', 'South', 'East'] },
  { id: 'cf-secret', key: 'vault_code', label: 'Vault code', type: 'short_text', target: 'custom', private: true },
  { id: 'cf-internal', key: 'internal_description', label: 'Internal description', type: 'long_text', target: 'custom' },
] as CustomFieldDef[]

const company = (id: string, name: string, city: string, seed: number): Company => ({
  id, name, city, country: 'JO', region: 'Amman', address: 'Main st 1', lat: 31.95, lng: 35.93,
  categoryId: 'technology', statusId: 'active', phone: '', email: '', website: '', employees: 120, revenue: 5000000,
  description: 'desc', tags: ['alpha', 'beta'], contacts: [], formVersion: 3, syncState: 'synced',
  updatedAt: '2026-12-01T00:00:00.000Z', createdAt: '2026-11-01T00:00:00.000Z', createdBy: 'test', healthScore: 60,
  photos: [
    { id: `${id}-p1`, name: 'front.png', src: png(seed), kind: 'photo', caption: 'Front' },
    { id: `${id}-p2`, name: 'yard.png', src: png(seed + 10), kind: 'photo', caption: 'Yard' },
  ],
  primaryPhotoId: `${id}-p2`,
  logo: { id: `${id}-logo`, name: 'logo.png', src: png(seed + 20), kind: 'photo' },
  documents: [{ id: `${id}-d1`, name: 'contract.pdf', src: pdf, kind: 'document', size: '1 KB' }],
  recordVersion: 1,
  customFields: {
    asset_class: 'Leased', staff: 42, iso_certified: true, zones: ['North', 'East'],
    badge: { id: `${id}-b`, name: 'badge.png', src: png(seed + 30), kind: 'photo' },
    vault_code: 'TOP-SECRET', internal_description: 'Never export this private note',
  },
  summary: '', governorate: 'Amman', port: '', ipAddress: '', username: '', password: '', importance: 'high', type: 'partner',
  note: '', number: '', serialNumber: '', registerCode: '',
} as unknown as Company)

const companies = [company('c-1', 'Desert Labs', 'Amman', 1), company('c-2', 'شركة النخيل', 'Irbid', 50)]
const ALL_FIELDS = ['id', 'name', 'city', 'country', 'lat', 'lng', 'importance', 'type', 'tags', 'employees', 'revenue', 'logo', 'categoryId', 'statusId']

console.log('0. Import row identity and complete-row retention')
{
  const byId = new Map(companies.map((c) => [c.id, c]))
  const byNameCity = new Map([['desertlabs|amman', [companies[0]]]])
  const uniqueSource = new Map([['desertlabs|amman', 1]])
  const duplicateSource = new Map([['desertlabs|amman', 2]])
  await ok('a new explicit Record ID is not collapsed into a same-name existing company', () => {
    assert.equal(resolveImportExisting({ id: 'source-new-id', name: 'Desert Labs', city: 'Amman' }, byId, byNameCity, uniqueSource), undefined)
  })
  await ok('duplicate source name/city rows are retained separately rather than merged into one existing row', () => {
    assert.equal(resolveImportExisting({ name: 'Desert Labs', city: 'Amman' }, byId, byNameCity, duplicateSource), undefined)
  })
  await ok('unique name/city remains a fallback and an exact ID remains authoritative', () => {
    assert.equal(resolveImportExisting({ name: 'Desert Labs', city: 'Amman' }, byId, byNameCity, uniqueSource)?.id, 'c-1')
    assert.equal(resolveImportExisting({ id: 'c-1', name: 'Different label', city: 'Elsewhere' }, byId, byNameCity, uniqueSource)?.id, 'c-1')
  })
}

/** What the import screen does per row (mapping → record → bundle + custom). */
const importRows = async (blob: Blob, filename: string) => {
  const parsed = await parseImportFile(new File([await blob.arrayBuffer()], filename))
  const mapping = autoMapColumns(parsed.columns, defs)
  return parsed.rows.map((row) => {
    const record: Record<string, string> = {}
    for (const [col, target] of Object.entries(mapping)) if (target) record[target] = (row[col] ?? '').trim()
    const raw = parseCustomFieldsCell(record.customFields)
    for (const [k, v] of Object.entries(record)) if (k.startsWith('custom:') && v) raw[k.slice(7)] = v
    const custom: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(raw)) {
      const def = defs.find((d) => d.target === 'custom' && d.key === k)
      if (def?.private) continue
      const c = def ? coerceImportValue(def, v) : v
      if (c !== undefined) custom[k] = c
    }
    const bundle = bundleForRow(parsed, record)
    for (const [k, list] of Object.entries(bundle.fields)) custom[k] = list[0]
    return { parsed, record, bundle, custom }
  })
}

const checkRow = (row: Awaited<ReturnType<typeof importRows>>[number], label: string) => {
  const { bundle, custom } = row
  assert.equal(bundle.photos.length, 2, `${label}: two gallery photos`)
  assert.ok(bundle.photos.every((p) => p.src.startsWith('data:image/png;base64,')), `${label}: photo bytes restored`)
  assert.equal(bundle.photos.find((p) => p.primary)?.caption, 'Yard', `${label}: primary photo kept`)
  assert.ok(bundle.logo?.src.startsWith('data:image/png'), `${label}: logo restored`)
  assert.equal(bundle.documents.length, 1, `${label}: document restored`)
  assert.equal(Buffer.from(bundle.documents[0].src.split(',')[1], 'base64').toString(), '%PDF-1.4 hello geocorp', `${label}: document bytes identical`)
  assert.match(bundle.documents[0].src, /^data:application\/pdf/, `${label}: document MIME`)
  assert.ok((custom.badge as { src?: string } | undefined)?.src?.startsWith('data:image/png'), `${label}: custom image field restored`)
  assert.equal(custom.staff, 42, `${label}: integer custom field typed`)
  assert.equal(custom.iso_certified, true, `${label}: boolean custom field typed`)
  assert.deepEqual(custom.zones, ['North', 'East'], `${label}: multiselect restored as list`)
  assert.equal(custom.asset_class, 'Leased', `${label}: select restored`)
  assert.equal(custom.vault_code, undefined, `${label}: private field never travels`)
}

console.log('\n1. ZIP with JSON (preferred data file)')
{
  const { blob, filename } = await buildExport(companies, { format: 'zip', fields: ALL_FIELDS, includePhotos: true, includeDocuments: true, includeCustomFields: true }, defs)
  const rows = await importRows(blob, filename)
  await ok('JSON is chosen over CSV/XLSX inside the ZIP', () => assert.match(rows[0].parsed.format, /JSON/))
  await ok('both records: photos, logo, documents, custom image + typed values', () => rows.forEach((r, i) => checkRow(r, `row ${i}`)))
  await ok('import note reports what was recovered', () => assert.match(rows[0].parsed.note ?? '', /images \+ 2 documents/))
}

console.log('\n2. ZIP with XLSX only, NO Record ID column (match by name + city)')
{
  const { blob, filename } = await buildExport(companies, {
    format: 'zip', fields: ALL_FIELDS.filter((f) => f !== 'id'), includePhotos: true, includeDocuments: true, includeCustomFields: true, zipParts: ['xlsx'],
  }, defs)
  const rows = await importRows(blob, filename)
  await ok('XLSX parsed from the archive', () => assert.match(rows[0].parsed.format, /XLSX/))
  await ok('no id column — every attachment still lands on the right record', () => {
    assert.equal(rows[0].record.id, undefined)
    rows.forEach((r, i) => checkRow(r, `row ${i}`))
    assert.notEqual(rows[0].bundle.logo?.src, rows[1].bundle.logo?.src, 'each record gets its own logo')
  })
}

console.log('\n3. ZIP with CSV only (grouped "Custom fields" column + per-field columns)')
{
  const { blob, filename } = await buildExport(companies, {
    format: 'zip', fields: ALL_FIELDS, includePhotos: true, includeDocuments: true, includeCustomFields: true, zipParts: ['csv'],
  }, defs)
  const rows = await importRows(blob, filename)
  await ok('CSV with BOM parsed, columns mapped', () => {
    assert.match(rows[0].parsed.format, /CSV/)
    assert.equal(rows[0].record.name, 'Desert Labs')
  })
  await ok('typed values recovered from display text', () => rows.forEach((r, i) => checkRow(r, `row ${i}`)))
}

console.log('\n4. Attachments column fallback (manifest missing)')
{
  const files = { 'images/library/001.png': { id: 'x', name: '001.png', src: png(99), kind: 'photo' as const } }
  const b = bundleForRow({ files, bundles: {} }, { name: 'X', city: 'Y', attachments: 'images/library/001.png | images/missing.png' })
  await ok('paths in the Attachments cell resolve to archive files', () => {
    assert.equal(b.photos.length, 1)
    assert.equal(b.photos[0].primary, true)
  })
}

console.log('\n5. Folder import: XLSX + images/ primary + All_images/ full set')
{
  const spreadsheet = await toXlsx([
    ['Company name', 'City', 'Email'],
    ['Acme Corp', 'New York', 'acme@example.org'],
    ['Beta Corp', 'Boston', 'beta@example.org'],
  ], 'Companies')
  const withPath = (file: File, path: string) => {
    Object.defineProperty(file, 'webkitRelativePath', { value: `Dataset/${path}` })
    return file
  }
  const files = [
    withPath(new File([await spreadsheet.arrayBuffer()], 'companies.xlsx'), 'companies.xlsx'),
    withPath(new File([Buffer.from(png(101).split(',')[1], 'base64')], 'Acme_Corp.jpg', { type: 'image/jpeg' }), 'images/Acme_Corp.jpg'),
    withPath(new File([Buffer.from(png(101).split(',')[1], 'base64')], 'Acme_Corp_01.jpg', { type: 'image/jpeg' }), 'All_images/Acme_Corp/Acme_Corp_01.jpg'),
    withPath(new File([Buffer.from(png(111).split(',')[1], 'base64')], 'Acme_Corp_02.jpg', { type: 'image/jpeg' }), 'All_images/Acme_Corp/Acme_Corp_02.jpg'),
    withPath(new File([Buffer.from('%PDF-acme')], 'licence.pdf', { type: 'application/pdf' }), 'documents/acme@example.org/licence.pdf'),
    withPath(new File([Buffer.from('%PDF-beta')], 'contract.pdf', { type: 'application/pdf' }), 'documents/beta@example.org/contract.pdf'),
    withPath(new File([Buffer.from(png(121).split(',')[1], 'base64')], 'beta-logo.png', { type: 'image/png' }), 'images/beta@example.org/beta-logo.png'),
  ]
  const parsed = await parseImportFiles(files, defs, undefined, ['name'])
  const mapping = autoMapColumns(parsed.columns, defs)
  const records = parsed.rows.map((row) => {
    const record: Record<string, string> = {}
    for (const [column, target] of Object.entries(mapping)) if (target) record[target] = row[column] ?? ''
    return record
  })
  const bundle = bundleForRow(parsed, records[0])
  const betaBundle = bundleForRow(parsed, records[1])
  const emailParsed = await parseImportFiles(files, defs, undefined, ['email'])
  const emailMapping = autoMapColumns(emailParsed.columns, defs)
  const emailRecords = emailParsed.rows.map((row) => Object.fromEntries(Object.entries(emailMapping).filter(([, target]) => target).map(([column, target]) => [target, row[column] ?? ''])))
  const acmeEmailBundle = bundleForRow(emailParsed, emailRecords[0])
  const betaEmailBundle = bundleForRow(emailParsed, emailRecords[1])
  await ok('selected company name matches the photos, while selected email matches corresponding documents', () => {
    assert.equal(parsed.rows.length, 2)
    assert.equal(parsed.rows[0]['Company name'], 'Acme Corp')
    assert.equal(bundle.photos.length, 1, 'logo/main image is not duplicated from All_images/ _01')
    assert.equal(bundle.logo?.name, 'Acme_Corp.jpg')
    assert.ok(bundle.photos.some((photo) => photo.name.endsWith('_02.jpg')))
    assert.equal(betaBundle.logo, null)
    assert.equal(betaBundle.photos.length, 0)
    assert.deepEqual(acmeEmailBundle.documents.map((document) => document.name), ['licence.pdf'])
    assert.deepEqual(betaEmailBundle.documents.map((document) => document.name), ['contract.pdf'])
    assert.equal(betaEmailBundle.logo?.name, 'beta-logo.png')
  })
}

console.log('\n6. Automatic IP-folder and email attachment discovery')
{
  const sheet = toXlsx([
    ['Company name', 'City', 'IP address', 'Port', 'Username', 'Password'],
    ['Acme Corp', 'Boston', '192.168.1.101', '80', 'admin', '12345'],
  ])
  const withPath = (file: File, path: string) => {
    Object.defineProperty(file, 'webkitRelativePath', { value: `Dataset/${path}` })
    return file
  }
  const imageBytes = Buffer.from(png(31).split(',')[1], 'base64')
  const fullImageBytes = Buffer.from(png(32).split(',')[1], 'base64')
  const eml = [
    'From: alerts@network.example',
    'To: operations@acme.example',
    'MIME-Version: 1.0',
    'Content-Type: multipart/mixed; boundary="attach-boundary"',
    '',
    '--attach-boundary',
    'Content-Type: text/plain; charset="utf-8"',
    'Content-Transfer-Encoding: 7bit',
    '',
    'Acme Corp server 192.168.1.101 is being serviced today.',
    '--attach-boundary',
    'Content-Type: image/png; name="mail-image.png"',
    'Content-Transfer-Encoding: base64',
    'Content-Disposition: attachment; filename="mail-image.png"',
    '',
    imageBytes.toString('base64'),
    '--attach-boundary--',
    '',
  ].join('\r\n')
  const files = [
    withPath(new File([await sheet.arrayBuffer()], 'companies.xlsx'), 'companies.xlsx'),
    withPath(new File([imageBytes], '192.168.1.101_80_admin_12345_01.jpg'), 'images/192.168.1.101_80_admin_12345_01.jpg'),
    withPath(new File([fullImageBytes], '192.168.1.101_80_admin_12345_02.jpg'), 'All_images/192.168.1.101_80_admin_12345/192.168.1.101_80_admin_12345_02.jpg'),
    withPath(new File([eml], 'forwarded.eml', { type: 'message/rfc822' }), 'mail/forwarded.eml'),
  ]
  const parsed = await parseImportFiles(files, defs, undefined, ['ipAddress', 'port', 'username', 'password'])
  const mapping = autoMapColumns(parsed.columns, defs)
  const record: Record<string, string> = {}
  for (const [column, target] of Object.entries(mapping)) if (target) record[target] = parsed.rows[0][column] ?? ''
  const bundle = bundleForRow(parsed, record)
  await ok('IP + port + username + password path aliases find images/ and All_images/ automatically', () => {
    assert.ok(bundle.logo?.path?.includes('images/192.168.1.101_80_admin_12345_01.jpg'))
    assert.ok(bundle.photos.some((photo) => photo.path?.includes('All_images/192.168.1.101_80_admin_12345/')))
  })
  const ipOnlyParsed = await parseImportFiles(files, defs, undefined, ['ipAddress'])
  const ipOnlyBundle = bundleForRow(ipOnlyParsed, record)
  await ok('selected IP-only matching detects credential-suffixed image names', () => {
    assert.ok(ipOnlyBundle.logo?.name.includes('192.168.1.101_80_admin_12345_01.jpg'))
    assert.ok(ipOnlyBundle.photos.some((photo) => photo.path?.includes('All_images/192.168.1.101_80_admin_12345/')))
    assert.ok(ipOnlyBundle.photos.some((photo) => photo.path?.includes('forwarded.eml#attachment=mail-image.png')))
  })
  await ok('IP-only mode links MIME email evidence when the selected identifier is present', () => {
    assert.ok(ipOnlyBundle.photos.some((photo) => photo.path?.includes('forwarded.eml#attachment=mail-image.png')))
    const emailDocument = ipOnlyBundle.documents.find((document) => document.name === 'forwarded.eml')
    assert.ok(emailDocument?.content?.includes('192.168.1.101'))
    assert.ok(emailDocument?.path?.endsWith('mail/forwarded.eml'))
  })
  const nameOnlyEmail = withPath(new File([
    'From: alerts@network.example\r\nTo: operations@acme.example\r\n\r\nAcme Corp server was serviced today.',
  ], 'message.eml', { type: 'message/rfc822' }), 'mail/message.eml')
  const ipOnlyEmail = await parseImportFiles([files[0], nameOnlyEmail], defs, undefined, ['ipAddress'])
  await ok('unselected company name/email do not silently become email matching criteria', () => {
    assert.equal(bundleForRow(ipOnlyEmail, record).documents.length, 0)
    assert.ok(ipOnlyEmail.warnings?.some((warning) => warning.includes('email message(s) were not attached')))
  })
}

console.log('\n6a. Duplicate imported identities retain row-specific attachment bundles')
{
  const csv = 'Name,City,IP address,Record ID,Attachments\nSame Company,New York,203.0.113.10,duplicate-id,documents/shared.pdf\nSame Company,New York,203.0.113.20,duplicate-id,documents/shared.pdf\n'
  const withPath = (file: File, path: string) => {
    Object.defineProperty(file, 'webkitRelativePath', { value: `Dataset/${path}` })
    return file
  }
  const files = [
    withPath(new File([csv], 'companies.csv', { type: 'text/csv' }), 'companies.csv'),
    withPath(new File([Buffer.from(png(211).split(',')[1], 'base64')], 'capture-203.0.113.10-scan.png', { type: 'image/png' }), 'images/capture-203.0.113.10-scan.png'),
    withPath(new File([Buffer.from(png(212).split(',')[1], 'base64')], 'capture-203.0.113.20-scan.png', { type: 'image/png' }), 'images/capture-203.0.113.20-scan.png'),
    withPath(new File([Buffer.from('%PDF shared attachment')], 'shared.pdf', { type: 'application/pdf' }), 'documents/shared.pdf'),
  ]
  const parsed = await parseImportFiles(files, defs, undefined, ['ipAddress'], {
    Name: 'name', City: 'city', 'IP address': 'ipAddress', 'Record ID': 'id', Attachments: 'attachments',
  })
  const rowRecords = parsed.rows.map((row) => ({ id: row['Record ID'], name: row.Name, city: row.City, attachments: row.Attachments }))
  const first = bundleForRow(parsed, rowRecords[0], 0)
  const second = bundleForRow(parsed, rowRecords[1], 1)
  const missingRow = bundleForRow(parsed, rowRecords[0], 99)
  await ok('identical ID and name/city rows remain distinct when matching unique IP folder paths', () => {
    assert.equal(first.logo?.path, 'Dataset/images/capture-203.0.113.10-scan.png')
    assert.equal(second.logo?.path, 'Dataset/images/capture-203.0.113.20-scan.png')
    assert.equal(first.documents.length, 0)
    assert.equal(second.documents.length, 0)
    assert.equal(missingRow.logo, null, 'missing row identity must not fall back to shared ID photos')
    assert.equal(missingRow.photos.length, 0, 'missing row identity must not inherit another row gallery')
    assert.ok(parsed.warnings?.some((warning) => warning.includes('documents/shared.pdf')))
  })
}

console.log('\n6b. Selected-field matching scores full identity without dropping shared credentials')
{
  const sheet = toXlsx([
    ['Company name', 'City', 'IP address', 'Port', 'Username', 'Password'],
    ['Acme Corp', 'Boston', '192.168.1.101', '80', 'admin', '12345'],
    ['Beta Corp', 'New York', '192.168.1.200', '80', 'admin', 'password123'],
  ])
  const withPath = (file: File, path: string) => {
    Object.defineProperty(file, 'webkitRelativePath', { value: `Dataset/${path}` })
    return file
  }
  const image = (name: string, path: string, seed: number) => withPath(
    new File([Buffer.from(png(seed).split(',')[1], 'base64')], name, { type: 'image/png' }), path,
  )
  const files = [
    withPath(new File([await sheet.arrayBuffer()], 'companies.xlsx'), 'companies.xlsx'),
    image('192.168.1.101_80_admin_01.png', 'images/192.168.1.101_80_admin_01.png', 201),
    image('192.168.1.101_80_admin_12lsdf345_01.png', 'All_images/192.168.1.101_80_admin_12345/192.168.1.101_80_admin_12lsdf345_01.png', 202),
    image('192.168.1.101_80_admin_12345_02.png', 'All_images/192.168.1.101_80_admin_12345/192.168.1.101_80_admin_12345_02.png', 203),
    image('192.168.1.200_80_admin_password123_01.png', 'images/192.168.1.200_80_admin_password123_01.png', 204),
    image('192.168.1.200_admin_password123_02.png', 'All_images/192.168.1.200_admin_password123/192.168.1.200_80_admin_password123_02.png', 205),
  ]
  const parsed = await parseImportFiles(files, defs, undefined, ['ipAddress', 'port', 'username'])
  const mapping = autoMapColumns(parsed.columns, defs)
  const records = parsed.rows.map((row) => Object.fromEntries(Object.entries(mapping).filter(([, target]) => target).map(([column, target]) => [target, row[column] ?? ''])))
  const acme = bundleForRow(parsed, records[0])
  const beta = bundleForRow(parsed, records[1])
  await ok('shared port/username values do not hide full All_images sets or cross-link companies', () => {
    assert.equal(acme.photos.length, 2, `Acme photos: ${acme.photos.map((photo) => photo.path).join(', ')}`)
    assert.equal(beta.photos.length, 1, `Beta photos: ${beta.photos.map((photo) => photo.path).join(', ')}`)
    assert.ok(acme.logo?.path?.includes('192.168.1.101_80_admin_01.png'))
    assert.ok(beta.logo?.path?.includes('192.168.1.200_80_admin_password123_01.png'))
    assert.equal(parsed.warnings?.length ?? 0, 0)
  })
  const ipOnly = await parseImportFiles(files, defs, undefined, ['ipAddress'])
  const ipMapping = autoMapColumns(ipOnly.columns, defs)
  const ipRows = ipOnly.rows.map((row) => Object.fromEntries(Object.entries(ipMapping).filter(([, target]) => target).map(([column, target]) => [target, row[column] ?? ''])))
  await ok('IP-only mode still finds every image when username/password filename tokens vary', () => {
    assert.equal(bundleForRow(ipOnly, ipRows[0]).photos.length, 2)
    assert.equal(bundleForRow(ipOnly, ipRows[1]).photos.length, 1)
  })
  const strict = await parseImportFiles(files, defs, undefined, ['ipAddress', 'port', 'username', 'password'])
  const strictMapping = autoMapColumns(strict.columns, defs)
  const strictRows = strict.rows.map((row) => Object.fromEntries(Object.entries(strictMapping).filter(([, target]) => target).map(([column, target]) => [target, row[column] ?? ''])))
  await ok('any unique selected identifier can link photos; conflicts still remain unattached', () => {
    const strictBundle = bundleForRow(strict, strictRows[0])
    assert.ok(strictBundle.logo?.path?.includes('192.168.1.101_80_admin_01.png'), 'the unique IP links the primary capture even without the selected password token')
    assert.equal(strictBundle.photos.length, 2, 'the All_images folder carries the full image set')
    assert.ok(strictBundle.photos.every((photo) => photo.path?.includes('All_images/')))
    assert.ok(strictBundle.photos.some((photo) => photo.path?.includes('192.168.1.101_80_admin_12345_02.png')))
  })
}

console.log('\n6c. Any selected company field can combine with IP to disambiguate attachments')
{
  const csv = 'Company name,City,IP address,Staff\nAlpha Site,Springfield,192.0.2.55,411\nBeta Site,Springfield,192.0.2.55,522\n'
  const withPath = (file: File, path: string) => {
    Object.defineProperty(file, 'webkitRelativePath', { value: `Dataset/${path}` })
    return file
  }
  const files = [
    withPath(new File([csv], 'companies.csv', { type: 'text/csv' }), 'companies.csv'),
    withPath(new File([Buffer.from(png(221).split(',')[1], 'base64')], '192.0.2.55_411_front.png', { type: 'image/png' }), 'All_images/192.0.2.55_411_front.png'),
    withPath(new File([Buffer.from(png(222).split(',')[1], 'base64')], '192.0.2.55_522_front.png', { type: 'image/png' }), 'All_images/192.0.2.55_522_front.png'),
  ]
  const mapping = { 'Company name': 'name', City: 'city', 'IP address': 'ipAddress', Staff: 'custom:staff' }
  const parsed = await parseImportFiles(files, defs, undefined, ['ipAddress', 'custom:staff'], mapping)
  const records = parsed.rows.map((row) => ({ name: row['Company name'], city: row.City, ipAddress: row['IP address'], 'custom:staff': row.Staff }))
  await ok('same IP is disambiguated by a selected custom company field', () => {
    assert.equal(bundleForRow(parsed, records[0], 0).photos[0]?.path, 'Dataset/All_images/192.0.2.55_411_front.png')
    assert.equal(bundleForRow(parsed, records[1], 1).photos[0]?.path, 'Dataset/All_images/192.0.2.55_522_front.png')
  })
  const ipOnly = await parseImportFiles(files, defs, undefined, ['ipAddress'], mapping)
  await ok('IP-only selection does not guess when multiple companies share that IP', () => {
    assert.equal(bundleForRow(ipOnly, records[0], 0).photos.length, 0)
    assert.equal(bundleForRow(ipOnly, records[1], 1).photos.length, 0)
    assert.ok(ipOnly.warnings?.some((warning) => warning.includes('not matched to a company')))
  })
}

console.log('\n6d. Contradictory IP and company-field evidence is flagged, not cross-linked')
{
  const csv = 'Company name,City,IP address,Username\nAcme Corp,New York,192.168.1.101,admin\nBeta Corp,Boston,192.168.1.200,router\n'
  const withPath = (file: File, path: string) => {
    Object.defineProperty(file, 'webkitRelativePath', { value: `Dataset/${path}` })
    return file
  }
  const files = [
    withPath(new File([csv], 'companies.csv', { type: 'text/csv' }), 'companies.csv'),
    withPath(new File([Buffer.from(png(231).split(',')[1], 'base64')], '192.168.1.101_capture.png', { type: 'image/png' }), 'All_images/Beta Corp/192.168.1.101_capture.png'),
    withPath(new File([Buffer.from(png(232).split(',')[1], 'base64')], 'admin_capture.png', { type: 'image/png' }), 'All_images/Beta Corp/admin_capture.png'),
  ]
  const parsed = await parseImportFiles(files, defs, undefined, ['name', 'ipAddress', 'username'])
  const records = parsed.rows.map((row) => ({ name: row['Company name'], city: row.City, ipAddress: row['IP address'] }))
  const acme = bundleForRow(parsed, records[0], 0)
  const beta = bundleForRow(parsed, records[1], 1)
  await ok('a selected IP conflicting with an explicit company folder is left unattached and reported', () => {
    assert.equal(acme.photos.length, 0)
    assert.equal(beta.photos.length, 0)
    assert.ok(parsed.warnings?.some((warning) => warning.includes('not matched to a company')))
  })
}

console.log('\n6e. Company-name folders still link images when selected credential tokens are absent')
{
  const csv = 'Company name,City,IP address,Username\nAcme Corp,New York,192.168.1.101,admin\n'
  const withPath = (file: File, path: string) => {
    Object.defineProperty(file, 'webkitRelativePath', { value: `Dataset/${path}` })
    return file
  }
  const files = [
    withPath(new File([csv], 'companies.csv', { type: 'text/csv' }), 'companies.csv'),
    withPath(new File([Buffer.from(png(215).split(',')[1], 'base64')], 'Acme_Corp_01.png', { type: 'image/png' }), 'All_images/Acme_Corp/Acme_Corp_01.png'),
  ]
  const parsed = await parseImportFiles(files, defs, undefined, ['name', 'ipAddress', 'username'])
  const mapping = autoMapColumns(parsed.columns, defs)
  const record = Object.fromEntries(Object.entries(mapping).filter(([, target]) => target).map(([column, target]) => [target, parsed.rows[0][column] ?? '']))
  await ok('unique company folder fallback attaches the image without requiring every credential in its filename', () => {
    const bundle = bundleForRow(parsed, record, 0)
    assert.equal(bundle.photos.length, 1)
    assert.equal(bundle.photos[0].path, 'Dataset/All_images/Acme_Corp/Acme_Corp_01.png')
    assert.ok(!parsed.warnings?.some((warning) => warning.includes('not matched to a company')))
  })
}

console.log('6f. BMP images are discovered and kept as images in folder and ZIP imports')
{
  const csv = 'Company name,City,IP address\nAcme Corp,New York,192.168.1.101\n'
  const bytes = new Uint8Array([0x42, 0x4d, 1, 2, 3, 4])
  const withPath = (file: File, path: string) => {
    Object.defineProperty(file, 'webkitRelativePath', { value: `Dataset/${path}` })
    return file
  }
  const table = withPath(new File([csv], 'companies.csv', { type: 'text/csv' }), 'companies.csv')
  const bmp = withPath(new File([bytes], '192.168.1.101_photo.bmp', { type: 'image/bmp' }), 'All_images/192.168.1.101_photo.bmp')
  const folderImport = await parseImportFiles([table, bmp], defs, undefined, ['ipAddress'])
  const folderMapping = autoMapColumns(folderImport.columns, defs)
  const folderRecord = Object.fromEntries(Object.entries(folderMapping).filter(([, target]) => target).map(([column, target]) => [target, folderImport.rows[0][column] ?? '']))
  const folderBundle = bundleForRow(folderImport, folderRecord, 0)
  await ok('folder import discovers and attaches BMP by selected IP', () => {
    assert.equal(folderBundle.photos.length, 1)
    assert.ok(folderBundle.photos[0].src.startsWith('data:image/webp;base64,'), 'BMP is downsampled/re-encoded for lower memory use')
  })

  const archive = createZip([
    { name: 'companies.csv', data: new TextEncoder().encode(csv) },
    { name: 'All_images/192.168.1.101_photo.bmp', data: bytes },
  ])
  const zipImport = await parseImportFiles([new File([archive], 'companies.zip')], defs, undefined, ['ipAddress'])
  const zipMapping = autoMapColumns(zipImport.columns, defs)
  const zipRecord = Object.fromEntries(Object.entries(zipMapping).filter(([, target]) => target).map(([column, target]) => [target, zipImport.rows[0][column] ?? '']))
  const zipBundle = bundleForRow(zipImport, zipRecord, 0)
  await ok('ZIP import discovers BMP, transcodes it, and retains raw BMP MIME support', () => {
    assert.equal(zipBundle.photos.length, 1)
    assert.ok(zipBundle.photos[0].src.startsWith('data:image/webp;base64,'), 'BMP is downsampled/re-encoded for lower memory use')
    assert.ok(entryToDataUrl({ name: 'attachment.bmp', data: bytes }).startsWith('data:image/bmp;base64,'))
  })
}

console.log('6g. Unreadable attachment files are reported without aborting company import')
{
  const csv = 'Company name,City,IP address\nAcme Corp,New York,192.168.1.101\n'
  const withPath = (file: File, path: string) => {
    Object.defineProperty(file, 'webkitRelativePath', { value: `Dataset/${path}` })
    return file
  }
  const unreadable = withPath(new File(['broken'], '192.168.1.101.png', { type: 'image/png' }), 'All_images/192.168.1.101.png')
  Object.defineProperty(unreadable, 'arrayBuffer', { value: async () => { throw new Error('permission denied') } })
  const parsed = await parseImportFiles([
    withPath(new File([csv], 'companies.csv', { type: 'text/csv' }), 'companies.csv'),
    unreadable,
  ], defs, undefined, ['ipAddress'])
  await ok('company rows survive and an unreadable matching file is explicitly flagged', () => {
    assert.equal(parsed.rows.length, 1)
    assert.ok(parsed.warnings?.some((warning) => warning.includes('Could not read image file') && warning.includes('192.168.1.101.png')))
  })
}

console.log('\n7. Extracted GeoCorp XLSX ZIP folders use the manifest without losing links')
{
  const { blob, filename } = await buildExport([companies[0]], {
    format: 'zip', fields: ALL_FIELDS, includePhotos: true, includeDocuments: false, includeCustomFields: true, zipParts: ['xlsx'],
  }, defs)
  const entries = await readZip(await blob.arrayBuffer())
  const xlsxPath = [...entries.keys()].find((path) => path.toLowerCase().endsWith('.xlsx'))
  const xlsxEntry = xlsxPath ? entries.get(xlsxPath) : undefined
  if (xlsxEntry) {
    const xlsxParts = await readZip(xlsxEntry.data.buffer.slice(xlsxEntry.data.byteOffset, xlsxEntry.data.byteOffset + xlsxEntry.data.byteLength) as ArrayBuffer)
    const sheetXml = xlsxParts.get('xl/worksheets/sheet1.xml')
    const sheetRels = xlsxParts.get('xl/worksheets/_rels/sheet1.xml.rels')
    await ok('exported XLSX hyperlinks attachment paths to files included beside the workbook', () => {
      assert.ok(sheetXml)
      assert.ok(new TextDecoder().decode(sheetXml.data).includes('<hyperlinks>'))
      assert.ok(sheetRels, 'worksheet relationship part is present')
      const relationXml = new TextDecoder().decode(sheetRels!.data)
      const targets = [...relationXml.matchAll(/Target="([^"]+)"/g)].map((match) => match[1])
      assert.ok(targets.length > 0, 'external attachment targets are present')
      assert.ok(targets.every((target) => entries.has(target)), `all targets are included in the outer export ZIP: ${targets.join(', ')}`)
      assert.ok(![...xlsxParts.keys()].some((path) => path.includes('externalLinks')), 'no workbook data-source links are added')
    })
  } else {
    await ok('XLSX export exists inside the ZIP', () => assert.fail('companies.xlsx missing'))
  }
  const files = [...entries.values()].map((entry) => {
    const file = new File([entry.data.slice().buffer as ArrayBuffer], entry.name.split('/').pop() ?? entry.name)
    Object.defineProperty(file, 'webkitRelativePath', { value: `Extracted/${entry.name}` })
    return file
  })
  const parsed = await parseImportFiles(files, defs, undefined, ['name'])
  const mapping = autoMapColumns(parsed.columns, defs)
  const record: Record<string, string> = {}
  for (const [column, target] of Object.entries(mapping)) if (target) record[target] = parsed.rows[0][column] ?? ''
  const bundle = bundleForRow(parsed, record, 0)
  const packed = await parseImportFiles([new File([await blob.arrayBuffer()], filename)], defs)
  const packedMapping = autoMapColumns(packed.columns, defs)
  const packedRecord = Object.fromEntries(Object.entries(packedMapping).filter(([, target]) => target).map(([column, target]) => [target, packed.rows[0][column] ?? '']))
  const packedBundle = bundleForRow(packed, packedRecord, 0)
  await ok(`folder picker imports extracted ${filename} XLSX + both image folders`, () => {
    assert.equal(bundle.photos.length, 2)
    assert.ok(bundle.photos.some((photo) => photo.primary))
    assert.ok(bundle.logo?.src.startsWith('data:image/png'))
    assert.equal(parsed.warnings?.length ?? 0, 0)
    assert.equal(packedBundle.photos.length, 2, 'single-ZIP import keeps row-scoped manifest gallery')
    assert.ok(packedBundle.logo?.src.startsWith('data:image/png'), 'single-ZIP import keeps row-scoped logo')
  })
}

console.log('\n8. Export rules and no-picture / incomplete / large file parsing')
{
  const { blob, filename } = await buildExport([companies[0]], {
    format: 'zip', fields: ['id', 'name', 'city'], includePhotos: true, includeDocuments: false, includeCustomFields: true, zipParts: ['csv'],
  }, defs)
  const parsed = await parseImportFile(new File([await blob.arrayBuffer()], filename))
  const attachmentColumns = parsed.columns.filter((column) => normKey(column) === 'attachments' || /^attachments\d+$/.test(normKey(column)))
  const groupedCustom = parsed.columns.find((column) => normKey(column) === 'customfields')
  const attachmentCell = attachmentColumns.map((column) => parsed.rows[0][column] ?? '').filter(Boolean).join(' | ')
  await ok('internal description is excluded from grouped and named export fields', () => {
    assert.ok(!parsed.columns.some((column) => normKey(column) === 'internaldescription'))
    assert.ok(!parsed.rows[0][groupedCustom ?? '']?.includes('internal_description'))
  })
  await ok('attachment column contains only main image and logo (two linked paths)', () => {
    assert.ok(attachmentCell)
    assert.equal(attachmentCell.split(' | ').length, 2)
    assert.ok(attachmentCell.includes('images/'))
  })
  const noPicture = await parseImportFile(new File(['Company name,City\nIncomplete,\n'], 'incomplete.csv'))
  await ok('picture-free and incomplete rows remain present in input', () => {
    assert.equal(noPicture.rows.length, 1)
    assert.equal(noPicture.rows[0]['Company name'], 'Incomplete')
    assert.equal(noPicture.rows[0].City, '')
    assert.equal(bundleForRow(noPicture, { name: 'Incomplete', city: '' }).photos.length, 0)
  })
  const largeCsv = ['Company name,City', ...Array.from({ length: 10000 }, (_, i) => `Company ${i},City ${i}`)].join('\n')
  const large = await parseImportFile(new File([largeCsv], 'large.csv'))
  await ok('large CSV import retains every row', () => assert.equal(large.rows.length, 10000))
  const quoted = 'Name,City,Note\r\n"A, Inc",Boston,"line one\r\nline two"\r\nB,Paris,"say ""hi"""'
  const progress: number[] = []
  const manyRows = ['Name,City', ...Array.from({ length: 30000 }, (_, i) => `Company ${i},New York`)].join('\n')
  const asyncMatrix = await parseCsvAsync(manyRows, (ratio) => progress.push(ratio))
  await ok('async CSV scanner preserves quoted cells and matches sync parser', async () => {
    assert.deepEqual(parseCsv(quoted), await parseCsvAsync(quoted))
    assert.equal(asyncMatrix.length, 30001)
    assert.ok(progress.length >= 2, 'large parser reports intermediate progress and yields')
    assert.ok(progress.every((ratio) => ratio > 0 && ratio < 1))
  })
}

console.log('\n9. Imported blank and attachment-path preservation')
{
  const blank = normalizeCompany({
    name: '', categoryId: '', statusId: '', employees: null, revenue: null,
    photos: [{ id: 'photo-1', name: 'main.png', src: png(5), path: 'All_images/Company/main.png' }],
    documents: [{ id: 'doc-1', name: 'contract.pdf', src: 'data:application/pdf;base64,AA==', path: 'Company/documents/contract.pdf' }],
    logo: { id: 'logo-1', name: 'brand.png', src: png(6), path: 'Company/logo/brand.png' },
  }, 'imported-blank', { preserveImportedBlanks: true })
  await ok('missing imported names, classifications, and numeric values stay blank', () => {
    assert.equal(blank.name, '')
    assert.equal(blank.categoryId, '')
    assert.equal(blank.statusId, '')
    assert.equal(blank.employees, null)
    assert.equal(blank.revenue, null)
  })
  await ok('original relative paths survive normalization for photos, documents, and logo', () => {
    assert.equal(blank.photos[0].path, 'All_images/Company/main.png')
    assert.equal(blank.documents[0].path, 'Company/documents/contract.pdf')
    assert.equal(blank.logo?.path, 'Company/logo/brand.png')
  })
}

console.log('\n10. Value coercion')
{
  const d = (type: string, extra: Partial<CustomFieldDef> = {}) => ({ id: 'x', key: 'k', label: 'K', target: 'custom', type, ...extra }) as CustomFieldDef
  await ok('numbers with units / separators', () => {
    assert.equal(coerceImportValue(d('currency'), '1,200,000 EUR'), 1200000)
    assert.equal(coerceImportValue(d('percentage'), '12.5%'), 12.5)
    assert.equal(coerceImportValue(d('integer'), '41.6'), 42)
  })
  await ok('yes/no in English and Arabic', () => {
    assert.equal(coerceImportValue(d('boolean'), 'Yes'), true)
    assert.equal(coerceImportValue(d('boolean'), 'لا'), false)
  })
  await ok('Open and Closed resolve to Active and Inactive status ids', () => {
    assert.equal(importStatusAlias('Open'), 'active')
    assert.equal(importStatusAlias('Closed'), 'inactive')
    assert.equal(importStatusAlias('Needs review'), 'flagged')
    assert.equal(importStatusAlias('Requires Review'), 'flagged')
    assert.equal(importStatusAlias(''), null)
  })
  await ok('importance spellings match the four configured values; types stay user-defined', () => {
    const importance = SEED_FIELD_DEFS.find((f) => f.key === 'importance')!
    for (const value of ['critical', 'high', 'low', 'medium']) {
      const found = importance.options?.find((option) => normKey(option) === normKey(value))
      assert.ok(found, `configured importance option ${value}`)
      assert.equal(resolveOptionValue(importance, value), importance.optionValues?.[found!] ?? found)
    }
    const type = SEED_FIELD_DEFS.find((f) => f.key === 'type')!
    assert.equal(resolveOptionValue(type, 'Supplier'), type.optionValues?.Supplier ?? 'Supplier')
    assert.equal(resolveImportedType(type, 'Custom type'), 'Custom type')
    assert.equal(resolveImportedType(type, '  New imported classification  '), 'New imported classification')
    assert.equal(resolveImportedType(type, '  '), '')
    assert.equal(resolveImportedType(undefined, 'Imported without a field definition'), 'Imported without a field definition')
  })
  await ok('Arabic option labels resolve to the stored option', () => {
    const asset = SEED_FIELD_DEFS.find((f) => f.key === 'asset_class')!
    assert.equal(resolveOptionValue(asset, 'مستأجر'), 'Leased')
  })
  await ok('"—" and empty cells do not overwrite anything', () => {
    assert.equal(coerceImportValue(d('short_text'), '—'), undefined)
    assert.equal(coerceImportValue(d('short_text'), '  '), undefined)
  })
  await ok('key=value | key=value cells parse', () => {
    assert.deepEqual(parseCustomFieldsCell('a=1 | b=x=y'), { a: '1', b: 'x=y' })
    assert.deepEqual(parseCustomFieldsCell('{"a":2}'), { a: 2 })
  })
}

console.log(`\nPASS import attachments: ${passed} checks`)
