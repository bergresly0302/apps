import { permissionLabel } from '../lib/permissions'
import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import clsx from 'clsx'
import {
  Badge, Button, Card, ConfirmDialog, EmptyState, IconButton, Menu, PageHeader, Segmented,
  Skeleton, useDebounced, useToast,
} from '../components/ui/primitives'
import { HealthRing } from '../components/ui/charts'
import { Icon } from '../components/ui/Icon'
import { useWindowedList } from '../lib/useWindowedList'
import { LazyCompanyForm as CompanyForm } from '../components/LazyCompanyForm'
import { EXPORT_FIELDS, EXPORT_SELECTION_KEY, type ExportFormat } from '../lib/dataExchange'
import { money as fmtMoney, num, dateTime } from '../lib/format'
import { useStore } from '../lib/store'
import { useT } from '../lib/i18n'
import { categoryLabel } from '../lib/categoryLabels'
import { money, relative } from '../lib/format'
import { statuses } from '../lib/seed'
import { statusChoices, selectOptionsFor, readField, optionPairs, liveStatusDefinitions, fieldOptionLabel, formatFieldValue } from '../lib/customFields'
import type { Category, Company } from '../lib/types'
import type { CustomFieldDef } from '../lib/customFields'
import { useGuardedAction } from '../components/ui/PermissionGate'

/* v2: the default column set now includes Password — a fresh key so browsers
   that persisted the old seven-column selection pick up the new default. */
const COLUMNS_KEY = 'geocorp.companies.columns.v2'
const VIEW_KEY = 'geocorp.companies.view.v1'
const PAGE_SIZE = 30

/** Every export format the Import / Export screen supports — all of them are
    one click away from the registry's bulk bar. */
const EXPORT_FORMAT_CHOICES: { id: ExportFormat; label: string; icon: 'file' | 'list' | 'formula' | 'map' | 'compass' | 'layers' | 'archive' }[] = [
  { id: 'csv', label: 'CSV', icon: 'file' },
  { id: 'xlsx', label: 'XLSX', icon: 'list' },
  { id: 'json', label: 'JSON', icon: 'formula' },
  { id: 'geojson', label: 'GeoJSON', icon: 'map' },
  { id: 'kml', label: 'KML', icon: 'compass' },
  { id: 'kmz', label: 'KMZ', icon: 'layers' },
  { id: 'docx', label: 'export.wordFormat', icon: 'file' },
  { id: 'pptx', label: 'export.powerpointFormat', icon: 'list' },
  { id: 'zip', label: 'ZIP (archive)', icon: 'archive' },
]

/** Any column can be sorted: the five originals keep their typed comparators,
 *  every other catalogue column falls back to a numeric-aware text compare. */
type SortKey = string
type View = 'table' | 'cards'
type ColumnKey = string
const compareNullable = (a: number | null, b: number | null) => a === null ? (b === null ? 0 : 1) : b === null ? -1 : a - b

/**
 * Every exportable data point is an available column. 'Location' is the one
 * composite column (city + country); everything else maps 1:1 to an EXPORT_FIELDS
 * key so the picker, the header label and the cell value stay in lock-step with
 * the export catalogue. The company name is the fixed row header.
 */
const COLUMN_GROUPS: { name: string; keys: string[] }[] = (() => {
  const out: { name: string; keys: string[] }[] = []
  for (const f of EXPORT_FIELDS) {
    if (f.key === 'name') continue
    let group = out.find((g) => g.name === f.group)
    if (!group) { group = { name: f.group, keys: [] }; out.push(group) }
    group.keys.push(f.key)
  }
  const address = out.find((g) => g.name === 'Address')
  if (address) address.keys.unshift('location')
  return out
})()
const ALL_COLUMNS: ColumnKey[] = COLUMN_GROUPS.flatMap((g) => g.keys)
const DEFAULT_COLUMNS: ColumnKey[] = ['categoryId', 'location', 'statusId', 'revenue', 'employees', 'healthScore', 'updatedAt', 'password']

/** Old persisted keys → current keys (columns used to be a hand-maintained set of seven). */
const LEGACY_KEY_MAP: Record<string, ColumnKey> = {
  category: 'categoryId',
  status: 'statusId',
  health: 'healthScore',
  updated: 'updatedAt',
}

function readView(): View {
  try {
    const saved = localStorage.getItem(VIEW_KEY)
    if (saved === 'table' || saved === 'cards') return saved
  } catch { /* private mode */ }
  return 'table'
}

function collectSearchValues(value: unknown, out: string[], key = ''): void {
  if (/password|secret|credential|token/i.test(key) || key === 'src') return
  if (typeof value === 'string') {
    if (value && !/^data:/i.test(value)) out.push(value)
    return
  }
  if (typeof value === 'number' || typeof value === 'boolean') { out.push(String(value)); return }
  if (Array.isArray(value)) { value.forEach((item) => collectSearchValues(item, out)); return }
  if (value && typeof value === 'object') {
    for (const [childKey, child] of Object.entries(value as Record<string, unknown>)) collectSearchValues(child, out, childKey)
  }
}

function companySearchText(company: Company, defs: CustomFieldDef[], categories: Category[], t: (key: string, fallback?: string) => string): string {
  const values: string[] = []
  const { password: _password, customFields, ...publicRecord } = company
  collectSearchValues(publicRecord, values)
  for (const [key, value] of Object.entries(customFields ?? {})) {
    const def = defs.find((field) => field.key === key)
    if (!def?.private) collectSearchValues(value, values, key)
  }
  for (const def of defs) {
    if (def.private || def.hidden) continue
    collectSearchValues(readField(company, def), values, def.key)
  }
  const category = categories.find((item) => item.id === company.categoryId)
  if (category) values.push(categoryLabel(t, category), category.name, ...Object.values(category.labels ?? {}))
  const status = statusChoices(defs, statuses, t).find((item) => item.id === company.statusId)
  if (status) values.push(status.label)
  values.push(fieldOptionLabel(defs, 'importance', company.importance, t), fieldOptionLabel(defs, 'type', company.type, t))
  return values.join(' ').normalize('NFKC').toLocaleLowerCase()
}

function readColumns(): ColumnKey[] {
  try {
    const raw = localStorage.getItem(COLUMNS_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as unknown
      if (Array.isArray(parsed)) {
        const seen = new Set<string>()
        for (const item of parsed) {
          if (typeof item !== 'string') continue
          const mapped = LEGACY_KEY_MAP[item] ?? item
          if (ALL_COLUMNS.includes(mapped) || mapped.startsWith('custom:')) seen.add(mapped)
        }
        return [...ALL_COLUMNS.filter((k) => seen.has(k)), ...[...seen].filter((k) => k.startsWith('custom:'))]
      }
    }
  } catch { /* private mode */ }
  return [...DEFAULT_COLUMNS]
}

/** Header label for one column — specials reuse the registry-specific wording, the
 *  rest come from the shared export column catalogue (already localized). */
const SPECIAL_LABEL_KEYS: Record<string, string> = {
  location: 'list.columnLocation',
  categoryId: 'list.columnCategory',
  statusId: 'list.columnStatus',
  revenue: 'list.columnRevenue',
  employees: 'list.columnStaff',
  healthScore: 'list.columnHealth',
  updatedAt: 'list.columnUpdated',
}

function columnLabel(t: (k: string, f?: string) => string, key: ColumnKey, defs: CustomFieldDef[] = []): string {
  if (key.startsWith('custom:')) {
    const field = defs.find((item) => item.key === key.slice('custom:'.length))
    return field ? t(`field.${field.key}`, field.label) : key.slice('custom:'.length)
  }
  const special = SPECIAL_LABEL_KEYS[key]
  if (special) return t(special, key)
  const def = EXPORT_FIELDS.find((f) => f.key === key)
  return t(`export.col.${key}`, def?.label ?? key)
}

/** Display value for one export field of a record — mirrors what export shows, localized. */
function detailValue(key: string, c: Company, defs: CustomFieldDef[] = [], categories: Category[] = [], t: (key: string, fallback?: string) => string = (_key, fallback) => fallback ?? ''): string {
  if (key.startsWith('custom:')) {
    const field = defs.find((item) => item.key === key.slice('custom:'.length))
    if (!field || field.hidden || field.private) return ''
    return formatFieldValue(field, readField(c, field) as never, t, 'en-GB')
  }
  const def = EXPORT_FIELDS.find((f) => f.key === key)
  if (!def) return ''
  /* Passwords display verbatim — every company data view shows the stored value. */
  if (key === 'password') return c.password ?? ''
  switch (key) {
    case 'revenue': return c.revenue === null ? '' : fmtMoney(c.revenue)
    case 'employees': return c.employees === null ? '' : num(c.employees)
    case 'healthScore': return `${c.healthScore}/100`
    case 'lat': return c.lat === null ? '' : c.lat.toFixed(6)
    case 'lng': return c.lng === null ? '' : c.lng.toFixed(6)
    case 'createdAt': return dateTime(c.createdAt)
    case 'updatedAt': return dateTime(c.updatedAt)
    case 'logo': return c.logo?.src ? (c.logo.caption || c.logo.name) : ''
    case 'categoryId': return categoryLabel(t, categories.find((category) => category.id === c.categoryId))
    case 'statusId': return statusChoices(defs, statuses, t).find((status) => status.id === c.statusId)?.label ?? ''
    case 'importance': return c.importance ? fieldOptionLabel(defs, 'importance', c.importance, t) : ''
    case 'type': return c.type ? fieldOptionLabel(defs, 'type', c.type, t) : ''
    default: {
      const value = def.read(c)
      const text = value === null || value === undefined ? '' : String(value)
      return text.trim()
    }
  }
}

export function Companies() {
  const navigate = useNavigate()
  const toast = useToast()
  const t = useT()
  const guard = useGuardedAction()
  const { companies, categories, fieldDefs, archiveCompany, restoreCompany, duplicateCompany, can } = useStore()
  const liveStatuses = useMemo(() => liveStatusDefinitions(fieldDefs, statuses, t), [fieldDefs, t])
  const [params, setParams] = useSearchParams()

  const [q, setQ] = useState(params.get('q') ?? '')
  const debouncedQ = useDebounced(q, 180)
  const [cat, setCat] = useState('all')
  const [status, setStatus] = useState('all')
  const [importance, setImportance] = useState('all')
  const [type, setType] = useState('all')
  const [createdBy, setCreatedBy] = useState('all')
  const [propertyFilters, setPropertyFilters] = useState<Record<string, string>>({})
  /* ?health=low (Dashboard → Action required): records below 60/100. */
  const [lowHealth, setLowHealth] = useState(params.get('health') === 'low')
  const [sort, setSort] = useState<SortKey>('updatedAt')
  const [dir, setDir] = useState<'asc' | 'desc'>('desc')
  const [view, setView] = useState<View>(readView)
  const [page, setPage] = useState(1)
  const [visibleColumns, setVisibleColumns] = useState<ColumnKey[]>(readColumns)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  /* Route the registry's selection into the Import / Export screen, preselecting
     these records and the chosen format — all formats stay available there. */
  const startExport = (format: ExportFormat) => {
    try { sessionStorage.setItem(EXPORT_SELECTION_KEY, JSON.stringify({ ids: selected, format })) } catch { /* private mode */ }
    navigate('/import-export')
  }

  useEffect(() => {
    try { localStorage.setItem(COLUMNS_KEY, JSON.stringify(visibleColumns)) } catch { /* private mode */ }
  }, [visibleColumns])
  useEffect(() => {
    try { localStorage.setItem(VIEW_KEY, view) } catch { /* private mode */ }
  }, [view])
  const configuredFields = useMemo(() => EXPORT_FIELDS.filter((field) => {
    const definition = fieldDefs.find((item) => item.key === field.key)
    return Boolean(definition && !definition.hidden && (!definition.private || field.key === 'password'))
  }), [fieldDefs])
  const configuredCustomFields = useMemo(() => fieldDefs.filter((field) =>
    field.target === 'custom' && !field.hidden && !field.private && field.key !== 'photos',
  ), [fieldDefs])
  const configuredKeys = useMemo(() => new Set(configuredFields.map((field) => field.key)), [configuredFields])
  const availableColumns = useMemo(() => [
    ...ALL_COLUMNS.filter((key) => key === 'location' ? configuredKeys.has('city') : configuredKeys.has(key)),
    ...configuredCustomFields.map((field) => `custom:${field.key}`),
  ], [configuredKeys, configuredCustomFields])
  const columnGroups = useMemo(() => [
    ...COLUMN_GROUPS.map((group) => ({ ...group, keys: group.keys.filter((key) => availableColumns.includes(key)) })).filter((group) => group.keys.length),
    ...(configuredCustomFields.length ? [{ name: 'Custom', keys: configuredCustomFields.map((field) => `custom:${field.key}`) }] : []),
  ], [availableColumns, configuredCustomFields])
  const visibleSet = useMemo(() => new Set(visibleColumns), [visibleColumns])
  /* Render only fields currently added to the form; keep the user's choices
     while preventing hidden/unconfigured data from leaking into the registry. */
  const orderedColumns = useMemo(() => availableColumns.filter((k) => visibleSet.has(k)), [availableColumns, visibleSet])
  const toggleColumn = (key: ColumnKey) =>
    setVisibleColumns((prev) => availableColumns.filter((k) => {
      const has = prev.includes(k)
      return k === key ? !has : has
    }))
  const toggleGroup = (keys: ColumnKey[]) =>
    setVisibleColumns((prev) => {
      const hasAll = keys.every((k) => prev.includes(k))
      const next = new Set(prev)
      if (hasAll) keys.forEach((k) => next.delete(k))
      else keys.forEach((k) => next.add(k))
      return availableColumns.filter((k) => next.has(k))
    })
  const columnOn = (key: ColumnKey) => visibleSet.has(key)
  const colLabel = (key: ColumnKey) => columnLabel(t as (k: string, f?: string) => string, key, fieldDefs)
  /** One body cell per column — the seven originals keep their rich rendering;
      every other catalogue field renders its export value, truncated; the
      password column shows the stored value verbatim. */
  const renderCell = (key: ColumnKey, c: Company) => {
    switch (key) {
      case 'categoryId': {
        const category = categories.find((x) => x.id === c.categoryId)
        return (
          <td key={key} className="cell-meta cell-hide">
            {category ? <span className="row t-xs t-muted gap-3">
              <span style={{ width: 6, height: 6, borderRadius: 999, background: category.color }} />
              {categoryLabel(t, category)}
            </span> : null}
          </td>
        )
      }
      case 'location': {
        const location = [c.city, c.country].filter(Boolean).join(', ')
        return <td key={key} className="cell-meta t-muted t-truncate" style={{ maxWidth: 160 }} title={location}>{location}</td>
      }
      case 'statusId': {
        const st = liveStatuses.find((s) => s.id === c.statusId)
        return (
          <td key={key} className="cell-meta">
            {st ? <Badge tone={(st.tone ?? 'neutral') as 'success'} dot>{st.name}</Badge> : null}
          </td>
        )
      }
      case 'revenue': return <td key={key} className="num t-num cell-hide">{c.revenue === null ? '' : money(c.revenue)}</td>
      case 'employees': return <td key={key} className="num t-num t-muted cell-hide">{c.employees === null ? '' : c.employees}</td>
      case 'healthScore': return <td key={key} className="num cell-meta"><HealthRing score={c.healthScore} size={28} /></td>
      case 'updatedAt': return <td key={key} className="t-xs t-muted cell-hide nowrap">{relative(c.updatedAt)}</td>
      case 'logo': {
        const src = c.logo?.src
        return (
          <td key={key} className="cell-meta">
            {src ? <img className="cell-logo" src={src} alt={c.logo?.caption || c.logo?.name || 'logo'} loading="lazy" /> : null}
          </td>
        )
      }
      default: {
        const value = detailValue(key, c, fieldDefs, categories, t)
        return <td key={key} className="cell-meta t-muted t-truncate cell-hide" style={{ maxWidth: 200 }} title={value}>{value}</td>
      }
    }
  }
  const [selected, setSelected] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [formOpen, setFormOpen] = useState(params.get('new') === '1')
  const [editing, setEditing] = useState<Company | null>(null)

  useEffect(() => {
    const t = window.setTimeout(() => setLoading(false), 420)
    return () => window.clearTimeout(t)
  }, [])

  useEffect(() => {
    if (params.get('new') === '1') {
      setFormOpen(true)
      params.delete('new')
      setParams(params, { replace: true })
    }
  }, [params, setParams])

  /* Live option definitions and record creator values power all property filters. */
  const importanceOptions = useMemo(
    () => selectOptionsFor(fieldDefs, 'importance') ?? [...new Set(companies.map((c) => c.importance).filter(Boolean))].sort(),
    [fieldDefs, companies],
  )
  const typeOptions = useMemo(
    () => selectOptionsFor(fieldDefs, 'type') ?? [...new Set(companies.map((c) => c.type).filter(Boolean))].sort(),
    [fieldDefs, companies],
  )
  const creatorOptions = useMemo(() => [...new Set(companies.map((c) => c.createdBy?.trim()).filter((name): name is string => Boolean(name)))].sort((a, b) => a.localeCompare(b)), [companies])
  const dynamicChoiceDefs = useMemo(() => fieldDefs
    .filter((def) => ['select', 'radio', 'multiselect', 'checkbox_group'].includes(def.type)
      && !def.private && !def.hidden && !['categoryId', 'statusId', 'importance', 'type'].includes(def.key))
    .map((def) => {
      const known = optionPairs(def)
      const observed = [...new Set(companies.flatMap((company) => {
        const value = readField(company, def)
        return (Array.isArray(value) ? value : [value]).filter((v) => v !== null && v !== undefined && String(v) !== '').map(String)
      }))]
      const options = known.length ? known : observed.map((value) => ({ value, label: value }))
      return { def, options: [...options.filter((option) => !observed.length || observed.includes(option.value)), ...observed.filter((value) => !options.some((option) => option.value === value)).map((value) => ({ value, label: value }))] }
    }), [fieldDefs, companies])

  const rows = useMemo(() => {
    const needle = debouncedQ.trim().toLowerCase()
    let out = companies.filter((c) => !c.archived)
    if (needle) {
      const terms = needle.normalize('NFKC').toLocaleLowerCase().split(/\s+/).filter(Boolean)
      out = out.filter((company) => {
        const searchable = companySearchText(company, fieldDefs, categories, t)
        return terms.every((term) => searchable.includes(term))
      })
    }
    if (cat !== 'all') out = out.filter((c) => c.categoryId === cat)
    if (status !== 'all') out = out.filter((c) => c.statusId === status)
    if (importance !== 'all') out = out.filter((c) => c.importance === importance)
    if (type !== 'all') out = out.filter((c) => c.type === type)
    if (createdBy !== 'all') out = out.filter((c) => (c.createdBy?.trim() ?? '') === createdBy)
    for (const { def } of dynamicChoiceDefs) {
      const selected = propertyFilters[def.id]
      if (!selected) continue
      out = out.filter((company) => {
        const raw = readField(company, def)
        return (Array.isArray(raw) ? raw : [raw]).some((value) => String(value) === selected)
      })
    }
    if (lowHealth) out = out.filter((c) => c.healthScore < 60)
    const factor = dir === 'asc' ? 1 : -1
    out = [...out].sort((a, b) => {
      switch (sort) {
        case 'name': return a.name.localeCompare(b.name) * factor
        case 'revenue': return compareNullable(a.revenue, b.revenue) * factor
        case 'employees': return compareNullable(a.employees, b.employees) * factor
        case 'healthScore': return (a.healthScore - b.healthScore) * factor
        case 'updatedAt': return a.updatedAt.localeCompare(b.updatedAt) * factor
        default: {
          /* Every other displayed column sorts on its rendered value, so titles
             and fields (password included) order exactly as they read. 'location'
             is the one composite column (city + country), not a catalogue key. */
          const sortValue = (c: Company) =>
            sort === 'location' ? [c.city, c.country].filter(Boolean).join(', ')
              : detailValue(sort, c, fieldDefs, categories, t)
          return sortValue(a).localeCompare(sortValue(b), undefined, { numeric: true, sensitivity: 'base' }) * factor
        }
      }
    })
    return out
  }, [companies, debouncedQ, cat, status, importance, type, createdBy, dynamicChoiceDefs, propertyFilters, lowHealth, sort, dir, fieldDefs, categories, t])

  useEffect(() => { setPage(1) }, [debouncedQ, cat, status, importance, type, createdBy, propertyFilters, lowHealth])
  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const currentPage = Math.min(page, pageCount)
  const pageRows = rows.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  const toggleSort = (key: SortKey) => {
    if (sort === key) setDir(dir === 'asc' ? 'desc' : 'asc')
    else { setSort(key); setDir('desc') }
  }

  const colSpan = 3 + orderedColumns.length
  /* D3: with thousands of records only the rows near the screen are rendered. */
  const tableWin = useWindowedList(pageRows, { estimate: 64 })
  const gridWin = useWindowedList(pageRows, { estimate: 170 })
  const allSelected = rows.length > 0 && selected.length === rows.length
  const hasFilters = Boolean(debouncedQ) || cat !== 'all' || status !== 'all' || importance !== 'all' || type !== 'all' || createdBy !== 'all' || lowHealth || Object.values(propertyFilters).some(Boolean)

  const dropHealth = () => {
    setLowHealth(false)
    if (params.has('health')) { params.delete('health'); setParams(params, { replace: true }) }
  }
  const clearFilters = () => { setQ(''); setCat('all'); setStatus('all'); setImportance('all'); setType('all'); setCreatedBy('all'); setPropertyFilters({}); dropHealth() }

  const [bulkArchiveOpen, setBulkArchiveOpen] = useState(false)
  const bulkArchive = () => {
    const ids = [...selected]
    ids.forEach(archiveCompany)
    toast(t('list.bulkArchived', '{n} records moved to the archive').replace('{n}', String(ids.length)), 'success', { action: { label: t('action.undo', 'Undo'), onClick: () => ids.forEach(restoreCompany) } })
    setSelected([])
    setBulkArchiveOpen(false)
  }

  const SortHead = ({ field, children, className }: { field: SortKey; children: React.ReactNode; className?: string }) => (
    <th className={className}>
      <button className={clsx('th-sort', sort === field && 'is-active')} onClick={() => toggleSort(field)}>
        {children}
        <Icon name={sort === field && dir === 'asc' ? 'chevronUp' : 'chevronDown'} size={11} />
      </button>
    </th>
  )

  /* Fixed bar for the corporate section: the page actions (Import / New
     company) and the filter toolbar stay pinned under the app header while
     the registry scrolls. The header wraps to two rows on phones and the
     title can re-flow, so both heights are measured live and published to
     CSS as custom properties for the sticky offsets. */
  const mainRef = useRef<HTMLElement>(null)
  useEffect(() => {
    const main = mainRef.current
    const header = document.querySelector<HTMLElement>('.header')
    const head = main?.querySelector<HTMLElement>('.page-head')
    const toolbar = main?.querySelector<HTMLElement>('.toolbar')
    if (!main || !header) return
    const apply = () => {
      main.style.setProperty('--bar-top', `${header.offsetHeight}px`)
      if (head) main.style.setProperty('--page-head-h', `${head.offsetHeight}px`)
      if (toolbar) main.style.setProperty('--toolbar-h', `${toolbar.offsetHeight}px`)
    }
    apply()
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(apply)
      ro.observe(header)
      if (head) ro.observe(head)
      if (toolbar) ro.observe(toolbar)
      return () => ro.disconnect()
    }
    window.addEventListener('resize', apply)
    return () => window.removeEventListener('resize', apply)
  }, [])

  return (
    <main className="page companies-page" ref={mainRef}>
      <PageHeader
        eyebrow={t('nav.companies')}
        title={t('list.title')}
        description={t('common.showing', { n: rows.length, total: companies.filter((c) => !c.archived).length })}
        actions={
          <>
            <Button variant="secondary" icon="upload" onClick={() => guard('data.import', () => navigate('/import-export'))}>{t('action.import')}</Button>
            {/* Creation is gated by companies.create (G-2); roles without it get an explanation instead of a dead button. */}
            <Button
              variant="primary"
              icon={can('companies.create') ? 'plus' : 'shield'}
              onClick={() => guard('companies.create', () => { setEditing(null); setFormOpen(true) })}
              title={can('companies.create') ? undefined : t('perm.denied', { code: permissionLabel(t, 'companies.create') })}
            >
              {can('companies.create') ? t('action.newCompany') : t('perm.denied', { code: permissionLabel(t, 'companies.create') })}
            </Button>
          </>
        }
      />

      <Card flush className="companies-registry-card">
        <div className="toolbar">
          <div className="search-field" style={{ flex: '1 1 260px', maxWidth: 380 }}>
            <Icon name="search" size={14} />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t('header.search')}
              aria-label={t('list.search')}
            />
            {q && <IconButton name="x" label={t('action.clear')} size={13} onClick={() => setQ('')} />}
          </div>
          <select className="select select--sm" value={cat} onChange={(e) => setCat(e.target.value)} aria-label={t('common.category')} style={{ width: 'auto' }}>
            <option value="all">{t('map.allCategories')}</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{categoryLabel(t, c)}</option>)}
          </select>
          <select className="select select--sm" value={status} onChange={(e) => setStatus(e.target.value)} aria-label={t('common.status')} style={{ width: 'auto' }}>
            <option value="all">{t('common.all')}</option>
            {statusChoices(fieldDefs, statuses, t).map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
          <select className="select select--sm" value={importance} onChange={(e) => setImportance(e.target.value)} aria-label={t('io.attrImportance', 'Importance')} style={{ width: 'auto' }}>
            <option value="all">{t('filter.allImportance', 'All importance')}</option>
            {importanceOptions.map((v) => <option key={v} value={v}>{fieldOptionLabel(fieldDefs, 'importance', v, t)}</option>)}
          </select>
          <select className="select select--sm" value={type} onChange={(e) => setType(e.target.value)} aria-label={t('io.attrType', 'Type')} style={{ width: 'auto' }}>
            <option value="all">{t('filter.allType', 'All types')}</option>
            {typeOptions.map((v) => <option key={v} value={v}>{fieldOptionLabel(fieldDefs, 'type', v, t)}</option>)}
          </select>
          <select className="select select--sm" value={createdBy} onChange={(e) => setCreatedBy(e.target.value)} aria-label={t('list.createdByFilter', 'Created by')} style={{ width: 'auto' }}>
            <option value="all">{t('list.allCreators', 'All creators')}</option>
            {creatorOptions.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
          {dynamicChoiceDefs.map(({ def, options }) => (
            <select key={def.id} className="select select--sm" value={propertyFilters[def.id] ?? 'all'} onChange={(e) => setPropertyFilters((prev) => ({ ...prev, [def.id]: e.target.value === 'all' ? '' : e.target.value }))} aria-label={def.label} style={{ width: 'auto' }}>
              <option value="all">{def.label}</option>
              {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          ))}
          {lowHealth && (
            <Button size="sm" variant="secondary" iconRight="x" onClick={dropHealth} aria-label={t('list.lowHealthClear', 'Remove filter: health below 60')}>
              {t('list.lowHealth', 'Health below 60')}
            </Button>
          )}
          {hasFilters && (
            <Button size="sm" variant="ghost" icon="x" onClick={clearFilters}>{t('action.clear')}</Button>
          )}
          <Menu
            trigger={(p) => (
              <button className="btn btn--secondary btn--sm" type="button" {...p} title={t('list.columns', 'Company columns')}>
                <Icon name="list" size={14} />
                {t('list.columns', 'Company columns')}
                <span className="t-num t-2xs t-subtle">{orderedColumns.length}/{availableColumns.length}</span>
              </button>
            )}
          >
            {() => (
              <>
                <div className="menu__label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--sp-3)' }}>
                  <span>{t('list.columns', 'Company columns')}</span>
                  <span className="row gap-2">
                    <button type="button" className="export-fields__all" onClick={() => setVisibleColumns([...availableColumns])}>{t('io.groupAll', 'All')}</button>
                    <button type="button" className="export-fields__all" onClick={() => setVisibleColumns([])}>{t('io.groupNone', 'None')}</button>
                  </span>
                </div>
                <div className="columns-menu">
                  {columnGroups.map((group) => {
                    const keys = group.keys
                    const allOn = keys.every((k) => columnOn(k))
                    return (
                      <div key={group.name} className="export-fields__group">
                        <div className="export-fields__head">
                          <span>{t(`export.group.${group.name.toLowerCase()}`, group.name)}</span>
                          <button type="button" className="export-fields__all" onClick={() => toggleGroup(keys)}>
                            {allOn ? t('io.groupNone', 'None') : t('io.groupAll', 'All')}
                          </button>
                        </div>
                        {keys.map((key) => (
                          <label key={key} className="menu__item export-fields__row" data-on={columnOn(key)} style={{ cursor: 'pointer' }}>
                            <input type="checkbox" checked={columnOn(key)} onChange={() => toggleColumn(key)} />
                            <span>
                              {colLabel(key)}
                              {key === 'password' && <Icon name="shield" size={10} style={{ marginInlineStart: 6, verticalAlign: '-1px', color: 'var(--fg-subtle)' }} />}
                            </span>
                          </label>
                        ))}
                      </div>
                    )
                  })}
                </div>
              </>
            )}
          </Menu>
          <span className="spacer" />
          <Segmented
            ariaLabel={t('list.layout')}
            value={view}
            onChange={setView}
            options={[{ value: 'table', label: t('list.viewTable'), icon: 'list' }, { value: 'cards', label: t('list.viewCards'), icon: 'grid' }]}
          />
        </div>

        {selected.length > 0 && (
          <div className="bulk-bar">
            <span className="t-sm"><strong>{selected.length}</strong> {t('list.selectedCount', 'selected')}</span>
            <Menu
              align="start"
              trigger={(p) => (
                <button className="btn btn--secondary btn--sm" {...p}>
                  <Icon name="download" size={15} />
                  {t('list.export')}
                  <Icon name="chevronDown" size={13} style={{ color: 'var(--fg-subtle)' }} />
                </button>
              )}
            >
              {(close) => (
                <>
                  <div className="menu__label">{t('list.exportFormat', 'Export format')} — {selected.length}</div>
                  {EXPORT_FORMAT_CHOICES.map((f) => (
                    <button key={f.id} className="menu__item" onClick={() => { close(); startExport(f.id) }}>
                      <Icon name={f.icon} size={14} />
                      <span className="flex-1">{f.label.startsWith('export.') ? t(f.label, f.label) : f.label}</span>
                    </button>
                  ))}
                </>
              )}
            </Menu>
            <Button size="sm" variant="secondary" icon="copy" onClick={() => { selected.forEach(duplicateCompany); toast(t('list.duplicated', 'Records duplicated')); setSelected([]) }}>{t('action.duplicate')}</Button>
            <Button size="sm" variant="danger" icon="archive" onClick={() => setBulkArchiveOpen(true)}>{t('action.archive')}</Button>
            <Button size="sm" variant="ghost" onClick={() => setSelected([])}>{t('action.cancel')}</Button>
          </div>
        )}

        {loading ? (
          <div className="p-5 stack-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="row gap-4">
                <Skeleton w={22} h={22} />
                <Skeleton w="26%" />
                <Skeleton w="14%" />
                <Skeleton w="10%" />
                <Skeleton w="20%" />
              </div>
            ))}
          </div>
        ) : rows.length === 0 ? (
          <EmptyState
            icon={hasFilters ? 'search' : 'building'}
            title={hasFilters ? t('map.noResults') : t('list.empty')}
            text={hasFilters ? t('action.clearFilters') : t('list.description')}
            action={
              hasFilters
                ? <Button variant="secondary" onClick={clearFilters}>{t('action.clearFilters')}</Button>
                : <Button variant="primary" icon="plus" onClick={() => guard('companies.create', () => setFormOpen(true))}>{t('action.createCompany')}</Button>
            }
          />
        ) : view === 'table' ? (
          <div className="table-wrap">
            <table className="table table--cards">
              <thead>
                <tr>
                  <th style={{ width: 36 }}>
                    <input
                      type="checkbox"
                      className="checkbox"
                      checked={allSelected}
                      aria-label={t('common.all')}
                      onChange={(e) => setSelected(e.target.checked ? rows.map((r) => r.id) : [])}
                    />
                  </th>
                  <SortHead field="name" key="name">{t('list.columnCompany')}</SortHead>
                  {orderedColumns.map((key) => {
                    if (key === 'revenue') return <SortHead key={key} field="revenue" className="num">{colLabel(key)}</SortHead>
                    if (key === 'employees') return <SortHead key={key} field="employees" className="num">{colLabel(key)}</SortHead>
                    if (key === 'healthScore') return <SortHead key={key} field="healthScore" className="num">{colLabel(key)}</SortHead>
                    /* Every remaining column (password included) sorts by its title. */
                    return <SortHead key={key} field={key}>{colLabel(key)}</SortHead>
                  })}
                  <th className="cell-actions" style={{ width: 76 }} />
                </tr>
              </thead>
              <tbody ref={tableWin.containerRef}>
                {tableWin.padTop > 0 && <tr aria-hidden="true" className="win-spacer" style={{ height: tableWin.padTop }}><td colSpan={colSpan} /></tr>}
                {tableWin.visible.map((c) => {
                  const isSel = selected.includes(c.id)
                  return (
                    <Fragment key={c.id}>
                    <tr data-row className={clsx('is-clickable', isSel && 'is-selected')} onClick={() => navigate(`/companies/${c.id}`)}>
                      <td className="cell-check" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          className="checkbox"
                          checked={isSel}
                          aria-label={t('list.selectRow', { name: c.name })}
                          onChange={(e) =>
                            setSelected(e.target.checked ? [...selected, c.id] : selected.filter((id) => id !== c.id))
                          }
                        />
                      </td>
                      <td className="cell-head">
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 2, maxWidth: 240 }}>
                          <span className="t-truncate" style={{ fontWeight: 550, color: 'var(--fg)' }}>{c.name}</span>
                          <span className="t-xs t-subtle t-truncate">{configuredKeys.has('tags') ? c.tags.slice(0, 3).join(' · ') : configuredKeys.has('email') ? c.email : ''}</span>
                        </div>
                      </td>
                      {orderedColumns.map((key) => renderCell(key, c))}
                      <td className="cell-actions" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          className="icon-btn registry-expand"
                          data-open={expandedId === c.id || undefined}
                          aria-expanded={expandedId === c.id}
                          aria-label={t('list.toggleDetails', 'Toggle full details')}
                          onClick={() => setExpandedId((prev) => (prev === c.id ? null : c.id))}
                        >
                          <Icon name="chevronDown" size={14} />
                        </button>
                        <Menu
                          trigger={(p) => <IconButton name="more" label={t('action.select')} {...p} />}
                        >
                          {(close) => (
                            <>
                              <button className="menu__item" onClick={() => { close(); navigate(`/companies/${c.id}`) }}>
                                <Icon name="eye" size={14} /> {t('action.view')}
                              </button>
                              <button className="menu__item" onClick={() => { close(); setEditing(c); setFormOpen(true) }}>
                                <Icon name="edit" size={14} /> {t('action.edit')}
                              </button>
                              <button className="menu__item" onClick={() => { close(); navigate(`/map?focus=${c.id}`) }}>
                                <Icon name="pin" size={14} /> {t('nav.map')}
                              </button>
                              <button className="menu__item" onClick={() => { close(); duplicateCompany(c.id); toast('Record duplicated') }}>
                                <Icon name="copy" size={14} /> {t('action.duplicate')}
                              </button>
                              <div className="menu__sep" />
                              <button className="menu__item menu__item--danger" onClick={() => { close(); archiveCompany(c.id); toast(t('details.archived', { name: c.name }), 'success', { action: { label: t('action.undo', 'Undo'), onClick: () => restoreCompany(c.id) } }) }}>
                                <Icon name="archive" size={14} /> {t('action.archive')}
                              </button>
                            </>
                          )}
                        </Menu>
                      </td>
                    </tr>
                    {expandedId === c.id && (
                      <tr className="detail-row">
                        <td colSpan={colSpan}>
                          <div className="registry-detail">
                            <div className="registry-detail__head">
                              <span className="t-2xs t-subtle">{t('list.fullDetails', 'Full details')} — {c.name}</span>
                              <button type="button" className="export-fields__all" onClick={() => navigate(`/companies/${c.id}`)}>
                                {t('list.fullRecord', 'Open full record')} →
                              </button>
                            </div>
                            <dl className="registry-detail__grid">
                              {configuredFields.map((f) => {
                                const value = detailValue(f.key, c, fieldDefs, categories, t)
                                return (
                                  <div key={f.key} className="registry-detail__item">
                                    <dt>{t(`export.col.${f.key}`, f.label)}</dt>
                                    <dd title={value}>{value}</dd>
                                  </div>
                                )
                              })}
                              {configuredCustomFields.map((field) => {
                                const value = detailValue(`custom:${field.key}`, c, fieldDefs, categories, t)
                                return (
                                  <div key={`custom:${field.key}`} className="registry-detail__item">
                                    <dt>{t(`field.${field.key}`, field.label)}</dt>
                                    <dd title={value}>{value}</dd>
                                  </div>
                                )
                              })}
                            </dl>
                          </div>
                        </td>
                      </tr>
                    )}
                    </Fragment>
                  )
                })}
                {tableWin.padBottom > 0 && <tr aria-hidden="true" className="win-spacer" style={{ height: tableWin.padBottom }}><td colSpan={colSpan} /></tr>}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="card-grid" ref={gridWin.containerRef}>
            {gridWin.padTop > 0 && <div aria-hidden="true" className="win-spacer" style={{ height: gridWin.padTop, gridColumn: '1 / -1' }} />}
            {gridWin.visible.map((c) => {
              const category = categories.find((x) => x.id === c.categoryId)
              const st = liveStatuses.find((s) => s.id === c.statusId)
              return (
                <button key={c.id} data-row className="company-card" onClick={() => navigate(`/companies/${c.id}`)}>
                  <div className="row-between" style={{ marginBottom: 10 }}>
                    {category && <span className="company-card__mark" style={{ background: `color-mix(in oklab, ${category.color} 18%, transparent)`, color: category.color }}>
                      <Icon name={category.icon as 'building'} size={15} />
                    </span>}
                    {st && <Badge tone={(st.tone ?? 'neutral') as 'success'} dot>{st.name}</Badge>}
                  </div>
                  {c.name && <div className="t-sm" style={{ fontWeight: 600, color: 'var(--fg)' }}>{c.name}</div>}
                  {(c.city || c.country) && <div className="t-xs t-subtle mt-1">{[c.city, c.country].filter(Boolean).join(', ')}</div>}
                  {(c.revenue !== null || c.employees !== null) && <div className="row-between" style={{ marginTop: 14 }}>
                    {c.revenue !== null && <div>
                      <div className="t-2xs t-subtle">{t('field.revenue')}</div>
                      <div className="t-sm t-num fw-600">{money(c.revenue)}</div>
                    </div>}
                    {c.employees !== null && <div>
                      <div className="t-2xs t-subtle">{t('field.employees')}</div>
                      <div className="t-sm t-num fw-600">{c.employees}</div>
                    </div>}
                  </div>}
                </button>
              )
            })}
            {gridWin.padBottom > 0 && <div aria-hidden="true" className="win-spacer" style={{ height: gridWin.padBottom, gridColumn: '1 / -1' }} />}
          </div>
        )}

        {!loading && rows.length > 0 && (
          <div className="table-foot" aria-label={t('list.pagination', 'Company pages')}>
            <span className="t-xs t-subtle">{t('list.pageSummary', { from: (currentPage - 1) * PAGE_SIZE + 1, to: Math.min(currentPage * PAGE_SIZE, rows.length), total: rows.length })}</span>
            <span className="spacer" />
            <span className="t-xs t-subtle">{t('list.pageOf', { page: currentPage, pages: pageCount })}</span>
            <Button size="sm" variant="ghost" icon="chevronLeft" disabled={currentPage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} aria-label={t('action.previous', 'Previous')}>{t('action.previous', 'Previous')}</Button>
            <Button size="sm" variant="ghost" iconRight="chevronRight" disabled={currentPage >= pageCount} onClick={() => setPage((p) => Math.min(pageCount, p + 1))} aria-label={t('action.next', 'Next')}>{t('action.next', 'Next')}</Button>
          </div>
        )}
      </Card>

      <ConfirmDialog
        open={bulkArchiveOpen}
        title={t('list.bulkArchiveTitle', 'Archive selected records?')}
        body={t('list.bulkArchiveBody', '{n} records will be moved to the archive. You can restore them from the Archive screen at any time.').replace('{n}', String(selected.length))}
        confirmLabel={t('action.archive')}
        tone="danger"
        onConfirm={bulkArchive}
        onCancel={() => setBulkArchiveOpen(false)}
      />

      <CompanyForm
        open={formOpen}
        company={editing}
        onClose={() => { setFormOpen(false); setEditing(null) }}
      />
    </main>
  )
}
