/**
 * Record serialisation and parsing for import / export.
 *
 * One table of field definitions drives every format, so a column added here
 * appears in CSV, XLSX, JSON, GeoJSON, KML and the import mapper without any
 * other change — the same principle the details panel uses for custom fields.
 */
import type { AttachedFile, Category, Company } from './types'
import { toCsv, parseCsvAsync, toXlsx, parseXlsx, type XlsxLinks } from './spreadsheet'
import { createZip, readZip, entryToDataUrl } from './zip'
import { formatFieldValue, optionPairs, readField, fieldOptionLabel, type CustomFieldDef } from './customFields'
import { loadLanguage, currentLang, translate } from './i18n'
import { categoryLabel } from './categoryLabels'
import { statuses as seedStatuses } from './seed'
import { statusChoices } from './customFields'
import { toDocx, toPptx } from './officeExport'

export type ExportFormat = 'csv' | 'xlsx' | 'json' | 'geojson' | 'kml' | 'kmz' | 'docx' | 'pptx' | 'zip'

/** Translate a key for the app's current language (English fallback). */
const tx = (key: string, fallback: string, vars?: Record<string, string | number>) =>
  translate(currentLang(), key, vars, fallback)

const colLabel = (key: string, fallback: string) => tx(`export.col.${key}`, fallback)

/** Script-safe normaliser: keeps letters/numbers from any script (Arabic included). */
export const normKey = (value: string) =>
  value.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')

/** Common text-file state aliases map to the stable built-in status IDs. */
export const importStatusAlias = (raw: string): string | null => {
  const value = normKey(raw)
  if (value === 'open') return 'active'
  if (value === 'closed') return 'inactive'
  if (value === 'needsreview' || value === 'requiresreview') return 'flagged'
  return null
}

/** Numbers in the wild: "1,234", "1 234", "١٢٣٤" — strip grouping, tolerate decimals. */
export function toNumberLoose(value: unknown): number | null {
  if (value === null || value === undefined) return null
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  let text = String(value).trim()
  if (!text) return null
  /* Arabic-Indic digits → western digits */
  text = text.replace(/[\u0660-\u0669]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
  /* keep digits, separators, minus, exponent; remove currency/letters */
  text = text.replace(/[^0-9+\-.,eE]/g, '')
  const hasComma = text.includes(',')
  const hasDot = text.includes('.')
  if (hasComma && hasDot) {
    /* whichever comes last is the decimal mark */
    text = text.lastIndexOf(',') > text.lastIndexOf('.') ? text.replace(/\./g, '').replace(',', '.') : text.replace(/,/g, '')
  } else if (hasComma) {
    /* 1,234,567 → thousands ; 12,5 → decimal */
    text = /^[+-]?\d{1,3}(,\d{3})+$/.test(text) ? text.replace(/,/g, '') : text.replace(',', '.')
  }
  const n = Number(text)
  return Number.isFinite(n) ? n : null
}

/* ------------- Image naming from field values (export & import) -------------
   File name = values of the fields the user picked, joined by underscores,
   original casing preserved (e.g. Acme_Holding_Sofia_U100_192.168.0.1_s3cr3t.pass).
   Dots stay so IP addresses and passwords keep their own dot-separation;
   other path-hostile characters are stripped. */
export const slugNamePart = (value: unknown): string =>
  String(value ?? '')
    .trim()
    .replace(/\s+/g, '_')
    .replace(/[^\p{L}\p{N}._-]/gu, '')
    .replace(/_+/g, '_')
    .replace(/^[_.-]+|[_.-]+$/g, '')
    .slice(0, 60) || 'na'

/** Basename (no extension) for a record built from the chosen field values. */
export function imageNameBase(record: Partial<Company>, fields: string[]): string {
  const parts: string[] = []
  for (const key of fields) {
    const def = EXPORT_FIELDS.find((f) => f.key === key)
    if (!def) continue
    try {
      parts.push(slugNamePart(def.read(record as Company)))
    } catch {
      /* an unreadable field never breaks the name */
    }
  }
  const base = parts.filter((p) => p && p !== 'na').join('_')
  return (base || slugNamePart(record.name ?? record.id ?? 'image')).slice(0, 80).replace(/[_.-]+$/, '') || 'image'
}

export interface ImageNaming {
  enabled: boolean
  /** Export fields whose values build the file name, in field-table order of the selection. */
  fields: string[]
}

export interface FieldDef {
  key: string
  label: string
  /** Grouping used by the field picker in the export panel. */
  group: 'Identity' | 'Classification' | 'Address' | 'Geolocation' | 'Contact' | 'Access' | 'Business' | 'Record'
  read: (c: Company) => string | number | null
}

const categoryName = (c: Company, categories: Category[] = []) => {
  const category = categories.find((item) => item.id === c.categoryId)
  return category ? categoryLabel((key, fallback) => tx(key, fallback ?? key), category) : tx(`cat.${c.categoryId}`, c.categoryId)
}
const statusName = (c: Company, defs: CustomFieldDef[] = []) =>
  statusChoices(defs, seedStatuses, (key, fallback) => tx(key, fallback ?? key)).find((option) => option.id === c.statusId)?.label ?? tx(`status.${c.statusId}`, c.statusId)
const exportValue = (field: FieldDef, company: Company, defs: CustomFieldDef[] = [], categories: Category[] = []) =>
  field.key === 'categoryId' ? categoryName(company, categories)
    : field.key === 'statusId' ? statusName(company, defs)
      : field.key === 'importance' || field.key === 'type'
        ? (field.read(company) ? fieldOptionLabel(defs, field.key, String(field.read(company)), (key, fallback) => tx(key, fallback)) : '')
        : field.read(company)
/* The one main image of the record: explicit choice, else the first photo. */
export const resolvePrimaryPhotoId = (c: Pick<Company, 'photos' | 'primaryPhotoId'>): string | null =>
  (c.primaryPhotoId && c.photos.some((p) => p.id === c.primaryPhotoId) ? c.primaryPhotoId : c.photos[0]?.id) ?? null

/** Every exportable field. `id` and `name` are always included. */
export const EXPORT_FIELDS: FieldDef[] = [
  { key: 'id', label: 'Record ID', group: 'Identity', read: (c) => c.id },
  { key: 'name', label: 'Company name', group: 'Identity', read: (c) => c.name },
  { key: 'summary', label: 'Explanation', group: 'Identity', read: (c) => c.summary },
  { key: 'description', label: 'Description', group: 'Identity', read: (c) => c.description },
  { key: 'type', label: 'Type', group: 'Classification', read: (c) => c.type },
  { key: 'importance', label: 'Importance', group: 'Classification', read: (c) => (c.importance ? tx(`importance.${c.importance}`, c.importance) : '') },
  { key: 'note', label: 'Note', group: 'Classification', read: (c) => c.note },
  { key: 'number', label: 'Number', group: 'Identity', read: (c) => c.number },
  { key: 'serialNumber', label: 'Serial number', group: 'Identity', read: (c) => c.serialNumber },
  { key: 'registerCode', label: 'Register code', group: 'Identity', read: (c) => c.registerCode },
  { key: 'categoryId', label: 'Category', group: 'Classification', read: categoryName },
  { key: 'statusId', label: 'Status', group: 'Classification', read: statusName },
  { key: 'tags', label: 'Tags', group: 'Classification', read: (c) => c.tags.join(' | ') },
  { key: 'address', label: 'Street address', group: 'Address', read: (c) => c.address },
  { key: 'governorate', label: 'Governorate', group: 'Address', read: (c) => c.governorate },
  { key: 'city', label: 'City', group: 'Address', read: (c) => c.city },
  { key: 'region', label: 'Region', group: 'Address', read: (c) => c.region },
  { key: 'country', label: 'Country', group: 'Address', read: (c) => c.country },
  { key: 'lat', label: 'Latitude', group: 'Geolocation', read: (c) => c.lat },
  { key: 'lng', label: 'Longitude', group: 'Geolocation', read: (c) => c.lng },
  { key: 'email', label: 'Email', group: 'Contact', read: (c) => c.email },
  { key: 'phone', label: 'Telephone', group: 'Contact', read: (c) => c.phone },
  { key: 'website', label: 'Website', group: 'Contact', read: (c) => c.website },
  { key: 'ipAddress', label: 'IP address', group: 'Access', read: (c) => c.ipAddress },
  { key: 'username', label: 'Username', group: 'Access', read: (c) => c.username },
  { key: 'port', label: 'Port', group: 'Access', read: (c) => c.port },
  /* Company password: part of the export set — exports carry it verbatim, the
     same value the record views display. */
  { key: 'password', label: 'Password', group: 'Access', read: (c) => c.password },
  { key: 'logo', label: 'Company logo', group: 'Record', read: (c) => (c.logo?.src ? (c.logo.caption || c.logo.name) : '') },
  { key: 'employees', label: 'Employees', group: 'Business', read: (c) => c.employees },
  { key: 'revenue', label: 'Annual revenue (EUR)', group: 'Business', read: (c) => c.revenue },
  { key: 'healthScore', label: 'Health score', group: 'Business', read: (c) => c.healthScore },
  { key: 'formVersion', label: 'Form version', group: 'Record', read: (c) => c.formVersion },
  { key: 'recordVersion', label: 'Record version', group: 'Record', read: (c) => c.recordVersion },
  { key: 'syncState', label: 'Sync status', group: 'Record', read: (c) => tx(`syncState.${c.syncState}`, c.syncState) },
  { key: 'createdAt', label: 'Created', group: 'Record', read: (c) => c.createdAt },
  { key: 'updatedAt', label: 'Updated', group: 'Record', read: (c) => c.updatedAt },
  { key: 'archived', label: 'Archived', group: 'Record', read: (c) => (c.archived ? tx('common.yes', 'yes') : tx('common.no', 'no')) },
  { key: 'photos', label: 'Photograph captions', group: 'Record', read: (c) => c.photos.map((p) => p.caption ?? p.name).join(' | ') },
  { key: 'documents', label: 'Document names', group: 'Record', read: (c) => c.documents.map((d) => d.name).join(' | ') },
]

/** sessionStorage handoff: Companies registry passes selected ids (+ optional format) to the Import / Export screen. */
export const EXPORT_SELECTION_KEY = 'geocorp.exportSelection.v1'

export const DEFAULT_EXPORT_FIELDS = EXPORT_FIELDS
  /* Per the product spec the password is part of the default export set — it is
     masked nowhere in exports; the user asked for it everywhere. */
  .filter((f) => !['archived', 'healthScore', 'formVersion', 'recordVersion', 'photos', 'documents'].includes(f.key))
  .map((f) => f.key)

export interface ExportOptions {
  format: ExportFormat
  fields: string[]
  includePhotos: boolean
  includeDocuments: boolean
  includeCustomFields: boolean
  /** Rename attached images on the way out / in, from field values. */
  imageNaming?: ImageNaming
  /** ZIP only: which inner data files to bundle. Defaults to every supported format. */
  zipParts?: ExportFormat[]
}

/** Every data file ZIP can carry — the picker offers exactly these. */
export const ZIP_PARTS: ExportFormat[] = ['csv', 'xlsx', 'json', 'geojson', 'kml', 'kmz', 'docx', 'pptx']

/* ------------------------------- Building -------------------------------- */
/**
 * Exportable custom fields, in the user's order. Private custom fields are
 * filtered out here; the built-in password travels as its own EXPORT_FIELDS
 * column (see the Access group above), never as a custom field.
 */
const isInternalDescription = (key: string, def?: CustomFieldDef) =>
  key.replace(/[^a-z0-9]/gi, '').toLowerCase() === 'internaldescription'
  || def?.label.trim().toLowerCase() === 'internal description'

const exportableDefs = (defs: CustomFieldDef[]) =>
  defs.filter((d) => !d.private && !d.hidden && d.type !== 'logo' && !isInternalDescription(d.key, d))

/** A custom-field value as plain text: attached files by caption/name, lists joined. */
const plainValue = (v: unknown): string => {
  if (v === null || v === undefined) return ''
  if (Array.isArray(v)) return v.map(plainValue).join(', ')
  if (typeof v === 'object') {
    const f = v as Partial<AttachedFile>
    return f.src ? String(f.caption || f.name || 'file') : ''
  }
  return String(v)
}

function tableRows(companies: Company[], options: ExportOptions, defs: CustomFieldDef[] = [], imagePlan?: ImagePlan, categories: Category[] = []) {
  const fields = EXPORT_FIELDS.filter((f) => options.fields.includes(f.key))
  /* cf-photos is a rendering pseudo-field: the gallery lives on c.photos, not in
     customFields, so a column for it would be an empty "—" on every row. */
  const custom = options.includeCustomFields ? exportableDefs(defs).filter((d) => d.target === 'custom' && d.id !== 'cf-photos') : []
  const hasImages = Boolean(imagePlan && (Object.values(imagePlan.refs).some((list) => list.length > 0) || Object.keys(imagePlan.logoPaths).length > 0))
  const attachments = options.format !== 'docx' && options.format !== 'pptx' && options.includePhotos && imagePlan && hasImages ? { index: fields.length + (options.includeCustomFields ? 1 : 0) + custom.length, plan: imagePlan as ImagePlan } : null
  const attachmentPathsForCompany = (company: Company): string[] => {
    if (!attachments) return []
    const primary = company.photos.find((photo) => photo.id === resolvePrimaryPhotoId(company)) ?? company.photos[0]
    const primaryPath = attachments.plan.refs[company.id]?.find((ref) => ref.primary)?.path ?? attachments.plan.refs[company.id]?.[0]?.path
    const logoPath = company.logo?.src ? attachments.plan.logoPaths[company.id] : undefined
    return [...new Set((company.logo?.src
      ? [logoPath, ...(primary && primary.src !== company.logo.src ? [primaryPath] : [])]
      : [primaryPath]).filter((path): path is string => Boolean(path)))]
  }
  const attachmentColumns = attachments ? Math.max(1, ...companies.map((company) => attachmentPathsForCompany(company).length)) : 0
  const header = [
    ...fields.map((f) => colLabel(f.key, f.label)),
    ...(options.includeCustomFields ? [tx('export.customFieldsCol', 'Custom fields')] : []),
    /* One column per user-defined field, labelled the way the user named it. */
    ...custom.map((d) => d.label),
    /* One path per column so every exported image attachment can be a distinct
       external hyperlink in XLSX while remaining re-importable as text. */
    ...(attachments ? Array.from({ length: attachmentColumns }, (_, index) =>
      index === 0 ? tx('export.attachmentsCol', 'Attachments') : `${tx('export.attachmentsCol', 'Attachments')} ${index + 1}`,
    ) : []),
  ]
  /* Duplicate header names (a built-in column and a user field sharing a label)
     break table rendering keys and header-based re-import mapping — qualify
     later occurrences deterministically. */
  const seen = new Map<string, number>()
  const uniqueHeader = header.map((h) => {
    const n = (seen.get(h) ?? 0) + 1
    seen.set(h, n)
    return n > 1 ? `${h} (${n})` : h
  })
  const rows: (string | number | null)[][] = [
    uniqueHeader,
    ...companies.map((c) => [
      ...fields.map((f) => exportValue(f, c, defs, categories)),
      ...(options.includeCustomFields
        ? [Object.entries(c.customFields)
            .filter(([k]) => {
              const def = defs.find((d) => d.target === 'custom' && d.key === k)
              return !def?.private && !isInternalDescription(k, def)
            })
            .map(([k, v]) => `${k}=${plainValue(v)}`)
            .join(' | ')]
        : []),
      ...custom.map((d) => formatFieldValue(d, readField(c, d))),
      ...(attachments ? (() => {
        const paths = attachmentPathsForCompany(c)
        return Array.from({ length: attachmentColumns }, (_, index) => paths[index] ?? null)
      })() : []),
    ]),
  ]
  const xlsxLinks: XlsxLinks[] | undefined = attachments ? Array.from({ length: attachmentColumns }, (_, index) => ({
    col: attachments.index + index,
    /* Header row is unlinked; each path gets its own external link to the
       corresponding image included beside the workbook in the export archive. */
    cells: [null, ...companies.map((company) => attachmentPathsForCompany(company)[index] ?? null)],
  })) : undefined
  return { fields, rows, xlsxLinks }
}

function recordObject(c: Company, options: ExportOptions, defs: CustomFieldDef[] = [], categories: Category[] = []) {
  const fields = EXPORT_FIELDS.filter((f) => options.fields.includes(f.key))
  const out: Record<string, unknown> = {}
  for (const f of fields) out[f.key] = exportValue(f, c, defs, categories)
  if (options.includeCustomFields) {
    /* Private values are dropped rather than masked, so nothing leaks. */
    const safe: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(c.customFields)) {
      const def = defs.find((d) => d.target === 'custom' && d.key === key)
      if (def?.private || isInternalDescription(key, def)) continue
      safe[key] = value
    }
    out.customFields = safe
  }
  if (options.includePhotos) {
    const primaryId = resolvePrimaryPhotoId(c)
    out.primaryPhotoId = primaryId
    out.photos = c.photos.map((p) => ({ name: p.name, caption: p.caption, takenAt: p.takenAt, ...(p.id === primaryId ? { primary: true } : {}) }))
  }
  if (options.includeDocuments) out.documents = c.documents.map((d) => ({ name: d.name, size: d.size }))
  return out
}

export function toGeoJson(companies: Company[], options: ExportOptions, defs: CustomFieldDef[] = [], categories: Category[] = []): string {
  return JSON.stringify(
    {
      type: 'FeatureCollection',
      name: tx('export.datasetName', 'GeoCorp companies'),
      features: companies.map((c) => ({
        type: 'Feature',
        id: c.id,
        geometry:
          c.lat !== null && c.lng !== null
            ? { type: 'Point', coordinates: [c.lng, c.lat] }
            : null,
        properties: recordObject(c, options, defs, categories),
      })),
    },
    null,
    2,
  )
}

const xml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** KML with one Placemark per located company; unlocated records become a folder. */
export function toKml(
  companies: Company[],
  options: ExportOptions,
  defs: CustomFieldDef[] = [],
  /** Relative image paths per record id, written into KMZ archives (and read by Google Earth). */
  imageRefs?: Record<string, { path: string; caption?: string }[]>,
  categories: Category[] = [],
): string {
  const located = companies.filter((c) => c.lat !== null && c.lng !== null)
  const unlocated = companies.filter((c) => c.lat === null || c.lng === null)
  const description = (c: Company) => {
    const refs = imageRefs?.[c.id] ?? []
    const imgs = refs.map((r) => `<img src="${xml(r.path)}" style="max-width:220px;display:block;margin:4px 0" alt="${xml(r.caption ?? '')}"/>`).join('')
    return `<![CDATA[<b>${xml(c.name)}</b><br/>${xml(c.city)}, ${xml(c.country)}<br/>${xml(c.description)}<br/>
${c.phone ? `${tx('field.phone', 'Telephone')}: ${xml(c.phone)}<br/>` : ''}${c.email ? `Email: ${xml(c.email)}<br/>` : ''}
${options.includePhotos && c.photos.length ? `${tx('export.photosCount', 'Photos')}: ${c.photos.length}<br/>${imgs}` : ''}]]>`
  }

  const placemarks = located
    .map(
      (c) => `    <Placemark>
      <name>${xml(c.name)}</name>
      <description>${description(c)}</description>
      <ExtendedData>
${EXPORT_FIELDS.filter((f) => options.fields.includes(f.key))
  .map((f) => `        <Data name="${xml(colLabel(f.key, f.label))}"><value>${xml(String(exportValue(f, c, defs, categories) ?? ''))}</value></Data>`)
  .join('\n')}
      </ExtendedData>
      <Point><coordinates>${c.lng},${c.lat},0</coordinates></Point>
    </Placemark>`,
    )
    .join('\n')

  const folder = unlocated.length
    ? `    <Folder><name>${xml(tx('export.withoutCoords', 'Without coordinates'))}</name>\n${unlocated
        .map((c) => `      <Placemark><name>${xml(c.name)}</name><description>${description(c)}</description></Placemark>`)
        .join('\n')}\n    </Folder>`
    : ''

  return `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
  <Document>
    <name>${xml(tx('export.datasetName', 'GeoCorp companies'))}</name>
${placemarks}
${folder}
  </Document>
</kml>`
}

/* --------------------------- Photo collection ----------------------------- */
/** Extracts an image reference to bytes: bundled URL → fetch, data URL → decode. */
async function readImageBytes(src: string): Promise<Uint8Array | null> {
  try {
    if (src.startsWith('data:')) {
      const base64 = src.slice(src.indexOf(',') + 1)
      const binary = atob(base64)
      const bytes = new Uint8Array(binary.length)
      for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
      return bytes
    }
    const response = await fetch(src)
    if (!response.ok) return null
    return new Uint8Array(await response.arrayBuffer())
  } catch {
    return null
  }
}

export interface ImagePlan {
  entries: { name: string; data: Uint8Array }[]
  /** Relative paths per record id — embedded in KML, the manifest and the Attachments column. */
  refs: Record<string, { path: string; caption?: string; primary?: boolean }[]>
  /** Flat `images/<base>.<ext>` path containing the company logo, or the main photo when no logo exists. */
  logoPaths: Record<string, string>
  totalImages: number
}

/**
 * Plans archive media: `All_images/manifest.json` maps every gallery image and
 * custom image field to its company; `images/` contains only the main image and
 * company logo. In naming mode, gallery files are grouped under
 * `All_images/<record-folder>/`; otherwise unique files are content-addressed
 * under `All_images/library/`. The manifest and KML references use the same paths.
 */
async function planImages(companies: Company[], folder: string, naming?: ImageNaming, defs: CustomFieldDef[] = []): Promise<ImagePlan> {
  const encoder = new TextEncoder()
  const entries: { name: string; data: Uint8Array }[] = []
  const manifest: Record<string, { src: string; caption?: string; takenAt?: string; name: string; primary?: boolean; logo?: boolean; field?: string; company?: string; city?: string }[]> = {}
  const refs: Record<string, { path: string; caption?: string }[]> = {}

  /* Default layout stays content-addressed: the bundled library is shared across
     records, so each distinct image is written once and referenced from every
     manifest entry. A 38-record export with 16 unique images is ~2 MB instead
     of ~30 MB. The naming layout splits into two folders:
      All_images/<base>/<base>_01…NN.<ext>   — the full set, one folder per record
      images/<base>.<ext>                     — the company logo, named like the record
    The manifest lives under All_images/ in naming mode, images/ otherwise. */
  const written = new Map<string, string>()
  const usedFolders = new Map<string, number>()
  const usedFlat = new Set<string>()
  const logoPaths: Record<string, string> = {}
  const namingOn = Boolean(naming?.enabled && naming.fields.length)
  let totalImages = 0

  for (const c of companies) {
    const logo = c.logo?.src ? c.logo : null
    const primaryId = resolvePrimaryPhotoId(c)
    const primaryPhoto = c.photos.find((p) => p.id === primaryId) ?? null
    const homeSource = logo ?? primaryPhoto
    /* Image values of user-defined fields (logo/picture fields) travel too —
       never those of private fields. */
    const fieldFiles: { key: string; file: AttachedFile }[] = []
    for (const [key, value] of Object.entries(c.customFields ?? {})) {
      if (defs.find((d) => d.target === 'custom' && d.key === key)?.private) continue
      for (const v of Array.isArray(value) ? value : [value]) {
        const f = v as Partial<AttachedFile> | null
        if (f && typeof f === 'object' && typeof f.src === 'string' && f.src) fieldFiles.push({ key, file: f as AttachedFile })
      }
    }
    if (!c.photos.length && !homeSource && !fieldFiles.length) continue
    manifest[c.id] = []
    refs[c.id] = []

    const base = namingOn ? imageNameBase(c, naming!.fields) : ''
    /* Folder for the naming layout: All_images/<base>[-n]/ — unique per record, deterministic. */
    let recordDir = ''
    if (namingOn) {
      const seen = usedFolders.get(base) ?? 0
      usedFolders.set(base, seen + 1)
      recordDir = seen === 0 ? `All_images/${base}` : `All_images/${base}-${seen + 1}`
    }

    for (const [index, photo] of c.photos.entries()) {
      let file = ''
      if (namingOn) {
        /* One file per photo inside the record's folder; two-digit sequence. */
        const extension = /\.(png|jpe?g|webp|gif|avif|bmp)$/i.exec(photo.name)?.[1]?.toLowerCase() ?? 'jpg'
        const bytes = await readImageBytes(photo.src)
        if (!bytes) continue
        file = `${recordDir}/${base}_${String(index + 1).padStart(2, '0')}.${extension}`
        entries.push({ name: file, data: bytes })
      } else {
        file = written.get(photo.src) ?? ''
        if (!file) {
          const bytes = await readImageBytes(photo.src)
          if (!bytes) continue
          const extension = /\.(png|jpe?g|webp|gif|avif|bmp)$/i.exec(photo.name)?.[1]?.toLowerCase() ?? 'jpg'
          file = `${folder}/library/${(written.size + 1).toString().padStart(3, '0')}.${extension}`
          entries.push({ name: file, data: bytes })
          written.set(photo.src, file)
        }
      }
      const isPrimary = primaryId === photo.id
      const exportedName = namingOn ? file.split('/').pop()! : photo.name
      manifest[c.id].push({ src: file, caption: photo.caption, takenAt: photo.takenAt, name: exportedName, ...(isPrimary ? { primary: true } : {}) })
      refs[c.id].push({ path: file, caption: photo.caption, ...(isPrimary ? { primary: true } : {}) })
      totalImages += 1
    }

    /* The company logo travels with the record: into the record folder
       (naming mode) or the shared library (default), flagged in the manifest
       so import restores it as the logo field. */
    if (logo) {
      const bytes = await readImageBytes(logo.src)
      if (bytes) {
        const extension = /\.(png|jpe?g|webp|gif|avif|bmp)$/i.exec(logo.name)?.[1]?.toLowerCase() ?? 'png'
        let file = ''
        if (namingOn) {
          const seq = String(c.photos.length + 1).padStart(2, '0')
          file = `${recordDir}/${base}_${seq}.${extension}`
          entries.push({ name: file, data: bytes })
        } else {
          file = written.get(logo.src) ?? ''
          if (!file) {
            file = `${folder}/library/${(written.size + 1).toString().padStart(3, '0')}.${extension}`
            entries.push({ name: file, data: bytes })
            written.set(logo.src, file)
          }
        }
        manifest[c.id].push({ src: file, name: file.split('/').pop()!, logo: true, ...(logo.caption ? { caption: logo.caption } : {}) })
        totalImages += 1
      }
    }

    for (const [n, { key, file: f }] of fieldFiles.entries()) {
      const bytes = await readImageBytes(f.src)
      if (!bytes) continue
      const extension = /\.(png|jpe?g|webp|gif|avif|bmp|svg)$/i.exec(f.name ?? '')?.[1]?.toLowerCase() ?? 'png'
      let file = ''
      if (namingOn) {
        file = `${recordDir}/${base}_${slugNamePart(key) || 'field'}${n ? `_${n + 1}` : ''}.${extension}`
        entries.push({ name: file, data: bytes })
      } else {
        file = written.get(f.src) ?? ''
        if (!file) {
          file = `${folder}/library/${(written.size + 1).toString().padStart(3, '0')}.${extension}`
          entries.push({ name: file, data: bytes })
          written.set(f.src, file)
        }
      }
      manifest[c.id].push({ src: file, name: f.name || file.split('/').pop()!, field: key, ...(f.caption ? { caption: f.caption } : {}) })
      totalImages += 1
    }

    /* A company-specific flat image path makes folder imports deterministic.
       The slot holds the logo when present, otherwise the primary photo. */
    if (homeSource) {
      const bytes = await readImageBytes(homeSource.src)
      if (bytes) {
        const extension = /\.(png|jpe?g|webp|gif|avif|bmp)$/i.exec(homeSource.name)?.[1]?.toLowerCase() ?? (logo ? 'png' : 'jpg')
        const flatBase = base || slugNamePart(c.name) || slugNamePart(c.id)
        let path = `images/${flatBase}.${extension}`
        let n = 2
        while (usedFlat.has(path)) {
          path = `images/${flatBase}-${n}.${extension}`
          n += 1
        }
        usedFlat.add(path)
        entries.push({ name: path, data: bytes })
        logoPaths[c.id] = path
      }
    }
  }
  /* Each manifest entry also names its record, so an import can match images
     to rows even when the Record ID column was not exported or mapped. */
  for (const c of companies) {
    for (const item of manifest[c.id] ?? []) {
      item.company = c.name
      item.city = c.city
    }
  }
  if (entries.length) {
    entries.push({ name: namingOn ? 'All_images/manifest.json' : `${folder}/manifest.json`, data: encoder.encode(JSON.stringify(manifest, null, 2)) })
  }
  return { entries, refs, totalImages, logoPaths }
}

const extensionFor = (format: ExportFormat) => (format === 'kmz' ? 'kmz' : format)

/** Human-readable summary used by the export panel and the result toast. */
export function describeExport(options: ExportOptions, count: number, photoCount: number): string {
  const parts = [tx('export.records', '{n} record(s)', { n: count })]
  if (options.includePhotos && photoCount) parts.push(tx('export.images', '{n} image(s)', { n: photoCount }))
  if (options.includeDocuments) parts.push(tx('export.documents', 'documents'))
  return `${parts.join(' · ')} — ${options.format.toUpperCase()}`
}

/**
 * Produces the export as a Blob plus a suggested filename.
 *
 * Image-bearing formats wrap everything in a ZIP (`.zip`), except `.kmz` which is
 * the KML-native container.
 */
export async function buildExport(
  companies: Company[],
  options: ExportOptions,
  /** Field definitions, so custom columns carry the user's own labels. */
  defs: CustomFieldDef[] = [],
  /** Live taxonomy labels; category names in exports track the shared registry. */
  categories: Category[] = [],
): Promise<{ blob: Blob; filename: string }> {
  const stamp = new Date().toISOString().slice(0, 10)
  const base = `geocorp-companies-${stamp}`
  const encoder = new TextEncoder()
  const lang = currentLang()
  const jsonPayload = () => JSON.stringify(
    { exportedAt: new Date().toISOString(), count: companies.length, companies: companies.map((c) => recordObject(c, options, defs, categories)) },
    null, 2,
  )

  /* Plan the shared images/ folder once — every archived format reuses it. */
  const hasFieldImages = (c: Company) => Object.values(c.customFields ?? {}).some((v) =>
    (Array.isArray(v) ? v : [v]).some((x) => Boolean(x && typeof x === 'object' && typeof (x as AttachedFile).src === 'string' && (x as AttachedFile).src)))
  const withImages = options.includePhotos && companies.some((c) => c.photos.length > 0 || Boolean(c.logo?.src) || hasFieldImages(c))
  const imagePlan: ImagePlan = withImages || options.format === 'zip' || options.format === 'kmz'
    ? await planImages(companies, 'All_images', options.imageNaming, defs)
    : { entries: [], refs: {} as Record<string, { path: string; caption?: string; primary?: boolean }[]>, logoPaths: {}, totalImages: 0 }

  const { rows, xlsxLinks } = tableRows(companies, options, defs, imagePlan, categories)
  /* Office reports are native editable files, generated from the same filtered rows
     and selected field catalogue as CSV/XLSX/JSON/GIS exports. The primary company
     image is embedded in each report when photo export is enabled. */
  const primaryImages = options.includePhotos ? companies.map((company) => {
    const path = imagePlan.logoPaths[company.id]
    const entry = path && /\.(png|gif|bmp|tiff?|jpe?g)$/i.test(path) ? imagePlan.entries.find((candidate) => candidate.name === path) : undefined
    return entry ? { name: path!, data: entry.data } : null
  }) : []
  if (options.format === 'docx') return { blob: toDocx(rows, tx('export.officeTitle', 'GeoCorp company report'), primaryImages), filename: `${base}.docx` }
  if (options.format === 'pptx') return { blob: toPptx(rows, tx('export.officeTitle', 'GeoCorp company report'), primaryImages), filename: `${base}.pptx` }
  const jsonText = jsonPayload()
  /* BOM so Excel detects UTF-8 (Arabic headers open correctly). */
  const csvText = '\ufeff' + toCsv(rows)
  const geojsonText = toGeoJson(companies, options, defs, categories)
  const kmlText = toKml(companies, options, defs, imagePlan.refs, categories)
  /* Attachment paths remain readable in the cell and link externally to the
     corresponding relative file included beside the workbook in the ZIP. */
  const xlsxBytes = () => toXlsx(rows, 'Companies', xlsxLinks).arrayBuffer().then((b) => new Uint8Array(b))

  /* Single-file formats, only when no image folder is requested. */
  if (options.format === 'csv' && !withImages && !options.includeDocuments) {
    return { blob: new Blob([csvText], { type: 'text/csv;charset=utf-8' }), filename: `${base}.csv` }
  }
  if (options.format === 'xlsx' && !withImages && !options.includeDocuments) {
    return { blob: toXlsx(rows, 'Companies', xlsxLinks), filename: `${base}.xlsx` }
  }
  if (options.format === 'json' && !withImages && !options.includeDocuments) {
    return { blob: new Blob([jsonText], { type: 'application/json' }), filename: `${base}.json` }
  }
  if (options.format === 'geojson' && !withImages && !options.includeDocuments) {
    return { blob: new Blob([geojsonText], { type: 'application/geo+json' }), filename: `${base}.geojson` }
  }
  if (options.format === 'kml' && !withImages && !options.includeDocuments) {
    return { blob: new Blob([kmlText], { type: 'application/vnd.google-earth.kml+xml' }), filename: `${base}.kml` }
  }

  const entries: { name: string; data: Uint8Array }[] = []
  /* Per the product spec every archive carries its images folder; ZIP carries
     every data format so one ZIP is a full backup of the registry. */
  if (options.format === 'zip') {
    /* The administrator picks which data files go into the ZIP — nothing else does. */
    const parts = options.zipParts && options.zipParts.length ? options.zipParts : ZIP_PARTS
    if (parts.includes('csv')) entries.push({ name: `${base}.csv`, data: encoder.encode(csvText) })
    if (parts.includes('xlsx')) entries.push({ name: `${base}.xlsx`, data: await xlsxBytes() })
    if (parts.includes('json')) entries.push({ name: `${base}.json`, data: encoder.encode(jsonText) })
    if (parts.includes('geojson')) entries.push({ name: `${base}.geojson`, data: encoder.encode(geojsonText) })
    if (parts.includes('kml')) entries.push({ name: `${base}.kml`, data: encoder.encode(kmlText) })
    if (parts.includes('docx')) entries.push({ name: `${base}.docx`, data: new Uint8Array(await toDocx(rows, tx('export.officeTitle', 'GeoCorp company report')).arrayBuffer()) })
    if (parts.includes('pptx')) entries.push({ name: `${base}.pptx`, data: new Uint8Array(await toPptx(rows, tx('export.officeTitle', 'GeoCorp company report')).arrayBuffer()) })
    /* KMZ is the KML-native container: a ZIP whose single inner file is the KML. */
    if (parts.includes('kmz')) {
      const kmzBlob = createZip([{ name: `${base}.kml`, data: encoder.encode(kmlText) }])
      entries.push({ name: `${base}.kmz`, data: new Uint8Array(await kmzBlob.arrayBuffer()) })
    }
  } else {
    const format: ExportFormat = options.format
    if (format === 'xlsx') entries.push({ name: `${base}.xlsx`, data: await xlsxBytes() })
    else if (format === 'csv') entries.push({ name: `${base}.csv`, data: encoder.encode(csvText) })
    else if (format === 'json' || format === 'kmz') entries.push({ name: format === 'kmz' ? `${base}.kml` : `${base}.json`, data: encoder.encode(format === 'kmz' ? kmlText : jsonText) })
    else if (format === 'geojson') entries.push({ name: `${base}.geojson`, data: encoder.encode(geojsonText) })
    else if (format === 'kml') entries.push({ name: `${base}.kml`, data: encoder.encode(kmlText) })
  }

  if (options.includePhotos) entries.push(...imagePlan.entries)

  if (options.includeDocuments) {
    /* The files themselves travel (documents/<record>/<name>) so an import
       restores them; the manifest ties each file to its record. In naming mode
       both the folder and the file carry the record values — password included,
       e.g. documents/192.168.1.101_80_admin_12345/192.168.1.101_80_admin_12345_01.pdf. */
    const manifest: { companyId: string; company: string; city: string; name: string; size: string | null; src?: string; takenAt?: string }[] = []
    const usedDirs = new Map<string, number>()
    const namingOn = Boolean(options.imageNaming?.enabled && options.imageNaming.fields.length)
    const namingFields = options.imageNaming?.fields ?? []
    for (const c of companies) {
      if (!c.documents.length) continue
      const slug = (namingOn ? imageNameBase(c, namingFields) : slugNamePart(c.name)) || 'record'
      const seen = usedDirs.get(slug) ?? 0
      usedDirs.set(slug, seen + 1)
      const dir = `documents/${seen ? `${slug}-${seen + 1}` : slug}`
      const usedNames = new Set<string>()
      for (const [docIndex, d] of c.documents.entries()) {
        const bytes = d.src ? await readImageBytes(d.src) : null
        let path: string | undefined
        if (bytes) {
          const clean = namingOn
            ? `${slug}_${String(docIndex + 1).padStart(2, '0')}${/\.[A-Za-z0-9]{1,10}$/.exec(d.name)?.[0] ?? ''}`
            : (d.name || 'document').replace(/[\\/:*?"<>|]+/g, '_')
          let candidate = `${dir}/${clean}`
          let n = 2
          while (usedNames.has(candidate)) candidate = `${dir}/${n++}-${clean}`
          usedNames.add(candidate)
          path = candidate
          entries.push({ name: path, data: bytes })
        }
        manifest.push({ companyId: c.id, company: c.name, city: c.city, name: d.name, size: d.size ?? null, ...(path ? { src: path } : {}), ...(d.takenAt ? { takenAt: d.takenAt } : {}) })
      }
    }
    entries.push({ name: 'documents/manifest.json', data: encoder.encode(JSON.stringify(manifest, null, 2)) })
  }

  const dataList = entries.filter((e) => !e.name.startsWith('images/') && !e.name.startsWith('All_images/') && !e.name.startsWith('documents/') && e.name !== 'README.txt').map((e) => e.name)
  const readme = [
    tx('export.readmeTitle', 'GeoCorp GIS export'),
    `${tx('export.generated', 'Generated')}: ${new Date().toISOString()}`,
    `${tx('export.records', '{n} record(s)', { n: companies.length })} (${lang})`,
    `${tx('export.dataFiles', 'Data files')}: ${dataList.join(', ')}`,
    `${tx('export.imagesLine', 'Images')}: ${withImages
      ? (options.imageNaming?.enabled
        ? tx('export.imagesIncludedNamed', 'included — All_images/<name>/ holds the full set (manifest: All_images/manifest.json); images/ holds each primary image as <name>.jpg (the company logo)')
        : tx('export.imagesIncluded', 'included — All_images/ holds the full set (manifest: All_images/manifest.json); images/ holds the main image or company logo'))
      : tx('export.excluded', 'excluded')}`,
    `${tx('export.documentsLine', 'Documents')}: ${options.includeDocuments ? 'documents/manifest.json' : tx('export.excluded', 'excluded')}`,
    '',
  ].join('\n')
  entries.push({ name: 'README.txt', data: encoder.encode(readme) })

  const container = options.format === 'kmz' ? 'kmz' : 'zip'
  return { blob: createZip(entries), filename: `${base}.${container}` }
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}

/* -------------------------------- Importing -------------------------------- */
export interface ParsedImport {
  format: string
  columns: string[]
  rows: Record<string, string>[]
  /** Photos recovered from an archive, keyed by record id. */
  photos?: Record<string, AttachedFile[]>
  /** Everything an archive carries per record — photos, logo, documents and
   *  image values of custom fields — keyed `id:<record id>` AND
   *  `nk:<name|city>`, so rows match even without a Record ID column. */
  bundles?: Record<string, RecordBundle>
  /** Every file in the archive by its relative path (Attachments / logo cells). */
  files?: Record<string, AttachedFile>
  /** Explicit paths repeated by multiple imported rows; never auto-link these. */
  ambiguousAttachmentPaths?: string[]
  /** Raw email messages extracted from ZIPs for evidence-based association. */
  emails?: { path: string; data: Uint8Array }[]
  /** Non-fatal parse/import problems that must be shown rather than discarded. */
  warnings?: string[]
  note?: string
}

export interface RecordBundle {
  photos: AttachedFile[]
  logo: AttachedFile | null
  documents: AttachedFile[]
  /** custom field key → image file(s) */
  fields: Record<string, AttachedFile[]>
}

const emptyBundle = (): RecordBundle => ({ photos: [], logo: null, documents: [], fields: {} })

/** Match key for a record without an id: normalised name + city. */
export const recordMatchKey = (name: unknown, city: unknown) =>
  `nk:${normKey(String(name ?? ''))}|${normKey(String(city ?? ''))}`

/** Resolve an imported row without collapsing distinct source records together.
 * Explicit IDs are authoritative: an unknown source ID must not fall through
 * to a same-name company. Name/city is a fallback only when that key appears
 * once in the import file and once in the existing registry. */
export function resolveImportExisting(
  record: Record<string, string>,
  byId: Map<string, Company>,
  byNameCity: Map<string, Company[]>,
  sourceIdentityCounts: Map<string, number>,
): Company | undefined {
  const id = (record.id ?? '').trim()
  if (id) return byId.get(id)
  const name = (record.name ?? '').trim()
  if (!name) return undefined
  const key = `${normKey(name)}|${normKey(record.city ?? '')}`
  if ((sourceIdentityCounts.get(key) ?? 0) !== 1) return undefined
  const candidates = byNameCity.get(key) ?? []
  return candidates.length === 1 ? candidates[0] : undefined
}

const MIME: Record<string, string> = {
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml', avif: 'image/avif', bmp: 'image/bmp',
  pdf: 'application/pdf', txt: 'text/plain', csv: 'text/csv', json: 'application/json',
  doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ppt: 'application/vnd.ms-powerpoint', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  zip: 'application/zip', eml: 'message/rfc822', mime: 'message/rfc822', kml: 'application/vnd.google-earth.kml+xml', dwg: 'application/acad',
}
const fileDataUrl = (entry: { name: string; data: Uint8Array }): string => {
  const ext = /\.([a-z0-9]+)$/i.exec(entry.name)?.[1]?.toLowerCase() ?? ''
  if (/^(png|jpe?g|webp|gif|bmp|svg)$/.test(ext)) return entryToDataUrl(entry as never)
  let binary = ''
  for (let i = 0; i < entry.data.length; i += 0x8000) binary += String.fromCharCode(...entry.data.subarray(i, i + 0x8000))
  return `data:${MIME[ext] ?? 'application/octet-stream'};base64,${btoa(binary)}`
}

/** BMP is usually uncompressed and can be much larger than its rendered image.
 *  Downsample very large bitmaps and encode as WebP before keeping them in the
 *  import preview/record, rather than retaining the raw BMP as base64. */
const importedImageDataUrl = async (entry: { name: string; data?: Uint8Array; blob?: Blob }): Promise<string> => {
  const fallback = async () => fileDataUrl({ name: entry.name, data: entry.data ?? new Uint8Array(await entry.blob!.arrayBuffer()) })
  if (!/\.bmp$/i.test(entry.name) || typeof createImageBitmap !== 'function') return fallback()
  let bitmap: ImageBitmap | null = null
  try {
    const blob = entry.blob ?? new Blob([entry.data as BlobPart], { type: 'image/bmp' })
    const bmpBytes = entry.data ?? new Uint8Array(await blob.slice(0, 32).arrayBuffer())
    const view = new DataView(bmpBytes.buffer, bmpBytes.byteOffset, bmpBytes.byteLength)
    const width = bmpBytes.length >= 26 ? Math.abs(view.getInt32(18, true)) : 0
    const height = bmpBytes.length >= 26 ? Math.abs(view.getInt32(22, true)) : 0
    const scale = width > 0 && height > 0
      ? Math.min(1, 4096 / Math.max(width, height), Math.sqrt(16_000_000 / (width * height)))
      : 1
    const resizeWidth = Math.max(1, Math.round(width * scale))
    const resizeHeight = Math.max(1, Math.round(height * scale))
    bitmap = await createImageBitmap(blob, width && height && scale < 1
      ? { resizeWidth, resizeHeight, resizeQuality: 'high' }
      : undefined)
    const outWidth = Math.max(1, Math.round(bitmap.width * Math.min(1, 4096 / bitmap.width, Math.sqrt(16_000_000 / (bitmap.width * bitmap.height)))))
    const outHeight = Math.max(1, Math.round(bitmap.height * outWidth / bitmap.width))
    let encoded: Blob
    if (typeof OffscreenCanvas !== 'undefined') {
      const canvas = new OffscreenCanvas(outWidth, outHeight)
      const context = canvas.getContext('2d')
      if (!context) return fallback()
      context.drawImage(bitmap, 0, 0, outWidth, outHeight)
      encoded = await canvas.convertToBlob({ type: 'image/webp', quality: 0.88 })
    } else if (typeof document !== 'undefined') {
      const canvas = document.createElement('canvas')
      canvas.width = outWidth
      canvas.height = outHeight
      const context = canvas.getContext('2d')
      if (!context) return fallback()
      context.drawImage(bitmap, 0, 0, outWidth, outHeight)
      encoded = await new Promise<Blob>((resolve, reject) => canvas.toBlob((result) => result ? resolve(result) : reject(new Error('encode')), 'image/webp', 0.88))
    } else return fallback()
    const reader = new FileReader()
    return await new Promise<string>((resolve, reject) => {
      reader.onerror = () => reject(new Error('read'))
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : fallback())
      reader.readAsDataURL(encoded)
    })
  } catch {
    return fallback()
  } finally {
    bitmap?.close()
  }
}
const humanSize = (n: number) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`)


interface ParsedEmailAttachment { name: string; data: Uint8Array; contentType: string }
interface ParsedEmail { headers: Map<string, string>; body: string; attachments: ParsedEmailAttachment[] }

const decodeEmailBytes = (body: string, encoding: string): Uint8Array => {
  if (/base64/i.test(encoding)) {
    try { return Uint8Array.from(atob(body.replace(/[^\da-z+/=]/gi, '')), (char) => char.charCodeAt(0)) } catch { return new Uint8Array() }
  }
  if (/quoted-printable/i.test(encoding)) {
    const clean = body.replace(/=\r?\n/g, '')
    const bytes: number[] = []
    for (let i = 0; i < clean.length; i++) {
      if (clean[i] === '=' && /^[\da-f]{2}$/i.test(clean.slice(i + 1, i + 3))) { bytes.push(parseInt(clean.slice(i + 1, i + 3), 16)); i += 2 }
      else bytes.push(clean.charCodeAt(i) & 0xff)
    }
    return new Uint8Array(bytes)
  }
  return new TextEncoder().encode(body)
}

/** Reads RFC822 messages without depending on a network service or third-party parser. */
function parseEmailMessage(source: string): ParsedEmail {
  const attachments: ParsedEmailAttachment[] = []
  const bodies: string[] = []
  const rootSplit = source.search(/\r?\n\r?\n/)
  const rawHeaders = rootSplit < 0 ? source : source.slice(0, rootSplit)
  const rootBody = rootSplit < 0 ? '' : source.slice(rootSplit).replace(/^\r?\n\r?\n/, '')
  const headers = new Map<string, string>()
  for (const line of rawHeaders.replace(/\r?\n[ \t]+/g, ' ').split(/\r?\n/)) {
    const colon = line.indexOf(':')
    if (colon > 0) headers.set(line.slice(0, colon).trim().toLowerCase(), line.slice(colon + 1).trim())
  }
  const parsePart = (part: string, depth = 0) => {
    if (depth > 6) return
    const split = part.search(/\r?\n\r?\n/)
    const partHeaderText = split < 0 ? part : part.slice(0, split)
    const body = split < 0 ? '' : part.slice(split).replace(/^\r?\n\r?\n/, '')
    const partHeaders = new Map<string, string>()
    for (const line of partHeaderText.replace(/\r?\n[ \t]+/g, ' ').split(/\r?\n/)) {
      const colon = line.indexOf(':')
      if (colon > 0) partHeaders.set(line.slice(0, colon).trim().toLowerCase(), line.slice(colon + 1).trim())
    }
    const type = partHeaders.get('content-type') ?? 'text/plain'
    const disposition = partHeaders.get('content-disposition') ?? ''
    const boundary = /boundary\s*=\s*(?:"([^"]+)"|([^;\s]+))/i.exec(type)
    if (/multipart\//i.test(type) && boundary) {
      const delimiter = `--${boundary[1] ?? boundary[2]}`
      for (const chunk of body.split(delimiter).slice(1)) {
        const trimmed = chunk.replace(/^\r?\n|\r?\n--?\s*$|\r?\n$/g, '')
        if (trimmed && trimmed !== '--') parsePart(trimmed, depth + 1)
      }
      return
    }
    const params = `${disposition}; ${type}`
    const extendedName = /(?:filename|name)\*\s*=\s*(?:"([^"]+)"|([^;\s]+))/i.exec(params)
    const plainName = /(?:filename|name)\s*=\s*(?:"([^"]+)"|([^;\s]+))/i.exec(params)
    const rawName = extendedName?.[1] ?? extendedName?.[2] ?? plainName?.[1] ?? plainName?.[2]
    let filename = rawName
    if (rawName?.includes("''")) {
      try { filename = decodeURIComponent(rawName.slice(rawName.indexOf("''") + 2)) } catch { /* retain supplied name */ }
    }
    const decoded = decodeEmailBytes(body, partHeaders.get('content-transfer-encoding') ?? '')
    if (filename || /attachment/i.test(disposition)) {
      const name = filename ?? `email-attachment-${attachments.length + 1}.bin`
      attachments.push({ name: name.replace(/[\\/]/g, '_'), data: decoded, contentType: type.split(';')[0].trim() })
    } else if (/text\/plain/i.test(type)) bodies.push(new TextDecoder('utf-8', { fatal: false }).decode(decoded))
    else if (/text\/html/i.test(type)) bodies.push(new TextDecoder('utf-8', { fatal: false }).decode(decoded).replace(/<[^>]+>/g, ' '))
  }
  parsePart(`${rawHeaders}\r\n\r\n${rootBody}`)
  const body = bodies.join(' ').replace(/(?:password|passwd|secret|token|api[_ -]?key)\s*[:=]\s*[^\s,;]+/gi, '[redacted]').replace(/\s+/g, ' ').trim().slice(0, 200_000)
  return { headers, body, attachments }
}

/** Files of one row: archive bundle by id → by name+city → by Attachments/logo cell paths. */
export function bundleForRow(source: Pick<ParsedImport, 'bundles' | 'files' | 'photos' | 'ambiguousAttachmentPaths'> | null | undefined, record: Record<string, string>, sourceRowIndex?: number): RecordBundle {
  const out = emptyBundle()
  if (!source) return out
  const refId = (record.id ?? '').trim()
  /* The import screen knows the source row. Never fall back to a shared ID or
     name/city bundle in that mode: duplicate identities would merge companies'
     attachments. Legacy callers without a row index retain the older lookup. */
  const found = sourceRowIndex !== undefined
    ? source.bundles?.[`row:${sourceRowIndex}`]
    : ((refId && source.bundles?.[`id:${refId}`]) || source.bundles?.[recordMatchKey(record.name, record.city)])
  if (found) {
    out.photos = [...found.photos]
    out.logo = found.logo
    out.documents = [...found.documents]
    out.fields = { ...found.fields }
  } else if (sourceRowIndex === undefined && refId && source.photos?.[refId]) {
    out.photos = source.photos[refId].filter((p) => !p.logo)
    out.logo = source.photos[refId].find((p) => p.logo) ?? null
  }
  /* Attachments column (relative paths, " | " separated) — e.g. a re-saved
     spreadsheet inside the original archive. */
  const ambiguousPaths = new Set(source.ambiguousAttachmentPaths ?? [])
  const byPath = (cell: string | undefined) => (cell ?? '').split(/\s*\|\s*/).map((p) => p.trim().replace(/^\.\//, '')).filter(Boolean)
    .flatMap((p) => {
      let decoded = p
      try { decoded = decodeURIComponent(p) } catch { /* keep the literal path */ }
      if (sourceRowIndex !== undefined && (ambiguousPaths.has(p) || ambiguousPaths.has(decoded))) return []
      const exact = source.files?.[p] ?? source.files?.[decoded]
      if (exact) return [exact]
      const basename = p.split('/').pop()?.toLowerCase()
      const matches = Object.values(source.files ?? {}).filter((file) => file.name.toLowerCase() === basename)
      return matches.length === 1 ? matches : []
    })
  if (!out.logo) out.logo = byPath(record.logo)[0] ?? null
  const attachmentFiles = byPath(record.attachments)
  const knownDocuments = new Set(out.documents.map((document) => document.src))
  for (const document of attachmentFiles.filter((file) => file.kind === 'document')) {
    if (!knownDocuments.has(document.src)) out.documents.push(document)
    knownDocuments.add(document.src)
  }
  const attachmentPhotos = attachmentFiles.filter((f) => f.kind === 'photo' && f.src !== out.logo?.src)
  const knownSources = new Set(out.photos.map((photo) => photo.src))
  for (const photo of attachmentPhotos) if (!knownSources.has(photo.src)) {
    if (!out.photos.length) out.photos.push({ ...photo, primary: true })
    else out.photos.push(photo)
    knownSources.add(photo.src)
  }
  return out
}

/* ----------------------- Typed values from text cells ---------------------- */
const TRUE_WORDS = new Set(['yes', 'y', 'true', '1', 'on', 'x', '✓', 'نعم', 'صح'])
const FALSE_WORDS = new Set(['no', 'n', 'false', '0', 'off', 'لا', 'خطأ'])

/** A stored option value from any spelling: value, label, or its translation (en/ar). */
export function resolveOptionValue(def: CustomFieldDef, raw: string, strict = false): string {
  const n = normKey(raw)
  if (!n) return ''
  const ns = def.key === 'importance' ? 'importance' : def.key === 'type' ? 'type' : def.key === 'statusId' ? 'status' : `opt.${def.key}`
  for (const { label, value } of optionPairs(def)) {
    const spellings = [
      value, label,
      def.optionLabels?.[value]?.en ?? '', def.optionLabels?.[value]?.ar ?? '',
      translate('en', `${ns}.${label}`, undefined, label),
      translate('ar', `${ns}.${label}`, undefined, label),
    ]
    if (def.key === 'statusId') spellings.push(translate('ar', `status.${value}`, undefined, label))
    if (spellings.some((x) => normKey(x) === n)) return value
  }
  return strict ? '' : raw.trim()
}

/** Keep imported Type values even when they are not yet in the configured list. */
export function resolveImportedType(def: CustomFieldDef | undefined, raw: string | undefined): string {
  const value = raw?.trim() ?? ''
  return value ? (def ? resolveOptionValue(def, value) : value) : ''
}

/** Raw imported value → what the field stores (numbers, booleans, lists, option ids). */
export function coerceImportValue(def: CustomFieldDef, raw: unknown): unknown {
  if (raw === null || raw === undefined) return raw
  if (typeof raw !== 'string') return raw /* JSON exports already carry typed values */
  const text = raw.trim()
  if (text === '' || text === '—') return undefined
  switch (def.type) {
    case 'integer': case 'decimal': case 'currency': case 'percentage': {
      const n = toNumberLoose(text.replace(/%|EUR|€|يورو/gi, ''))
      return n === null ? text : def.type === 'integer' ? Math.round(n) : n
    }
    case 'boolean': {
      const w = text.toLowerCase()
      return TRUE_WORDS.has(w) ? true : FALSE_WORDS.has(w) ? false : text
    }
    case 'multiselect': case 'tags':
      return [...new Set(text.split(/\s*[|,،;]\s*/).map((v) => (def.type === 'multiselect' ? resolveOptionValue(def, v) : v.trim())).filter(Boolean))]
    case 'select': case 'radio': case 'suggest':
      return resolveOptionValue(def, text)
    default:
      return text
  }
}

/** The "Custom fields" cell: JSON object, or `key=value | key=value` (table exports). */
export function parseCustomFieldsCell(text: string | undefined): Record<string, unknown> {
  const raw = (text ?? '').trim()
  if (!raw) return {}
  if (raw.startsWith('{')) {
    try {
      const parsed = JSON.parse(raw) as unknown
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : {}
    } catch { return {} }
  }
  const out: Record<string, unknown> = {}
  for (const part of raw.split(/\s+\|\s+/)) {
    const at = part.indexOf('=')
    if (at > 0) out[part.slice(0, at).trim()] = part.slice(at + 1).trim()
  }
  return out
}

function geoJsonToRows(text: string): { columns: string[]; rows: Record<string, string>[] } {
  const parsed = JSON.parse(text) as {
    type?: string
    features?: { id?: string; geometry?: { type: string; coordinates: number[] } | null; properties?: Record<string, unknown> }[]
    companies?: Record<string, unknown>[]
  }
  if (Array.isArray(parsed.companies)) {
    const columns = [...new Set(parsed.companies.flatMap((c) => Object.keys(c)))]
    return { columns, rows: parsed.companies.map((c) => Object.fromEntries(Object.entries(c).map(([k, v]) => [k, typeof v === 'object' ? JSON.stringify(v) : String(v ?? '')])) ) }
  }
  const features = parsed.features ?? []
  const rows = features.map((f) => {
    const props = f.properties ?? {}
    const coords = f.geometry?.coordinates
    const row: Record<string, string> = { ...(f.id ? { id: String(f.id) } : {}) }
    /* Every property round-trips: nested objects (customFields…) come back as JSON text. */
    for (const [key, value] of Object.entries(props)) {
      row[key] = value === null || value === undefined ? '' : typeof value === 'object' ? JSON.stringify(value) : String(value)
    }
    if (coords && coords.length >= 2) {
      row.lng = String(coords[0])
      row.lat = String(coords[1])
    }
    return row
  })
  const preferred = ['name', 'city', 'country', 'region', 'address', 'categoryId', 'lat', 'lng']
  const rest = [...new Set(rows.flatMap((r) => Object.keys(r)))].filter((k) => !preferred.includes(k))
  return { columns: [...preferred.filter((k) => rows.some((r) => r[k] !== undefined)), ...rest], rows }
}

function kmlToRows(text: string): { columns: string[]; rows: Record<string, string>[] } {
  const doc = new DOMParser().parseFromString(text, 'application/xml')
  const placemarks = [...doc.getElementsByTagName('Placemark')]
  const rows = placemarks.map((pm) => {
    const get = (tag: string) => pm.getElementsByTagName(tag)[0]?.textContent?.trim() ?? ''
    const coords = get('coordinates').split(',').map((v) => v.trim())
    const row: Record<string, string> = {
      name: get('name'),
      description: get('description').replace(/\s+/g, ' ').trim(),
    }
    if (coords.length >= 2 && coords[0]) {
      row.lng = String(Number(coords[0]))
      row.lat = String(Number(coords[1]))
    }
    for (const data of [...pm.getElementsByTagName('Data')]) {
      const key = data.getAttribute('name')
      const value = data.getElementsByTagName('value')[0]?.textContent
      if (key && value !== undefined) row[key] = value
    }
    return row
  })
  const columns = [...new Set(rows.flatMap((r) => Object.keys(r)))]
  return { columns, rows }
}

const EXPORT_COLUMN_ALIASES: Record<string, string> = {
  companyname: 'name', town: 'city', city: 'city', countrycode: 'country', sector: 'categoryId',
  category: 'categoryId', staffcount: 'employees', employees: 'employees',
  annualturnover: 'revenue', revenue: 'revenue', annualrevenueeur: 'revenue',
  latitude: 'lat', longitude: 'lng', telephone: 'phone', email: 'email',
}

/**
 * Best-effort mapping of source columns onto our field keys. Works in both
 * interface languages: candidates are the field key, its English label and its
 * Arabic label (normalised script-safely), plus the static alias table.
 */
export function autoMapColumns(columns: string[], defs: CustomFieldDef[] = []): Record<string, string> {
  const candidates: { key: string; labels: string[] }[] = EXPORT_FIELDS.map((f) => ({
    key: f.key,
    labels: [f.key, f.label, translate('en', `export.col.${f.key}`, undefined, f.label), translate('ar', `export.col.${f.key}`, undefined, f.label)],
  }))
  const out: Record<string, string> = {}
  for (const column of columns) {
    const n = normKey(column)
    const direct = candidates.find((c) => c.labels.some((l) => normKey(l) === n))
    const custom = defs.find((d) => d.target === 'custom' && normKey(d.label) === n)
    const attachmentLabels = ['attachments', 'Attachments', translate('ar', 'export.attachmentsCol', undefined, 'Attachments'), translate('en', 'export.attachmentsCol', undefined, 'Attachments')].map(normKey)
    const numberedAttachment = attachmentLabels.some((label) => n === label || (n.startsWith(label) && /^\d+$/.test(n.slice(label.length))))
    const special = [
      { key: 'customFields', labels: ['customFields', 'Custom fields', translate('ar', 'export.customFieldsCol', undefined, 'Custom fields'), translate('en', 'export.customFieldsCol', undefined, 'Custom fields')] },
      { key: 'attachments', labels: attachmentLabels },
    ].find((c) => c.labels.some((l) => normKey(l) === n))
    out[column] = (numberedAttachment ? 'attachments' : '') || special?.key || direct?.key || (custom ? `custom:${custom.key}` : '') || EXPORT_COLUMN_ALIASES[n] || ''
  }
  return out
}

const yieldToUi = () => new Promise<void>((resolve) => setTimeout(resolve, 0))

/** Convert a parsed matrix in yielding chunks; large files must not monopolise the UI thread. */
async function parsedTable(format: string, matrix: string[][], onProgress?: (ratio: number) => void): Promise<ParsedImport> {
  const columns = matrix[0] ?? []
  const rows: Record<string, string>[] = []
  const total = Math.max(0, matrix.length - 1)
  const chunk = 1000
  for (let start = 1; start < matrix.length; start += chunk) {
    const end = Math.min(matrix.length, start + chunk)
    for (let index = start; index < end; index += 1) {
      const source = matrix[index]
      rows.push(Object.fromEntries(columns.map((column, columnIndex) => [column, source[columnIndex] ?? ''])))
    }
    onProgress?.(total ? (end - 1) / total : 1)
    if (end < matrix.length) await yieldToUi()
  }
  if (!total) onProgress?.(1)
  return { format, columns, rows }
}

/** Reads any supported import file into columns + rows. */
export async function parseImportFile(file: File, onProgress?: (ratio: number) => void): Promise<ParsedImport> {
  /* Column headers and option labels are matched in English AND Arabic —
     the Arabic dictionary is code-split, so make sure it is here. */
  await loadLanguage('ar').catch(() => undefined)
  const name = file.name.toLowerCase()

  if (name.endsWith('.zip') || name.endsWith('.kmz')) {
    const entries = await readZip(await file.arrayBuffer())
    /* Prefer the richest data file: JSON keeps typed values and custom fields
       as objects; then XLSX, CSV, GeoJSON, KML. */
    const dataFiles = [...entries.values()].filter((e) => /\.(csv|xlsx|json|geojson|kml)$/i.test(e.name) && !e.name.startsWith('__MACOSX') && !/(^|\/)manifest\.json$/i.test(e.name))
    const rank = (n: string) => ['.json', '.xlsx', '.csv', '.geojson', '.kml'].findIndex((ext) => n.toLowerCase().endsWith(ext))
    const dataEntry = dataFiles.sort((a, b) => rank(a.name) - rank(b.name) || a.name.length - b.name.length)[0]
    if (!dataEntry) throw new Error('The archive contains no CSV, XLSX, JSON, GeoJSON or KML file')

    let parsed: ParsedImport
    if (/\.csv$/i.test(dataEntry.name)) {
      const matrix = await parseCsvAsync(new TextDecoder().decode(dataEntry.data).replace(/^\ufeff/, ''), (ratio) => onProgress?.(ratio * 0.7))
      parsed = await parsedTable('ZIP · CSV', matrix, (ratio) => onProgress?.(0.7 + ratio * 0.3))
    } else if (/\.xlsx$/i.test(dataEntry.name)) {
      const rows = await parseXlsx(dataEntry.data.slice().buffer, (ratio) => onProgress?.(ratio))
      parsed = await parsedTable('ZIP · XLSX', rows, (ratio) => onProgress?.(0.7 + ratio * 0.3))
    } else {
      const text = new TextDecoder().decode(dataEntry.data)
      const geo = /\.kml$/i.test(dataEntry.name) ? kmlToRows(text) : geoJsonToRows(text)
      parsed = { format: `ZIP · ${dataEntry.name.split('.').pop()!.toUpperCase()}`, ...geo }
    }

    /* Every file by path — resolves Attachments cells and nested folder names. */
    const files: Record<string, AttachedFile> = {}
    const emails: { path: string; data: Uint8Array }[] = []
    for (const e of entries.values()) {
      if (e.name.endsWith('/') || e.name.startsWith('__MACOSX') || e === dataEntry) continue
      const isImage = /\.(png|jpe?g|webp|gif|avif|bmp|svg)$/i.test(e.name)
      const isEmail = /\.(eml|mime)$/i.test(e.name)
      const isDocument = /\.(pdf|txt|doc|docx|xls|xlsx|ppt|pptx|zip|kml|dwg|odt|ods|odp)$/i.test(e.name)
      if (isEmail) { emails.push({ path: e.name, data: e.data }); continue }
      if (!isImage && !isDocument && !/^(documents|all_documents|attachments|all_attachments|files)\//i.test(e.name)) continue
      if (/manifest\.json$/i.test(e.name)) continue
      files[e.name] = {
        id: `imp-${e.name}`,
        name: e.name.split('/').pop() ?? e.name,
        src: isImage ? await importedImageDataUrl(e) : fileDataUrl(e),
        path: e.name,
        kind: isImage && !e.name.startsWith('documents/') ? 'photo' : 'document',
        size: humanSize(e.data.length),
      }
    }
    const bundles: Record<string, RecordBundle> = {}
    const bundleAt = (key: string) => (bundles[key] ??= emptyBundle())
    const both = (id: string, company?: string, city?: string) =>
      [bundleAt(`id:${id}`), ...(company ? [bundleAt(recordMatchKey(company, city))] : [])]

    /* Images: new archives carry All_images/manifest.json; older ones images/ and photos/. */
    const manifestEntry = entries.get('All_images/manifest.json') ?? entries.get('images/manifest.json') ?? entries.get('photos/manifest.json')
    const photos: Record<string, AttachedFile[]> = {}
    let imageCount = 0
    if (manifestEntry) {
      let manifest: Record<string, { file?: string; src?: string; name?: string; caption?: string; takenAt?: string; primary?: boolean; logo?: boolean; field?: string; company?: string; city?: string }[]> = {}
      try { manifest = JSON.parse(new TextDecoder().decode(manifestEntry.data)) } catch { /* damaged manifest — paths still resolve via the Attachments column */ }
      for (const [companyId, list] of Object.entries(manifest)) {
        if (!Array.isArray(list)) continue
        photos[companyId] = []
        for (const item of list) {
          const path = item.src ?? item.file ?? ''
          const entry = entries.get(path)
          if (!entry) continue
          const attached: AttachedFile = {
            id: `imp-${companyId}-${path}`,
            name: item.name ?? path.split('/').pop() ?? 'photo.jpg',
            src: files[path]?.src ?? entryToDataUrl(entry),
            path,
            kind: 'photo',
            ...(item.caption ? { caption: item.caption } : {}),
            ...(item.takenAt ? { takenAt: item.takenAt } : {}),
            ...(item.primary ? { primary: true } : {}),
            ...(item.logo ? { logo: true } : {}),
          }
          imageCount += 1
          for (const b of both(companyId, item.company, item.city)) {
            if (item.field) (b.fields[item.field] ??= []).push(attached)
            else if (item.logo) b.logo = attached
            else b.photos.push(attached)
          }
          if (!item.field) photos[companyId].push(attached)
        }
      }
    }
    /* Documents: documents/manifest.json lists each file with its record. */
    let docCount = 0
    const docManifest = entries.get('documents/manifest.json')
    if (docManifest) {
      let list: { companyId?: string; company?: string; city?: string; name?: string; size?: string | null; src?: string; takenAt?: string }[] = []
      try { list = JSON.parse(new TextDecoder().decode(docManifest.data)) } catch { /* ignore */ }
      for (const d of Array.isArray(list) ? list : []) {
        const f = d.src ? files[d.src] : undefined
        if (!f || !d.companyId) continue /* name-only entries (older exports) carry no file */
        const doc: AttachedFile = { ...f, id: `imp-doc-${d.src}`, name: d.name || f.name, kind: 'document', size: d.size ?? f.size, ...(d.takenAt ? { takenAt: d.takenAt } : {}) }
        docCount += 1
        for (const b of both(d.companyId, d.company, d.city)) b.documents.push(doc)
      }
    }
    parsed.photos = photos
    parsed.bundles = bundles
    parsed.files = files
    parsed.emails = emails
    const notes = []
    if (imageCount) notes.push(`${imageCount} images`)
    if (docCount) notes.push(`${docCount} documents`)
    if (notes.length) parsed.note = `${notes.join(' + ')} recovered from the archive`
    return parsed
  }

  if (name.endsWith('.xlsx')) {
    const rows = await parseXlsx(await file.arrayBuffer(), (ratio) => onProgress?.(ratio))
    return parsedTable('XLSX', rows, (ratio) => onProgress?.(0.7 + ratio * 0.3))
  }
  if (name.endsWith('.kml')) {
    return { format: 'KML', ...kmlToRows(await file.text()) }
  }
  if (name.endsWith('.json') || name.endsWith('.geojson')) {
    return { format: name.endsWith('.geojson') ? 'GeoJSON' : 'JSON', ...geoJsonToRows(await file.text()) }
  }
  if (name.endsWith('.csv') || name.endsWith('.txt')) {
    const matrix = await parseCsvAsync(await file.text(), (ratio) => onProgress?.(ratio * 0.7))
    return parsedTable('CSV', matrix, (ratio) => onProgress?.(0.7 + ratio * 0.3))
  }
  throw new Error(`${file.name}: unsupported format. Use CSV, XLSX, JSON, GeoJSON, KML, KMZ or ZIP.`)
}

/**
 * Parse a directory selected through the browser's folder picker. Expected
 * layout is a data file plus `images/` (primary image/logo) and/or
 * `All_images/` (full company gallery). Association is based on company name,
 * name+city, record id, or the optional field-based image naming control.
 */
export async function parseImportFiles(
  files: File[],
  defs: CustomFieldDef[] = [],
  naming?: ImageNaming,
  matchFields: string[] = ['ipAddress', 'port', 'username', 'password', 'serialNumber', 'registerCode', 'email', 'name', 'city'],
  mappingOverride?: Record<string, string>,
  onProgress?: (ratio: number) => void,
): Promise<ParsedImport> {
  const candidates = files.filter((file) => {
    const path = ((file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name).replace(/\\/g, '/')
    return !file.name.startsWith('~$') && !/(^|\/)(images|all_images|photos|documents|all_documents|attachments|all_attachments|files)\//i.test(path)
      && !/(^|\/)manifest\.json$/i.test(path)
      && /\.(csv|txt|xlsx|json|geojson|kml|zip|kmz)$/i.test(file.name)
  })
  const dataFile = candidates.find((file) => /\.xlsx$/i.test(file.name))
    ?? candidates.find((file) => /\.(csv|txt|json|geojson|kml)$/i.test(file.name))
    ?? candidates.find((file) => /\.(zip|kmz)$/i.test(file.name))
  if (!dataFile) throw new Error('Select a CSV/XLSX/JSON file together with its images/ and All_images/ folders, or choose a GeoCorp ZIP export.')
  const parsed = await parseImportFile(dataFile, onProgress)
  const imageFiles = files.filter((file) => /\.(png|jpe?g|webp|gif|avif|bmp|svg)$/i.test(file.name))
  const documentExtensions = /\.(pdf|txt|csv|json|doc|docx|xls|xlsx|ppt|pptx|zip|kml|dwg|odt|ods|odp)$/i
  const emailFiles = files.filter((file) => /\.(eml|mime)$/i.test(file.name))
  const documentFiles = files.filter((file) => {
    if (file === dataFile || !documentExtensions.test(file.name)) return false
    const path = ((file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name).replace(/\\/g, '/')
    const parts = path.split('/').filter(Boolean)
    if (parts.some((part) => /^(images|all_images|photos)$/i.test(part))) return false
    if (parts.some((part) => /^(documents|all_documents|attachments|all_attachments|files)$/i.test(part))) return true
    if (parts.length > 2) return true /* Dataset/company-name/attachment.ext */
    return /\.(pdf|txt|doc|docx|xls|ppt|pptx|odt|ods|odp|dwg)$/i.test(file.name)
  })

  const mapping = mappingOverride ?? autoMapColumns(parsed.columns, defs)
  type ImportRowIdentity = { id: string; name: string; city: string; row: Record<string, string>; sourceIndex: number }
  const index = new Map<string, ImportRowIdentity[]>()
  const rowsById = new Map<string, ImportRowIdentity[]>()
  const rowsByNameCity = new Map<string, ImportRowIdentity[]>()
  const identityByKey = new Map<string, ImportRowIdentity>()
  const identities: ImportRowIdentity[] = []
  /* Only the explicit matching controls determine attachment identity.
     Image-renaming fields are presentation/export settings, not hidden match
     criteria, so unchecking a field really removes it from association. */
  const selectedFields = [...new Set(matchFields)]
  const selectedAliasIndex = new Map<string, Map<string, { identity: ImportRowIdentity; fields: Set<string> }>>()
  /* Keep company-name/record-ID evidence separate from selected credentials.
     Otherwise a generic but unique token such as "admin" can override a
     contradictory company folder and send a file to the wrong record. */
  const fallbackAliasIndex = new Map<string, ImportRowIdentity[]>()
  const explicitPathOwners = new Map<string, Set<string>>()
  const identityKey = (identity: ImportRowIdentity) => `row:${identity.sourceIndex}`
  const aliasesFor = (row: Record<string, string>) => {
    const values = new Set<string>()
    const add = (raw: string) => {
      const value = raw.trim()
      if (!value || value.length > 256) return
      values.add(normKey(value))
      values.add(normKey(slugNamePart(value)))
    }
    const name = row.name?.trim() ?? ''
    const city = row.city?.trim() ?? ''
    add(row.id ?? '')
    add(name)
    if (name && city) {
      add(`${name}_${city}`)
      add(`${name} ${city}`)
    }
    /* File matching can use any fields selected in the import UI. ID/name/city
       remain compatibility fallbacks; selected fields add explicit identifiers
       such as IP, port, username, password, email, or custom fields. */
    for (const key of selectedFields) add(row[key] ?? '')
    /* Also index selected multi-field sequences for legacy names like
       IP_port_username_password; individual selected fields are indexed above. */
    const networkKeys = ['ipAddress', 'port', 'username', 'password'].filter((key) => selectedFields.includes(key))
    const networkIdentity = networkKeys.map((key) => String(row[key] ?? '').trim()).filter(Boolean)
    if (networkIdentity.length > 1) add(networkIdentity.map(slugNamePart).join('_'))
    if (naming?.fields.length) {
      const partial = { ...row, name, city } as unknown as Partial<Company>
      add(imageNameBase(partial, naming.fields))
    }
    return [...values].filter(Boolean)
  }
  for (const [sourceIndex, row] of parsed.rows.entries()) {
    const mapped: Record<string, string> = {}
    for (const [column, target] of Object.entries(mapping)) if (target) mapped[target] = row[column] ?? ''
    const id = mapped.id?.trim() ?? ''
    const name = mapped.name?.trim() ?? ''
    const city = mapped.city?.trim() ?? ''
    const identity = { id, name, city, row: mapped, sourceIndex }
    identities.push(identity)
    identityByKey.set(identityKey(identity), identity)
    for (const cell of [mapped.attachments, mapped.logo]) {
      for (const rawPath of String(cell ?? '').split(/\s*\|\s*/)) {
        const path = rawPath.trim().replace(/^\.\//, '')
        if (!path) continue
        let decoded = path
        try { decoded = decodeURIComponent(path) } catch { /* retain literal */ }
        const ownerKey = identityKey(identity)
        for (const candidate of new Set([path, decoded])) {
          const owners = explicitPathOwners.get(candidate) ?? new Set<string>()
          owners.add(ownerKey)
          explicitPathOwners.set(candidate, owners)
        }
      }
    }
    if (id) rowsById.set(id, [...(rowsById.get(id) ?? []), identity])
    const nameCityKey = recordMatchKey(name, city)
    rowsByNameCity.set(nameCityKey, [...(rowsByNameCity.get(nameCityKey) ?? []), identity])
    for (const alias of aliasesFor(mapped)) {
      const matches = index.get(alias) ?? []
      matches.push(identity)
      index.set(alias, matches)
    }
    const fallbackAliases = new Set<string>()
    const addFallbackAlias = (raw: string) => {
      const value = raw.trim()
      if (!value || value.length > 256) return
      fallbackAliases.add(normKey(value))
      fallbackAliases.add(normKey(slugNamePart(value)))
    }
    addFallbackAlias(id)
    addFallbackAlias(name)
    addFallbackAlias(city)
    if (name && city) {
      addFallbackAlias(`${name}_${city}`)
      addFallbackAlias(`${name} ${city}`)
    }
    for (const alias of fallbackAliases) {
      const matches = fallbackAliasIndex.get(alias) ?? []
      matches.push(identity)
      fallbackAliasIndex.set(alias, matches)
    }
    for (const field of selectedFields) {
      const alias = normKey(mapped[field] ?? '')
      if (!alias.length) continue
      const matches = selectedAliasIndex.get(alias) ?? new Map<string, { identity: ImportRowIdentity; fields: Set<string> }>()
      const entry = matches.get(identityKey(identity)) ?? { identity, fields: new Set<string>() }
      entry.fields.add(field)
      matches.set(identityKey(identity), entry)
      selectedAliasIndex.set(alias, matches)
    }
  }

  /* ZIP imports are parsed before the source-row identity index exists. Seed
     row-scoped bundles only from aliases proven unique in this import; never
     copy a shared ID/name bundle to multiple duplicate rows. */
  for (const identity of identities) {
    const idRows = identity.id ? rowsById.get(identity.id) ?? [] : []
    const nameKey = recordMatchKey(identity.name, identity.city)
    const nameRows = rowsByNameCity.get(nameKey) ?? []
    const idIdentity = idRows.length === 1 ? idRows[0] : undefined
    const nameIdentity = nameRows.length === 1 ? nameRows[0] : undefined
    if (idIdentity && nameIdentity && identityKey(idIdentity) !== identityKey(nameIdentity)) {
      parsed.warnings = [...(parsed.warnings ?? []), `ZIP attachment ID and name/city metadata disagree for “${identity.name}”; attachments were left unlinked.`]
      continue
    }
    const aliases: RecordBundle[] = []
    if (idIdentity && identityKey(idIdentity) === identityKey(identity)) {
      const bundle = parsed.bundles?.[`id:${identity.id}`]
      if (bundle) aliases.push(bundle)
    }
    if (nameIdentity && identityKey(nameIdentity) === identityKey(identity)) {
      const bundle = parsed.bundles?.[nameKey]
      if (bundle) aliases.push(bundle)
    }
    if (!aliases.length) continue
    const rowBundle = emptyBundle()
    for (const bundle of aliases) {
      rowBundle.photos = [...new Map([...rowBundle.photos, ...bundle.photos].map((file) => [file.src, file])).values()]
      rowBundle.documents = [...new Map([...rowBundle.documents, ...bundle.documents].map((file) => [file.src, file])).values()]
      rowBundle.logo ??= bundle.logo
      for (const [field, fieldFiles] of Object.entries(bundle.fields)) {
        rowBundle.fields[field] = [...new Map([...(rowBundle.fields[field] ?? []), ...fieldFiles].map((file) => [file.src, file])).values()]
      }
    }
    ;(parsed.bundles ??= {})[identityKey(identity)] = rowBundle
  }

  /* Match a folder/file component both as a whole (email/ID paths) and as
     contiguous delimiter-separated segments. That recognizes a selected IP in
     names such as 192.168.1.101_80_admin_12345_01.jpg without requiring a fixed
     number/order of trailing filename parts. Ambiguity is checked by callers. */
  const rowsForPathPart = (part: string): ImportRowIdentity[] => {
    const tokens = part.split(/[\s_\/-]+/).filter(Boolean)
    const fieldHits = new Map<string, { identity: ImportRowIdentity; fields: Set<string> }>()
    const uniqueFieldHits = new Map<string, ImportRowIdentity>()
    const addSelectedAlias = (alias: string) => {
      const owners = selectedAliasIndex.get(normKey(alias))
      if (!owners) return
      for (const [key, match] of owners) {
        const entry = fieldHits.get(key) ?? { identity: match.identity, fields: new Set<string>() }
        for (const field of match.fields) entry.fields.add(field)
        fieldHits.set(key, entry)
      }
      /* One selected value is sufficient when it uniquely identifies a row. */
      if (owners.size === 1) {
        const [key, match] = [...owners.entries()][0]
        uniqueFieldHits.set(key, match.identity)
      }
    }

    /* Match contiguous filename/folder tokens across every path component.
       The IP pass also catches identifiers embedded next to arbitrary prefixes
       or suffixes (for example capture192.168.1.101screen.png). */
    for (let start = 0; start < tokens.length; start++) {
      let candidate = ''
      for (let end = start; end < tokens.length; end++) {
        candidate = candidate ? `${candidate}_${tokens[end]}` : tokens[end]
        addSelectedAlias(candidate)
      }
    }
    const ipv4 = /(?<![\d.])(?:\d{1,3}\.){3}\d{1,3}(?![\d.])/g
    for (const match of part.matchAll(ipv4)) addSelectedAlias(match[0])

    /* Compatibility evidence (record ID and company name/name+city) is
       evaluated independently from selected values. Contradictory strong
       evidence must make a file ambiguous, never silently pick one owner. */
    const fallbackHits = new Map<string, ImportRowIdentity>()
    const uniqueFallbackHits = new Map<string, ImportRowIdentity>()
    const addFallbackMatches = (value: string) => {
      const owners = fallbackAliasIndex.get(normKey(value)) ?? []
      for (const identity of owners) fallbackHits.set(identityKey(identity), identity)
      if (owners.length === 1) uniqueFallbackHits.set(identityKey(owners[0]), owners[0])
    }
    addFallbackMatches(part)
    for (let start = 0; start < tokens.length; start++) {
      let candidate = ''
      for (let end = start; end < tokens.length; end++) {
        candidate = candidate ? `${candidate}_${tokens[end]}` : tokens[end]
        addFallbackMatches(candidate)
      }
    }

    /* Any one selected value may identify the company. If different unique
       values point to different rows, keep all candidates so the file is
       reported as ambiguous rather than choosing the first match. Shared
       values alone are not strong enough to auto-link an image. */
    const selectedMatches = [...uniqueFieldHits.values()]
    if (!selectedMatches.length) {
      /* A unique record ID or company/name+city path can still link an image
         when its filename does not contain every selected credential. Accept
         that fallback only when any partial selected-field evidence points to
         the same row; conflicting evidence remains ambiguous and unattached. */
      if (!selectedFields.length) return [...fallbackHits.values()]
      const fallbackKeys = new Set(uniqueFallbackHits.keys())
      const partialKeys = new Set(fieldHits.keys())
      if (fallbackKeys.size === 1 && [...partialKeys].every((key) => fallbackKeys.has(key))) {
        return [...uniqueFallbackHits.values()]
      }
      if (fallbackKeys.size && partialKeys.size) {
        const candidates = new Map(uniqueFallbackHits)
        for (const [key, entry] of fieldHits) candidates.set(key, entry.identity)
        return [...candidates.values()]
      }
      return []
    }

    const selectedKeys = new Set(selectedMatches.map(identityKey))
    const fallbackKeys = new Set(uniqueFallbackHits.keys())
    if (fallbackKeys.size && [...fallbackKeys].some((key) => !selectedKeys.has(key))) {
      /* Selected identifiers disagree with a unique company ID/name path.
         Return both owners so the caller flags the attachment for review. */
      const candidates = new Map(uniqueFallbackHits)
      for (const identity of selectedMatches) candidates.set(identityKey(identity), identity)
      return [...candidates.values()]
    }
    return selectedMatches
  }
  const rowsForFileName = (name: string): ImportRowIdentity[] => {
    const stem = basenameWithoutExtension(name)
    const candidates = new Map<string, ImportRowIdentity>()
    for (const part of [stem, primaryStem(stem)]) {
      for (const identity of rowsForPathPart(part)) candidates.set(identityKey(identity), identity)
    }
    return [...candidates.values()]
  }

  const filesByPath: Record<string, AttachedFile> = { ...(parsed.files ?? {}) }
  const assets = new Map<string, { main: AttachedFile[]; full: AttachedFile[] }>()
  const documentAssets: { identity: ImportRowIdentity; file: AttachedFile }[] = []
  const unmatchedDocumentPaths = new Set<string>()
  const pathsByAlias = new Map<string, string>()
  const warnings: string[] = [...(parsed.warnings ?? [])]
  const ambiguousAttachmentPaths = [...explicitPathOwners].filter(([, owners]) => owners.size > 1).map(([path]) => path)
  if (ambiguousAttachmentPaths.length) {
    const examples = ambiguousAttachmentPaths.slice(0, 3).join(', ')
    warnings.push(`${ambiguousAttachmentPaths.length} attachment path(s) are referenced by multiple imported rows and were left unlinked (${examples}${ambiguousAttachmentPaths.length > 3 ? ', …' : ''}).`)
  }
  const basenameWithoutExtension = (name: string) => name.replace(/\.[a-z0-9]{1,10}$/i, '')
  const primaryStem = (name: string) => normKey(basenameWithoutExtension(name).replace(/[_-](?:0*[1-9]\d*|\d+)$/, ''))
  const unmatchedPaths = new Set<string>()
  for (const file of imageFiles) {
    const relative = ((file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name).replace(/\\/g, '/')
    const parts = relative.split('/').filter(Boolean)
    const rootIndex = parts.findIndex((part) => /^(all_images|images|photos)$/i.test(part))
    const rootName = rootIndex >= 0 ? parts[rootIndex] : 'images'
    const root = rootName.toLowerCase()
    const tail = rootIndex >= 0 ? parts.slice(rootIndex + 1) : (parts.length > 1 ? parts.slice(-2) : parts)
    if (!tail.length || tail.some((part) => /^manifest\.json$/i.test(part))) continue
    const isFull = root === 'all_images' || root === 'photos'
    const stem = basenameWithoutExtension(tail[tail.length - 1])
    /* Evaluate the full directory chain and filename together so an IP in a
       nested folder can disambiguate shared company folders/credentials. */
    let matches = rowsForPathPart([...tail.slice(0, -1), stem].join('_'))
    if (!matches.length) matches = rowsForFileName(stem)
    const uniqueRows = [...new Map(matches.map((match) => [identityKey(match), match])).values()]
    const path = tail.join('/')
    const fullPath = relative
    let src: string
    try {
      src = /\.bmp$/i.test(file.name) && typeof createImageBitmap === 'function'
        ? await importedImageDataUrl({ name: file.name, blob: file })
        : await importedImageDataUrl({ name: file.name, data: new Uint8Array(await file.arrayBuffer()) })
    } catch {
      unmatchedPaths.add(fullPath)
      warnings.push(`Could not read image file: ${fullPath}`)
      continue
    }
    const attached: AttachedFile = {
      id: `folder-${path}`,
      name: file.name,
      src,
      kind: 'photo',
      path: relative,
      size: humanSize(file.size),
      ...(isFull ? {} : { primary: true }),
    }
    filesByPath[fullPath] = attached
    pathsByAlias.set(fullPath, fullPath)
    /* Support both paths relative to the selected root and folder-prefixed export paths. */
    filesByPath[path] ??= attached
    filesByPath[`${rootName}/${path}`] ??= attached
    pathsByAlias.set(path, fullPath)
    pathsByAlias.set(`${rootName}/${path}`, fullPath)
    if (uniqueRows.length !== 1) {
      unmatchedPaths.add(fullPath)
      continue
    }
    const match = uniqueRows[0]
    const companyKey = identityKey(match)
    const bucket = assets.get(companyKey) ?? { main: [], full: [] }
    ;(isFull ? bucket.full : bucket.main).push(attached)
    assets.set(companyKey, bucket)
  }

  /* Non-image files from documents/ or per-company directories are attached
     to the matching record too. Folder names and file stems use the same
     unambiguous identity index as the image folders (including email/custom
     values selected in the naming control). */
  for (const file of documentFiles) {
    const relative = ((file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name).replace(/\\/g, '/')
    const parts = relative.split('/').filter(Boolean)
    const rootIndex = parts.findIndex((part) => /^(documents|all_documents|attachments|all_attachments|files)$/i.test(part))
    const rootName = rootIndex >= 0 ? parts[rootIndex] : ''
    const tail = rootIndex >= 0 ? parts.slice(rootIndex + 1) : parts
    const parentFolders = rootIndex >= 0 ? tail.slice(0, -1) : (parts.length > 2 ? parts.slice(1, -1) : [])
    const stem = file.name.replace(/\.[a-z0-9]{1,10}$/i, '')
    let matches = rowsForPathPart([...parentFolders, stem].join('_'))
    if (!matches.length) matches = rowsForFileName(stem)
    const uniqueRows = [...new Map(matches.map((match) => [identityKey(match), match])).values()]
    let bytes: Uint8Array
    try {
      bytes = new Uint8Array(await file.arrayBuffer())
    } catch {
      unmatchedDocumentPaths.add(relative)
      warnings.push(`Could not read attachment file: ${relative}`)
      continue
    }
    const attached: AttachedFile = {
      id: `folder-document-${relative}`,
      name: file.name,
      src: fileDataUrl({ name: file.name, data: bytes }),
      kind: 'document',
      path: relative,
      size: humanSize(file.size),
    }
    filesByPath[relative] = attached
    const path = tail.join('/')
    if (path) filesByPath[path] ??= attached
    if (rootName && path) filesByPath[`${rootName}/${path}`] ??= attached
    if (uniqueRows.length !== 1) {
      if (rootIndex < 0 && parts.length <= 2 && /^(readme|license|licence|manifest|notes?)$/i.test(stem)) continue
      unmatchedDocumentPaths.add(relative)
      continue
    }
    documentAssets.push({ identity: uniqueRows[0], file: attached })
  }

  /* Import .eml messages from the selected folder/ZIP. Match using exact
     company email addresses, IPs/registration identifiers in the message text,
     or a unique company-identity directory; ambiguous matches are never linked. */
  const unmatchedEmailPaths = new Set<string>()
  const emailSources: { path: string; data: Uint8Array }[] = [...(parsed.emails ?? [])]
  for (const emailFile of emailFiles) {
    const path = ((emailFile as File & { webkitRelativePath?: string }).webkitRelativePath || emailFile.name).replace(/\\/g, '/')
    try {
      emailSources.push({ path, data: new Uint8Array(await emailFile.arrayBuffer()) })
    } catch {
      unmatchedEmailPaths.add(path)
      warnings.push(`Could not read email file: ${path}`)
    }
  }
  for (const { path: relative, data: bytes } of emailSources) {
    const emailName = relative.split('/').pop() ?? relative
    const message = parseEmailMessage(new TextDecoder('utf-8', { fatal: false }).decode(bytes))
    const headerText = ['from', 'to', 'cc', 'reply-to'].map((key) => message.headers.get(key) ?? '').join(' ')
    const headerEmails = new Set((headerText.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) ?? []).map(normKey))
    const candidateSet = new Map<string, ImportRowIdentity>()
    for (const identity of identities) {
      const key = identityKey(identity)
      const emailSource = selectedFields.includes('email') ? String(identity.row.email ?? '') : ''
      const rowEmails = new Set((emailSource.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) ?? []).map(normKey))
      const emailHit = [...headerEmails].some((email) => rowEmails.has(email))
      const bodyKey = normKey(message.body)
      const bodyHit = selectedFields.map((field) => identity.row[field])
        .filter((value) => String(value ?? '').trim().length >= 6)
        .some((value) => bodyKey.includes(normKey(String(value))))
      if (emailHit || bodyHit) candidateSet.set(key, identity)
    }
    const segments = relative.split('/').filter(Boolean).slice(0, -1)
    for (const identity of rowsForPathPart(segments.join('_'))) candidateSet.set(identityKey(identity), identity)
    const matched = candidateSet.size === 1 ? [...candidateSet.values()][0] : undefined
    const emailDocument: AttachedFile = {
      id: `email-${normKey(relative)}`,
      name: emailName,
      src: fileDataUrl({ name: emailName, data: bytes }),
      path: relative,
      content: message.body,
      kind: 'document',
      size: humanSize(bytes.length),
    }
    filesByPath[relative] = emailDocument
    if (!matched) {
      unmatchedEmailPaths.add(relative)
      continue
    }
    documentAssets.push({ identity: matched, file: emailDocument })
    const ownerKey = identityKey(matched)
    for (const attachment of message.attachments) {
      const path = `${relative}#attachment=${encodeURIComponent(attachment.name)}`
      const isImage = /^image\//i.test(attachment.contentType) || /\.(png|jpe?g|webp|gif|avif|bmp|svg)$/i.test(attachment.name)
      const attached: AttachedFile = {
        id: `email-attachment-${normKey(path)}`,
        name: attachment.name,
        src: isImage
          ? await importedImageDataUrl({ name: attachment.name, data: attachment.data })
          : fileDataUrl({ name: attachment.name, data: attachment.data }),
        path,
        kind: isImage ? 'photo' : 'document',
        size: humanSize(attachment.data.length),
      }
      filesByPath[path] = attached
      if (isImage) {
        const bucket = assets.get(ownerKey) ?? { main: [], full: [] }
        bucket.full.push(attached)
        assets.set(ownerKey, bucket)
      } else documentAssets.push({ identity: matched, file: attached })
    }
  }
  if (unmatchedEmailPaths.size) {
    const examples = [...unmatchedEmailPaths].slice(0, 3).join(', ')
    warnings.push(`${unmatchedEmailPaths.size} email message(s) were not attached because a unique company match could not be confirmed${examples ? ` (${examples})` : ''}.`)
  }

  /* The manifest keeps associations intact for content-addressed All_images/library files. */
  const manifestFiles = files.filter((file) => {
    const path = ((file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name).replace(/\\/g, '/')
    return /(^|\/)(all_images|images|photos)\/manifest\.json$/i.test(path)
  })
  const bundles: Record<string, RecordBundle> = { ...(parsed.bundles ?? {}) }
  const photos: Record<string, AttachedFile[]> = { ...(parsed.photos ?? {}) }
  for (const manifestFile of manifestFiles) {
    const manifestPath = ((manifestFile as File & { webkitRelativePath?: string }).webkitRelativePath || manifestFile.name).replace(/\\/g, '/')
    const root = /(^|\/)(all_images|images|photos)\/manifest\.json$/i.exec(manifestPath)?.[2]?.toLowerCase() ?? 'all_images'
    let manifest: Record<string, { src?: string; file?: string; name?: string; caption?: string; takenAt?: string; primary?: boolean; logo?: boolean; field?: string; company?: string; city?: string }[]> = {}
    try { manifest = JSON.parse(await manifestFile.text()) }
    catch { warnings.push(`Could not read ${manifestPath}; image links from that folder may be incomplete.`); continue }
    for (const [companyId, items] of Object.entries(manifest)) {
      if (!Array.isArray(items)) continue
      for (const item of items) {
        const path = (item.src ?? item.file ?? '').replace(/^\.\//, '')
        const sourceFile = filesByPath[path] ?? filesByPath[`${root}/${path}`]
        if (!sourceFile) {
          if (path) warnings.push(`Image listed in ${manifestPath} is missing: ${path}`)
          continue
        }
        const idRows = rowsById.get(companyId) ?? []
        const nameRows = item.company ? rowsByNameCity.get(recordMatchKey(item.company, item.city)) ?? [] : []
        const idIdentity = idRows.length === 1 ? idRows[0] : undefined
        const nameIdentity = nameRows.length === 1 ? nameRows[0] : undefined
        const looseRows = item.company ? (index.get(normKey(item.company)) ?? []).filter((row) => !item.city || normKey(row.city) === normKey(item.city)) : []
        const looseIdentity = looseRows.length === 1 ? looseRows[0] : undefined
        const identity = idIdentity && nameIdentity && identityKey(idIdentity) !== identityKey(nameIdentity)
          ? undefined
          : idIdentity ?? nameIdentity ?? looseIdentity
        if (!identity) {
          warnings.push(`Images for “${item.company || companyId}” in ${manifestPath} do not match an imported company row.`)
          continue
        }
        const attached: AttachedFile = {
          ...sourceFile,
          id: `manifest-${companyId}-${path}`,
          name: item.name ?? sourceFile.name,
          ...(item.caption ? { caption: item.caption } : {}),
          ...(item.takenAt ? { takenAt: item.takenAt } : {}),
          ...(item.primary ? { primary: true } : {}),
          ...(item.logo ? { logo: true } : {}),
        }
        const idKey = identity.id ? `id:${identity.id}` : ''
        const nameKey = recordMatchKey(identity.name, identity.city)
        const targets = [...new Set([`row:${identity.sourceIndex}`, idKey, nameKey].filter(Boolean))]
        for (const key of targets) {
          const bundle = bundles[key] ?? emptyBundle()
          if (item.field) bundle.fields[item.field] = [...(bundle.fields[item.field] ?? []), attached]
          else if (item.logo) bundle.logo = attached
          else if (!bundle.photos.some((photo) => photo.src === attached.src)) bundle.photos.push(attached)
          bundles[key] = bundle
        }
        if (!item.field && !item.logo) {
          const companyKey = identity.id || recordMatchKey(identity.name, identity.city)
          photos[companyKey] = [...(photos[companyKey] ?? []).filter((photo) => photo.src !== attached.src), attached]
        }
        const originalPath = pathsByAlias.get(path) ?? pathsByAlias.get(`${root}/${path}`)
        if (originalPath) unmatchedPaths.delete(originalPath)
      }
    }
  }
  /* ZIP archives without manifests still get a complete path-based pass. */
  const alreadyLinkedSources = new Set<string>([
    ...documentAssets.map(({ file }) => file.src),
    ...[...assets.values()].flatMap((bucket) => [...bucket.main, ...bucket.full].map((file) => file.src)),
    ...Object.values(bundles).flatMap((bundle) => [...bundle.photos, ...bundle.documents, ...(bundle.logo ? [bundle.logo] : []), ...Object.values(bundle.fields).flat()]).map((file) => file.src),
  ])
  for (const [archivePath, file] of Object.entries(filesByPath)) {
    if (alreadyLinkedSources.has(file.src) || /manifest\.json$/i.test(archivePath)) continue
    const parts = (file.path || archivePath).split('/').filter(Boolean)
    const rootIndex = parts.findIndex((part) => /^(all_images|images|photos|documents|all_documents|attachments|all_attachments|files)$/i.test(part))
    const tail = rootIndex >= 0 ? parts.slice(rootIndex + 1) : parts
    const stem = file.name.replace(/\.[a-z0-9]{1,10}$/i, '')
    let matches = rowsForPathPart([...tail.slice(0, -1), stem].join('_'))
    if (!matches.length) matches = rowsForFileName(stem)
    const uniqueRows = [...new Map(matches.map((row) => [identityKey(row), row])).values()]
    if (uniqueRows.length !== 1) {
      if (rootIndex >= 0 && file.kind === 'photo') unmatchedPaths.add(file.path || archivePath)
      else if (rootIndex >= 0 && file.kind === 'document') unmatchedDocumentPaths.add(file.path || archivePath)
      continue
    }
    const identity = uniqueRows[0]
    if (file.kind === 'photo') {
      const key = identityKey(identity)
      const bucket = assets.get(key) ?? { main: [], full: [] }
      const root = parts[rootIndex]?.toLowerCase()
      ;(root === 'all_images' || root === 'photos' ? bucket.full : bucket.main).push(file)
      assets.set(key, bucket)
      unmatchedPaths.delete(file.path || archivePath)
    } else {
      documentAssets.push({ identity, file })
      unmatchedDocumentPaths.delete(file.path || archivePath)
    }
    alreadyLinkedSources.add(file.src)
  }

  if (unmatchedPaths.size) warnings.push(`${unmatchedPaths.size} image file(s) were not matched to a company; check folder names and the name/city/email column mapping.`)
  if (unmatchedDocumentPaths.size) {
    const examples = [...unmatchedDocumentPaths].slice(0, 3).join(', ')
    warnings.push(`${unmatchedDocumentPaths.size} document file(s) were not matched to a company${examples ? ` (${examples}${unmatchedDocumentPaths.size > 3 ? ', …' : ''})` : ''}; check folder names and the name/city/email column mapping.`)
  }
  for (const { identity, file } of documentAssets) {
    const keys = [...new Set([`row:${identity.sourceIndex}`, identity.id ? `id:${identity.id}` : '', recordMatchKey(identity.name, identity.city)].filter(Boolean))]
    for (const key of keys) {
      const bundle = bundles[key] ?? emptyBundle()
      if (!bundle.documents.some((existing) => existing.src === file.src)) bundle.documents.push(file)
      bundles[key] = bundle
    }
  }

  for (const [companyKey, bucket] of assets) {
    const main = bucket.main[0]
    const mainStem = main ? primaryStem(main.name) : ''
    const seen = new Set<string>()
    const gallery = [
      ...(main ? [{ ...main, primary: true }] : []),
      ...bucket.main.slice(1).map(({ primary: _primary, ...photo }) => photo),
      ...bucket.full.filter((photo) => {
        if (!main) return true
        const stem = normKey(photo.name.replace(/\.[a-z0-9]{1,10}$/i, ''))
        return stem !== mainStem && stem !== `${mainStem}1` && stem !== `${mainStem}01`
      }),
    ].filter((photo) => {
      if (seen.has(photo.src)) return false
      seen.add(photo.src)
      return true
    })
    const matched = identityByKey.get(companyKey)
    if (!matched) continue
    const mergeGallery = (key: string) => {
      const bundle = bundles[key] ?? emptyBundle()
      /* The flat images/ folder is the designated main-image/logo source when
         a manifest or explicit logo column did not provide a separate logo. */
      if (!bundle.logo && main) bundle.logo = { ...main, logo: true }
      const galleryWithoutLogo = gallery.filter((photo) => photo.src !== bundle.logo?.src)
      const unique = new Map([...galleryWithoutLogo, ...bundle.photos].map((photo) => [photo.src, photo]))
      bundle.photos = [...unique.values()]
      bundles[key] = bundle
    }
    mergeGallery(`row:${matched.sourceIndex}`)
    if (matched.id) mergeGallery(`id:${matched.id}`)
    mergeGallery(recordMatchKey(matched.name, matched.city))
    const photoOwnerKey = matched.id || recordMatchKey(matched.name, matched.city)
    photos[photoOwnerKey] = [...new Map([...gallery, ...(photos[photoOwnerKey] ?? [])].map((photo) => [photo.src, photo])).values()]
  }
  parsed.files = filesByPath
  parsed.bundles = bundles
  parsed.photos = photos
  parsed.ambiguousAttachmentPaths = ambiguousAttachmentPaths
  parsed.warnings = warnings
  if (assets.size) parsed.note = [parsed.note, `${assets.size} company image set(s) linked from images/ and All_images/`].filter(Boolean).join(' · ')
  return parsed
}

export { extensionFor }
