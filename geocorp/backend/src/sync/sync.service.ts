import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { ConflictResolverService } from './conflict-resolver.service';
import { WsService } from '../websocket/ws.service';
import { CreateSyncQueueDto, ResolveConflictDto } from './dto';

@Injectable()
export class SyncService {
  private readonly logger = new Logger(SyncService.name);

  constructor(
    private prisma: PrismaService,
    private conflictResolver: ConflictResolverService,
    private ws: WsService,
  ) {}

  // ============================================================================
  // Sync Queue Management
  // ============================================================================

  async enqueueSync(queueItem: CreateSyncQueueDto) {
    const item = await this.prisma.syncQueue.create({
      data: {
        userId: queueItem.userId,
        entityType: queueItem.entityType,
        entityId: queueItem.entityId,
        operation: queueItem.operation,
        data: queueItem.data,
      },
    });

    this.logger.debug(`Sync queued: ${item.id} for ${queueItem.entityType}:${queueItem.entityId}`);

    // Notify via WebSocket
    this.ws.emitToUser(queueItem.userId, 'sync:queued', {
      id: item.id,
      entityType: queueItem.entityType,
      entityId: queueItem.entityId,
      operation: queueItem.operation,
      queuedAt: item.createdAt,
    });

    return item;
  }

  async processQueue(userId?: string) {
    const where = userId ? { userId, processedAt: null } : { processedAt: null };
    const items = await this.prisma.syncQueue.findMany({
      where,
      orderBy: { createdAt: 'asc' },
      take: 100,
    });

    const results = {
      processed: 0,
      failed: 0,
      errors: [] as string[],
    };

    for (const item of items) {
      try {
        await this.processSyncItem(item);
        results.processed++;
      } catch (error) {
        results.failed++;
        results.errors.push(`${item.id}: ${error.message}`);
        await this.prisma.syncQueue.update({
          where: { id: item.id },
          data: {
            processedAt: new Date(),
            errorMessage: error.message,
          },
        });
      }
    }

    this.logger.log(`Sync processed: ${results.processed} succeeded, ${results.failed} failed`);

    // Notify via WebSocket
    if (userId) {
      this.ws.emitToUser(userId, 'sync:processed', results);
    }

    return results;
  }

  private async processSyncItem(item: {
    id: string;
    userId: string;
    entityType: string;
    entityId: string;
    operation: string;
    data: Record<string, unknown>;
  }) {
    switch (item.entityType) {
      case 'company':
        return this.processCompanySync(item);
      case 'attachment':
        return this.processAttachmentSync(item);
      case 'category':
        return this.processCategorySync(item);
      default:
        throw new Error(`Unknown entity type: ${item.entityType}`);
    }
  }

  private async processCompanySync(item: {
    id: string;
    entityId: string;
    operation: string;
    data: Record<string, unknown>;
  }) {
    if (item.operation === 'delete') {
      await this.prisma.company.delete({ where: { id: item.entityId } });
    } else {
      await this.prisma.company.update({
        where: { id: item.entityId },
        data: item.data as any,
      });
    }

    await this.prisma.syncQueue.update({
      where: { id: item.id },
      data: { processedAt: new Date() },
    });

    // Notify via WebSocket
    this.ws.emitToAll('company:updated', {
      id: item.entityId,
      operation: item.operation,
      updatedAt: new Date(),
    });
  }

  private async processAttachmentSync(item: {
    id: string;
    entityId: string;
    operation: string;
    data: Record<string, unknown>;
  }) {
    // Handle attachment sync (deletions, etc.)
    if (item.operation === 'delete') {
      // Delete attachment file and record
      const attachment = await this.prisma.attachedFile.findUnique({
        where: { id: item.entityId },
      });
      if (attachment) {
        // Delete file from disk if local storage
        const fs = await import('fs');
        if (fs.existsSync(attachment.path)) {
          fs.unlinkSync(attachment.path);
        }
        await this.prisma.attachedFile.delete({ where: { id: item.entityId } });
      }
    }

    await this.prisma.syncQueue.update({
      where: { id: item.id },
      data: { processedAt: new Date() },
    });

    this.ws.emitToAll('attachment:updated', {
      id: item.entityId,
      companyId: item.entityId, // Would be in data in real implementation
      operation: item.operation,
    });
  }

  private async processCategorySync(item: {
    id: string;
    entityId: string;
    operation: string;
    data: Record<string, unknown>;
  }) {
    if (item.operation === 'delete') {
      await this.prisma.category.delete({ where: { id: item.entityId } });
    } else {
      await this.prisma.category.update({
        where: { id: item.entityId },
        data: item.data as any,
      });
    }

    await this.prisma.syncQueue.update({
      where: { id: item.id },
      data: { processedAt: new Date() },
    });

    this.ws.emitToAll('category:updated', {
      id: item.entityId,
      operation: item.operation,
    });
  }

  // ============================================================================
  // Conflict Resolution
  // ============================================================================

  async detectConflicts(localChanges: Array<{
    entityType: string;
    entityId: string;
    operation: string;
    data: Record<string, unknown>;
    localUpdatedAt: string;
  }>) {
    const conflicts = [];

    for (const change of localChanges) {
      const serverRecord = await this.getServerRecord(change.entityType, change.entityId);
      
      if (serverRecord) {
        const serverUpdatedAt = new Date(serverRecord.updatedAt).getTime();
        const localUpdatedAt = new Date(change.localUpdatedAt).getTime();

        // Conflict if server was updated after local change
        if (serverUpdatedAt > localUpdatedAt) {
          conflicts.push({
            entityType: change.entityType,
            entityId: change.entityId,
            localData: change.data,
            serverData: this.recordToPlain(serverRecord),
            localUpdatedAt: change.localUpdatedAt,
            serverUpdatedAt: serverRecord.updatedAt,
            status: 'conflict',
          });
        }
      }
    }

    return conflicts;
  }

  async getServerRecord(entityType: string, entityId: string) {
    switch (entityType) {
      case 'company':
        return this.prisma.company.findUnique({ where: { id: entityId } });
      case 'category':
        return this.prisma.category.findUnique({ where: { id: entityId } });
      case 'attachment':
        return this.prisma.attachedFile.findUnique({ where: { id: entityId } });
      default:
        return null;
    }
  }

  private recordToPlain(record: any): Record<string, unknown> {
    if (!record) return {};
    const plain = { ...record };
    delete plain.id;
    delete plain.createdAt;
    delete plain.updatedAt;
    return plain;
  }

  async resolveConflict(resolution: ResolveConflictDto) {
    const result = await this.conflictResolver.resolve(resolution);

    // Notify via WebSocket
    this.ws.emitToUser(resolution.userId, 'conflict:resolved', {
      conflictId: resolution.conflictId,
      resolution: result,
    });

    return result;
  }

  async getPendingSyncCount(userId: string) {
    const count = await this.prisma.syncQueue.count({
      where: { userId, processedAt: null },
    });
    return { count };
  }

  async getSyncHistory(userId: string, limit = 50) {
    const items = await this.prisma.syncQueue.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    return items.map((item) => ({
      id: item.id,
      entityType: item.entityType,
      entityId: item.entityId,
      operation: item.operation,
      status: item.processedAt ? 'processed' : 'pending',
      createdAt: item.createdAt,
      processedAt: item.processedAt,
      errorMessage: item.errorMessage,
    }));
  }
}
