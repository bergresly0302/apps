import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { WsService } from '../websocket/ws.service';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private prisma: PrismaService,
    private ws: WsService,
  ) {}

  async createNotification(dto: {
    userId: string;
    title: string;
    body: string;
    type?: 'info' | 'success' | 'warning' | 'error';
    action?: { label: string; url: string; actionType: string };
    targetType?: string;
    targetId?: string;
  }) {
    const notification = await this.prisma.auditEntry.create({
      data: {
        actorName: 'system',
        action: 'notification:created',
        targetType: 'notification',
        targetId: `notif-${Date.now()}`,
        details: {
          ...dto,
          createdAt: new Date().toISOString(),
        },
      },
    });

    // Send via WebSocket
    this.ws.sendNotification(dto.userId, {
      id: notification.targetId,
      title: dto.title,
      body: dto.body,
      type: dto.type || 'info',
      action: dto.action,
    });

    return notification;
  }

  async getNotifications(userId: string, unreadOnly = false) {
    const where = {
      targetType: 'notification',
      ...(unreadOnly ? { details: { path: 'read', equals: false } } : {}),
    };

    const notifications = await this.prisma.auditEntry.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    return notifications.map((n) => ({
      id: n.targetId,
      title: (n.details as any)?.title || '',
      body: (n.details as any)?.body || '',
      type: (n.details as any)?.type || 'info',
      action: (n.details as any)?.action,
      read: !!(n.details as any)?.read,
      createdAt: n.createdAt,
    });
  }

  async markAsRead(notificationId: string, userId: string) {
    await this.prisma.auditEntry.updateMany({
      where: {
        targetType: 'notification',
        targetId: notificationId,
        details: {
          path: 'userId',
          equals: userId,
        },
      },
      data: {
        details: {
          increment: {
            read: 1,
          },
        },
      },
    });

    // Notify via WebSocket
    this.ws.emitToUser(userId, 'notification:read', {
      notificationId,
      readAt: new Date().toISOString(),
    });
  }

  async markAllAsRead(userId: string) {
    // Would need a more sophisticated approach for marking all as read
    const notifications = await this.getNotifications(userId, true);
    
    for (const notification of notifications) {
      await this.markAsRead(notification.id, userId);
    }

    return { count: notifications.length };
  }

  async getUnreadCount(userId: string) {
    // Count unread notifications
    const count = await this.prisma.auditEntry.count({
      where: {
        targetType: 'notification',
        details: {
          path: 'read',
          equals: false,
        },
      },
    });

    return { count };
  }

  async sendImportCompleteNotification(userId: string, importResult: {
    imported: number;
    updated: number;
    skipped: number;
    errors: number;
    fileName: string;
  }) {
    const title = 'Import Complete';
    const body = `Import of ${importResult.fileName} completed: ${importResult.imported} imported, ${importResult.updated} updated, ${importResult.skipped} skipped.`;
    
    await this.createNotification({
      userId,
      title,
      body,
      type: importResult.errors > 0 ? 'warning' : 'success',
      action: {
        label: 'View Details',
        url: `/imports/${importResult.fileName}`,
        actionType: 'navigate',
      },
    });
  }

  async sendExportCompleteNotification(userId: string, exportResult: {
    fileName: string;
    format: string;
    recordCount: number;
    sizeBytes: number;
  }) {
    const title = 'Export Complete';
    const body = `Export ${exportResult.fileName} (${exportResult.format}) completed: ${exportResult.recordCount} records, ${(exportResult.sizeBytes / 1024).toFixed(1)} KB.`;

    await this.createNotification({
      userId,
      title,
      body,
      type: 'success',
      action: {
        label: 'Download',
        url: `/exports/${exportResult.fileName}`,
        actionType: 'download',
      },
    });
  }
}
