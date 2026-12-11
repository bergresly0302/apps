import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';

/**
 * Attachment Matching Configuration
 * 
 * Defines which company fields are used to identify attachments during import.
 * Users can configure these settings to match their folder structure.
 */

export interface AttachmentMatchConfig {
  ipAddress: boolean;
  port: boolean;
  username: boolean;
  password: boolean;
  serialNumber: boolean;
  registerCode: boolean;
  email: boolean;
  name: boolean;
  city: boolean;
  customFields: string[];
}

@Injectable()
export class AttachmentMatchingService {
  constructor(private prisma: PrismaService) {}

  /**
   * Get the default matching configuration
   */
  getDefaultConfig(): AttachmentMatchConfig {
    return {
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
    };
  }

  /**
   * Get user's matching configuration
   */
  async getUserConfig(userId: string): Promise<AttachmentMatchConfig> {
    const config = await this.prisma.attachmentMatchConfig.findUnique({
      where: { userId },
    });

    return config ? {
      ipAddress: config.ipAddress,
      port: config.port,
      username: config.username,
      password: config.password,
      serialNumber: config.serialNumber,
      registerCode: config.registerCode,
      email: config.email,
      name: config.name,
      city: config.city,
      customFields: config.customFields || [],
    } : this.getDefaultConfig();
  }

  /**
   * Save user's matching configuration
   */
  async saveUserConfig(userId: string, config: AttachmentMatchConfig): Promise<void> {
    await this.prisma.attachmentMatchConfig.upsert({
      where: { userId },
      update: {
        ipAddress: config.ipAddress,
        port: config.port,
        username: config.username,
        password: config.password,
        serialNumber: config.serialNumber,
        registerCode: config.registerCode,
        email: config.email,
        name: config.name,
        city: config.city,
        customFields: config.customFields,
      },
      create: {
        userId,
        ...config,
      },
    });
  }

  /**
   * Match a file path to a company using the configured criteria.
   * 
   * @param filePath - The full path of the file to match
   * @param companies - Array of companies to match against
   * @param config - The matching configuration
   * @returns The company ID if exactly one match, or null if ambiguous/no match
   */
  matchFileToCompany(
    filePath: string,
    companies: Array<{
      id: string;
      name: string;
      city: string;
      ipAddress: string;
      port: string;
      username: string;
      password: string;
      serialNumber: string;
      registerCode: string;
      email: string;
    }>,
    config: AttachmentMatchConfig,
  ): string | null {
    const active = companies.filter((c) => true); // All companies (archived handled by caller)
    const fileName = filePath.split('/').pop() ?? filePath;
    const folderPath = filePath.replace(/\\/g, '/');
    const folderName = folderPath.split('/').slice(0, -1).pop() ?? '';

    // Parse folder identifiers (e.g., "192.168.1.101_80_admin_12345")
    const folderIdentifiers = this.parseFolderIdentifiers(folderName);

    const matchedCompanies: string[] = [];

    for (const company of active) {
      let matches = 0;
      let required = 0;

      // IP address matching
      if (config.ipAddress) {
        required++;
        const companyIp = company.ipAddress?.toLowerCase() ?? '';
        const folderIp = folderIdentifiers.ip?.toLowerCase() ?? '';
        if (companyIp && folderIp && companyIp === folderIp) matches++;
        else if (companyIp && fileName.toLowerCase().includes(companyIp)) matches++;
      }

      // Port matching
      if (config.port) {
        required++;
        const companyPort = company.port?.toLowerCase() ?? '';
        const folderPort = folderIdentifiers.port?.toLowerCase() ?? '';
        if (companyPort && folderPort && companyPort === folderPort) matches++;
        else if (companyPort && fileName.toLowerCase().includes(`_${companyPort}_`)) matches++;
      }

      // Username matching
      if (config.username) {
        required++;
        const companyUsername = company.username?.toLowerCase() ?? '';
        const folderUsername = folderIdentifiers.username?.toLowerCase() ?? '';
        if (companyUsername && folderUsername && companyUsername === folderUsername) matches++;
        else if (companyUsername && fileName.toLowerCase().includes(companyUsername)) matches++;
      }

      // Password matching
      if (config.password) {
        required++;
        const companyPassword = company.password?.toLowerCase() ?? '';
        if (companyPassword && fileName.toLowerCase().includes(companyPassword)) matches++;
      }

      // Serial number matching
      if (config.serialNumber) {
        required++;
        const companySerial = company.serialNumber?.toLowerCase() ?? '';
        const folderSerial = folderIdentifiers.serial?.toLowerCase() ?? '';
        if (companySerial && folderSerial && companySerial === folderSerial) matches++;
        else if (companySerial && fileName.toLowerCase().includes(companySerial)) matches++;
      }

      // Registration code matching
      if (config.registerCode) {
        required++;
        const companyReg = company.registerCode?.toLowerCase() ?? '';
        if (companyReg && fileName.toLowerCase().includes(companyReg)) matches++;
      }

      // Email matching
      if (config.email) {
        required++;
        const companyEmail = company.email?.toLowerCase() ?? '';
        if (companyEmail) {
          const emailDomain = companyEmail.split('@')[1];
          if (emailDomain && fileName.toLowerCase().includes(emailDomain)) matches++;
          else if (fileName.toLowerCase().includes(companyEmail)) matches++;
        }
      }

      // Name matching
      if (config.name) {
        required++;
        const companyName = company.name.toLowerCase();
        const fileNameLower = fileName.toLowerCase();
        if (companyName && fileNameLower.includes(companyName)) matches++;
      }

      // City matching
      if (config.city) {
        required++;
        const companyCity = company.city.toLowerCase();
        const fileNameLower = fileName.toLowerCase();
        if (companyCity && fileNameLower.includes(companyCity)) matches++;
      }

      // Custom field matching (would need custom fields data)
      // For now, skip custom fields

      if (matches >= required && required > 0) {
        matchedCompanies.push(company.id);
      }
    }

    // Return the company if exactly one match
    if (matchedCompanies.length === 1) {
      return matchedCompanies[0];
    }

    // If multiple matches, find the best one
    if (matchedCompanies.length > 1) {
      const bestMatch = this.findBestMatch(fileName, folderIdentifiers, companies, config);
      return bestMatch;
    }

    return null;
  }

  /**
   * When multiple companies match, find the best one using scoring.
   */
  private findBestMatch(
    fileName: string,
    folderIdentifiers: Record<string, string>,
    companies: Array<{
      id: string;
      name: string;
      city: string;
      ipAddress: string;
      port: string;
      username: string;
      password: string;
      serialNumber: string;
      registerCode: string;
      email: string;
    }>,
    config: AttachmentMatchConfig,
  ): string | null {
    let bestCompany: string | null = null;
    let bestScore = 0;

    for (const company of companies) {
      let score = 0;

      // Exact IP match scores highest
      if (config.ipAddress && company.ipAddress && folderIdentifiers.ip) {
        if (company.ipAddress.toLowerCase() === folderIdentifiers.ip.toLowerCase()) {
          score += 100;
        }
      }

      // Exact port match
      if (config.port && company.port && folderIdentifiers.port) {
        if (company.port === folderIdentifiers.port) {
          score += 50;
        }
      }

      // Exact username match
      if (config.username && company.username && folderIdentifiers.username) {
        if (company.username.toLowerCase() === folderIdentifiers.username.toLowerCase()) {
          score += 50;
        }
      }

      // Password match
      if (config.password && company.password) {
        if (fileName.toLowerCase().includes(company.password.toLowerCase())) {
          score += 30;
        }
      }

      // Serial number match
      if (config.serialNumber && company.serialNumber && folderIdentifiers.serial) {
        if (company.serialNumber.toLowerCase() === folderIdentifiers.serial.toLowerCase()) {
          score += 30;
        }
      }

      // Registration code match
      if (config.registerCode && company.registerCode) {
        if (fileName.toLowerCase().includes(company.registerCode.toLowerCase())) {
          score += 25;
        }
      }

      // Email domain match
      if (config.email && company.email) {
        const emailDomain = company.email.toLowerCase().split('@')[1];
        if (emailDomain && fileName.toLowerCase().includes(emailDomain)) {
          score += 20;
        }
      }

      // Name match
      if (config.name) {
        const companyName = company.name.toLowerCase();
        if (fileName.toLowerCase().includes(companyName)) {
          score += 10;
        }
      }

      // City match
      if (config.city) {
        const companyCity = company.city.toLowerCase();
        if (fileName.toLowerCase().includes(companyCity)) {
          score += 5;
        }
      }

      if (score > bestScore) {
        bestScore = score;
        bestCompany = company.id;
      }
    }

    return bestCompany;
  }

  /**
   * Parse folder name to extract identifiers
   * Example: "192.168.1.101_80_admin_12345" → { ip: '192.168.1.101', port: '80', username: 'admin', serial: '12345' }
   */
  parseFolderIdentifiers(folderName: string): Record<string, string> {
    const name = folderName.toLowerCase();
    const result: Record<string, string> = {};

    // IP address: match IPv4 pattern
    const ipMatch = name.match(/(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})/);
    if (ipMatch) result.ip = ipMatch[1];

    // Port: digits between underscores or after IP
    const portMatch = name.match(/_(\d{1,5})_/g);
    if (portMatch) {
      const firstPort = portMatch[0].replace(/_/g, '');
      if (/^\d{1,5}$/.test(firstPort)) result.port = firstPort;
    }

    // Username: text between underscores that looks like a username
    const parts = name.split('_');
    for (const part of parts) {
      if (/^[a-z][a-z0-9_-]{2,20}$/.test(part) && !/^\d{1,3}\.\d{1,3}/.test(part)) {
        if (!result.username) result.username = part;
      }
    }

    // Serial number: alphanumeric token after the last underscore
    const lastPart = parts[parts.length - 1];
    if (lastPart && /^[a-z0-9]{4,20}$/i.test(lastPart)) {
      result.serial = lastPart;
    }

    return result;
  }

  /**
   * Scan a list of file paths and match them to companies.
   * Returns a map of companyId → array of matched file paths.
   */
  async scanAndMatchFiles(
    filePaths: string[],
    userId: string,
  ): Promise<Map<string, string[]>> {
    const config = await this.getUserConfig(userId);
    
    const companies = await this.prisma.company.findMany({
      where: { archived: false },
      select: {
        id: true,
        name: true,
        city: true,
        ipAddress: true,
        port: true,
        username: true,
        password: true,
        serialNumber: true,
        registerCode: true,
        email: true,
      },
    });

    const matched = new Map<string, string[]>();

    for (const filePath of filePaths) {
      const companyId = this.matchFileToCompany(filePath, companies, config);
      if (companyId) {
        const existing = matched.get(companyId) || [];
        matched.set(companyId, [...existing, filePath]);
      }
    }

    return matched;
  }
}
