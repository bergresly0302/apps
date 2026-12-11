import { Injectable, NotImplementedError } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { ResolveConflictDto } from './dto';

@Injectable()
export class ConflictResolverService {
  constructor(private prisma: PrismaService) {}

  /**
   * Resolve a conflict between local and server data
   * 
   * Resolution strategies:
   * - 'local': Keep the local version (overwrites server)
   * - 'server': Keep the server version (discards local)
   * - 'merge': Merge both versions (takes local for specified fields)
   */
  async resolve(resolution: ResolveConflictDto): Promise<{
    success: boolean;
    strategy: string;
    mergedData?: Record<string, unknown>;
    error?: string;
  }> {
    const { conflictId, entityType, entityId, strategy, localData, serverData, mergedData, userId } = resolution;

    try {
      switch (strategy) {
        case 'local':
          return await this.applyLocal(resolution);
        case 'server':
          return await this.applyServer(resolution);
        case 'merge':
          return await this.applyMerge(resolution);
        default:
          throw new Error(`Unknown resolution strategy: ${strategy}`);
      }
    } catch (error) {
      return {
        success: false,
        strategy,
        error: error.message,
      };
    }
  }

  private async applyLocal(resolution: ResolveConflictDto): Promise<any> {
    // Apply local data to server (overwrite server)
    const updated = await this.updateEntity(
      resolution.entityType,
      resolution.entityId,
      resolution.localData as any,
    );

    // Mark conflict as resolved
    await this.prisma.syncQueue.updateMany({
      where: {
        userId: resolution.userId,
        entityType: resolution.entityType,
        entityId: resolution.entityId,
        processedAt: null,
      },
      data: { processedAt: new Date() },
    });

    return {
      success: true,
      strategy: 'local',
      mergedData: updated,
    };
  }

  private async applyServer(resolution: ResolveConflictDto): Promise<any> {
    // Server data wins, no changes needed
    // Just mark conflict as resolved
    await this.prisma.syncQueue.updateMany({
      where: {
        userId: resolution.userId,
        entityType: resolution.entityType,
        entityId: resolution.entityId,
        processedAt: null,
      },
      data: { processedAt: new Date() },
    });

    return {
      success: true,
      strategy: 'server',
      mergedData: resolution.serverData,
    };
  }

  private async applyMerge(resolution: ResolveConflictDto): Promise<any> {
    // Merge: start with server data, apply local data on top
    const serverData = resolution.serverData || {};
    const localData = resolution.localData || {};
    const mergedData = resolution.mergedData || { ...serverData, ...localData };

    const updated = await this.updateEntity(
      resolution.entityType,
      resolution.entityId,
      mergedData as any,
    );

    await this.prisma.syncQueue.updateMany({
      where: {
        userId: resolution.userId,
        entityType: resolution.entityType,
        entityId: resolution.entityId,
        processedAt: null,
      },
      data: { processedAt: new Date() },
    });

    return {
      success: true,
      strategy: 'merge',
      mergedData: updated,
    };
  }

  private async updateEntity(
    entityType: string,
    entityId: string,
    data: Record<string, unknown>,
  ): Promise<Record<string, unknown>> {
    switch (entityType) {
      case 'company':
        const company = await this.prisma.company.update({
          where: { id: entityId },
          data: data as any,
        });
        return this.toPlain(company);
      case 'category':
        const category = await this.prisma.category.update({
          where: { id: entityId },
          data: data as any,
        });
        return this.toPlain(category);
      case 'attachment':
        const attachment = await this.prisma.attachedFile.update({
          where: { id: entityId },
          data: data as any,
        });
        return this.toPlain(attachment);
      default:
        throw new Error(`Unknown entity type: ${entityType}`);
    }
  }

  private toPlain(record: any): Record<string, unknown> {
    const plain = { ...record };
    // Convert Prisma types to plain JSON
    return plain;
  }
}
