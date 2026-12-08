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

const {
  buildExport, parseImportFile, autoMapColumns, bundleForRow, coerceImportValue, parseCustomFieldsCell, resolveOptionValue,
} = await import('../src/lib/dataExchange')
const { SEED_FIELD_DEFS } = await import('../src/lib/customFields')
const { loadLanguage } = await import('../src/lib/i18n')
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
    vault_code: 'TOP-SECRET',
  },
  summary: '', governorate: 'Amman', port: '', ipAddress: '', username: '', password: '', importance: 'high', type: 'partner',
  note: '', number: '', serialNumber: '', registerCode: '',
} as unknown as Company)

const companies = [company('c-1', 'Desert Labs', 'Amman', 1), company('c-2', 'شركة النخيل', 'Irbid', 50)]
const ALL_FIELDS = ['id', 'name', 'city', 'country', 'lat', 'lng', 'importance', 'type', 'tags', 'employees', 'revenue', 'logo', 'categoryId', 'statusId']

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

console.log('\n5. Value coercion')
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
  await ok('Arabic option labels resolve to the stored option', () => {
    const asset = SEED_FIELD_DEFS.find((f) => f.key === 'asset_class')!
    assert.equal(resolveOptionValue(asset, 'مستأجر'), 'Leased')
    const importance = SEED_FIELD_DEFS.find((f) => f.key === 'importance')
    if (importance?.options?.length) {
      const label = importance.options[0]
      assert.equal(resolveOptionValue(importance, label.toUpperCase()), importance.optionValues?.[label] ?? label)
    }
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
