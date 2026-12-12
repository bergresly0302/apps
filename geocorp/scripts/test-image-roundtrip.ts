/* Round-trip verification: field-based naming, images/<base> (logo) slot,
   All_images record folders, manifest logo flag, import restore. */
import { buildExport, parseImportFile, imageNameBase } from '../src/lib/dataExchange'
import { readZip } from '../src/lib/zip'
import type { Company } from '../src/lib/types'
import { readNaming } from '../src/components/ImageNamingControl'

const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='
const jpg = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q=='

const photo = (id: string, name: string, src: string) => ({ id, name, src, kind: 'photo' as const })

const common = {
  categoryId: 'technology', statusId: 'active', country: 'Bulgaria', region: '', address: '',
  lat: null, lng: null, phone: '', email: '', website: '', employees: 0, revenue: 0,
  description: '', summary: '', tags: [] as string[], contacts: [], formVersion: 3,
  syncState: 'synced' as const, updatedAt: '2026-01-01T00:00:00Z', createdAt: '2026-01-01T00:00:00Z',
  createdBy: 'Test', healthScore: 50, documents: [], recordVersion: 1, customFields: {},
  archived: false, governorate: '', port: '', importance: '', type: '', note: '',
  number: '', serialNumber: '', registerCode: '',
}

const acme = {
  ...common,
  id: 'c-a',
  name: 'Acme Holding',
  city: 'Sofia',
  username: 'U100',
  password: 's3cr3t.pass',
  ipAddress: '192.168.0.1',
  photos: [photo('a1', 'plant.jpg', jpg), photo('a2', 'site.jpg', jpg)],
  primaryPhotoId: 'a1',
  logo: { id: 'a-logo', name: 'brand.png', src: png, kind: 'photo' as const, caption: 'Brand' },
} as unknown as Company

const beta = {
  ...common,
  id: 'c-b',
  name: 'Beta',
  city: 'Berlin',
  photos: [photo('b1', 'plant.jpg', jpg)],
  primaryPhotoId: 'b1',
  logo: null,
} as unknown as Company

let failed = 0
const ok = (label: string, cond: boolean, extra = '') => {
  if (cond) console.log(`  OK ${label}`)
  else { failed++; console.log(`  FAIL ${label} ${extra}`) }
}

async function main() {
const namingDefaults = readNaming()
ok('new attachment naming defaults to IP, port, username, and password',
  JSON.stringify(namingDefaults.fields) === JSON.stringify(['ipAddress', 'port', 'username', 'password']))
const accessName = imageNameBase({ ipAddress: '192.168.0.1', port: '8080', username: 'operator', password: 'test-secret' } as unknown as Company, namingDefaults.fields)
ok('attachment basename includes the password after address, port, and username', accessName === '192.168.0.1_8080_operator_test-secret', accessName)
const naming = { enabled: true, fields: ['name', 'city', 'username', 'ipAddress', 'password'] }

/* — name built from chosen fields; dots kept for IP + password — */
const base = imageNameBase(acme, naming.fields)
console.log(`  base = ${base}`)
ok('base joins with _, keeps casing and dots', base === 'Acme_Holding_Sofia_U100_192.168.0.1_s3cr3t.pass', base)
const betaBase = imageNameBase(beta, naming.fields)

const { blob } = await buildExport(
  [acme, beta],
  { format: 'zip', fields: ['name'], includePhotos: true, includeDocuments: false, includeCustomFields: false, imageNaming: naming },
  [],
)
const zip = await readZip(await blob.arrayBuffer())
const names = [...zip.keys()]

ok(`images/<base>.png = Acme logo`, names.includes(`images/${base}.png`), names.filter((n) => n.startsWith('images/')).join(', '))
ok(`images/<betaBase>.jpg = Beta primary (no logo)`, names.includes(`images/${betaBase}.jpg`),
  names.filter((n) => n.startsWith('images/')).join(', '))
const folder = `All_images/${base}`
ok('record folder exists', names.includes(`${folder}/${base}_01.jpg`) && names.includes(`${folder}/${base}_02.jpg`),
  names.filter((n) => n.startsWith('All_images/')).join(', '))
ok('logo lands in the record folder after the photos', names.includes(`${folder}/${base}_03.png`))
const manifest = JSON.parse(new TextDecoder().decode(zip.get('All_images/manifest.json')!.data)) as Record<string, { logo?: boolean; primary?: boolean; name: string }[]>
ok('manifest flags the logo', Boolean(manifest['c-a']?.some((e) => e.logo)))
ok('manifest flags the primary photo', Boolean(manifest['c-a']?.some((e) => e.primary)))
ok('manifest lists Beta images too', (manifest['c-b']?.length ?? 0) >= 1)

/* — import restores the logo as the logo field — */
const parsed = await parseImportFile(new File([blob], 'export.zip'))
const restored = parsed.photos?.['c-a'] ?? []
ok('import recovers all three images for Acme', restored.length === 3, `got ${restored.length}`)
ok('import flags exactly one logo', restored.filter((p) => p.logo).length === 1)
ok('import flags exactly one primary', restored.filter((p) => p.primary).length === 1)

/* — default layout also gives the main image a company-specific path — */
const plain = await buildExport(
  [acme],
  { format: 'zip', fields: ['name'], includePhotos: true, includeDocuments: false, includeCustomFields: false, imageNaming: { enabled: false, fields: [] } },
  [],
)
const plainZip = await readZip(await plain.blob.arrayBuffer())
ok('default layout writes a company-specific main image path', plainZip.has('images/Acme_Holding.png') && !plainZip.has('images/home.png'))

if (failed) {
  console.log(`\nFAIL roundtrip: ${failed} check(s)`)
  process.exitCode = 1
} else {
  console.log('\nPASS roundtrip: all checks')
}
}

void main()
