/**
 * Record normalisation.
 *
 * Records reach the store from four places: the seed file, the create/edit form,
 * a file import, and whatever a previous version of the app wrote to local
 * storage. Only the first two are guaranteed to be well-formed, so everything is
 * normalised on the way in — coordinates become numbers, arrays become arrays,
 * missing fields get defaults. Without this, one legacy row with `lat: "42.7"`
 * (a string) makes `lat.toFixed()` throw inside the popup and React unmounts the
 * entire app.
 */
import type { Company, Contact, SyncState } from './types'
import { categories as TAXONOMY_CATEGORIES, statuses as TAXONOMY_STATUSES } from './seed'

const toNumber = (value: unknown): number | null => {
  if (value === null || value === undefined || value === '') return null
  const n = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(n) ? n : null
}

/** Valid WGS84 point, or null. Never invents coordinates. */
export function normalizeCoordinate(lat: unknown, lng: unknown): { lat: number | null; lng: number | null } {
  const la = toNumber(lat)
  const ln = toNumber(lng)
  if (la === null || ln === null || Math.abs(la) > 90 || Math.abs(ln) > 180) return { lat: null, lng: null }
  return { lat: la, lng: ln }
}

const asArray = <T,>(value: unknown): T[] => (Array.isArray(value) ? (value as T[]) : [])

const SYNC_STATES: SyncState[] = ['synced', 'pending', 'syncing', 'conflict']

const CATEGORY_IDS = new Set(TAXONOMY_CATEGORIES.map((c) => c.id))

/**
 * User-defined categories register themselves here at store load/add/remove,
 * so imported or hand-edited records keep their category instead of silently
 * collapsing to the fallback taxonomy.
 */
export const registerCategoryId = (id: string) => { CATEGORY_IDS.add(id) }
export const unregisterCategoryId = (id: string) => { CATEGORY_IDS.delete(id) }
const STATUS_IDS = new Set(TAXONOMY_STATUSES.map((s) => s.id))
/** User-configured status options register their stable IDs before records normalize. */
export const registerStatusId = (id: string) => { if (typeof id === 'string' && id) STATUS_IDS.add(id) }
/** Category/status ids are closed taxonomies — anything else falls back safely. */
const taxonomyId = (value: unknown, ids: Set<string>, fallback: string): string =>
  typeof value === 'string' && ids.has(value) ? value : fallback

type UnknownRecord = Partial<Company> & Record<string, unknown>

/** A logo is a single photograph; anything malformed becomes null, not a throw. */
function normalizeLogo(raw: unknown, fallbackId: string): Company['logo'] {
  if (!raw || typeof raw !== 'object') return null
  const logo = raw as Record<string, unknown>
  if (typeof logo.src !== 'string' || !logo.src) return null
  return {
    id: typeof logo.id === 'string' ? logo.id : `${fallbackId}-logo`,
    name: typeof logo.name === 'string' ? logo.name : 'logo',
    src: logo.src,
    kind: 'photo',
    caption: typeof logo.caption === 'string' ? logo.caption : undefined,
    size: typeof logo.size === 'string' ? logo.size : undefined,
    path: typeof logo.path === 'string' ? logo.path : undefined,
    takenAt: typeof logo.takenAt === 'string' ? logo.takenAt : undefined,
  }
}

export function normalizeCompany(raw: unknown, fallbackId: string, options: { preserveImportedBlanks?: boolean } = {}): Company {
  const input = (raw && typeof raw === 'object' ? raw : {}) as UnknownRecord
  const preserveImportedBlanks = options.preserveImportedBlanks === true
  const lat = input.lat ?? null
  const lng = input.lng ?? null
  const coordinates = normalizeCoordinate(lat, lng)
  const photos = asArray<Record<string, unknown>>(input.photos)
    .filter((p) => p && typeof p === 'object' && typeof p.src === 'string' && p.src.length > 0)
    /* Anything rendered must be a string: a caption written as an object by an
       importer would otherwise make React throw while rendering the gallery. */
    .map((p, i) => ({
      id: typeof p.id === 'string' && p.id ? p.id : `${fallbackId}-p${i + 1}`,
      name: typeof p.name === 'string' ? p.name : `photo-${i + 1}.jpg`,
      src: String(p.src),
      kind: 'photo' as const,
      caption: typeof p.caption === 'string' ? p.caption : undefined,
      path: typeof p.path === 'string' ? p.path : undefined,
      content: typeof p.content === 'string' ? p.content : undefined,
      takenAt: typeof p.takenAt === 'string' ? p.takenAt : undefined,
      size: typeof p.size === 'string' ? p.size : undefined,
    }))

  return {
    id: typeof input.id === 'string' && input.id ? input.id : fallbackId,
    /* Imports must preserve blanks verbatim; other legacy records retain the
       existing readable fallback so older incomplete rows remain identifiable. */
    name: preserveImportedBlanks && typeof input.name === 'string'
      ? input.name
      : typeof input.name === 'string' && input.name.trim()
        ? input.name
        : typeof input.website === 'string' && input.website
          ? input.website.replace(/^https?:\/\//, '')
          : typeof input.city === 'string' && input.city
            ? `Unnamed company · ${input.city}`
            : 'Untitled company (no name recorded)',
    categoryId: preserveImportedBlanks && input.categoryId === '' ? '' : taxonomyId(input.categoryId, CATEGORY_IDS, 'technology'),
    statusId: preserveImportedBlanks && input.statusId === '' ? '' : taxonomyId(input.statusId, STATUS_IDS, 'active'),
    country: typeof input.country === 'string' ? input.country : '',
    region: typeof input.region === 'string' ? input.region : '',
    city: typeof input.city === 'string' ? input.city : '',
    address: typeof input.address === 'string' ? input.address : '',
    lat: coordinates.lat,
    lng: coordinates.lng,
    phone: typeof input.phone === 'string' ? input.phone : '',
    email: typeof input.email === 'string' ? input.email : '',
    website: typeof input.website === 'string' ? input.website : '',
    employees: toNumber(input.employees) ?? (preserveImportedBlanks ? null : 0),
    revenue: toNumber(input.revenue) ?? (preserveImportedBlanks ? null : 0),
    description: typeof input.description === 'string' ? input.description : '',
    tags: asArray<unknown>(input.tags).filter((t) => typeof t === 'string' || typeof t === 'number').map(String),
    contacts: asArray<Record<string, unknown>>(input.contacts)
      .filter((c) => c && typeof c === 'object')
      .map((c) => ({
        name: typeof c.name === 'string' ? c.name : '',
        role: typeof c.role === 'string' ? c.role : '',
        email: typeof c.email === 'string' ? c.email : '',
        phone: typeof c.phone === 'string' ? c.phone : '',
      })) as Contact[],
    formVersion: toNumber(input.formVersion) ?? 1,
    syncState: SYNC_STATES.includes(input.syncState as SyncState) ? (input.syncState as SyncState) : 'pending',
    updatedAt: typeof input.updatedAt === 'string' ? input.updatedAt : new Date().toISOString(),
    createdAt: typeof input.createdAt === 'string' ? input.createdAt : new Date().toISOString(),
    createdBy: typeof input.createdBy === 'string' && input.createdBy.trim() ? input.createdBy : undefined,
    healthScore: toNumber(input.healthScore) ?? 50,
    photos,
    documents: asArray<Record<string, unknown>>(input.documents)
      .filter((d) => d && typeof d === 'object')
      .map((d, i) => ({
        id: typeof d.id === 'string' ? d.id : `${fallbackId}-doc-${i + 1}`,
        name: typeof d.name === 'string' ? d.name : `document-${i + 1}`,
        src: typeof d.src === 'string' ? d.src : '',
        kind: 'document' as const,
        size: typeof d.size === 'string' ? d.size : undefined,
        path: typeof d.path === 'string' ? d.path : undefined,
        content: typeof d.content === 'string' ? d.content : undefined,
      })),
    recordVersion: toNumber(input.recordVersion) ?? 1,
    customFields:
      input.customFields && typeof input.customFields === 'object' && !Array.isArray(input.customFields)
        ? (input.customFields as Company['customFields'])
        : {},
    archived: Boolean(input.archived),

    /* Fields added to the record model; every one is optional on input. */
    summary: typeof input.summary === 'string' ? input.summary : '',
    governorate: typeof input.governorate === 'string' ? input.governorate : '',
    port: input.port === null || input.port === undefined ? '' : String(input.port),
    ipAddress: typeof input.ipAddress === 'string' ? input.ipAddress : '',
    username: typeof input.username === 'string' ? input.username : '',
    password: typeof input.password === 'string' ? input.password : '',
    importance: typeof input.importance === 'string' ? input.importance : '',
    type: typeof input.type === 'string' ? input.type : '',
    note: typeof input.note === 'string' ? input.note : '',
    number: input.number === null || input.number === undefined ? '' : String(input.number),
    serialNumber: input.serialNumber === null || input.serialNumber === undefined ? '' : String(input.serialNumber),
    registerCode: input.registerCode === null || input.registerCode === undefined ? '' : String(input.registerCode),
    logo: normalizeLogo(input.logo, fallbackId),
    primaryPhotoId: (() => {
      const wanted = typeof input.primaryPhotoId === 'string' ? input.primaryPhotoId : null
      if (!wanted) return photos.length ? photos[0].id : null
      return photos.some((p) => p.id === wanted) ? wanted : photos.length ? photos[0].id : null
    })(),
  }
}

/** Formats a possibly-untrusted coordinate without throwing. */
export function formatCoord(value: unknown, digits = 6): string {
  const n = toNumber(value)
  return n === null ? '—' : n.toFixed(digits)
}

/** A record can be plotted only when both coordinates are valid numbers. */
export function hasCoordinates(company: Pick<Company, 'lat' | 'lng'>): boolean {
  return typeof company.lat === 'number' && typeof company.lng === 'number'
    && Number.isFinite(company.lat) && Number.isFinite(company.lng)
}
