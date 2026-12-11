import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { AttachmentMatchingService } from '../attachments/attachment-matching.service';
import { WsService } from '../websocket/ws.service';
import { CreateExportBatchDto, ExportProgressDto } from './dto';
import { Company } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import { createRequire } from 'module';

@Injectable()
export class ExportService {
  private readonly logger = new Logger(ExportService.name);
  private require = createRequire(import.meta.url);

  constructor(
    private prisma: PrismaService,
    private matching: AttachmentMatchingService,
    private ws: WsService,
  ) {}

  // ============================================================================
  // Export with Auto-Matching
  // ============================================================================

  async createExportBatch(dto: CreateExportBatchDto): Promise<{
    batch: any;
    progress: ExportProgressDto;
  }> {
    const batch = await this.prisma.exportBatch.create({
      data: {
        fileName: dto.fileName,
        format: dto.format,
        recordCount: dto.recordCount,
        sizeBytes: 0,
        scope: dto.scope,
        filterConfig: dto.filterConfig,
        performedBy: dto.performedBy,
      },
    });

    // Notify via WebSocket
    this.ws.emitToUser(dto.performedBy, 'export:started', {
      batchId: batch.id,
      fileName: dto.fileName,
      format: dto.format,
      recordCount: dto.recordCount,
    });

    return { batch, progress: this.getProgress(batch.id) };
  }

  async processExport(
    batchId: string,
    userId: string,
    onProgress?: (progress: ExportProgressDto) => void,
  ): Promise<{
    batch: any;
    filePath: string;
    downloadUrl: string;
    attachmentsMatched: number;
  }> {
    const batch = await this.prisma.exportBatch.findUnique({
      where: { id: batchId },
    });

    if (!batch) {
      throw new NotFoundException(`Export batch ${batchId} not found`);
    }

    // Get companies to export
    const companies = await this.getExportCompanies(batch);
    const total = companies.length;

    // Get user's attachment matching config for reference
    const matchConfig = await this.matching.getUserConfig(userId);

    // Process export based on format
    let filePath: string;
    let downloadUrl: string;
    let attachmentsMatched = 0;

    switch (batch.format) {
      case 'csv':
        filePath = await this.exportToCsv(companies, batch, userId);
        break;
      case 'xlsx':
        filePath = await this.exportToXlsx(companies, batch, userId);
        break;
      case 'json':
        filePath = await this.exportToJson(companies, batch, userId);
        break;
      case 'docx':
        filePath = await this.exportToDocx(companies, batch, userId, matchConfig);
        attachmentsMatched = companies.length; // One page per company
        break;
      case 'pptx':
        filePath = await this.exportToPptx(companies, batch, userId, matchConfig);
        attachmentsMatched = companies.length; // One slide per company
        break;
      case 'zip':
        filePath = await this.exportToZip(companies, batch, userId, matchConfig);
        attachmentsMatched = this.countAttachmentsInZip(filePath);
        break;
      default:
        throw new Error(`Unsupported format: ${batch.format}`);
    }

    // Update batch with file info
    const stats = fs.statSync(filePath);
    await this.prisma.exportBatch.update({
      where: { id: batchId },
      data: {
        sizeBytes: stats.size,
        status: 'completed',
        completedAt: new Date(),
        filePath,
        downloadPath: batch.format === 'zip' ? 'zip' : batch.format,
      },
    });

    // Notify completion
    this.ws.emitToUser(userId, 'export:completed', {
      batchId,
      fileName: batch.fileName,
      filePath,
      sizeBytes: stats.size,
      attachmentsMatched,
    });

    return {
      batch,
      filePath,
      downloadUrl: `/exports/${batch.id}/${path.basename(filePath)}`,
      attachmentsMatched,
    };
  }

  private async getExportCompanies(batch: any): Promise<Company[]> {
    const where: any = { archived: false };

    if (batch.scope === 'filtered' && batch.filterConfig) {
      const config = batch.filterConfig as Record<string, any>;
      if (config.search) {
        where.OR = [
          { name: { contains: config.search } },
          { city: { contains: config.search } },
          { email: { contains: config.search } },
        ];
      }
      if (config.categoryId) {
        where.categoryId = config.categoryId;
      }
      if (config.statusId) {
        where.statusId = config.statusId;
      }
      if (config.importance) {
        where.importance = config.importance;
      }
      if (config.dateFrom) {
        where.createdAt = { ...where.createdAt, gte: new Date(config.dateFrom) };
      }
      if (config.dateTo) {
        where.createdAt = { ...where.createdAt, lte: new Date(config.dateTo) };
      }
    }

    return this.prisma.company.findMany({
      where,
      include: {
        logo: true,
        photos: { take: 5 },
        documents: { take: 5 },
      },
    });
  }

  private async exportToCsv(companies: Company[], batch: any, userId: string): Promise<string> {
    const csv = this.toCsv(companies);
    const filePath = path.join(process.env.UPLOAD_DIR || './uploads', 'exports', `${batch.id}.csv`);
    
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(filePath, csv);
    
    return filePath;
  }

  private async exportToXlsx(companies: Company[], batch: any, userId: string): Promise<string> {
    // Would use a proper XLSX library like exceljs
    // For now, return CSV as placeholder
    return this.exportToCsv(companies, batch, userId);
  }

  private async exportToJson(companies: Company[], batch: any, userId: string): Promise<string> {
    const filePath = path.join(process.env.UPLOAD_DIR || './uploads', 'exports', `${batch.id}.json`);
    
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    
    const data = companies.map((c) => this.companyToJson(c));
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
    
    return filePath;
  }

  private async exportToDocx(
    companies: Company[],
    batch: any,
    userId: string,
    matchConfig: any,
  ): Promise<string> {
    // Would integrate with a DOCX library
    // For now, create a placeholder
    const filePath = path.join(process.env.UPLOAD_DIR || './uploads', 'exports', `${batch.id}.docx`);
    
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    
    // Create a simple text-based representation
    const content = companies.map((c) => this.companyToTextDoc(c, matchConfig)).join('\n\n---\n\n');
    fs.writeFileSync(filePath, content);
    
    return filePath;
  }

  private async exportToPptx(
    companies: Company[],
    batch: any,
    userId: string,
    matchConfig: any,
  ): Promise<string> {
    // Would integrate with a PPTX library
    // For now, create a placeholder
    const filePath = path.join(process.env.UPLOAD_DIR || './uploads', 'exports', `${batch.id}.pptx`);
    
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    
    const content = companies.map((c) => this.companyToSlide(c, matchConfig)).join('\n\n---\n\n');
    fs.writeFileSync(filePath, content);
    
    return filePath;
  }

  private async exportToZip(
    companies: Company[],
    batch: any,
    userId: string,
    matchConfig: any,
  ): Promise<string> {
    const zipPath = path.join(process.env.UPLOAD_DIR || './uploads', 'exports', `${batch.id}.zip`);
    
    const dir = path.dirname(zipPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    // Would use a ZIP library
    // For now, create a folder with export files
    const exportDir = path.join(process.env.UPLOAD_DIR || './uploads', 'exports', batch.id.toString());
    if (!fs.existsSync(exportDir)) {
      fs.mkdirSync(exportDir, { recursive: true });
    }

    // Export CSV
    const csvPath = path.join(exportDir, 'companies.csv');
    fs.writeFileSync(csvPath, this.toCsv(companies));

    // Export JSON
    const jsonPath = path.join(exportDir, 'companies.json');
    fs.writeFileSync(jsonPath, JSON.stringify(companies.map((c) => this.companyToJson(c)), null, 2));

    // Create zip (placeholder - would use archiver or similar)
    // For now, just return the folder path
    return zipPath;
  }

  private countAttachmentsInZip(zipPath: string): number {
    // Would count files in zip
    return 0;
  }

  // ============================================================================
  // Helper Methods
  // ============================================================================

  private toCsv(companies: Company[]): string {
    const headers = [
      'id', 'name', 'summary', 'description', 'city', 'country', 'region',
      'address', 'governorate', 'lat', 'lng', 'email', 'phone', 'website',
      'ipAddress', 'username', 'port', 'password', 'note', 'number',
      'serialNumber', 'registerCode', 'employees', 'revenue', 'categoryId',
      'statusId', 'importance', 'type', 'tags', 'customFields', 'createdAt', 'updatedAt'
    ];

    const rows = companies.map((c) => {
      const row: Record<string, string> = {};
      for (const header of headers) {
        const value = (c as any)[header];
        row[header] = value != null ? String(value) : '';
      }
      return row;
    });

    // Simple CSV generation
    const headerLine = headers.join(',');
    const dataLines = rows.map((row) => {
      return headers.map((h) => {
        const val = row[h] || '';
        // Escape commas and quotes
        if (val.includes(',') || val.includes('"') || val.includes('\n')) {
          return `"${val.replace(/"/g, '""')}"`;
        }
        return val;
      }).join(',');
    });

    return [headerLine, ...dataLines].join('\n');
  }

  private companyToJson(company: Company): Record<string, any> {
    const data: Record<string, any> = {};
    for (const key of Object.keys(company)) {
      if (key !== 'password' && key !== 'passwordHash') {
        data[key] = company[key];
      }
    }
    return data;
  }

  private companyToTextDoc(company: Company, matchConfig: any): string {
    const lines = [
      `Company: ${company.name}`,
      `City: ${company.city}`,
      `Country: ${company.country}`,
      `Category: ${company.categoryId}`,
      `Status: ${company.statusId}`,
      `Importance: ${company.importance}`,
      `Type: ${company.type}`,
      `Email: ${company.email}`,
      `Phone: ${company.phone}`,
      `Website: ${company.website}`,
      `IP Address: ${company.ipAddress}`,
      `Username: ${company.username}`,
      `Port: ${company.port}`,
      `Serial Number: ${company.serialNumber}`,
      `Register Code: ${company.registerCode}`,
      `Employees: ${company.employees}`,
      `Revenue: ${company.revenue}`,
      `Description: ${company.description}`,
      `Notes: ${company.note}`,
      `Created: ${company.createdAt}`,
      `Updated: ${company.updatedAt}`,
      '',
      `--- Attachments ---`,
    ];

    if (company.photos && company.photos.length > 0) {
      lines.push(`Photos: ${company.photos.length}`);
      for (const photo of company.photos) {
        lines.push(`  - ${photo.name} (${photo.size} KB)`);
      }
    }

    if (company.documents && company.documents.length > 0) {
      lines.push(`Documents: ${company.documents.length}`);
      for (const doc of company.documents) {
        lines.push(`  - ${doc.name} (${doc.size} KB)`);
      }
    }

    if (company.logo) {
      lines.push(`Logo: ${company.logo.name}`);
    }

    lines.push('');
    return lines.join('\n');
  }

  private companyToSlide(company: Company, matchConfig: any): string {
    return [
      `SLIDE: ${company.name}`,
      `Title: ${company.name}`,
      `City/Country: ${company.city}, ${company.country}`,
      `Category: ${company.categoryId}`,
      `Status: ${company.statusId}`,
      `Employees: ${company.employees}`,
      `Revenue: $${company.revenue}`,
      '',
      `Notes: ${company.description}`,
      '',
    ].join('\n');
  }

  async getExportHistory(userId?: string, limit = 20) {
    const where = userId ? { performedBy: userId } : {};
    const batches = await this.prisma.exportBatch.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    return batches.map((batch) => ({
      ...batch,
      progress: this.getProgress(batch.id),
    }));
  }

  private getProgress(batchId: string): ExportProgressDto {
    const batch = this.prisma.exportBatch.findUnique({
      where: { id: batchId },
    });

    if (!batch) {
      throw new NotFoundException(`Export batch ${batchId} not found`);
    }

    return {
      batchId,
      status: batch.status,
      recordCount: batch.recordCount || 0,
      sizeBytes: batch.sizeBytes || 0,
      percentage: 0, // Would need to track progress during export
      startedAt: batch.createdAt,
      completedAt: batch.completedAt,
    };
  }
}
