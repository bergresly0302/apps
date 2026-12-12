import { useEffect, useMemo, useRef, useState } from 'react'
import { Badge, Button, Card, Field, Modal, PageHeader, Segmented, ToggleRow, Toggle, useToast } from '../components/ui/primitives'
import { Icon } from '../components/ui/Icon'
import { useGuardedAction } from '../components/ui/PermissionGate'
import type { Company } from '../lib/types'
import { useStore } from '../lib/store'
import { loadLanguage, useT } from '../lib/i18n'
import { isCategoryCustomized } from '../lib/categoryLabels'
import {
  DEFAULT_EXPORT_FIELDS,
  EXPORT_FIELDS,
  ZIP_PARTS,
  autoMapColumns,
  buildExport,
  describeExport,
  downloadBlob,
  imageNameBase,
  normKey,
  importStatusAlias,
  parseImportFiles,
  resolveImportExisting,
  toNumberLoose,
  type ExportFormat,
  type ExportOptions,
  EXPORT_SELECTION_KEY,
  type ParsedImport,
  bundleForRow, coerceImportValue, parseCustomFieldsCell, resolveOptionValue,
} from '../lib/dataExchange'
import { categoryLabel } from '../lib/categoryLabels'
import { createSafetyBackup } from '../lib/backup'
import { recordAudit } from '../lib/audit'
import { readDevicePrefs } from '../lib/devicePrefs'
import { SampleDataCard } from '../components/SampleData'
import { ImageNamingControl, useImageNaming } from '../components/ImageNamingControl'
import { translate, LANGS, currentLang, type Lang } from '../lib/i18n'
import { statuses as seedStatuses, categories as seedCategories } from '../lib/seed'
import { statusChoices, selectOptionsFor, readField, optionPairs, fieldOptionLabel } from '../lib/customFields'

type Stage = 'idle' | 'mapping' | 'validating' | 'review' | 'committing' | 'done'

const ZIP_PARTS_KEY = 'geocorp.zipParts.v1'
const ATTACHMENT_MATCH_FIELDS_KEY = 'geocorp.import.attachmentMatchFields.v1'
const DEFAULT_MATCH_FIELDS = ['ipAddress', 'port', 'username', 'password', 'serialNumber', 'registerCode', 'email', 'name', 'city']
function readAttachmentMatchFields(): string[] {
  try {
    const raw = localStorage.getItem(ATTACHMENT_MATCH_FIELDS_KEY)
    const parsed = raw ? JSON.parse(raw) as unknown : null
    if (Array.isArray(parsed) && parsed.every((item) => typeof item === 'string')) return [...new Set(parsed)]
  } catch { /* use the documented defaults in restricted storage */ }
  return [...DEFAULT_MATCH_FIELDS]
}

/** Built-in import targets; user-defined fields are appended at runtime. */
const indexCompaniesByNameCity = (companies: Company[]) => {
  const index = new Map<string, Company[]>()
  for (const company of companies) {
    const key = `${normKey(company.name)}|${normKey(company.city)}`
    const matches = index.get(key)
    if (matches) matches.push(company)
    else index.set(key, [company])
  }
  return index
}
const BASE_TARGET_FIELDS = [
  { key: 'name', label: 'Company name', required: true },
  { key: 'city', label: 'City', required: true },
  { key: 'country', label: 'Country', required: false },
  { key: 'region', label: 'Region', required: false },
  { key: 'address', label: 'Street address', required: false },
  { key: 'categoryId', label: 'Category', required: true },
  { key: 'statusId', label: 'Status', required: false },
  { key: 'employees', label: 'Employees', required: false },
  { key: 'revenue', label: 'Annual revenue', required: false },
  { key: 'email', label: 'Email', required: false },
  { key: 'phone', label: 'Telephone', required: false },
  { key: 'website', label: 'Website', required: false },
  { key: 'description', label: 'Description', required: false },
  { key: 'lat', label: 'Latitude', required: false },
  { key: 'lng', label: 'Longitude', required: false },
  { key: 'summary', label: 'Explanation', required: false },
  { key: 'governorate', label: 'Governorate', required: false },
  { key: 'ipAddress', label: 'IP address', required: false },
  { key: 'username', label: 'Username', required: false },
  { key: 'port', label: 'Port', required: false },
  { key: 'password', label: 'Password', required: false },
  { key: 'importance', label: 'Importance', required: false },
  { key: 'type', label: 'Type', required: false },
  { key: 'note', label: 'Note', required: false },
  { key: 'number', label: 'Number', required: false },
  { key: 'serialNumber', label: 'Serial number', required: false },
  { key: 'registerCode', label: 'Register code', required: false },
  { key: 'id', label: 'Record ID', required: false },
  { key: 'tags', label: 'Tags', required: false },
  /* Files and grouped values — restored from an exported archive. */
  { key: 'logo', label: 'Company logo', required: false },
  { key: 'attachments', label: 'Attachments', required: false },
  { key: 'customFields', label: 'Custom fields', required: false },
]

/** The bundled sample, used when the user has no file to hand. */
const SAMPLE_CSV = `company_name,town,country_code,sector,staff_count,annual_turnover,lat,lng
Danube Packaging,Ruse,BG,Manufacturing,320,18400000,43.8564,25.9708
Carpathia Timber,Cluj-Napoca,RO,Manufacturing,210,11200000,46.7712,23.6236
Adriatic Lines,Split,HR,Logistics,145,9800000,43.5081,16.4402
Vltava Systems,Brno,CZ,Technology,88,6400000,49.1951,16.6068
Pannonia Agro,Szeged,HU,Retail,260,15300000,,
Baltic Freight,Gdansk,PL,Logistics,410,22600000,54.352,18.6466`

const SAMPLE_MAPPING: Record<string, string> = {
  company_name: 'name', town: 'city', country_code: 'country', sector: 'categoryId',
  staff_count: 'employees', annual_turnover: 'revenue', lat: 'lat', lng: 'lng',
}

type FormatIcon = 'file' | 'list' | 'formula' | 'map' | 'compass' | 'layers' | 'archive'

const FORMATS: { id: ExportFormat; label: string; icon: FormatIcon }[] = [
  { id: 'csv', label: 'CSV', icon: 'file' },
  { id: 'xlsx', label: 'XLSX', icon: 'list' },
  { id: 'json', label: 'JSON', icon: 'formula' },
  { id: 'geojson', label: 'GeoJSON', icon: 'map' },
  { id: 'kml', label: 'KML', icon: 'compass' },
  { id: 'kmz', label: 'KMZ', icon: 'layers' },
  { id: 'docx', label: 'export.wordFormat', icon: 'file' },
  { id: 'pptx', label: 'export.powerpointFormat', icon: 'list' },
  { id: 'zip', label: 'ZIP', icon: 'archive' },
]

/** Resolve a category reference (id, English name or localized name) to a known category id. */
const makeCategoryResolver = (categories: { id: string; name: string; labels?: Partial<Record<Lang, string>> }[]) => (raw: string) => {
  const n = normKey(raw || '')
  if (!n) return ''
  const direct = categories.find((c) => normKey(c.id) === n)
  if (direct) return direct.id
  const byName = categories.find((c) =>
    normKey(c.name) === n
    || LANGS.some((lang) => normKey(c.labels?.[lang.id] ?? '') === n)
    || (!isCategoryCustomized(c.id) && LANGS.some((l) => normKey(translate(l.id as Lang, `cat.${c.id}`, undefined, c.name)) === n)),
  )
  return byName?.id ?? ''
}

const makeStatusResolver = (statuses: { id: string; name: string; labels?: Partial<Record<Lang, string>> }[]) => (raw: string) => {
  const n = normKey(raw || '')
  if (!n) return ''
  const alias = importStatusAlias(raw)
  if (alias) {
    const matchedAlias = statuses.find((s) => normKey(s.id) === normKey(alias))
    if (matchedAlias) return matchedAlias.id
  }
  const direct = statuses.find((s) => normKey(s.id) === n)
  if (direct) return direct.id
  const byName = statuses.find((s) =>
    normKey(s.name) === n
    || LANGS.some((lang) => normKey(s.labels?.[lang.id] ?? '') === n)
    || LANGS.some((l) => normKey(translate(l.id as Lang, `status.${s.id}`, undefined, s.name)) === n),
  )
  return byName?.id ?? ''
}

interface ValidationIssue { row: number; field: string; message: string; tone: 'warning' | 'danger' }

/** One attribute group inside the export filter — toggle chips, wrap on small screens. */
function ChipGroup({
  label, options, selected, onToggle,
}: {
  label: string
  options: { value: string; label: string }[]
  selected: string[]
  onToggle: (value: string) => void
}) {
  return (
    <div className="row" style={{ gap: 'var(--sp-2)', alignItems: 'flex-start' }}>
      <span className="t-xs t-subtle" style={{ flex: '0 0 96px', paddingTop: 5 }}>{label}</span>
      <div className="chip-scroll" style={{ display: 'flex', gap: 6, flexWrap: 'wrap', flex: 1 }}>
        {options.length === 0 && <span className="t-2xs t-subtle" style={{ paddingTop: 5 }}>—</span>}
        {options.map((o) => {
          const on = selected.includes(o.value)
          return (
            <button key={o.value} type="button" className="chip" data-active={on || undefined} aria-pressed={on} onClick={() => onToggle(o.value)}>
              {o.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}

const toggleValue = (list: string[], value: string) =>
  list.includes(value) ? list.filter((v) => v !== value) : [...list, value]

export function ImportExport() {
  const toast = useToast()
  const guard = useGuardedAction()
  const { createCompanies, updateCompanies, restoreCompanies, companies, fieldDefs, categories, pushNotification, actor, syncNow } = useStore()
  const t = useT()
  /* Imports match Arabic headers/labels too: fetch that dictionary up front. */
  useEffect(() => { void loadLanguage('ar').catch(() => undefined) }, [])

  /* Custom fields are import targets too: `custom:<key>` in the mapping. */
  /* Targets are labelled in the interface language, the same as export columns. */
  const TARGET_FIELDS = [
    ...BASE_TARGET_FIELDS.map((f) => ({
      ...f,
      label: f.key === 'attachments' ? t('export.attachmentsCol', f.label) : f.key === 'customFields' ? t('export.customFieldsCol', f.label) : t(`export.col.${f.key}`, f.label),
    })),
    ...fieldDefs
      .filter((d) => d.target === 'custom' && !d.private)
      .map((d) => ({ key: `custom:${d.key}`, label: `${d.label} (${t('export.customSuffix', 'custom')})`, required: false })),
  ]
  const matchableTargets = TARGET_FIELDS.filter((field) =>
    !['id', 'attachments', 'logo', 'customFields'].includes(field.key)
      && (!field.key.startsWith('custom:') || fieldDefs.some((def) => `custom:${def.key}` === field.key && !def.hidden && !def.private)),
  )

  const [tab, setTab] = useState<'import' | 'export'>('import')

  /* ------------------------------- Import state ------------------------------ */
  const [stage, setStage] = useState<Stage>('idle')
  /** Counts frozen at the moment of commit — the issues memo re-derives against the
      post-import registry (imported rows then match themselves), which would read 0. */
  const [lastCommit, setLastCommit] = useState<{ valid: number; skipped: number; unlocated: number; serverSaved: boolean; warnings: number } | null>(null)
  const [source, setSource] = useState<ParsedImport | null>(null)
  const [fileName, setFileName] = useState('')
  const [matchFields, setMatchFields] = useState<string[]>(readAttachmentMatchFields)
  useEffect(() => {
    try { localStorage.setItem(ATTACHMENT_MATCH_FIELDS_KEY, JSON.stringify(matchFields)) } catch { /* matching still works for this session */ }
  }, [matchFields])
  const activeMatchFields = matchFields.filter((field) => matchableTargets.some((target) => target.key === field))
  const [matchingAttachments, setMatchingAttachments] = useState(false)
  const sourceFilesRef = useRef<File[]>([])
  const [mapping, setMapping] = useState<Record<string, string>>({})
  const [dedupe, setDedupe] = useState(true)
  const [updateExisting, setUpdateExisting] = useState(true)
  const [progress, setProgress] = useState(0)
  const [mappingOpen, setMappingOpen] = useState(false)
  const [parseError, setParseError] = useState<string | null>(null)
  const [parsing, setParsing] = useState(false)
  const [parseProgress, setParseProgress] = useState(0)
  const fileRef = useRef<HTMLInputElement>(null)
  const folderRef = useRef<HTMLInputElement>(null)
  useEffect(() => { folderRef.current?.setAttribute('webkitdirectory', '') }, [])

  /* ------------------------------- Export state ------------------------------ */
  const [exportFormat, setExportFormat] = useState<ExportFormat>('xlsx')
  const [exportScope, setExportScope] = useState<'all' | 'selected'>('all')
  const [selectedIds, setSelectedIds] = useState<string[]>(() => companies.map((c) => c.id))
  const [fields, setFields] = useState<string[]>(DEFAULT_EXPORT_FIELDS)
  const [includePhotos, setIncludePhotos] = useState(true)
  const [includeDocuments, setIncludeDocuments] = useState(false)
  const [includeCustomFields, setIncludeCustomFields] = useState(true)
  const [zipParts, setZipParts] = useState<ExportFormat[]>(() => {
    try {
      const raw = localStorage.getItem(ZIP_PARTS_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as ExportFormat[]
        const valid = Array.isArray(parsed) ? parsed.filter((f) => (ZIP_PARTS as ExportFormat[]).includes(f)) : []
        if (valid.length) return valid
      }
    } catch { /* private mode */ }
    return [...ZIP_PARTS]
  })
  useEffect(() => {
    try { localStorage.setItem(ZIP_PARTS_KEY, JSON.stringify(zipParts)) } catch { /* private mode */ }
  }, [zipParts])
  const [naming, setNaming] = useImageNaming()
  const attachmentScanKey = (activeMapping: Record<string, string> = mapping) => JSON.stringify({
    mapping: activeMapping,
    matchFields: [...activeMatchFields].sort(),
    naming: { enabled: naming.enabled, fields: naming.fields },
  })
  const completedAttachmentScan = useRef('')
  const scanAttachments = async (activeMapping: Record<string, string> = mapping) => {
    const parsed = await parseImportFiles(sourceFilesRef.current, fieldDefs, naming, activeMatchFields, activeMapping)
    setSource(parsed)
    completedAttachmentScan.current = attachmentScanKey(activeMapping)
    return parsed
  }
  const [exporting, setExporting] = useState(false)
  const [recent, setRecent] = useState<{ name: string; format: string; records: number; at: string; size: string }[]>([])

  /* Registry → export handoff: Companies bulk bar lands here with a preselected
     record set and (optionally) a format chosen. All formats stay selectable. */
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(EXPORT_SELECTION_KEY)
      if (!raw) return
      sessionStorage.removeItem(EXPORT_SELECTION_KEY)
      const parsed = JSON.parse(raw) as { ids?: unknown; format?: unknown }
      const ids = Array.isArray(parsed.ids) ? parsed.ids.filter((id): id is string => typeof id === 'string') : []
      const validIds = ids.filter((id) => companies.some((c) => c.id === id))
      if (!validIds.length) return
      setExportScope('selected')
      setSelectedIds(validIds)
      setTab('export')
      if (typeof parsed.format === 'string' && FORMATS.some((f) => f.id === parsed.format)) {
        setExportFormat(parsed.format as ExportFormat)
      }
      toast(t('io.exportPrepared', '{n} selected companies ready to export — pick a format above').replace('{n}', String(validIds.length)), 'info')
    } catch {
      /* malformed handoff — fall back to the default view */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /* ----- Export filters: time of addition + attributes (Category/Importance/Type/Status) ----- */
  const [timeFilter, setTimeFilter] = useState<'all' | 'day' | 'week' | 'month'>('all')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [attrCategories, setAttrCategories] = useState<string[]>([])
  const [attrImportance, setAttrImportance] = useState<string[]>([])
  const [attrTypes, setAttrTypes] = useState<string[]>([])
  const [attrStatuses, setAttrStatuses] = useState<string[]>([])
  const [attrCreators, setAttrCreators] = useState<string[]>([])
  const [dynamicFilters, setDynamicFilters] = useState<Record<string, string[]>>({})

  /* Property filters follow the live field definitions (order included). */
  const importanceOptions = useMemo(
    () => selectOptionsFor(fieldDefs, 'importance')
      ?? [...new Set(companies.map((c) => c.importance).filter(Boolean))].sort(),
    [fieldDefs, companies],
  )
  const typeOptions = useMemo(
    () => selectOptionsFor(fieldDefs, 'type')
      ?? [...new Set(companies.map((c) => c.type).filter(Boolean))].sort(),
    [fieldDefs, companies],
  )
  const creatorOptions = useMemo(() => [...new Set(companies.map((company) => company.createdBy?.trim()).filter((name): name is string => Boolean(name)))].sort((a, b) => a.localeCompare(b)), [companies])
  /* Choice fields added later become filters automatically. Core taxonomy fields
     retain their curated filter groups above to avoid duplicate controls. */
  const dynamicChoiceDefs = useMemo(() => fieldDefs
    .filter((def) => ['select', 'radio', 'multiselect', 'checkbox_group'].includes(def.type)
      && !def.private && !def.hidden && !['importance', 'type', 'statusId'].includes(def.key))
    .map((def) => {
      const known = optionPairs(def)
      const observed = [...new Set(companies.flatMap((company) => {
        const value = readField(company, def)
        return (Array.isArray(value) ? value : [value]).filter((v) => v !== null && v !== undefined && String(v) !== '').map(String)
      }))]
      const options = known.length ? known : observed.map((value) => ({ value, label: value }))
      return { def, options: [...options.filter((option) => observed.length === 0 || observed.includes(option.value)), ...observed.filter((value) => !options.some((option) => option.value === value)).map((value) => ({ value, label: value }))] }
    }), [fieldDefs, companies])
  const filtersActive =
    timeFilter !== 'all' || fromDate !== '' || toDate !== ''
    || attrCategories.length > 0 || attrImportance.length > 0 || attrTypes.length > 0 || attrStatuses.length > 0 || attrCreators.length > 0
    || dynamicChoiceDefs.some(({ def }) => (dynamicFilters[def.id] ?? []).length > 0)
  const clearExportFilters = () => {
    setTimeFilter('all'); setFromDate(''); setToDate('')
    setAttrCategories([]); setAttrImportance([]); setAttrTypes([]); setAttrStatuses([]); setAttrCreators([]); setDynamicFilters({})
  }
  const filteredRows = useMemo(() => {
    const now = new Date()
    const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
    const windowStart = timeFilter === 'day'
      ? dayStart
      : timeFilter === 'week'
        ? now.getTime() - 7 * 24 * 3600_000
        : timeFilter === 'month'
          ? now.getTime() - 30 * 24 * 3600_000
          : null
    const from = fromDate ? new Date(`${fromDate}T00:00:00`) : null
    const to = toDate ? new Date(`${toDate}T23:59:59.999`) : null
    const hasDateFilter = windowStart !== null || from !== null || to !== null
    const base = exportScope === 'selected' ? companies.filter((c) => selectedIds.includes(c.id)) : companies
    return base.filter((c) => {
      const created = new Date(c.createdAt).getTime()
      if (hasDateFilter && !Number.isFinite(created)) return false
      if (windowStart !== null && created < windowStart) return false
      if (from && created < from.getTime()) return false
      if (to && created > to.getTime()) return false
      if (attrCategories.length && !attrCategories.includes(c.categoryId)) return false
      if (attrImportance.length && !attrImportance.includes(c.importance)) return false
      if (attrTypes.length && !attrTypes.includes(c.type)) return false
      if (attrStatuses.length && !attrStatuses.includes(c.statusId)) return false
      if (attrCreators.length && !attrCreators.includes(c.createdBy?.trim() ?? '')) return false
      for (const { def } of dynamicChoiceDefs) {
        const selected = dynamicFilters[def.id] ?? []
        if (!selected.length) continue
        const raw = readField(c, def)
        const values = (Array.isArray(raw) ? raw : [raw]).map(String)
        if (!values.some((value) => selected.includes(value))) return false
      }
      return true
    })
  }, [companies, exportScope, selectedIds, timeFilter, fromDate, toDate, attrCategories, attrImportance, attrTypes, attrStatuses, attrCreators, dynamicChoiceDefs, dynamicFilters])

  /* ------------------------------ Import pipeline --------------------------- */
  const loadFiles = async (files: File[]) => {
    if (!files.length) return
    setParseError(null)
    setStage('idle')
    setParsing(true)
    setParseProgress(0)
    try {
      sourceFilesRef.current = files
      const parsed = await parseImportFiles(files, fieldDefs, naming, activeMatchFields, undefined, (ratio) => setParseProgress(Math.round(ratio * 100)))
      if (!parsed.rows.length) throw new Error(t('io.noDataRows', 'The file has a header but no data rows'))
      setSource(parsed)
      const label = files.find((file) => /\.(csv|txt|xlsx|json|geojson|kml|zip|kmz)$/i.test(file.name))?.name ?? files[0].name
      setFileName(label)
      /* Auto-map by header name across both interface languages. */
      const inferredMapping = autoMapColumns(parsed.columns, fieldDefs)
      setMapping(inferredMapping)
      completedAttachmentScan.current = attachmentScanKey(inferredMapping)
      setStage('mapping')
      const mediaSummary = parsed.note ? ` · ${parsed.note}` : ''
      toast(`${t('io.rowsParsed', '{file} — {n} rows parsed on this device').replace('{file}', label).replace('{n}', String(parsed.rows.length))}${mediaSummary}`, parsed.warnings?.length ? 'warning' : 'info')
    } catch (error) {
      setParseError(error instanceof Error ? error.message : t('io.fileReadError', 'The file could not be read'))
      setStage('idle')
    } finally {
      setParsing(false)
    }
  }
  const loadFile = async (file: File) => loadFiles([file])

  const rescanAttachments = async () => {
    const files = sourceFilesRef.current
    if (!files.length) return
    setMatchingAttachments(true)
    try {
      const parsed = await scanAttachments(mapping)
      toast(t('io.attachmentsRescanned', 'Attachment matching updated'), parsed.warnings?.length ? 'warning' : 'success')
    } catch (error) {
      toast(error instanceof Error ? error.message : t('io.fileReadError', 'The file could not be read'), 'error')
    } finally {
      setMatchingAttachments(false)
    }
  }

  const loadSample = async () => {
    const file = new File([SAMPLE_CSV], 'companies_q4_sample.csv', { type: 'text/csv' })
    await loadFile(file)
    setMapping(SAMPLE_MAPPING)
  }

  const rows = source?.rows ?? []
  const columns = source?.columns ?? []

  const mapped = useMemo(() => {
    return rows.map((row, index) => {
      const record: Record<string, string> = {}
      for (const [column, target] of Object.entries(mapping)) {
        if (!target) continue
        const value = (row[column] ?? '').trim()
        if (target === 'attachments') {
          if (value) record[target] = [record[target], value].filter(Boolean).join(' | ')
        } else record[target] = value
      }
      return { index: index + 2, sourceIndex: index, record }
    })
  }, [rows, mapping])

  const sourceIdentityCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const { record } of mapped) {
      if (!record.name?.trim()) continue
      const key = `${normKey(record.name)}|${normKey(record.city ?? '')}`
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
    return counts
  }, [mapped])

  const issues = useMemo<ValidationIssue[]>(() => {
    const out: ValidationIssue[] = []
    const nameEmpty = t('io.issueNameEmpty', 'Company name is missing — the imported company name will stay empty')
    const cityEmpty = t('io.issueCityEmpty', 'City is missing — imported without a city')
    for (const column of columns) if (!mapping[column]) {
      out.push({ row: 1, field: column, message: `Column “${column}” is not mapped and will not be imported.`, tone: 'warning' })
    }
    for (const warning of source?.warnings ?? []) out.push({ row: 1, field: 'images', message: warning, tone: 'warning' })
    const noCoords = t('io.issueNoCoords', 'No coordinates — record will be created unlocated')
    const badCoords = t('io.issueCoordsRange', 'Coordinates are out of WGS84 range — treated as unlocated')
    /* Rows that repeat an earlier row's name+city inside the same file would
       both be created — flag them too, even though neither matches the database. */
    const fileSeen = new Map<string, number>()
    const companyById = new Map(companies.map((company) => [company.id, company]))
    const companyByNameCity = indexCompaniesByNameCity(companies)
    const categoryResolver = makeCategoryResolver(categories.length ? categories : seedCategories)
    const statusField = fieldDefs.find((def) => def.key === 'statusId')
    const statusResolver = makeStatusResolver(statusChoices(fieldDefs, seedStatuses, t).map((item) => ({
      id: item.id, name: item.label, labels: statusField?.optionLabels?.[item.id],
    })))
    const importanceField = fieldDefs.find((def) => def.key === 'importance')
    const typeField = fieldDefs.find((def) => def.key === 'type')
    for (const { index, record } of mapped) {
      if (!record.name) out.push({ row: index, field: 'name', message: nameEmpty, tone: 'warning' })
      if (!record.city) out.push({ row: index, field: 'city', message: cityEmpty, tone: 'warning' })
      if (record.categoryId?.trim() && !categoryResolver(record.categoryId)) out.push({ row: index, field: 'categoryId', message: t('io.issueUnknownCategory', 'Unrecognized category “{value}” — left empty').replace('{value}', record.categoryId), tone: 'warning' })
      if (record.statusId?.trim() && !statusResolver(record.statusId)) out.push({ row: index, field: 'statusId', message: t('io.issueUnknownStatus', 'Unrecognized status “{value}” — left empty').replace('{value}', record.statusId), tone: 'warning' })
      if (record.importance?.trim() && (!importanceField || !resolveOptionValue(importanceField, record.importance, true))) out.push({ row: index, field: 'importance', message: t('io.issueUnknownImportance', 'Unrecognized importance “{value}” — left empty').replace('{value}', record.importance), tone: 'warning' })
      if (record.type?.trim() && (!typeField || !resolveOptionValue(typeField, record.type, true))) out.push({ row: index, field: 'type', message: t('io.issueUnknownType', 'Type “{value}” is not in your configured options — left empty').replace('{value}', record.type), tone: 'warning' })
      if (record.name && record.city) {
        const fileKey = `${record.name.trim().toLowerCase()}|${record.city.trim().toLowerCase()}`
        const first = fileSeen.get(fileKey)
        if (first !== undefined) {
          out.push({
            row: index,
            field: 'name',
            message: t('io.issueFileDuplicateAllowed', 'Duplicates row {first} in this file — retained as a separate record so no row is dropped').replace('{first}', String(first)),
            tone: 'warning',
          })
        } else {
          fileSeen.set(fileKey, index)
        }
      }
      const latNum = toNumberLoose(record.lat)
      const lngNum = toNumberLoose(record.lng)
      const hasLat = record.lat !== undefined && record.lat !== '' && latNum !== null
      const hasLng = record.lng !== undefined && record.lng !== '' && lngNum !== null
      if (!hasLat || !hasLng) out.push({ row: index, field: 'lat', message: noCoords, tone: 'warning' })
      else if (Math.abs(latNum!) > 90 || Math.abs(lngNum!) > 180) {
        out.push({ row: index, field: 'lat', message: badCoords, tone: 'warning' })
      }
      const match = resolveImportExisting(record, companyById, companyByNameCity, sourceIdentityCounts)
      if (match) {
        out.push({
          row: index,
          field: 'name',
          message: updateExisting
            ? t('io.issueWillUpdate', 'Matches “{name}” — will be updated').replace('{name}', match.name)
            : dedupe
              ? t('io.issueDuplicateSkip', 'Duplicates “{name}” — will be skipped').replace('{name}', match.name)
              : t('io.issueDuplicateAllowed', 'Duplicates “{name}” — allowed by your settings').replace('{name}', match.name),
          /* Only a duplicate that will actually be skipped blocks the row. */
          tone: dedupe && !updateExisting ? 'danger' : 'warning',
        })
      }
    }
    return out
  }, [mapped, companies, dedupe, updateExisting, t, columns, mapping, source, sourceIdentityCounts])

  const blockedRows = new Set(issues.filter((i) => i.tone === 'danger' && i.field !== 'lat').map((i) => i.row))
  const validRows = mapped.filter((m) => !blockedRows.has(m.index))
  const skipped = mapped.length - validRows.length
  const unlocated = validRows.filter((m) => {
    const lat = toNumberLoose(m.record.lat)
    const lng = toNumberLoose(m.record.lng)
    return lat === null || lng === null || Math.abs(lat) > 90 || Math.abs(lng) > 180
  }).length

  const runValidation = async () => {
    setStage('validating')
    setProgress(0)
    if (sourceFilesRef.current.length && completedAttachmentScan.current !== attachmentScanKey()) {
      try {
        await scanAttachments(mapping)
      } catch (error) {
        setParseError(error instanceof Error ? error.message : t('io.fileReadError', 'The file could not be read'))
        setStage('mapping')
        toast(error instanceof Error ? error.message : t('io.fileReadError', 'The file could not be read'), 'error')
        return
      }
    }
    /* Validation is already derived for the review table; walk the same
       imported records in yielding batches so large imports don't monopolize
       the main thread or use a cosmetic fixed-duration progress timer. */
    const total = Math.max(1, mapped.length)
    const batchSize = 250
    let validCount = 0
    let skippedCount = 0
    let unlocatedCount = 0
    for (let start = 0; start < mapped.length; start += batchSize) {
      const end = Math.min(mapped.length, start + batchSize)
      for (let index = start; index < end; index++) {
        const { record, index: rowIndex } = mapped[index]
        const blocked = blockedRows.has(rowIndex)
        if (blocked) skippedCount++
        else {
          validCount++
          const lat = toNumberLoose(record.lat)
          const lng = toNumberLoose(record.lng)
          if (lat === null || lng === null || Math.abs(lat) > 90 || Math.abs(lng) > 180) unlocatedCount++
        }
      }
      setProgress(Math.round((end / total) * 100))
      await new Promise<void>((resolve) => window.setTimeout(resolve, 0))
    }
    /* The review list is driven by the same rules. Keep this consistency check
       so an import never proceeds on stale or incomplete validation results. */
    if (validCount !== validRows.length || skippedCount !== skipped || unlocatedCount !== unlocated) {
      toast(t('io.validationChanged', 'The import changed while validation was running. Please validate again.'), 'warning')
      setProgress(0)
      setStage('mapping')
      return
    }
    setProgress(100)
    setStage('review')
  }

  const [safetyBusy, setSafetyBusy] = useState(false)
  const commit = async () => {
    setStage('committing')
    setProgress(0)
    let importSource = source
    if (sourceFilesRef.current.length && completedAttachmentScan.current !== attachmentScanKey()) {
      try {
        importSource = await scanAttachments(mapping)
      } catch (error) {
        setStage('review')
        toast(error instanceof Error ? error.message : t('io.fileReadError', 'The file could not be read'), 'error')
        return
      }
    }
    /* Snapshot first: a failure mid-loop must leave the registry exactly as it
       was, not half-applied. `restoreCompanies` reverts via a single state set. */
    const snapshot = companies
    const frozen = { valid: validRows.length, skipped, unlocated }
    let created = 0
    let updated = 0
    const newRecords: Partial<Company>[] = []
    const updatesById = new Map<string, Partial<Company>>()
    try {
    const resolveCategory = makeCategoryResolver(categories.length ? categories : seedCategories)
    const statusField = fieldDefs.find((def) => def.key === 'statusId')
    const resolveStatus = makeStatusResolver(statusChoices(fieldDefs, seedStatuses, t).map((status) => ({
      id: status.id,
      name: status.label,
      labels: statusField?.optionLabels?.[status.id],
    })))
    const companyById = new Map(companies.map((company) => [company.id, company]))
    const companyByNameCity = indexCompaniesByNameCity(companies)
    for (let rowPosition = 0; rowPosition < validRows.length; rowPosition++) {
      const { record, sourceIndex } = validRows[rowPosition]
      const existing = resolveImportExisting(record, companyById, companyByNameCity, sourceIdentityCounts)
      /* Values destined for user-defined fields are collected separately so
         they land in `customFields` rather than on an unknown column. The
         grouped "Custom fields" column (JSON object, or key=value | key=value
         from a table export) and per-field columns are both read, then
         coerced back to typed values (numbers, yes/no, lists, option ids). */
      const rawCustom: Record<string, unknown> = parseCustomFieldsCell(record.customFields)
      for (const [key, value] of Object.entries(record)) {
        if (key.startsWith('custom:') && value !== '') rawCustom[key.slice('custom:'.length)] = value
      }
      const custom: Record<string, unknown> = {}
      for (const [key, value] of Object.entries(rawCustom)) {
        const def = fieldDefs.find((d) => d.target === 'custom' && d.key === key)
        if (def?.private) continue
        const coerced = def ? coerceImportValue(def, value) : value
        if (coerced !== undefined && coerced !== '') custom[key] = coerced
      }
      /* Files of this record from the archive: matched by Record ID, else by
         name + city, else by the Attachments / logo cell paths. */
      const bundle = bundleForRow(importSource, record, sourceIndex)
      let photos = bundle.photos
      const logoFromArchive = bundle.logo
      const documents = bundle.documents.map((d) => ({ ...d, kind: 'document' as const }))
      for (const [key, list] of Object.entries(bundle.fields)) {
        const def = fieldDefs.find((d) => d.target === 'custom' && d.key === key)
        if (def?.private || !list.length) continue
        const clean = list.map(({ primary: _p, logo: _l, ...f }) => f)
        custom[key] = def && def.type !== 'logo' && clean.length > 1 ? clean : clean[0]
      }
      const importanceDef = fieldDefs.find((d) => d.key === 'importance')
      const typeDef = fieldDefs.find((d) => d.key === 'type')
      const importedCategory = record.categoryId?.trim() ? resolveCategory(record.categoryId) : ''
      const importedStatus = record.statusId?.trim() ? resolveStatus(record.statusId) : ''
      const importedImportance = record.importance?.trim() && importanceDef ? resolveOptionValue(importanceDef, record.importance, true) : ''
      const importedType = record.type?.trim() && typeDef ? resolveOptionValue(typeDef, record.type, true) : ''
      const latNum = toNumberLoose(record.lat)
      const lngNum = toNumberLoose(record.lng)
      const tags = (record.tags ?? '')
        .split(/[|,،;]/)
        .map((s) => s.trim())
        .filter(Boolean)
      /* Rename the incoming attachments from the chosen field values once the
         values are known — before anything is created or merged. */
      const renaming = naming
      if (renaming.enabled && renaming.fields.length && photos.length) {
        const pseudo = {
          id: record.id?.trim() || existing?.id || 'import',
          name: record.name ?? '',
          city: record.city ?? '',
          country: record.country ?? '',
          region: record.region ?? '',
          address: record.address ?? '',
          governorate: record.governorate ?? '',
          summary: record.summary ?? '',
          description: record.description ?? '',
          website: record.website ?? '',
          email: record.email ?? '',
          phone: record.phone ?? '',
          ipAddress: record.ipAddress ?? '',
          username: record.username ?? '',
          port: record.port ?? '',
          password: record.password ?? '',
          importance: record.importance ?? '',
          type: record.type ?? '',
          note: record.note ?? '',
          number: record.number ?? '',
          serialNumber: record.serialNumber ?? '',
          registerCode: record.registerCode ?? '',
          employees: toNumberLoose(record.employees),
          revenue: toNumberLoose(record.revenue),
          healthScore: 50,
          lat: toNumberLoose(record.lat),
          lng: toNumberLoose(record.lng),
          tags,
          photos,
          customFields: custom as unknown as Company['customFields'],
        } as unknown as Partial<Company>
        const base = imageNameBase(pseudo, renaming.fields)
        const multi = photos.length > 1
        photos = photos.map((photo, index) => {
          const ext = /\.([a-z0-9]+)$/i.exec(photo.name)?.[1] ?? 'jpg'
          return { ...photo, name: `${base}${multi ? `_${index + 1}` : ''}.${ext}` }
        })
      }
      const primaryFromArchive = photos.find((photo) => photo.primary)?.id ?? photos[0]?.id ?? null

      const payload = {
        ...(photos.length && primaryFromArchive ? { primaryPhotoId: primaryFromArchive } : {}),
        ...(logoFromArchive ? {
          logo: {
            id: logoFromArchive.id,
            name: logoFromArchive.name,
            src: logoFromArchive.src,
            kind: 'photo' as const,
            ...(logoFromArchive.path ? { path: logoFromArchive.path } : {}),
            ...(logoFromArchive.caption ? { caption: logoFromArchive.caption } : {}),
          },
        } : {}),
        name: record.name?.trim() || existing?.name || '',
        summary: record.summary ?? '',
        governorate: record.governorate ?? '',
        ipAddress: record.ipAddress ?? '',
        username: record.username ?? '',
        port: record.port ?? '',
        password: record.password ?? '',
        ...(importedImportance ? { importance: importedImportance } : {}),
        ...(importedType ? { type: importedType } : {}),
        note: record.note ?? '',
        number: record.number ?? '',
        serialNumber: record.serialNumber ?? '',
        registerCode: record.registerCode ?? '',
        ...(Object.keys(custom).length ? { customFields: custom as Company['customFields'] } : {}),
        ...(documents.length ? { documents } : {}),
        city: record.city,
        country: record.country ?? '',
        region: record.region ?? '',
        address: record.address ?? '',
        ...(importedCategory ? { categoryId: importedCategory } : {}),
        ...(importedStatus ? { statusId: importedStatus } : {}),
        employees: toNumberLoose(record.employees),
        revenue: toNumberLoose(record.revenue),
        ...(record.tags ? { tags } : {}),
        email: record.email ?? '',
        phone: record.phone ?? '',
        website: record.website ?? '',
        description: record.description ?? '',
        lat: latNum !== null && Math.abs(latNum) <= 90 ? latNum : null,
        lng: lngNum !== null && Math.abs(lngNum) <= 180 ? lngNum : null,
      }
      if (existing && updateExisting) {
        /* Update only what the file actually carries: a column that was not
           mapped must never blank the existing value. Files merge without
           duplicates; custom fields merge key by key. */
        const sourceRow = rows[sourceIndex] ?? {}
        const unresolved = new Set<string>([
          ...(record.categoryId?.trim() && !importedCategory ? ['categoryId'] : []),
          ...(record.statusId?.trim() && !importedStatus ? ['statusId'] : []),
          ...(record.importance?.trim() && !importedImportance ? ['importance'] : []),
          ...(record.type?.trim() && !importedType ? ['type'] : []),
        ])
        const present = new Set(Object.entries(mapping)
          .filter(([column, target]) => Boolean(target) && !unresolved.has(target) && (sourceRow[column] ?? '').trim() !== '')
          .map(([, target]) => target))
        const ALWAYS = new Set(['name', 'primaryPhotoId', 'logo', 'documents', 'customFields'])
        const partial = Object.fromEntries(Object.entries(payload).filter(([k]) => ALWAYS.has(k) || present.has(k))) as Partial<Company>
        if (partial.customFields) partial.customFields = { ...existing.customFields, ...partial.customFields }
        if (partial.documents) {
          const have = new Set(existing.documents.map((d) => d.src))
          partial.documents = [...existing.documents, ...partial.documents.filter((d) => !have.has(d.src))]
        }
        const haveSrc = new Set(existing.photos.map((p) => p.src))
        const newPhotos = photos.filter((p) => !haveSrc.has(p.src))
        const importedPrimary = photos.find((photo) => photo.primary) ?? photos[0]
        const existingPrimary = importedPrimary && existing.photos.find((photo) => photo.src === importedPrimary.src)
        if (importedPrimary) {
          partial.primaryPhotoId = newPhotos.find((photo) => photo.src === importedPrimary.src)?.id
            ?? existingPrimary?.id
            ?? existing.primaryPhotoId
        } else {
          delete partial.primaryPhotoId
        }
        const incomingPatch = newPhotos.length ? { ...partial, photos: [...existing.photos, ...newPhotos] } : partial
        const previousPatch = updatesById.get(existing.id)
        const mergedPatch: Partial<Company> = { ...previousPatch, ...incomingPatch }
        if (previousPatch?.customFields || incomingPatch.customFields) {
          mergedPatch.customFields = { ...existing.customFields, ...previousPatch?.customFields, ...incomingPatch.customFields }
        }
        if (previousPatch?.photos || incomingPatch.photos) {
          mergedPatch.photos = [...new Map([...(previousPatch?.photos ?? existing.photos), ...(incomingPatch.photos ?? [])].map((photo) => [photo.src, photo])).values()]
        }
        if (previousPatch?.documents || incomingPatch.documents) {
          mergedPatch.documents = [...new Map([...(previousPatch?.documents ?? existing.documents), ...(incomingPatch.documents ?? [])].map((document) => [document.src, document])).values()]
        }
        updatesById.set(existing.id, mergedPatch)
        updated += 1
      } else {
        newRecords.push({ ...payload, photos })
        created += 1
      }
      if ((rowPosition + 1) % 100 === 0 || rowPosition + 1 === validRows.length) {
        setProgress(Math.round(((rowPosition + 1) / Math.max(1, validRows.length)) * 100))
        await new Promise<void>((resolve) => window.setTimeout(resolve, 0))
      }
    }
    setProgress(100)
    updateCompanies([...updatesById].map(([id, patch]) => ({ id, patch })))
    createCompanies(newRecords)
    } catch {
      restoreCompanies(snapshot)
      setStage('review')
      toast(t('io.importRolledBack', 'Import failed — every change was rolled back, nothing was saved'), 'error')
      return
    }
    /* Let React commit the batched create/update before syncNow snapshots the
       field-level queue. Without this yield a fast import can report an empty
       queue and leave the actual imported rows for the background timer. */
    await new Promise<void>((resolve) => window.setTimeout(resolve, 0))
    const serverSaved = await syncNow()
    const warningCount = issues.filter((issue) => issue.tone === 'warning').length
    setLastCommit({ ...frozen, serverSaved, warnings: warningCount })
    setStage('done')
    const summary = t('io.importSummary', '{created} companies imported, {updated} updated')
      .replace('{created}', String(created)).replace('{updated}', String(updated))
    const resultMessage = serverSaved
      ? `${summary} · ${t('io.savedToServer', 'saved to the GeoCorp server')}${warningCount ? ` · ${warningCount} warning(s)` : ''}`
      : `${summary} · ${t('io.notYetSavedToServer', 'retained on this device, but not confirmed on the GeoCorp server')}${warningCount ? ` · ${warningCount} warning(s)` : ''}`
    toast(resultMessage, serverSaved && warningCount === 0 ? 'success' : 'warning')
    recordAudit({ actor: actor.name, action: `Imported ${created + updated} records`, target: fileName || 'Companies', kind: 'data', tone: serverSaved ? 'success' : 'warning' })
    if (readDevicePrefs().importNotify) {
      pushNotification({ title: t('notif.importDone', 'Import finished'), body: `${actor.name}: ${resultMessage}${fileName ? ` (${fileName})` : ''}` })
    }
  }

  const reset = () => {
    setStage('idle')
    setLastCommit(null)
    setProgress(0)
    setSource(null)
    sourceFilesRef.current = []
    setFileName('')
    setParseError(null)
  }

  /* ------------------------------ Export pipeline --------------------------- */
  const scopeRows = filteredRows
  const photoCount = scopeRows.reduce((sum, c) => sum + c.photos.length, 0)
  const options: ExportOptions = {
    format: exportFormat,
    fields,
    includePhotos,
    includeDocuments,
    includeCustomFields,
    imageNaming: naming.enabled ? { enabled: true, fields: naming.fields } : { enabled: false, fields: [] },
    zipParts,
  }

  const runExport = async () => {
    if (!scopeRows.length) {
      toast(t('io.nothingToExport'), 'warning')
      return
    }
    if (exportFormat === 'zip' && zipParts.length === 0) {
      toast(t('io.zipPartsEmpty', 'Select at least one data file to bundle in the ZIP.'), 'warning')
      return
    }
    setExporting(true)
    try {
      const { blob, filename } = await buildExport(scopeRows, options, fieldDefs, categories)
      downloadBlob(blob, filename)
      setRecent((prev) => [
        {
          name: filename,
          format: exportFormat.toUpperCase(),
          records: scopeRows.length,
          at: new Date().toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }),
          size: `${Math.max(1, Math.round(blob.size / 1024))} KB`,
        },
        ...prev,
      ].slice(0, 5))
      toast(t('io.exported', { summary: describeExport(options, scopeRows.length, photoCount) }), 'info')
    } catch (error) {
      toast(error instanceof Error ? error.message : t('io.exportFailed', 'The export failed'), 'error')
    } finally {
      setExporting(false)
    }
  }

  const toggleField = (key: string) =>
    setFields((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]))

  const fieldGroups = ['Identity', 'Classification', 'Address', 'Geolocation', 'Contact', 'Access', 'Business', 'Record'] as const

  return (
    <main className="page">
      <PageHeader
        eyebrow={t('io.tabImport')}
        title={t('io.titleFull')}
        description={t('io.descriptionFull')}
        actions={
          <Segmented
            ariaLabel={t('io.mode')}
            value={tab}
            onChange={setTab}
            options={[{ value: 'import', label: t('io.tabImport'), icon: 'upload' }, { value: 'export', label: t('io.tabExport'), icon: 'download' }]}
          />
        }
      />

      {tab === 'import' && <SampleDataCard compact />}

      {tab === 'import' ? (
        <div className="detail-layout">
          <div className="stack-5">
            <Card title={t('io.step1')}>
              <div className="stack-4">
                <div
                  className="dropzone dropzone--lg"
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault()
                    const files = Array.from(e.dataTransfer.files ?? [])
                    if (files.length && !parsing) void loadFiles(files)
                  }}
                >
                  <Icon name="upload" size={22} />
                  <div className="t-sm" style={{ fontWeight: 550, color: 'var(--fg)' }}>{t('io.dropHere')}</div>
                  <div className="t-xs t-subtle">{t('io.parseOnDevice')}</div>
                  <Button size="sm" variant="secondary" disabled={parsing} onClick={() => fileRef.current?.click()}>
                    {t('io.browse')}
                  </Button>
                  <input
                    ref={fileRef}
                    type="file"
                    hidden
                    accept=".csv,.txt,.xlsx,.json,.geojson,.kml,.kmz,.zip"
                    aria-label={t('io.importFile', 'Import file')}
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      if (file) void loadFile(file)
                      e.target.value = ''
                    }}
                  />
                  <Button size="sm" variant="ghost" icon="file" disabled={parsing} onClick={() => folderRef.current?.click()}>
                    {t('io.browseFolder', 'Import a folder with Excel and images')}
                  </Button>
                  <input
                    ref={folderRef}
                    type="file"
                    hidden
                    multiple
                    aria-label={t('io.importFolder', 'Import a folder containing a data file, images, and All_images')}
                    onChange={(e) => {
                      const files = Array.from(e.target.files ?? [])
                      if (files.length) void loadFiles(files)
                      e.target.value = ''
                    }}
                  />
                </div>
                {parsing && (
                  <div className="stack-2" role="status" aria-live="polite">
                    <div className="row-between">
                      <span className="t-xs t-subtle">{t('io.parsingRows', 'Reading and preparing every row…')}</span>
                      <span className="t-xs t-num">{parseProgress}%</span>
                    </div>
                    <div className="form-progress"><span style={{ width: `${parseProgress}%` }} /></div>
                  </div>
                )}
                {parseError && (
                  <p className="banner" data-tone="danger">
                    <Icon name="warning" size={14} /> {parseError}
                  </p>
                )}
                <div className="row-between">
                  <span className="t-xs t-subtle">{t('io.loadSampleHint')}</span>
                  <Button size="sm" variant="ghost" icon="file" onClick={() => void loadSample()}>{t('io.loadSample')}</Button>
                </div>
                {source?.note && <p className="t-xs t-muted">{source.note}</p>}
              </div>
            </Card>

            {stage !== 'idle' && source && (
              <Card
                title={t('io.step2')}
                actions={
                  <>
                    <Badge tone="neutral">{source.format}</Badge>
                    <Button size="sm" variant="secondary" icon="settings" onClick={() => setMappingOpen(true)}>{t('io.fieldMapping')}</Button>
                  </>
                }
                flush
              >
                <div className="table-wrap">
                  <table className="table">
                    <thead><tr><th>{t('io.sourceColumn')}</th><th>{t('io.mapsTo')}</th><th>{t('io.sampleValue')}</th><th>{t('common.status')}</th></tr></thead>
                    <tbody>
                      {columns.map((column) => {
                        const target = mapping[column]
                        return (
                          <tr key={column}>
                            <td><code className="t-xs">{column}</code></td>
                            <td>
                              <select
                                className="select select--sm"
                                value={target ?? ''}
                                onChange={(e) => setMapping({ ...mapping, [column]: e.target.value })}
                                aria-label={t('io.mapTo', 'Map {column} to').replace('{column}', column)}
                                style={{ width: 170 }}
                              >
                                <option value="">{t('io.ignore')}</option>
                                {TARGET_FIELDS.map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}
                              </select>
                            </td>
                            <td className="t-xs t-muted t-truncate" style={{ maxWidth: 130 }}>{rows[0]?.[column] || '—'}</td>
                            <td>{target ? <Badge tone="success" dot>{t('io.mapped')}</Badge> : <Badge tone="neutral">{t('io.ignored')}</Badge>}</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
                <div className="stack-3 p-4" style={{ borderTop: '1px solid var(--line-subtle)', background: 'var(--bg-inset)' }}>
                  <div>
                    <div className="t-sm fw-550">{t('io.matchFieldsTitle', 'Match attachments using these fields')}</div>
                    <p className="t-xs t-subtle mt-1">{t('io.matchFieldsHint', 'All selected criteria must match the same company. Company ID, name and city are fallback matches only when no fields are selected; ambiguous files are left unattached and reported.')}</p>
                  </div>
                  <div className="row gap-2 flex-wrap">
                    {matchableTargets.map((field) => (
                      <label key={field.key} className="chip" data-active={matchFields.includes(field.key) || undefined} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={matchFields.includes(field.key)}
                          onChange={(event) => setMatchFields((current) => event.target.checked
                            ? [...new Set([...current, field.key])]
                            : current.filter((key) => key !== field.key))}
                        />
                        {field.label}
                      </label>
                    ))}
                  </div>
                  <div className="row gap-3 flex-wrap">
                    <Button size="sm" variant="secondary" icon="search" loading={matchingAttachments} disabled={matchingAttachments} onClick={() => void rescanAttachments()}>
                      {t('io.rescanAttachments', 'Re-scan attachments')}
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setMatchFields([...DEFAULT_MATCH_FIELDS])}>
                      {t('action.reset', 'Reset')} {t('io.matchDefaults', 'to defaults')}
                    </Button>
                    <span className="t-xs t-subtle">{t('io.matchFieldCount', '{n} field(s) selected').replace('{n}', String(activeMatchFields.length))}</span>
                    <span className="t-xs t-subtle">{t('io.matchFilenameExample', 'Example: IP address matches 192.168.1.101_80_admin_12345_01.jpg')}</span>
                  </div>
                </div>
                <div className="card__foot" style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-4)', flexWrap: 'wrap' }}>
                  <ToggleRow title={t('io.skipDuplicates')} description={t('io.skipDuplicatesDesc')} checked={dedupe} onChange={setDedupe} />
                  <ToggleRow title={t('io.updateExisting')} description={t('io.updateExistingDesc')} checked={updateExisting} onChange={setUpdateExisting} />
                  <div style={{ flex: '1 1 100%', minWidth: 0 }}>
                    <ImageNamingControl value={naming} onChange={setNaming} />
                  </div>
                  <span className="spacer" />
                  <Button variant="primary" icon="check" onClick={() => guard('data.import', runValidation)} disabled={stage === 'validating'}>
                    {t('io.validateRows', 'Validate {n} rows').replace('{n}', String(mapped.length))}
                  </Button>
                </div>
              </Card>
            )}

            {(stage === 'validating' || stage === 'committing') && (
              <Card title={stage === 'committing' ? t('io.committing', 'Saving imported companies…') : t('io.step3validate')}>
                <div className="stack-3">
                  <div className="row-between">
                    <span className="t-xs t-subtle">{stage === 'committing'
                      ? t('io.savingRows', 'Preparing {n} confirmed database updates…').replace('{n}', String(validRows.length))
                      : t('io.checkingRows', 'Checking {n} rows against the form definition…').replace('{n}', String(mapped.length))}</span>
                    <span className="t-xs t-num">{progress}%</span>
                  </div>
                  <div className="form-progress"><span style={{ width: `${progress}%` }} /></div>
                </div>
              </Card>
            )}

            {stage === 'review' && (
              <Card
                title={t('io.step3review')}
                actions={
                  <>
                    <Badge tone="success">{validRows.length} {t('io.valid')}</Badge>
                    <Badge tone="danger">{skipped} {t('io.skipped')}</Badge>
                    {unlocated > 0 && <Badge tone="warning">{unlocated} {t('io.withoutCoordsShort', 'unlocated')}</Badge>}
                  </>
                }
                flush
              >
                <div className="table-wrap">
                  <table className="table">
                    <thead><tr><th>{t('io.row')}</th><th>{t('list.columnCompany')}</th><th>{t('common.city')}</th><th>{t('io.locatable')}</th><th>{t('io.result')}</th></tr></thead>
                    <tbody>
                      {mapped.slice(0, 200).map(({ index, record }) => {
                        const bad = blockedRows.has(index)
                        const rowLat = toNumberLoose(record.lat)
                        const rowLng = toNumberLoose(record.lng)
                        const noCoords = rowLat === null || rowLng === null || Math.abs(rowLat) > 90 || Math.abs(rowLng) > 180
                        return (
                          <tr key={index}>
                            <td className="t-num t-subtle">{index}</td>
                            <td className="fw-550">{record.name || <span className="t-subtle">{t('io.emptyName', '— empty —')}</span>}</td>
                            <td className="t-muted">{record.city || '—'}</td>
                            <td>{noCoords ? <Badge tone="warning">{t('common.unlocated')}</Badge> : <Badge tone="success">{t('common.yes')}</Badge>}</td>
                            <td>
                              {bad
                                ? <span className="row t-xs" style={{ color: 'var(--danger)' }}><Icon name="warning" size={12} />{t('io.skipped', { n: '' })}</span>
                                : <span className="row t-xs c-success"><Icon name="check" size={12} />{t('io.ready')}</span>}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
                {mapped.length > 200 && <p className="t-xs t-subtle">{t('io.previewLimit', 'Showing the first 200 rows for speed; all {n} validated rows are included in the import.').replace('{n}', String(mapped.length))}</p>}
                <div className="card__foot">
                  <div className="row gap-3 flex-wrap">
                    <Button
                      variant="primary"
                      icon="check"
                      loading={safetyBusy}
                      onClick={() => guard('data.import', () => {
                        void (async () => {
                          /* Safety copy first; a backup failure is reported but never strands the import button. */
                          setSafetyBusy(true)
                          try {
                            try {
                              const name = await createSafetyBackup()
                              if (name) toast(t('io.safetyTaken', 'Safety backup taken first — {name}').replace('{name}', name), 'info')
                            } catch (error) {
                              toast(`${t('io.backupWarning', 'Safety backup could not be created; import will continue')}: ${error instanceof Error ? error.message : String(error)}`, 'warning')
                            }
                            await commit()
                          } finally {
                            setSafetyBusy(false)
                          }
                        })()
                      })}
                    >
                      {t('io.commit', { n: validRows.length })}
                    </Button>
                    <Button variant="secondary" icon="download" onClick={() => {
                      const report = issues.map((i) => `${t('io.row')} ${i.row}: ${i.field} — ${i.message}`).join('\n') || t('io.noIssues', 'No issues found')
                      downloadBlob(new Blob([report], { type: 'text/plain;charset=utf-8' }), 'import-validation-report.txt')
                      toast(t('io.reportDownloaded'))
                    }}>{t('io.downloadReport')}</Button>
                    <Button variant="ghost" onClick={reset}>{t('io.startOver')}</Button>
                  </div>
                </div>
              </Card>
            )}

            {stage === 'done' && (
              <Card title={t('io.complete')}>
                <div className="stack-4">
                  <div className="row gap-4">
                    <span className="action-row__icon" data-tone="info" style={{ width: 38, height: 38 }}>
                      <Icon name="check" size={17} />
                    </span>
                    <div>
                      <div className="t-sm fw-600">{lastCommit && !lastCommit.serverSaved
                        ? t('io.importPendingConfirmation', 'Import is waiting for project database confirmation ({n} records)').replace('{n}', String(lastCommit.valid))
                        : (lastCommit?.valid ?? validRows.length) === 1
                          ? t('io.importedFromOne', { file: fileName })
                          : t('io.importedFrom', { n: lastCommit?.valid ?? validRows.length, file: fileName })}</div>
                      <div className="t-xs t-subtle">
                        {(lastCommit?.skipped ?? skipped) === 1 ? t('io.rowsSkippedOne') : t('io.rowsSkipped', { n: lastCommit?.skipped ?? skipped })}{(lastCommit?.unlocated ?? unlocated) ? ` · ${t('io.withoutCoordsCount', '{n} created without coordinates').replace('{n}', String(lastCommit?.unlocated ?? unlocated))}` : ''}
                        {source?.photos ? ` · ${t('io.imagesAttached', { n: Object.values(source.photos).flat().length })}` : ''}
                      </div>
                    </div>
                  </div>
                  {lastCommit && !lastCommit.serverSaved && <p className="banner" data-tone="warning">{t('io.importNotSynced', 'The imported records are retained here, but the server did not confirm the save. Keep this page open and retry synchronization before switching devices.')}</p>}
                  {lastCommit && lastCommit.warnings > 0 && <p className="banner" data-tone="warning">{t('io.importWarnings', '{n} warnings were found. Review the validation report to see incomplete rows, unmapped columns, or unmatched images.').replace('{n}', String(lastCommit.warnings))}</p>}
                  <div className="row gap-3">
                    {/* Reset the whole flow, including the duplicate rule, so the next
                        file starts from the same state as the first one. */}
                    <Button variant="primary" onClick={() => { setDedupe(true); setUpdateExisting(true); reset() }}>{t('io.importAnother')}</Button>
                    <Button variant="secondary" icon="download" onClick={() => setTab('export')}>{t('io.goToExport')}</Button>
                  </div>
                </div>
              </Card>
            )}
          </div>

          <aside className="detail-aside" style={{ position: 'static' }}>
            <Card title={t('io.checklist')}>
              <div className="stack-3">
                {[
                  { label: t('io.checkParsed'), done: stage !== 'idle' },
                  { label: t('io.checkMapped'), done: stage !== 'idle' },
                  { label: t('io.checkValidated'), done: stage === 'review' || stage === 'done' },
                  { label: t('io.checkCommitted'), done: stage === 'done' },
                ].map((step) => (
                  <div key={step.label} className="row gap-3">
                    <Icon name={step.done ? 'check' : 'minus'} size={14} style={{ color: step.done ? 'var(--success)' : 'var(--fg-subtle)' }} />
                    <span className={step.done ? 't-xs' : 't-xs t-subtle'}>{step.label}</span>
                  </div>
                ))}
              </div>
            </Card>
            <Card title={t('io.supported')}>
              <div className="stack-2">
                {['CSV', 'XLSX', 'JSON', 'GeoJSON', 'KML', 'KMZ', 'ZIP'].map((f) => (
                  <div key={f} className="row-between">
                    <code className="t-xs">.{f.toLowerCase()}</code>
                    <Icon name="check" size={13} style={{ color: 'var(--success)' }} />
                  </div>
                ))}
              </div>
              <p className="t-2xs t-subtle mt-3">
                {t('io.archivesNote')}
              </p>
            </Card>
          </aside>
        </div>
      ) : (
        <div className="detail-layout">
          <div className="stack-5">
            <Card title={t('io.exportRegistry')}>
              <div className="stack-5">
                <Field label={t('io.format')} hint={t('io.parseOnDevice')}>
                  <div className="option-grid option-grid--7">
                    {FORMATS.map((option) => (
                      <button
                        key={option.id}
                        className="option-card"
                        data-active={exportFormat === option.id}
                        onClick={() => setExportFormat(option.id)}
                      >
                        <Icon name={option.icon} size={16} />
                        <span className="option-card__title">{option.label.startsWith('export.') ? t(option.label, option.label) : option.label}</span>
                        <span className="option-card__desc">{t(`export.fmt.${option.id}.desc`)}</span>
                      </button>
                    ))}
                  </div>
                  <p className="t-2xs t-subtle" style={{ marginTop: 'var(--sp-2)' }}>
                    {t('io.exportLanguageNote', 'Column headers and generated labels export in the current interface language ({lang}). JSON and GeoJSON property keys stay stable for round-trips.').replace('{lang}', (LANGS.find((l) => l.id === currentLang())?.label) ?? currentLang())}
                  </p>
                  {exportFormat === 'zip' && (
                    <div className="stack-2 mt-3">
                      <span className="field__label">{t('io.zipPartsTitle', 'Files to bundle in the ZIP')}</span>
                      <span className="t-2xs t-subtle" style={{ marginTop: -4 }}>{t('io.zipPartsHint', 'Choose which data files the ZIP contains. Images, documents and a README are added on top.')}</span>
                      <div className="zip-parts">
                        {ZIP_PARTS.map((part) => {
                          const on = zipParts.includes(part)
                          return (
                            <label key={part} className="zip-part" data-on={on || undefined}>
                              <input
                                type="checkbox"
                                checked={on}
                                onChange={() => setZipParts((prev) => (on ? prev.filter((f) => f !== part) : [...prev, part]))}
                              />
                              {part.toUpperCase()}
                            </label>
                          )
                        })}
                        <button type="button" className="export-fields__all" style={{ alignSelf: 'center' }} onClick={() => setZipParts([...ZIP_PARTS])}>{t('io.groupAll', 'All')}</button>
                        <button type="button" className="export-fields__all" style={{ alignSelf: 'center' }} onClick={() => setZipParts([])}>{t('io.groupNone', 'None')}</button>
                      </div>
                    </div>
                  )}
                </Field>

                <Field label={t('io.scope')}>
                  <Segmented
                    ariaLabel={t('io.scope')}
                    value={exportScope}
                    onChange={(v) => {
                      setExportScope(v as 'all' | 'selected')
                      if (v === 'selected' && selectedIds.length === 0) setSelectedIds(companies.map((c) => c.id))
                    }}
                    options={[
                      { value: 'all', label: t('io.allRecords', { n: companies.length }, 'All records ({n})') },
                      { value: 'selected', label: t('io.selection', { n: selectedIds.length }) },
                    ]}
                  />
                </Field>
                {exportScope === 'selected' && (
                  <div className="export-select">
                    <div className="export-select__head">
                      <span className="t-xs t-subtle">{t('io.chooseRecords', 'Choose records to export')} — {selectedIds.length}/{companies.length}</span>
                      <span className="row gap-2">
                        <button type="button" className="export-fields__all" onClick={() => setSelectedIds(companies.map((c) => c.id))}>{t('io.groupAll', 'All')}</button>
                        <button type="button" className="export-fields__all" onClick={() => setSelectedIds([])}>{t('io.groupNone', 'None')}</button>
                      </span>
                    </div>
                    <div className="export-select__list">
                      {companies.map((c) => {
                        const checked = selectedIds.includes(c.id)
                        return (
                          <label key={c.id} className="export-fields__row" data-on={checked}>
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => setSelectedIds((prev) => (checked ? prev.filter((id) => id !== c.id) : [...prev, c.id]))}
                            />
                            <span className="t-truncate">{c.name}</span>
                            <span className="t-2xs t-subtle" style={{ marginInlineStart: 'auto' }}>{c.city}</span>
                          </label>
                        )
                      })}
                    </div>
                  </div>
                )}

                <Field label={t('io.filters')} hint={t('io.filtersHint')}>
                  <div className="stack-3">
                    <div className="row" style={{ gap: 'var(--sp-3)', flexWrap: 'wrap', alignItems: 'center' }}>
                      <span className="t-xs t-subtle" style={{ flex: '0 0 96px' }}>{t('io.timeFilter')}</span>
                      <Segmented
                        ariaLabel={t('io.timeFilter')}
                        value={timeFilter}
                        onChange={(v) => setTimeFilter(v as typeof timeFilter)}
                        options={[
                          { value: 'all', label: t('io.timeAll') },
                          { value: 'day', label: t('io.timeDay') },
                          { value: 'week', label: t('io.timeWeek') },
                          { value: 'month', label: t('io.timeMonth') },
                        ]}
                      />
                      <label className="row t-xs t-subtle" style={{ gap: 6, alignItems: 'center' }}>{t('io.fromDate')}
                        <input type="date" className="input" value={fromDate} max={toDate || undefined} onChange={(e) => setFromDate(e.target.value)} style={{ width: 148 }} aria-label={t('io.fromDate')} />
                      </label>
                      <label className="row t-xs t-subtle" style={{ gap: 6, alignItems: 'center' }}>{t('io.toDate')}
                        <input type="date" className="input" value={toDate} min={fromDate || undefined} onChange={(e) => setToDate(e.target.value)} style={{ width: 148 }} aria-label={t('io.toDate')} />
                      </label>
                      {filtersActive && (
                        <button type="button" className="export-fields__all" onClick={clearExportFilters}>{t('action.clearFilters')}</button>
                      )}
                    </div>
                    <div className="stack-2">
                      <span className="t-xs t-subtle">{t('io.attrFilter')}</span>
                      <ChipGroup
                        label={t('io.attrCategory')}
                        options={categories.map((c) => ({ value: c.id, label: categoryLabel(t, c) }))}
                        selected={attrCategories}
                        onToggle={(v) => setAttrCategories((prev) => toggleValue(prev, v))}
                      />
                      <ChipGroup
                        label={t('io.attrImportance')}
                        options={importanceOptions.map((v) => ({ value: v, label: fieldOptionLabel(fieldDefs, 'importance', v, t) }))}
                        selected={attrImportance}
                        onToggle={(v) => setAttrImportance((prev) => toggleValue(prev, v))}
                      />
                      <ChipGroup
                        label={t('io.attrType')}
                        options={typeOptions.map((v) => ({ value: v, label: fieldOptionLabel(fieldDefs, 'type', v, t) }))}
                        selected={attrTypes}
                        onToggle={(v) => setAttrTypes((prev) => toggleValue(prev, v))}
                      />
                      <ChipGroup
                        label={t('io.attrStatus')}
                        options={statusChoices(fieldDefs, seedStatuses, t).map((st) => ({ value: st.id, label: st.label }))}
                        selected={attrStatuses}
                        onToggle={(v) => setAttrStatuses((prev) => toggleValue(prev, v))}
                      />
                      <ChipGroup
                        label={t('io.attrCreator', 'Created by')}
                        options={creatorOptions.map((name) => ({ value: name, label: name }))}
                        selected={attrCreators}
                        onToggle={(value) => setAttrCreators((prev) => toggleValue(prev, value))}
                      />
                      {dynamicChoiceDefs.map(({ def, options }) => (
                        <ChipGroup
                          key={def.id}
                          label={def.label}
                          options={options}
                          selected={dynamicFilters[def.id] ?? []}
                          onToggle={(value) => setDynamicFilters((prev) => ({ ...prev, [def.id]: toggleValue(prev[def.id] ?? [], value) }))}
                        />
                      ))}
                    </div>
                    {filtersActive && (
                      <p className="t-xs" style={{ color: 'var(--accent)', fontWeight: 600 }}>
                        {t('io.filteredCount', '{n} of {total} records match the filters')
                          .replace('{n}', String(scopeRows.length))
                          .replace('{total}', String(exportScope === 'selected' ? selectedIds.length : companies.length))}
                      </p>
                    )}
                  </div>
                </Field>

                <Field label={t('io.fields')} hint={t('io.columnsIncluded', { n: fields.length, total: EXPORT_FIELDS.length })}>
                  <div className="export-fields">
                    {fieldGroups.map((group) => {
                      const list = EXPORT_FIELDS.filter((f) => f.group === group)
                      return (
                        <div key={group} className="export-fields__group">
                          <div className="export-fields__head">
                            <span>{t(`export.group.${group.toLowerCase()}`)}</span>
                            <button
                              className="export-fields__all"
                              onClick={() => {
                                const keys = list.map((f) => f.key)
                                const allOn = keys.every((k) => fields.includes(k))
                                setFields((prev) => (allOn ? prev.filter((k) => !keys.includes(k)) : [...new Set([...prev, ...keys])]))
                              }}
                            >
                              {list.every((f) => fields.includes(f.key)) ? t('io.groupNone', 'None') : t('io.groupAll', 'All')}
                            </button>
                          </div>
                          {list.map((f) => (
                            <label key={f.key} className="export-fields__row" data-on={fields.includes(f.key)}>
                              <input
                                type="checkbox"
                                checked={fields.includes(f.key)}
                                onChange={() => toggleField(f.key)}
                                disabled={f.key === 'id' || f.key === 'name'}
                              />
                              <span>{t(`export.col.${f.key}`, f.label)}</span>
                            </label>
                          ))}
                        </div>
                      )
                    })}
                  </div>
                </Field>

                <div className="stack-2">
                  <ToggleRow
                    title={t('io.includeImages')}
                    description={t('io.photosBundled', { n: photoCount }, '{n} photographs — bundled into All_images/ (full set) and images/ (primary) inside the archive')}
                    checked={includePhotos}
                    onChange={setIncludePhotos}
                  />
                  <ToggleRow
                    title={t('io.includeDocuments')}
                    description={t('io.documentsDesc', 'Lists attachment names and sizes in a manifest')}
                    checked={includeDocuments}
                    onChange={setIncludeDocuments}
                  />
                  <ToggleRow
                    title={t('io.includeCustom')}
                    description={t('io.includeCustomHint')}
                    checked={includeCustomFields}
                    onChange={setIncludeCustomFields}
                  />
                  <ImageNamingControl preview={scopeRows[0]} value={naming} onChange={setNaming} />
                </div>

                <div className="row gap-3 flex-wrap">
                  <Button variant="primary" icon="download" loading={exporting} onClick={() => guard('data.export', () => void runExport())}>
                    {t('io.generate')}
                  </Button>
                  <span className="t-xs t-subtle" style={{ alignSelf: 'center' }}>
                    {describeExport(options, scopeRows.length, includePhotos ? photoCount : 0)}
                    {' · '}
                    {(includePhotos && photoCount > 0) || includeDocuments || exportFormat === 'zip' || exportFormat === 'kmz'
                      ? t('io.deliveredArchive', 'delivered as an archive with a data file, an All_images/ folder (full set) and images/ (primary image per company)')
                      : t('io.singleFile', 'single file')}
                  </span>
                </div>
              </div>
            </Card>

            <Card title={t('io.recentExports')} flush>
              {recent.length === 0 ? (
                <div className="p-5">
                  <p className="t-xs t-subtle">{t('io.recentEmpty', 'Exports you generate in this session are listed here with their size.')}</p>
                </div>
              ) : (
                <div className="table-wrap">
                  <table className="table">
                    <thead><tr><th>{t('io.file', 'File')}</th><th>{t('io.formatLabel', 'Format')}</th><th className="num">{t('io.records', 'Records')}</th><th className="num">{t('io.size', 'Size')}</th><th>{t('io.created', 'Created')}</th></tr></thead>
                    <tbody>
                      {recent.map((r, i) => (
                        <tr key={`${r.name}-${r.at}-${i}`}>
                          <td className="fw-550">{r.name}</td>
                          <td><Badge tone="neutral">{r.format}</Badge></td>
                          <td className="num t-num t-muted">{r.records}</td>
                          <td className="num t-num t-muted">{r.size}</td>
                          <td className="t-xs t-muted">{r.at}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </div>

          <aside className="detail-aside" style={{ position: 'static' }}>
            <Card title={t('io.exportPreview')}>
              <div className="code-block">
                <div className="code-block__head">{exportFormat.toUpperCase()} · {t('io.firstRows', 'first rows')}</div>
                <pre>{exportFormat === 'geojson'
                  ? `{"type":"FeatureCollection",
 "features":[{"type":"Feature",
  "geometry":{"type":"Point",
   "coordinates":[23.3219,42.6977]}}]}`
                  : exportFormat === 'kml' || exportFormat === 'kmz'
                  ? `<?xml version="1.0"?>
<kml xmlns="…/kml/2.2">
 <Placemark><name>Helios…`
                  : exportFormat === 'json'
                  ? `{ "count": ${scopeRows.length},
  "companies": [
   { "id": "c-101", … }]}`
                  : `${fields.slice(0, 4).map((k) => EXPORT_FIELDS.find((f) => f.key === k)?.label).join(',')}
Helios Manufacturing,Sofia,…`}</pre>
              </div>
            </Card>
            <Card title={t('io.dataHandling')}>
              <p className="t-xs t-muted" style={{ lineHeight: 1.65 }}>
                {t('io.dataHandlingText')}
              </p>
            </Card>
          </aside>
        </div>
      )}

      <Modal
        open={mappingOpen}
        onClose={() => setMappingOpen(false)}
        title={t('io.fieldMapping')}
        description={t('io.fieldMappingDesc')}
        footer={<Button variant="primary" onClick={() => setMappingOpen(false)}>{t('io.applyMapping')}</Button>}
      >
        <div className="stack-3">
          {columns.map((column) => (
            <div key={column} className="row gap-3">
              <code className="t-xs flex-1">{column}</code>
              <Icon name="arrowRight" size={13} style={{ color: 'var(--fg-subtle)' }} />
              <select
                className="select select--sm"
                value={mapping[column] ?? ''}
                onChange={(e) => setMapping({ ...mapping, [column]: e.target.value })}
                aria-label={t('io.mapTo', 'Map {column} to').replace('{column}', column)}
                style={{ width: 180 }}
              >
                <option value="">{t('io.ignore')}</option>
                {TARGET_FIELDS.map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}
              </select>
            </div>
          ))}
        </div>
      </Modal>
    </main>
  )
}

export { Toggle }
