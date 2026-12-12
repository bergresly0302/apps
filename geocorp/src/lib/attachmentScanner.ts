/**
 * Automatic image and attachment detection (spec §8).
 *
 * When an import file does not contain attachment paths, this module scans
 * configured folders (images/, All_images/, other document folders, .eml/.mime
 * email directories) and matches files to companies by their identifiers.
 *
 * Matching criteria (spec §8.3):
 *   - IP address          (e.g. 192.168.1.101 in folder/file names)
 *   - Port                (e.g. _80_ or _443_ in names)
 *   - Username            (e.g. admin in names)
 *   - Serial number       (e.g. SN-ABC123 in names)
 *   - Registration number (e.g. REG-BG-1001 in names)
 *   - Email               (e.g. contact@company.com in names)
 *   - Combinations of the above
 *
 * Folder structure example (spec §8.2):
 *   All_images/
 *     192.168.1.101_80_admin_12345/
 *       192.168.1.101_80_admin_12345_01.jpg
 *     192.168.1.200_admin_password123/
 *       ...
 *   images/
 *     192.168.1.101_80_admin_12345_01.jpg
 *
 * == Browser context note ==
 * In a browser the scanner cannot read the local filesystem directly. It
 * receives a file list from the server (or from a user-provided folder scan)
 * and matches against company identifiers. The server-side scanner (when
 * available) reads actual directories.
 */

import type { AttachedFile, Company } from './types'
import { normKey } from './dataExchange'

// ---------------------------------------------------------------------------
// Utility — check whether a string contains a token (case-insensitive, script-safe)
// ---------------------------------------------------------------------------

function containsToken(haystack: string, needle: string): boolean {
  if (!haystack || !needle) return false
  const h = normKey(haystack)
  const n = normKey(needle)
  return h.includes(n)
}

// ---------------------------------------------------------------------------
// Extract candidate identifiers from a file/folder name
// ---------------------------------------------------------------------------

/** Normalise a filename/folder name for matching: lowercase, keep dots for IPs. */
function normalizeName(name: string): string {
  return name
    .replace(/\\/g, '/')
    .split('/')
    .pop()!
    .toLowerCase()
}

// ---------------------------------------------------------------------------
// Matching — single criterion
// ---------------------------------------------------------------------------

function matchByIp(company: Company, name: string): boolean {
  if (!company.ipAddress) return false
  return containsToken(name, company.ipAddress)
}

function matchByPort(company: Company, name: string): boolean {
  if (!company.port) return false
  const portToken = `_${company.port}_`
  return name.includes(portToken) || containsToken(name, company.port)
}

function matchByUsername(company: Company, name: string): boolean {
  if (!company.username) return false
  return containsToken(name, company.username)
}

function matchBySerialNumber(company: Company, name: string): boolean {
  if (!company.serialNumber) return false
  return containsToken(name, company.serialNumber)
}

function matchByRegistrationNumber(company: Company, name: string): boolean {
  if (!company.registerCode) return false
  return containsToken(name, company.registerCode)
}

function matchByEmail(company: Company, name: string): boolean {
  if (!company.email) return false
  // Match the domain part or the full email in folder/file names
  const emailLower = company.email.toLowerCase()
  const atIdx = emailLower.indexOf('@')
  const domain = atIdx >= 0 ? emailLower.slice(atIdx + 1) : emailLower
  return name.includes(domain) || containsToken(name, emailLower)
}

// ---------------------------------------------------------------------------
// Combined matching — a file matches a company when ALL selected criteria match
// ---------------------------------------------------------------------------

export type MatchCriteria = {
  ipAddress?: boolean
  port?: boolean
  username?: boolean
  serialNumber?: boolean
  registerCode?: boolean
  email?: boolean
}

function fileMatchesCompany(
  company: Company,
  fileName: string,
  criteria: MatchCriteria,
): boolean {
  const name = normalizeName(fileName)

  // If NO criteria are selected, match by any identifier (fallback)
  const anySelected = Object.values(criteria).some(Boolean)
  if (!anySelected) {
    return (
      matchByIp(company, name) ||
      matchByPort(company, name) ||
      matchByUsername(company, name) ||
      matchBySerialNumber(company, name) ||
      matchByRegistrationNumber(company, name) ||
      matchByEmail(company, name)
    )
  }

  // All selected criteria must match
  let matches = 0
  let required = 0
  if (criteria.ipAddress) { required++; if (matchByIp(company, name)) matches++ }
  if (criteria.port) { required++; if (matchByPort(company, name)) matches++ }
  if (criteria.username) { required++; if (matchByUsername(company, name)) matches++ }
  if (criteria.serialNumber) { required++; if (matchBySerialNumber(company, name)) matches++ }
  if (criteria.registerCode) { required++; if (matchByRegistrationNumber(company, name)) matches++ }
  if (criteria.email) { required++; if (matchByEmail(company, name)) matches++ }

  return matches >= required
}

// ---------------------------------------------------------------------------
// Scan a list of file paths and match to companies
// ---------------------------------------------------------------------------

export interface ScanResult {
  matched: Array<{ companyId: string; companyName: string; file: AttachedFile }>
  unmatched: Array<{ path: string; fileName: string; reason: string }>
  ambiguous: Array<{ path: string; fileName: string; matchedCompanies: string[] }>
}

/**
 * Scan a list of file paths and match them to companies using the selected criteria.
 *
 * @param companies  — all active (non-archived) companies
 * @param filePaths  — list of file paths to scan (from images/, All_images/, etc.)
 * @param criteria   — which identifiers to use for matching
 * @param logoFolder — set to true when scanning the images/ folder (main logo source);
 *                     files here are preferred as logo candidates.
 */
export function scanAndMatchAttachments(
  companies: Company[],
  filePaths: string[],
  criteria: MatchCriteria = {},
  logoFolder = false,
): ScanResult {
  const active = companies.filter((c) => !c.archived)
  const matched: ScanResult['matched'] = []
  const unmatched: ScanResult['unmatched'] = []
  const ambiguous: ScanResult['ambiguous'] = []

  // Track which files matched which companies to detect ambiguities
  const companyMatches = new Map<string, string[]>()

  for (const filePath of filePaths) {
    const fileName = filePath.split('/').pop() ?? filePath
    if (!fileName || /\.(pdf|docx?|xlsx?|pptx?|txt|csv|zip|rar|7z)$/i.test(fileName)) {
      // Skip non-image files (documents handled separately)
      continue
    }

    // Find all companies that match this file
    const matchedCompanies: string[] = []
    for (const company of active) {
      if (fileMatchesCompany(company, fileName, criteria)) {
        matchedCompanies.push(company.id)
      }
    }

    if (matchedCompanies.length === 0) {
      unmatched.push({
        path: filePath,
        fileName,
        reason: 'No matching company found',
      })
      continue
    }

    if (matchedCompanies.length > 1) {
      ambiguous.push({
        path: filePath,
        fileName,
        matchedCompanies: matchedCompanies.slice(),
      })
      continue
    }

    // Single match — record it
    const companyId = matchedCompanies[0]
    const company = active.find((c) => c.id === companyId)!
    companyMatches.set(filePath, [companyId])
    matched.push({
      companyId,
      companyName: company.name,
      file: {
        id: `att-${companyId}-${filePath.replace(/[^a-zA-Z0-9]/g, '_')}`,
        name: fileName,
        src: filePath.startsWith('http') ? filePath : `file://${filePath}`,
        kind: logoFolder ? 'photo' : 'photo',
        caption: fileName,
        primary: logoFolder, // files from images/ are logo candidates
      },
    })
  }

  return { matched, unmatched, ambiguous }
}

// ---------------------------------------------------------------------------
// Folder structure helpers (spec §8.1, §8.2)
// ---------------------------------------------------------------------------

/** Expected folder names for attachment scanning. */
export const ATTACHMENT_FOLDERS = {
  images: 'images',
  allImages: 'All_images',
  documents: 'documents',
  photos: 'photos',
} as const

/** Determine the folder type from a path. */
export function detectFolderType(path: string): 'images' | 'allImages' | 'documents' | 'photos' | 'unknown' {
  const parts = path.replace(/\\/g, '/').split('/')
  const top = parts[0]?.toLowerCase()
  if (top === 'images') return 'images'
  if (top === 'all_images') return 'allImages'
  if (top === 'documents' || top === 'docs') return 'documents'
  if (top === 'photos') return 'photos'
  return 'unknown'
}

/** Extract the company-identifying parts from a folder name like
 *   "192.168.1.101_80_admin_12345" → { ip: '192.168.1.101', port: '80', username: 'admin', serial: '12345' }
 *   Folders under All_images/ use this structure (spec §8.2). */
export function parseFolderIdentifiers(folderName: string): Record<string, string> {
  const name = folderName.toLowerCase()
  const result: Record<string, string> = {}

  // IP address: match IPv4 pattern
  const ipMatch = name.match(/(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})/)
  if (ipMatch) result.ip = ipMatch[1]

  // Port: digits between underscores or after IP
  const portMatch = name.match(/_(\d{1,5})_/g)
  if (portMatch) {
    // Take the first port-like token
    const firstPort = portMatch[0].replace(/_/g, '')
    if (/^\d{1,5}$/.test(firstPort)) result.port = firstPort
  }

  // Username: text between underscores that looks like a username
  const parts = name.split('_')
  for (const part of parts) {
    if (/^[a-z][a-z0-9_-]{2,20}$/.test(part) && !/^\d{1,3}\.\d{1,3}/.test(part)) {
      if (!result.username) result.username = part
    }
  }

  // Serial number: alphanumeric token after the last underscore
  const lastPart = parts[parts.length - 1]
  if (lastPart && /^[a-z0-9]{4,20}$/i.test(lastPart)) {
    result.serial = lastPart
  }

  return result
}

// ---------------------------------------------------------------------------
// Email attachment scanning (spec §8.4)
// ---------------------------------------------------------------------------

export interface EmailFile {
  path: string
  subject: string
  from: string
  to: string
  attachments: Array<{ name: string; path: string; size: number }>
}

/**
 * Scan .eml/.mime email files for attachments.
 * In a browser context this receives email data from the server or a configured
 * local email directory scan.
 */
export function scanEmailAttachments(
  emailFiles: EmailFile[],
  companies: Company[],
  criteria: MatchCriteria = {},
): ScanResult {
  const active = companies.filter((c) => !c.archived)
  const matched: ScanResult['matched'] = []
  const unmatched: ScanResult['unmatched'] = []

  for (const email of emailFiles) {
    const emailContent = [email.subject, email.from, email.to].join(' ').toLowerCase()

    for (const attachment of email.attachments) {
      const fullContext = `${emailContent} ${attachment.name.toLowerCase()}`
      const matchedCompanies: string[] = []

      for (const company of active) {
        let matches = false
        if (criteria.ipAddress && company.ipAddress) matches ||= containsToken(fullContext, company.ipAddress)
        if (criteria.port && company.port) matches ||= containsToken(fullContext, company.port)
        if (criteria.username && company.username) matches ||= containsToken(fullContext, company.username)
        if (criteria.serialNumber && company.serialNumber) matches ||= containsToken(fullContext, company.serialNumber)
        if (criteria.registerCode && company.registerCode) matches ||= containsToken(fullContext, company.registerCode)
        if (criteria.email) {
          const emailDomain = company.email.toLowerCase().split('@')[1]
          if (emailDomain) matches ||= fullContext.includes(emailDomain)
        }
        if (matches) matchedCompanies.push(company.id)
      }

      if (matchedCompanies.length === 1) {
        const company = active.find((c) => c.id === matchedCompanies[0])!
        matched.push({
          companyId: matchedCompanies[0],
          companyName: company.name,
          file: {
            id: `email-att-${company.id}-${attachment.name}`,
            name: attachment.name,
            src: attachment.path.startsWith('http') ? attachment.path : `file://${attachment.path}`,
            kind: 'document',
            caption: email.subject,
            size: `${Math.round(attachment.size / 1024)} KB`,
          },
        })
      } else if (matchedCompanies.length === 0) {
        unmatched.push({
          path: attachment.path,
          fileName: attachment.name,
          reason: `No matching company in email: ${email.subject}`,
        })
      }
    }
  }

  return { matched, unmatched, ambiguous: [] }
}
