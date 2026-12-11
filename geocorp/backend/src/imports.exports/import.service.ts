import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { AttachmentMatchingService } from '../attachments/attachment-matching.service';
import { WsService } from '../websocket/ws.service';
import { CreateImportBatchDto, ImportProgressDto } from './dto';
import { Company, AttachedFile } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class ImportService {
  private readonly logger = new Logger(ImportService.name);

  constructor(
    private prisma: PrismaService,
    private matching: AttachmentMatchingService,
    private ws: WsService,
  ) {}

  // ============================================================================
  // Batch Import with Progress Tracking
  // ============================================================================

  async createImportBatch(dto: CreateImportBatchDto): Promise<{
    batch: any;
    progress: ImportProgressDto;
  }> {
    const batch = await this.prisma.importBatch.create({
      data: {
        fileName: dto.fileName,
        format: dto.format,
        recordCount: dto.recordCount,
        importedCount: 0,
        updatedCount: 0,
        skippedCount: 0,
        status: 'processing',
        config: dto.config,
        performedBy: dto.performedBy,
      },
    });

    // Notify via WebSocket
    this.ws.emitToUser(dto.performedBy, 'import:started', {
      batchId: batch.id,
      fileName: dto.fileName,
      recordCount: dto.recordCount,
    });

    return { batch, progress: this.getProgress(batch.id) };
  }

  async processImport(
    batchId: string,
    rows: Array<Record<string, any>>,
    userId: string,
    onProgress?: (progress: ImportProgressDto) => void,
  ): Promise<{
    batch: any;
    imported: string[];
    updated: string[];
    skipped: string[];
    errors: Array<{ row: number; error: string; companyName?: string }>;
  }> {
    const batch = await this.prisma.importBatch.findUnique({
      where: { id: batchId },
    });

    if (!batch) {
      throw new NotFoundException(`Import batch ${batchId} not found`);
    }

    const imported: string[] = [];
    const updated: string[] = [];
    const skipped: string[] = [];
    const errors: Array<{ row: number; error: string; companyName?: string }> = [];

    const total = rows.length;
    let processed = 0;

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      try {
        const result = await this.processRow(row, batch, userId);
        
        if (result.action === 'imported') {
          imported.push(result.companyId);
          batch.importedCount++;
        } else if (result.action === 'updated') {
          updated.push(result.companyId);
          batch.updatedCount++;
        } else if (result.action === 'skipped') {
          skipped.push(result.companyId || row.name);
          batch.skippedCount++;
        }

        processed++;
        const progress = this.getProgress(batch.id);
        onProgress?.(progress);

        // Update batch progress
        await this.prisma.importBatch.update({
          where: { id: batchId },
          data: {
            importedCount: batch.importedCount,
            updatedCount: batch.updatedCount,
            skippedCount: batch.skippedCount,
          },
        });

        // Notify progress every 10 rows or at completion
        if (processed % 10 === 0 || processed === total) {
          this.ws.emitToUser(userId, 'import:progress', {
            batchId,
            processed,
            total,
            imported: imported.length,
            updated: updated.length,
            skipped: skipped.length,
            percentage: Math.round((processed / total) * 100),
          });
        }
      } catch (error) {
        errors.push({
          row: i + 1,
          error: error.message,
          companyName: row.name,
        });
      }
    }

    // Finalize batch
    await this.prisma.importBatch.update({
      where: { id: batchId },
      data: {
        status: 'completed',
        completedAt: new Date(),
        importedCount: batch.importedCount,
        updatedCount: batch.updatedCount,
        skippedCount: batch.skippedCount,
      },
    });

    // Notify completion
    this.ws.emitToUser(userId, 'import:completed', {
      batchId,
      imported: imported.length,
      updated: updated.length,
      skipped: skipped.length,
      errors: errors.length,
    });

    return { batch, imported, updated, skipped, errors };
  }

  private async processRow(
    row: Record<string, any>,
    batch: any,
    userId: string,
  ): Promise<{ action: 'imported' | 'updated' | 'skipped'; companyId?: string }> {
    if (!row.name || !row.city) {
      throw new Error('Name and city are required');
    }

    // Check for existing company by ID
    let existing = null;
    if (row.id) {
      existing = await this.prisma.company.findUnique({
        where: { id: row.id },
      });
    }

    // If no ID match, check by name + city
    if (!existing) {
      existing = await this.prisma.company.findFirst({
        where: {
          name: row.name,
          city: row.city,
          archived: false,
        },
      });
    }

    if (existing && batch.config?.skipDuplicates) {
      return { action: 'skipped', companyId: existing.id };
    }

    if (existing) {
      // Update existing company
      await this.prisma.company.update({
        where: { id: existing.id },
        data: this.rowToCompanyData(row, existing),
      });
      return { action: 'updated', companyId: existing.id };
    } else {
      // Create new company
      const company = await this.prisma.company.create({
        data: this.rowToCompanyData(row, null),
      });
      return { action: 'imported', companyId: company.id };
    }
  }

  private rowToCompanyData(row: Record<string, any>, existing: Company | null): Record<string, any> {
    const data: Record<string, any> = {
      name: row.name,
      summary: row.summary || '',
      description: row.description || '',
      city: row.city,
      country: row.country || '',
      region: row.region || '',
      address: row.address || '',
      governorate: row.governorate || '',
      lat: row.lat != null ? row.lat : null,
      lng: row.lng != null ? row.lng : null,
      email: row.email || '',
      phone: row.phone || '',
      website: row.website || '',
      ipAddress: row.ipAddress || '',
      username: row.username || '',
      port: row.port || '',
      password: row.password || '',
      note: row.note || '',
      number: row.number || '',
      serialNumber: row.serialNumber || '',
      registerCode: row.registerCode || '',
      employees: row.employees != null ? row.employees : 0,
      revenue: row.revenue != null ? row.revenue : 0,
      categoryId: row.categoryId || 'technology',
      statusId: row.statusId || 'active',
      importance: row.importance || '',
      type: row.type || '',
      tags: row.tags || [],
      customFields: row.customFields || {},
      createdBy: 'import',
      updatedBy: 'import',
    };

    // Don't overwrite fields that are not in the import
    if (existing) {
      // Merge custom fields
      data.customFields = { ...existing.customFields, ...data.customFields };
      // Merge tags
      data.tags = [...new Set([...existing.tags, ...data.tags])];
    }

    return data;
  }

  private getProgress(batchId: string): ImportProgressDto {
    const batch = this.prisma.importBatch.findUnique({
      where: { id: batchId },
    });

    if (!batch) {
      throw new NotFoundException(`Import batch ${batchId} not found`);
    }

    const total = batch.recordCount || 1;
    return {
      batchId,
      status: batch.status,
      processed: (batch.importedCount || 0) + (batch.updatedCount || 0) + (batch.skippedCount || 0),
      total: batch.recordCount,
      imported: batch.importedCount || 0,
      updated: batch.updatedCount || 0,
      skipped: batch.skippedCount || 0,
      percentage: batch.recordCount > 0
        ? Math.round(((batch.importedCount || 0) + (batch.updatedCount || 0) + (batch.skippedCount || 0)) / batch.recordCount * 100)
        : 0,
      errorMessage: batch.errorMessage,
      startedAt: batch.createdAt,
      completedAt: batch.completedAt,
    };
  }

  async getImportBatch(batchId: string) {
    const batch = await this.prisma.importBatch.findUnique({
      where: { id: batchId },
      include: {
        companies: {
          take: 10,
        },
      },
    });

    if (!batch) {
      throw new NotFoundException(`Import batch ${batchId} not found`);
    }

    return {
      ...batch,
      progress: this.getProgress(batchId),
    };
  }

  async getImportHistory(userId?: string, limit = 20) {
    const where = userId ? { performedBy: userId } : {};
    const batches = await this.prisma.importBatch.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    return batches.map((batch) => ({
      ...batch,
      progress: this.getProgress(batch.id),
    }));
  }
}
