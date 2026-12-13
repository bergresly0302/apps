import type { ActivityItem, AttachedFile, Category, Company, FormDef, StatusDef, SyncOperation } from './types'
import { CATEGORY_PHOTOS, SHARED_PHOTOS } from './samplePhotos'

export const categories: Category[] = [
  { id: 'manufacturing', name: 'Manufacturing', color: '#2dd4bf', icon: 'building', count: 0, description: 'Production plants and industrial facilities' },
  { id: 'logistics', name: 'Logistics', color: '#60a5fa', icon: 'layers', count: 0, description: 'Freight, warehousing and distribution' },
  { id: 'retail', name: 'Retail', color: '#fbbf24', icon: 'tags', count: 0, description: 'Store networks and consumer outlets' },
  { id: 'technology', name: 'Technology', color: '#a78bfa', icon: 'command', description: 'Software, hardware and IT services', count: 0 },
  { id: 'energy', name: 'Energy', color: '#34d399', icon: 'trend', count: 0, description: 'Generation, utilities and renewables' },
  { id: 'healthcare', name: 'Healthcare', color: '#f87171', icon: 'shield', count: 0, description: 'Clinics, labs and medical suppliers' },
]

export const statuses: StatusDef[] = [
  { id: 'active', name: 'Active', tone: 'success' },
  { id: 'pending', name: 'Under Review', tone: 'warning' },
  { id: 'onboarding', name: 'In Preparation', tone: 'info' },
  { id: 'inactive', name: 'Inactive', tone: 'neutral' },
  { id: 'flagged', name: 'Needs Review', tone: 'danger' },
]

/** Bundled imagery per category — see `samplePhotos.ts`. */

const photo = (id: string, name: string, src: string, caption: string, takenAt: string): AttachedFile => ({
  id, name, src, kind: 'photo', caption, takenAt,
})

/**
 * Photo sets are composed per company: its category image, the group HQ, and a
 * site view. Records without imagery fall back to the category shot alone, which
 * is what the gallery's "1 of 1" state is designed for.
 */
function photoSet(id: string, categoryId: string, city: string, count: number): AttachedFile[] {
  const category = CATEGORY_PHOTOS[categoryId] ?? CATEGORY_PHOTOS.technology
  const library: AttachedFile[] = [
    // the company's own category shots lead: exterior first, then the interior
    ...category.map((p, i) => photo(`${id}-p${i + 1}`, `${categoryId}-${p.name}`, p.src,
      i === 0 ? `${city} — ${p.caption.toLowerCase()}` : p.caption, p.takenAt)),
    ...SHARED_PHOTOS.map((p, i) => photo(`${id}-p${category.length + i + 1}`, p.name, p.src, p.caption, p.takenAt)),
  ]
  /* Every record carries at least four photographs so the gallery is
     demonstrable on any company, not just the first few in the registry. */
  return library.slice(0, Math.max(4, count))
}

function docSet(id: string): AttachedFile[] {
  return [
    { id: `${id}-d1`, name: 'trade-licence-2026.pdf', src: '', kind: 'document', size: '418 KB' },
    { id: `${id}-d2`, name: 'facility-audit.pdf', src: '', kind: 'document', size: '1.2 MB' },
  ]
}

const c = (
  id: string, name: string, categoryId: string, statusId: string,
  city: string, region: string, country: string,
  lat: number | null, lng: number | null,
  employees: number, revenue: number, health: number,
  sync: Company['syncState'], updated: string, tags: string[], description: string,
): Company => ({
  id, name, categoryId, statusId, city, region, country,
  address: `${Math.floor(Math.random() * 180) + 1} ${['Harbour', 'Kaiser', 'Rue Lafayette', 'Váci', 'High Holborn', 'Gran Via'][Math.floor(Math.random() * 6)]}`,
  lat, lng, phone: `+${30 + (employees % 20)} ${100 + (health % 800)} ${2000 + (employees % 700)}`,
  email: `contact@${name.toLowerCase().replace(/[^a-z]+/g, '')}.com`,
  website: `https://${name.toLowerCase().replace(/[^a-z]+/g, '')}.com`,
  employees, revenue, description, tags,
  contacts: [
    { name: 'Elena Petrova', role: 'Operations Director', email: 'e.petrova@example.com', phone: '+30 690 112 334' },
    { name: 'Marco Rossi', role: 'Account Manager', email: 'm.rossi@example.com', phone: '+39 340 556 778' },
  ],
  summary: `${city} · ${description.split(/[.;]/)[0].trim()}`,
  governorate: region,
  port: String(8000 + (employees % 1200)),
  ipAddress: `10.${20 + (Number(id.slice(2)) % 40)}.${health % 250}.${(employees % 250) + 1}`,
  username: `ops-${name.toLowerCase().replace(/[^a-z]+/g, '').slice(0, 12)}`,
  /* Sample credential: the registry's Password column, the record views and the
     ip_port_username_password attachment naming all demonstrate out of the box. */
  password: `vault.${id.slice(2)}.2026`,
  importance: health >= 85 ? 'Critical' : health >= 70 ? 'High' : health >= 55 ? 'Medium' : 'Low',
  type: ['Customer', 'Partner', 'Supplier'][Number(id.slice(2)) % 3],
  note: Number(id.slice(2)) % 4 === 0 ? 'Quarterly review outstanding — see audit pack.' : '',
  number: `AC-${id.slice(2)}`,
  serialNumber: `SN-${(Number(id.slice(2)) * 137).toString(36).toUpperCase()}`,
  registerCode: `REG-${country.slice(0, 2).toUpperCase()}-${1000 + Number(id.slice(2))}`,
  logo: null,
  formVersion: 3, syncState: sync, updatedAt: updated, createdAt: '2026-03-11T09:24:00Z',
  healthScore: health,
  // Varies per record so the gallery shows single-photo and multi-photo cases.
  photos: photoSet(id, categoryId, city, 4 + (Number(id.slice(2)) % 3)),
  documents: docSet(id),
  recordVersion: 1 + (Number(id.slice(2)) % 3),
  customFields: {
    registration_number: `BG-${id.slice(2)}-2026`,
    establishment_date: '2014-05-19',
    credit_rating: ['A', 'A-', 'BBB+', 'AA-'][Number(id.slice(2)) % 4],
    annual_revenue: revenue,
    margin: 12 + (Number(id.slice(2)) % 18),
    revenue_per_employee: Math.round(revenue / Math.max(employees, 1)),
  },
})

const seedCompanies: Company[] = [
  c('c-101', 'Helios Manufacturing', 'manufacturing', 'active', 'Sofia', 'Sofia City', 'Bulgaria', 42.6977, 23.3219, 480, 24_300_000, 88, 'synced', '2026-11-21T14:02:00Z', ['iso-9001', 'export'], 'Precision components for industrial automation, three plants across the Balkans.'),
  c('c-102', 'Northwind Logistics', 'logistics', 'active', 'Rotterdam', 'South Holland', 'Netherlands', 51.9244, 4.4777, 1250, 61_800_000, 92, 'synced', '2026-11-20T08:15:00Z', ['cold-chain', 'eu'], 'Pan-European freight network with 14 distribution hubs and cold-chain capability.'),
  c('c-103', 'Verde Retail Group', 'retail', 'pending', 'Milan', 'Lombardy', 'Italy', 45.4642, 9.19, 3200, 142_000_000, 64, 'pending', '2026-11-22T06:40:00Z', ['b2c', 'franchise'], 'Specialty food retail chain with 96 stores across northern Italy.'),
  c('c-104', 'Quantum Grid', 'technology', 'active', 'Berlin', 'Berlin', 'Germany', 52.52, 13.405, 210, 18_900_000, 79, 'synced', '2026-11-19T11:05:00Z', ['saas', 'energy'], 'Grid-optimisation software for regional utilities and aggregation platforms.'),
  c('c-105', 'Aurora Energy Systems', 'energy', 'active', 'Vienna', 'Vienna', 'Austria', 48.2082, 16.3738, 640, 88_400_000, 85, 'synced', '2026-11-18T16:30:00Z', ['renewables'], 'Solar and storage infrastructure developer with 1.2 GW under management.'),
  c('c-106', 'MediCore Labs', 'healthcare', 'flagged', 'Zurich', 'Zurich', 'Switzerland', 47.3769, 8.5417, 95, 7_600_000, 41, 'conflict', '2026-11-22T09:12:00Z', ['diagnostics'], 'Clinical diagnostics laboratory; data-quality review outstanding.'),
  c('c-107', 'Baltic Steel Works', 'manufacturing', 'active', 'Gdansk', 'Pomerania', 'Poland', 54.352, 18.6466, 890, 54_200_000, 73, 'synced', '2026-11-17T10:00:00Z', ['heavy-industry'], 'Structural steel fabrication serving shipbuilding and construction.'),
  c('c-108', 'Lumen Health Partners', 'healthcare', 'onboarding', 'Prague', 'Prague', 'Czechia', 50.0755, 14.4378, 140, 11_300_000, 58, 'pending', '2026-11-22T07:25:00Z', ['clinics'], 'Outpatient clinic network onboarding to the group registry.'),
  c('c-109', 'Atlas Freightline', 'logistics', 'active', 'Hamburg', 'Hamburg', 'Germany', 53.5511, 9.9937, 430, 29_700_000, 81, 'synced', '2026-11-16T13:48:00Z', ['port', 'rail'], 'Multimodal freight forwarder operating out of the port of Hamburg.'),
  c('c-110', 'Nimbus Data Systems', 'technology', 'inactive', 'Tallinn', 'Harju', 'Estonia', 59.437, 24.7536, 60, 4_100_000, 52, 'synced', '2026-10-30T09:05:00Z', ['datacenter'], 'Colocation and managed infrastructure; contract under review.'),
  c('c-111', 'Solaris Foods', 'retail', 'active', 'Athens', 'Attica', 'Greece', 37.9838, 23.7275, 780, 33_500_000, 76, 'synced', '2026-11-15T12:00:00Z', ['organic', 'export'], 'Mediterranean food producer and distributor with export operations.'),
  c('c-112', 'Vertex Robotics', 'manufacturing', 'active', 'Lyon', 'Auvergne-Rhône-Alpes', 'France', 45.764, 4.8357, 165, 21_400_000, 90, 'synced', '2026-11-21T08:20:00Z', ['automation', 'robotics'], 'Robotic assembly cells and vision inspection systems.'),
  c('c-113', 'Cobalt Trading', 'logistics', 'pending', 'Antwerp', 'Flanders', 'Belgium', 51.2194, 4.4025, 72, 15_900_000, 61, 'pending', '2026-11-22T05:10:00Z', ['commodities'], 'Commodity trading and bonded warehousing services.'),
  c('c-114', 'Helix BioWorks', 'healthcare', 'active', 'Basel', 'Basel-Stadt', 'Switzerland', 47.5596, 7.5886, 320, 47_200_000, 87, 'synced', '2026-11-20T15:35:00Z', ['biotech', 'rnd'], 'Biotech research and contract manufacturing for clinical trials.'),
  c('c-115', 'Meridian Utilities', 'energy', 'active', 'Copenhagen', 'Capital Region', 'Denmark', 55.6761, 12.5683, 1100, 176_000_000, 83, 'synced', '2026-11-14T10:15:00Z', ['district-heating'], 'District heating and water utility serving the greater Copenhagen area.'),
  c('c-116', 'Fjord Analytics', 'technology', 'onboarding', 'Oslo', 'Oslo', 'Norway', 59.9139, 10.7522, 48, 6_800_000, 68, 'pending', '2026-11-22T08:55:00Z', ['analytics'], 'Maritime telemetry analytics; onboarding documents pending.'),
  c('c-117', 'Iberia Retail Co', 'retail', 'active', 'Madrid', 'Madrid', 'Spain', 40.4168, -3.7038, 2100, 96_300_000, 71, 'synced', '2026-11-13T17:40:00Z', ['b2c'], 'Fashion retail group with 210 stores across Iberia.'),
  c('c-118', 'Terra Mining Group', 'energy', 'inactive', 'Katowice', 'Silesia', 'Poland', 50.2649, 19.0238, 3400, 203_000_000, 44, 'synced', '2026-10-28T11:20:00Z', ['extractives'], 'Coal transition programme; assets being wound down responsibly.'),
  c('c-119', 'Cascade Water Tech', 'technology', 'active', 'Amsterdam', 'North Holland', 'Netherlands', 52.3676, 4.9041, 130, 12_700_000, 84, 'synced', '2026-11-12T09:00:00Z', ['cleantech'], 'Industrial water treatment controls and remote monitoring.'),
  c('c-120', 'Orchid Hospitality', 'retail', 'pending', 'Lisbon', 'Lisbon', 'Portugal', 38.7223, -9.1393, 560, 38_900_000, 57, 'pending', '2026-11-21T19:05:00Z', ['hospitality'], 'Boutique hotel portfolio; registry entry awaiting review.'),
  c('c-121', 'Skyline Aviation Services', 'logistics', 'active', 'Dublin', 'Leinster', 'Ireland', 53.3498, -6.2603, 240, 27_800_000, 80, 'synced', '2026-11-11T08:30:00Z', ['aviation'], 'Ground handling and MRO logistics at Dublin and Shannon.'),
  c('c-122', 'Praxis Legal Advisors', 'technology', 'active', 'Luxembourg', 'Luxembourg', 'Luxembourg', 49.6116, 6.1319, 85, 19_200_000, 75, 'synced', '2026-11-10T14:45:00Z', ['legal'], 'Corporate advisory firm supporting regulated cross-border entities.'),
  c('c-123', 'Ural Machinery', 'manufacturing', 'inactive', 'Bucharest', 'Bucharest', 'Romania', 44.4268, 26.1025, 610, 31_600_000, 38, 'synced', '2026-10-22T13:00:00Z', ['heavy-industry'], 'Heavy machinery assembly; sanctions screening in progress.'),
  c('c-124', 'Solara Ventures', 'energy', 'pending', 'Valletta', 'Valletta', 'Malta', 35.8989, 14.5146, 34, 3_900_000, 49, 'pending', '2026-11-22T04:20:00Z', ['solar'], 'Early-stage solar developer; KYC outstanding.'),
  c('c-125', 'Nordic Fisheries', 'logistics', 'active', 'Bergen', 'Vestland', 'Norway', 60.3913, 5.3221, 420, 44_500_000, 86, 'synced', '2026-11-09T06:15:00Z', ['seafood', 'export'], 'Sustainable seafood processing and cold-chain export.'),
  c('c-126', 'Granite Insurance', 'healthcare', 'active', 'Edinburgh', 'Scotland', 'United Kingdom', 55.9533, -3.1883, 690, 112_000_000, 78, 'synced', '2026-11-08T10:05:00Z', ['insurance'], 'Specialty health and life underwriting for group members.'),
  c('c-127', 'Cobalt Sky Media', 'technology', 'inactive', 'Warsaw', 'Masovia', 'Poland', 52.2297, 21.0122, 120, 9_400_000, 46, 'synced', '2026-10-19T15:30:00Z', ['media'], 'Media production studio; dormant during restructuring.'),
  c('c-128', 'Tulip Agri Coop', 'manufacturing', 'active', 'Utrecht', 'Utrecht', 'Netherlands', 52.0907, 5.1214, 260, 23_100_000, 82, 'synced', '2026-11-07T07:50:00Z', ['agri', 'coop'], 'Agricultural cooperative for protected horticulture.'),
  c('c-129', 'Argent Finance', 'healthcare', 'active', 'Zurich', 'Zurich', 'Switzerland', 47.3769, 8.5417, 310, 156_000_000, 89, 'synced', '2026-11-06T11:11:00Z', ['finance'], 'Treasury and trade finance services for the group.'),
  c('c-130', 'Blue Harbor Shipping', 'logistics', 'active', 'Piraeus', 'Attica', 'Greece', 37.9421, 23.6466, 880, 71_400_000, 74, 'synced', '2026-11-05T09:35:00Z', ['maritime'], 'Container and bulk shipping operations in the eastern Mediterranean.'),
  c('c-131', 'Pinecrest Analytics', 'technology', 'active', 'Helsinki', 'Uusimaa', 'Finland', 60.1699, 24.9384, 65, 8_200_000, 77, 'synced', '2026-11-04T13:20:00Z', ['research'], 'Applied research in industrial analytics.'),
  c('c-132', 'Mistral Motors', 'manufacturing', 'pending', 'Marseille', 'Provence', 'France', 43.2965, 5.3698, 1900, 168_000_000, 66, 'pending', '2026-11-21T16:45:00Z', ['automotive'], 'Electric vehicle drivetrain manufacturer; audit scheduled.'),
  c('c-133', 'Caldera Geo', 'energy', 'active', 'Reykjavik', 'Capital Region', 'Iceland', 64.1466, -21.9426, 55, 9_800_000, 83, 'synced', '2026-11-03T08:10:00Z', ['geothermal'], 'Geothermal survey and drilling consultancy.'),
  c('c-134', 'Silverleaf Pharma', 'healthcare', 'active', 'Ljubljana', 'Central Slovenia', 'Slovenia', 46.0569, 14.5058, 270, 34_600_000, 81, 'synced', '2026-11-02T12:40:00Z', ['pharma'], 'Generic pharmaceutical manufacturing and packaging.'),
  c('c-135', 'Harborline Foods', 'retail', 'active', 'Valencia', 'Valencia', 'Spain', 39.4699, -0.3763, 340, 26_700_000, 69, 'synced', '2026-11-01T10:25:00Z', ['food'], 'Regional food distribution for hospitality clients.'),
  c('c-136', 'Onyx Security Group', 'technology', 'active', 'Copenhagen', 'Capital Region', 'Denmark', 55.6761, 12.5683, 190, 22_300_000, 85, 'synced', '2026-10-31T09:45:00Z', ['security'], 'Managed security services and incident response.'),
  c('c-137', 'Alpine Rail Works', 'manufacturing', 'active', 'Innsbruck', 'Tyrol', 'Austria', 47.2692, 11.4041, 720, 67_900_000, 79, 'synced', '2026-10-29T14:15:00Z', ['rail'], 'Rolling-stock maintenance and component manufacturing.'),
  c('c-138', 'Delta Medical Supply', 'healthcare', 'pending', 'Bratislava', 'Bratislava', 'Slovakia', 48.1486, 17.1077, 145, 17_400_000, 55, 'pending', '2026-11-21T11:30:00Z', ['supply'], 'Medical consumables distribution; licence renewal pending.'),
  c('c-139', 'Evergreen Estates', 'retail', 'inactive', 'Zagreb', 'Zagreb', 'Croatia', 45.815, 15.9819, 90, 41_200_000, 43, 'synced', '2026-10-15T16:00:00Z', ['real-estate'], 'Commercial property portfolio under divestment review.'),
  c('c-140', 'Titan Fabrication', 'manufacturing', 'active', 'Bilbao', 'Basque Country', 'Spain', 43.263, -2.935, 540, 39_800_000, 72, 'synced', '2026-10-27T11:05:00Z', ['metal'], 'Metal fabrication for marine and offshore sectors.'),
]

/* Deterministic "added by" spread so the Reports screen has meaningful signal.
   Every seeded record gets a plausible creator and an addition timestamp spread
   across the last hours, days, weeks and months (relative to first load). */
const SEED_CREATORS = [
  'Elena Petrova', 'Marco Rossi', 'Ana Kovač', 'Marco Rossi', 'Sofia Almeida',
  'Elena Petrova', 'Ana Kovač', 'Marco Rossi', 'Elena Petrova', 'Sofia Almeida',
]
const HOUR_MS = 3600_000
const DAY_MS = 24 * HOUR_MS
const createdOffsetMs = (i: number): number => {
  if (i < 6) return (i + 1) * 3 * HOUR_MS                       /* today: 3h–18h ago */
  if (i < 16) return DAY_MS + (i - 6) * 0.68 * DAY_MS           /* this week: ~1–7.8d */
  if (i < 28) return 7.5 * DAY_MS + (i - 16) * 1.75 * DAY_MS    /* this month: ~8–29d */
  return 40 * DAY_MS + (i - 28) * 27 * DAY_MS                   /* older: ~40–340d */
}
export const companies: Company[] = seedCompanies.map((c, i) => ({
  ...c,
  createdBy: SEED_CREATORS[i % SEED_CREATORS.length],
  createdAt: new Date(Date.now() - createdOffsetMs(i)).toISOString(),
}))

/* Companies deliberately without coordinates — exercises the "unlocated" drawer */
export const unlocatedIds = ['c-122']

/* Records that ship in the archive, so the restore flow is populated on first run */
export const archivedIds = ['c-110', 'c-139']
companies.forEach((x) => {
  if (unlocatedIds.includes(x.id)) {
    x.lat = null
    x.lng = null
  }
  if (archivedIds.includes(x.id)) x.archived = true
})

export const seedCategories = categories.map((cat) => ({
  ...cat,
  count: companies.filter((x) => x.categoryId === cat.id && !x.archived).length,
}))

export const activities: ActivityItem[] = [
  { id: 'a1', actor: 'Elena Petrova', action: 'updated', target: 'MediCore Labs', at: '2026-11-22T09:12:00Z', tone: 'warning' },
  { id: 'a2', actor: 'Marco Rossi', action: 'created', target: 'Fjord Analytics', at: '2026-11-22T08:55:00Z', tone: 'success' },
  { id: 'a3', actor: 'System', action: 'conflict detected on', target: 'MediCore Labs', at: '2026-11-22T09:10:00Z', tone: 'danger' },
  { id: 'a4', actor: 'Ana Kovač', action: 'imported 128 records into', target: 'Companies', at: '2026-11-22T07:40:00Z', tone: 'info' },
  { id: 'a5', actor: 'Lars Nielsen', action: 'published form version 3 of', target: 'Company registration', at: '2026-11-21T18:05:00Z', tone: 'info' },
  { id: 'a6', actor: 'Elena Petrova', action: 'archived', target: 'Ural Machinery', at: '2026-11-21T15:22:00Z', tone: 'neutral' },
  { id: 'a7', actor: 'System', action: 'completed overnight backup of', target: 'Acme Holding', at: '2026-11-21T02:00:00Z', tone: 'success' },
  { id: 'a8', actor: 'Marco Rossi', action: 'exported 42 records from', target: 'Logistics category', at: '2026-11-20T16:44:00Z', tone: 'info' },
]

export const syncQueue: SyncOperation[] = [
  { id: 's1', entity: 'company', entityName: 'Mistral Motors', op: 'update', device: 'MacBook Pro · Sofia', queuedAt: '2026-11-22T09:31:00Z', state: 'pending' },
  { id: 's2', entity: 'company', entityName: 'Verde Retail Group', op: 'create', device: 'iPad · Milan', queuedAt: '2026-11-22T09:14:00Z', state: 'pending', attachment: 'store-audit.pdf' },
  { id: 's3', entity: 'company', entityName: 'MediCore Labs', op: 'update', device: 'Surface · Zurich', queuedAt: '2026-11-22T09:10:00Z', state: 'conflict' },
  { id: 's4', entity: 'form', entityName: 'Company registration v3', op: 'update', device: 'Web · Chrome', queuedAt: '2026-11-22T08:02:00Z', state: 'synced' },
  { id: 's5', entity: 'company', entityName: 'Lumen Health Partners', op: 'create', device: 'iPhone · Prague', queuedAt: '2026-11-22T07:25:00Z', state: 'pending', attachment: 'clinic-photos.zip' },
  { id: 's6', entity: 'attachment', entityName: 'Solaris Foods — invoice-nov.pdf', op: 'create', device: 'MacBook Pro · Sofia', queuedAt: '2026-11-22T06:58:00Z', state: 'syncing' },
]

/* Company registration form — the live form definition used by the builder */
export const seedForm: FormDef = {
  id: 'form-company',
  name: 'Company registration',
  version: 3,
  status: 'published',
  updatedAt: '2026-11-21T18:05:00Z',
  sections: [
    { id: 'sec-general', title: 'General information', hint: 'Identity and classification' },
    { id: 'sec-contact', title: 'Contact information', hint: 'How to reach the company' },
    { id: 'sec-location', title: 'Address & location', hint: 'WGS84 coordinates are validated' },
    { id: 'sec-finance', title: 'Financial information', hint: 'Visible to finance roles only' },
    { id: 'sec-media', title: 'Photographs & documents' },
    { id: 'sec-notes', title: 'Internal notes', hint: 'Never exported' },
  ],
  fields: [
    { id: 'f1', key: 'company_name', label: 'Company name', type: 'short_text', required: true, sectionId: 'sec-general', help: 'Legal trading name' },
    { id: 'f2', key: 'category', label: 'Category', type: 'select', required: true, sectionId: 'sec-general', options: ['Manufacturing', 'Logistics', 'Retail', 'Technology', 'Energy', 'Healthcare'] },
    { id: 'f3', key: 'status', label: 'Status', type: 'select', required: true, sectionId: 'sec-general', options: ['Active', 'Under Review', 'In Preparation', 'Inactive', 'Needs Review'] },
    { id: 'f4', key: 'registration_number', label: 'Registration number', type: 'short_text', required: true, sectionId: 'sec-general' },
    { id: 'f5', key: 'establishment_date', label: 'Establishment date', type: 'date', required: false, sectionId: 'sec-general' },
    { id: 'f6', key: 'employees', label: 'Employees', type: 'integer', required: false, sectionId: 'sec-general' },
    { id: 'f7', key: 'description', label: 'Description', type: 'long_text', required: false, sectionId: 'sec-general' },
    { id: 'f8', key: 'tags', label: 'Tags', type: 'tags', required: false, sectionId: 'sec-general' },
    { id: 'f9', key: 'telephone', label: 'Telephone', type: 'phone', required: false, sectionId: 'sec-contact' },
    { id: 'f10', key: 'email', label: 'Email', type: 'email', required: true, sectionId: 'sec-contact' },
    { id: 'f11', key: 'website', label: 'Website', type: 'url', required: false, sectionId: 'sec-contact' },
    { id: 'f12', key: 'contacts', label: 'Contact persons', type: 'repeating', required: false, sectionId: 'sec-contact', help: 'Name, role, email, phone' },
    { id: 'f13', key: 'country', label: 'Country', type: 'select', required: true, sectionId: 'sec-location', options: ['Bulgaria', 'Germany', 'Netherlands', 'Italy', 'France', 'Spain'] },
    { id: 'f14', key: 'city', label: 'City', type: 'short_text', required: true, sectionId: 'sec-location' },
    { id: 'f15', key: 'address', label: 'Street address', type: 'address', required: false, sectionId: 'sec-location' },
    { id: 'f16', key: 'coordinates', label: 'Geographic coordinates', type: 'coordinates', required: false, sectionId: 'sec-location' },
    { id: 'f17', key: 'service_area', label: 'Service area polygon', type: 'polygon', required: false, sectionId: 'sec-location' },
    { id: 'f18', key: 'annual_revenue', label: 'Annual revenue', type: 'currency', required: false, sectionId: 'sec-finance' },
    { id: 'f19', key: 'credit_rating', label: 'Credit rating', type: 'rating', required: false, sectionId: 'sec-finance' },
    { id: 'f20', key: 'margin', label: 'Gross margin', type: 'percentage', required: false, sectionId: 'sec-finance' },
    { id: 'f21', key: 'parent_company', label: 'Parent company', type: 'relationship', required: false, sectionId: 'sec-finance' },
    { id: 'f22', key: 'revenue_per_employee', label: 'Revenue per employee', type: 'formula', required: false, sectionId: 'sec-finance', help: 'annual_revenue / employees' },
    { id: 'f23', key: 'logo', label: 'Company logo', type: 'image', required: false, sectionId: 'sec-media' },
    { id: 'f24', key: 'photos', label: 'Facility photographs', type: 'image', required: false, sectionId: 'sec-media' },
    { id: 'f25', key: 'documents', label: 'Documents', type: 'file', required: false, sectionId: 'sec-media' },
    { id: 'f26', key: 'signature', label: 'Authorised signature', type: 'signature', required: false, sectionId: 'sec-media' },
    { id: 'f27', key: 'internal_notes', label: 'Internal notes', type: 'long_text', required: false, sectionId: 'sec-notes' },
    { id: 'f28', key: 'legacy_code', label: 'Legacy system code', type: 'short_text', required: false, archived: true, sectionId: 'sec-notes', help: 'Archived — historical values preserved' },
  ],
}
