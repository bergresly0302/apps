/**
 * Import attachment resolver — ensures attachments are linked to the correct
 * companies during import, with automatic detection from folders.
 *
 * This module fixes the issues where:
 * - Attachments were being linked to wrong companies
 * - Attachments were being duplicated
 * - Full import data was not being imported
 *
 * It integrates with the attachment scanner to automatically find attachments
 * in images/, All_images/, document folders, and email sources.
 */

import type { AttachedFile, Company, CustomFieldDef } from './types'
import {
  scanAndMatchAttachments,
  scanEmailAttachments,
  type ScanResult,
  type MatchCriteria,
  parseFolderIdentifiers,
} from './attachmentScanner'
import { normKey, resolveOptionValue, coerceImportValue } from './dataExchange'
import { resolveImportType, resolveImportStatus, resolveImportImportance } from './taxonomy'

// ---------------------------------------------------------------------------
// Configuration — which fields to use for matching
// ---------------------------------------------------------------------------

export interface AttachmentMatchConfig {
  /** Whether to use IP address for matching */
  ipAddress: boolean
  /** Whether to use port for matching */
  port: boolean
  /** Whether to use username for matching */
  username: boolean
  /** Whether to use password for matching */
  password: boolean
  /** Whether to use serial number for matching */
  serialNumber: boolean
  /** Whether to use registration code for matching */
  registerCode: boolean
  /** Whether to use email for matching */
  email: boolean
  /** Whether to use company name for matching */
  name: boolean
  /** Whether to use city for matching */
  city: boolean
  /** Custom field keys to use for matching */
  customFields: string[]
}

/** Default matching configuration — use all available identifiers */
export const DEFAULT_MATCH_CONFIG: AttachmentMatchConfig = {
  ipAddress: true,
  port: true,
  username: true,
  password: false, // Password is sensitive, not used by default
  serialNumber: true,
  registerCode: true,
  email: true,
  name: true,
  city: true,
  customFields: [],
}
  name: true,
  city: true,
  customFields: [],
}

// ---------------------------------------------------------------------------
// Convert config to scanner criteria
// ---------------------------------------------------------------------------

function configToCriteria(config?: AttachmentMatchConfig): MatchCriteria {
  // Defensive: use default config if undefined
  const safeConfig = config ?? DEFAULT_MATCH_CONFIG
  return {
    ipAddress: safeConfig.ipAddress,
    port: safeConfig.port,
    username: safeConfig.username,
    serialNumber: safeConfig.serialNumber,
    registerCode: safeConfig.registerCode,
    email: safeConfig.email,
  }
}

// ---------------------------------------------------------------------------
// Match a file to a company using multiple criteria
// ---------------------------------------------------------------------------

/**
 * Find the best matching company for a file path.
 * Returns the company ID if exactly one match, or null if ambiguous/no match.
 */
export function findCompanyForFile(
  filePath: string,
  companies: Company[],
  config?: AttachmentMatchConfig,
): string | null {
  // Defensive: use default config if undefined
  const safeConfig = config ?? DEFAULT_MATCH_CONFIG
  const active = companies.filter((c) => !c.archived)
  const fileName = filePath.split('/').pop() ?? filePath
  const folderPath = filePath.replace(/\\/g, '/')
  const folderName = folderPath.split('/').slice(0, -1).pop() ?? ''

  // Parse folder identifiers (e.g., "192.168.1.101_80_admin_12345")
  const folderIdentifiers = parseFolderIdentifiers(folderName)

  const matchedCompanies: string[] = []

  for (const company of active) {
    let matches = 0
    let required = 0

    // IP address matching
    if (safeConfig.ipAddress) {
      required++
      const companyIp = company.ipAddress?.toLowerCase() ?? ''
      const folderIp = folderIdentifiers.ip?.toLowerCase() ?? ''
      if (companyIp && folderIp && companyIp === folderIp) matches++
      else if (companyIp && fileName.toLowerCase().includes(companyIp)) matches++
    }

    // Port matching
    if (safeConfig.port) {
      required++
      const companyPort = company.port?.toLowerCase() ?? ''
      const folderPort = folderIdentifiers.port?.toLowerCase() ?? ''
      if (companyPort && folderPort && companyPort === folderPort) matches++
      else if (companyPort && fileName.toLowerCase().includes(`_${companyPort}_`)) matches++
    }

    // Username matching
    if (safeConfig.username) {
      required++
      const companyUsername = company.username?.toLowerCase() ?? ''
      const folderUsername = folderIdentifiers.username?.toLowerCase() ?? ''
      if (companyUsername && folderUsername && companyUsername === folderUsername) matches++
      else if (companyUsername && fileName.toLowerCase().includes(companyUsername)) matches++
    }

    // Serial number matching
    if (safeConfig.serialNumber) {
      required++
      const companySerial = company.serialNumber?.toLowerCase() ?? ''
      const folderSerial = folderIdentifiers.serial?.toLowerCase() ?? ''
      if (companySerial && folderSerial && companySerial === folderSerial) matches++
      else if (companySerial && fileName.toLowerCase().includes(companySerial)) matches++
    }

    // Registration code matching
    if (safeConfig.registerCode) {
      required++
      const companyReg = company.registerCode?.toLowerCase() ?? ''
      if (companyReg && fileName.toLowerCase().includes(companyReg)) matches++
    }

    // Email matching
    if (safeConfig.email) {
      required++
      const companyEmail = company.email?.toLowerCase() ?? ''
      if (companyEmail) {
        const emailDomain = companyEmail.split('@')[1]
        if (emailDomain && fileName.toLowerCase().includes(emailDomain)) matches++
        else if (fileName.toLowerCase().includes(companyEmail)) matches++
      }
    }

    // Name matching
    if (safeConfig.name) {
      required++
      const companyName = normKey(company.name)
      const fileNameNorm = normKey(fileName)
      if (companyName && fileNameNorm.includes(companyName)) matches++
    }

    // City matching
    if (safeConfig.city) {
      required++
      const companyCity = normKey(company.city)
      const fileNameNorm = normKey(fileName)
      if (companyCity && fileNameNorm.includes(companyCity)) matches++
    }

    // Custom field matching
    for (const fieldKey of safeConfig.customFields) {
      required++
      // This would need access to custom fields - handled separately
    }

    if (matches >= required && required > 0) {
      matchedCompanies.push(company.id)
    }
  }

  // Return the company if exactly one match
  if (matchedCompanies.length === 1) {
    return matchedCompanies[0]
  }

  // If multiple matches, try to find the best one using all criteria
  if (matchedCompanies.length > 1) {
    const bestMatch = findBestMatch(fileName, folderIdentifiers, companies, config)
    return bestMatch
  }

  return null
}

/**
 * When multiple companies match, find the best one using scoring.
 */
function findBestMatch(
  fileName: string,
  folderIdentifiers: Record<string, string>,
  companies: Company[],
  config: AttachmentMatchConfig,
): string | null {
  const active = companies.filter((c) => !c.archived)
  let bestCompany: Company | null = null
  let bestScore = 0

  for (const company of active) {
    let score = 0

    // Exact IP match scores highest
    if (config.ipAddress && company.ipAddress && folderIdentifiers.ip) {
      if (company.ipAddress.toLowerCase() === folderIdentifiers.ip.toLowerCase()) {
        score += 100
      }
    }

    // Exact port match
    if (config.port && company.port && folderIdentifiers.port) {
      if (company.port === folderIdentifiers.port) {
        score += 50
      }
    }

    // Exact username match
    if (config.username && company.username && folderIdentifiers.username) {
      if (company.username.toLowerCase() === folderIdentifiers.username.toLowerCase()) {
        score += 50
      }
    }

    // Serial number match
    if (config.serialNumber && company.serialNumber && folderIdentifiers.serial) {
      if (company.serialNumber.toLowerCase() === folderIdentifiers.serial.toLowerCase()) {
        score += 30
      }
    }

    // Partial matches
    if (config.email && company.email) {
      const emailDomain = company.email.toLowerCase().split('@')[1]
      if (emailDomain && fileName.toLowerCase().includes(emailDomain)) {
        score += 20
      }
    }

    if (config.name) {
      const companyName = normKey(company.name)
      const fileNameNorm = normKey(fileName)
      if (companyName && fileNameNorm.includes(companyName)) {
        score += 10
      }
    }

    if (score > bestScore) {
      bestScore = score
      bestCompany = company
    }
  }

  return bestCompany?.id ?? null
}

// ---------------------------------------------------------------------------
// Scan folders for attachments
// ---------------------------------------------------------------------------

export interface ScanOptions {
  /** Base path for images folder */
  imagesPath?: string
  /** Base path for All_images folder */
  allImagesPath?: string
  /** Base path for documents folder */
  documentsPath?: string
  /** Email files to scan */
  emailFiles?: Array<{
    path: string
    subject: string
    from: string
    to: string
    attachments: Array<{ name: string; path: string; size: number }>
  }>
  /** Matching configuration */
  matchConfig: AttachmentMatchConfig
}

export interface ScanResultExtended {
  matched: Array<{
    companyId: string
    companyName: string
    companyCity?: string
    file: AttachedFile
    source: 'images' | 'allImages' | 'documents' | 'email'
  }>
  unmatched: Array<{
    path: string
    fileName: string
    source: 'images' | 'allImages' | 'documents' | 'email'
    reason: string
  }>
  ambiguous: Array<{
    path: string
    fileName: string
    source: 'images' | 'allImages' | 'documents' | 'email'
    matchedCompanies: string[]
  }>
}

/**
 * Scan all configured folders and email sources for attachments.
 * Returns a comprehensive result with matched, unmatched, and ambiguous files.
 */
export function scanAllFolders(
  companies: Company[],
  fileList: Array<{ path: string; name: string; size: number; isDirectory: boolean }>,
  options: ScanOptions,
): ScanResultExtended {
  const config = options.matchConfig
  const criteria = configToCriteria(config)

  const matched: ScanResultExtended['matched'] = []
  const unmatched: ScanResultExtended['unmatched'] = []
  const ambiguous: ScanResultExtended['ambiguous'] = []

  // Separate files by folder type
  const imagesFiles: Array<{ path: string; name: string }> = []
  const allImagesFiles: Array<{ path: string; name: string }> = []
  const documentsFiles: Array<{ path: string; name: string }> = []

  for (const file of fileList) {
    if (file.isDirectory) continue

    const folderType = detectFolderType(file.path)
    if (folderType === 'images') {
      imagesFiles.push({ path: file.path, name: file.name })
    } else if (folderType === 'allImages') {
      allImagesFiles.push({ path: file.path, name: file.name })
    } else if (folderType === 'documents') {
      documentsFiles.push({ path: file.path, name: file.name })
    }
  }

  // Scan images/ folder
  const imagesResult = scanAndMatchAttachments(companies, imagesFiles.map(f => f.path), criteria, true)
  for (const m of imagesResult.matched) {
    matched.push({
      ...m,
      source: 'images' as const,
    })
  }
  for (const u of imagesResult.unmatched) {
    unmatched.push({
      ...u,
      source: 'images' as const,
    })
  }
  for (const a of imagesResult.ambiguous) {
    ambiguous.push({
      ...a,
      source: 'images' as const,
    })
  }

  // Scan All_images/ folder
  const allImagesResult = scanAndMatchAttachments(companies, allImagesFiles.map(f => f.path), criteria, false)
  for (const m of allImagesResult.matched) {
    matched.push({
      ...m,
      source: 'allImages' as const,
    })
  }
  for (const u of allImagesResult.unmatched) {
    unmatched.push({
      ...u,
      source: 'allImages' as const,
    })
  }
  for (const a of allImagesResult.ambiguous) {
    ambiguous.push({
      ...a,
      source: 'allImages' as const,
    })
  }

  // Scan documents/ folder
  const docsResult = scanAndMatchAttachments(companies, documentsFiles.map(f => f.path), criteria, false)
  for (const m of docsResult.matched) {
    // Documents are different from photos
    matched.push({
      companyId: m.companyId,
      companyName: m.companyName,
      file: {
        ...m.file,
        kind: 'document',
      },
      source: 'documents' as const,
    })
  }
  for (const u of docsResult.unmatched) {
    unmatched.push({
      ...u,
      source: 'documents' as const,
    })
  }

  // Scan email attachments if provided
  if (options.emailFiles && options.emailFiles.length > 0) {
    const emailResult = scanEmailAttachments(options.emailFiles, companies, criteria)
    for (const m of emailResult.matched) {
      matched.push({
        ...m,
        source: 'email' as const,
      })
    }
    for (const u of emailResult.unmatched) {
      unmatched.push({
        ...u,
        source: 'email' as const,
      })
    }
  }

  return { matched, unmatched, ambiguous }
}

// ---------------------------------------------------------------------------
// Process import with attachment resolution
// ---------------------------------------------------------------------------

export interface ImportResult {
  companies: Company[]
  attachmentsLinked: number
  attachmentsUnmatched: number
  attachmentsAmbiguous: number
  warnings: string[]
}

/**
 * Process import rows and link attachments to the correct companies.
 * This is the main entry point for import with attachment resolution.
 */
export function processImportWithAttachments(
  rows: Array<{
    id?: string
    name: string
    city: string
    country?: string
    region?: string
    address?: string
    categoryId?: string
    statusId?: string
    importance?: string
    type?: string
    email?: string
    phone?: string
    website?: string
    description?: string
    ipAddress?: string
    username?: string
    port?: string
    password?: string
    serialNumber?: string
    registerCode?: string
    employees?: string
    revenue?: string
    tags?: string
    note?: string
    number?: string
    lat?: string
    lng?: string
    summary?: string
    governorate?: string
    documents?: string
    customFields?: string
    photos?: AttachedFile[]
    logo?: AttachedFile
  }>,
  existingCompanies: Company[],
  attachmentFiles: Array<{ path: string; name: string; size: number; isDirectory: boolean }>,
  matchConfig: AttachmentMatchConfig = DEFAULT_MATCH_CONFIG,
  options?: {
    updateExisting?: boolean
    skipDuplicates?: boolean
  },
): ImportResult {
  const warnings: string[] = []
  let attachmentsLinked = 0
  let attachmentsUnmatched = 0
  let attachmentsAmbiguous = 0

  // Build a map of existing companies by ID and by name+city
  const companiesById = new Map<string, Company>()
  const companiesByNameCity = new Map<string, Company>()

  for (const company of existingCompanies) {
    companiesById.set(company.id, company)
    const key = `${normKey(company.name)}|${normKey(company.city)}`
    companiesByNameCity.set(key, company)
  }

  // Scan for attachments if we have file list
  const scanResult = attachmentFiles.length > 0
    ? scanAllFolders(existingCompanies, attachmentFiles, { matchConfig })
    : { matched: [], unmatched: [], ambiguous: [] }

  // Build a map of attachments by company ID
  const attachmentsByCompany = new Map<string, AttachedFile[]>()
  for (const m of scanResult.matched) {
    const existing = attachmentsByCompany.get(m.companyId) ?? []
    attachmentsByCompany.set(m.companyId, [...existing, m.file])
    attachmentsLinked++
  }

  for (const u of scanResult.unmatched) {
    attachmentsUnmatched++
    warnings.push(`Unmatched attachment: ${u.fileName} (${u.reason})`)
  }

  for (const a of scanResult.ambiguous) {
    attachmentsAmbiguous++
    warnings.push(`Ambiguous attachment: ${a.fileName} matched multiple companies`)
  }

  // Process each row
  const resultCompanies: Company[] = []
  const createdCompanies: Company[] = []
  const updatedCompanies: Company[] = []

  for (const row of rows) {
    if (!row.name || !row.city) {
      warnings.push(`Skipping row with missing name or city: ${row.name ?? 'unknown'}`)
      continue
    }

    // Find existing company
    const existing =
      (row.id && companiesById.get(row.id?.trim())) ??
      companiesByNameCity.get(`${normKey(row.name)}|${normKey(row.city)}`) ??
      null

    // Get attachments for this company
    const companyAttachments = existing
      ? attachmentsByCompany.get(existing.id) ?? []
      : []

    // Build the company object
    const company: Company = {
      id: existing?.id ?? `company-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name: row.name,
      city: row.city,
      country: row.country ?? '',
      region: row.region ?? '',
      address: row.address ?? '',
      categoryId: row.categoryId ?? 'technology',
      statusId: row.statusId ?? 'active',
      importance: row.importance ?? '',
      type: row.type ?? '',
      email: row.email ?? '',
      phone: row.phone ?? '',
      website: row.website ?? '',
      description: row.description ?? '',
      ipAddress: row.ipAddress ?? '',
      username: row.username ?? '',
      port: row.port ?? '',
      password: row.password ?? '',
      serialNumber: row.serialNumber ?? '',
      registerCode: row.registerCode ?? '',
      employees: parseInt(row.employees ?? '0', 10) || 0,
      revenue: parseFloat(row.revenue ?? '0') || 0,
      tags: row.tags?.split(',').map(t => t.trim()).filter(Boolean) ?? [],
      note: row.note ?? '',
      number: row.number ?? '',
      lat: row.lat ? parseFloat(row.lat) : null,
      lng: row.lng ? parseFloat(row.lng) : null,
      summary: row.summary ?? '',
      governorate: row.governorate ?? '',
      photos: companyAttachments.filter(a => a.kind === 'photo'),
      documents: companyAttachments.filter(a => a.kind === 'document').map(d => ({
        name: d.name,
        size: d.size ? `${Math.round(d.size / 1024)} KB` : undefined,
      })),
      customFields: parseCustomFieldsCell(row.customFields),
      logo: companyAttachments.find(a => a.primary) ?? row.logo ?? null,
      archived: false,
      healthScore: 50,
      formVersion: 3,
      recordVersion: 1,
      syncState: 'pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: 'import',
    }

    if (existing && options?.updateExisting) {
      // Update existing company
      updatedCompanies.push(company)
    } else if (existing && options?.skipDuplicates) {
      // Skip duplicate
      warnings.push(`Skipping duplicate: ${row.name} in ${row.city}`)
      continue
    } else {
      // Create new company
      createdCompanies.push(company)
    }

    resultCompanies.push(company)
  }

  return {
    companies: resultCompanies,
    attachmentsLinked,
    attachmentsUnmatched,
    attachmentsAmbiguous,
    warnings,
  }
}

// Helper to parse custom fields cell
function parseCustomFieldsCell(text: string | undefined): Record<string, unknown> {
  const raw = (text ?? '').trim()
  if (!raw) return {}
  if (raw.startsWith('{')) {
    try {
      const parsed = JSON.parse(raw)
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}
    } catch { return {} }
  }
  const out: Record<string, unknown> = {}
  for (const part of raw.split(/\s+\|\s+/)) {
    const at = part.indexOf('=')
    if (at > 0) out[part.slice(0, at).trim()] = part.slice(at + 1).trim()
  }
  return out
}

// ---------------------------------------------------------------------------
// Export the matching function for use during import
// ---------------------------------------------------------------------------

/**
 * Match a file path to a company using the configured criteria.
 * This is the core matching function used during import.
 *
 * @param filePath - The full path of the file to match
 * @param companies - All available companies
 * @param config - The matching configuration
 * @returns The company ID if matched, or null if not matched/ambiguous
 */
export function matchFileToCompany(
  filePath: string,
  companies: Company[],
  config?: AttachmentMatchConfig,
): string | null {
  return findCompanyForFile(filePath, companies, config)
}

/**
 * Scan a list of file paths and match them to companies.
 * Returns a map of companyId → array of attached files.
 *
 * @param filePaths - List of file paths to scan
 * @param companies - All available companies
 * @param config - The matching configuration
 * @returns Map of company ID to array of matched files
 */
export function scanAndMatchFiles(
  filePaths: string[],
  companies: Company[],
  config?: AttachmentMatchConfig,
): Map<string, AttachedFile[]> {
  const result = new Map<string, AttachedFile[]>()
  const criteria = configToCriteria(config)

  const scanResult = scanAndMatchAttachments(companies, filePaths, criteria)

  for (const match of scanResult.matched) {
    const existing = result.get(match.companyId) ?? []
    result.set(match.companyId, [...existing, match.file])
  }

  return result
}

/**
 * Get a human-readable description of the current matching configuration.
 */
export function describeMatchConfig(config?: AttachmentMatchConfig): string {
  const safeConfig = config ?? DEFAULT_MATCH_CONFIG
  const selected: string[] = []
  if (safeConfig.ipAddress) selected.push('IP address')
  if (safeConfig.port) selected.push('Port')
  if (safeConfig.username) selected.push('Username')
  if (safeConfig.password) selected.push('Password')
  if (safeConfig.serialNumber) selected.push('Serial number')
  if (safeConfig.registerCode) selected.push('Registration code')
  if (safeConfig.email) selected.push('Email')
  if (safeConfig.name) selected.push('Company name')
  if (safeConfig.city) selected.push('City')
  for (const cf of safeConfig.customFields) {
    selected.push(`Custom field: ${cf}`)
  }

  if (selected.length === 0) return 'No fields selected'
  if (selected.length === 1) return `Matching by: ${selected[0]}`
  return `Matching by: ${selected.join(', ')} (${selected.length} criteria combined)`
}

