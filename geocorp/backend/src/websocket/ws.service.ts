import { Injectable, Logger } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { PrismaService } from '../common/prisma/prisma.service';

@Injectable()
export class WsService {
  private readonly logger = new Logger(WsService.name);
  private io: Server | null = null;
  private userSockets: Map<string, Set<string>> = new Map(); // userId -> Set of socketIds

  setServer(io: Server) {
    this.io = io;
    this.io.use(this.authenticate.bind(this));
    this.io.on('connection', this.handleConnection.bind(this));
    this.io.on('disconnect', this.handleDisconnect.bind(this));
  }

  private async authenticate(socket: Socket, next: (err?: Error) => void) {
    const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.split(' ')[1];
    
    if (!token) {
      return next(new Error('Authentication required'));
    }

    // Validate token and get userId
    // In production, verify JWT here
    const userId = this.extractUserIdFromToken(token);
    
    if (!userId) {
      return next(new Error('Invalid token'));
    }

    socket.data.userId = userId;
    socket.data.token = token;
    next();
  }

  private extractUserIdFromToken(token: string): string | null {
    // Placeholder - in production, verify JWT and extract userId
    // For now, extract from token format: "user-{userId}"
    if (token.startsWith('user-')) {
      return token.substring(5);
    }
    return null;
  }

  private handleConnection(socket: Socket) {
    const userId = socket.data.userId;
    if (userId) {
      if (!this.userSockets.has(userId)) {
        this.userSockets.set(userId, new Set());
      }
      this.userSockets.get(userId)!.add(socket.id);
      
      this.logger.debug(`User ${userId} connected: ${socket.id}. Total: ${this.userSockets.get(userId).size}`);
    }
  }

  private handleDisconnect(socket: Socket) {
    const userId = socket.data.userId;
    if (userId && this.userSockets.has(userId)) {
      this.userSockets.get(userId)!.delete(socket.id);
      
      if (this.userSockets.get(userId)!.size === 0) {
        this.userSockets.delete(userId);
      }
      
      this.logger.debug(`User ${userId} disconnected: ${socket.id}`);
    }
  }

  /**
   * Emit event to a specific user (all their connected sockets)
   */
  emitToUser(userId: string, event: string, data: any) {
    const sockets = this.userSockets.get(userId);
    if (sockets && this.io) {
      sockets.forEach((socketId) => {
        const socket = this.io!.sockets.sockets.get(socketId);
        if (socket) {
          socket.emit(event, data);
        }
      });
    }
  }

  /**
   * Emit event to all connected clients
   */
  emitToAll(event: string, data: any) {
    if (this.io) {
      this.io.emit(event, data);
    }
  }

  /**
   * Emit event to users in a specific company room
   */
  emitToCompany(companyId: string, event: string, data: any) {
    if (this.io) {
      this.io.to(`company:${companyId}`).emit(event, data);
    }
  }

  /**
   * Join a company room
   */
  joinCompanyRoom(socket: Socket, companyId: string) {
    socket.join(`company:${companyId}`);
    this.logger.debug(`Socket ${socket.id} joined company room ${companyId}`);
  }

  /**
   * Leave a company room
   */
  leaveCompanyRoom(socket: Socket, companyId: string) {
    socket.leave(`company:${companyId}`);
    this.logger.debug(`Socket ${socket.id} left company room ${companyId}`);
  }

  /**
   * Get the number of connected users
   */
  getConnectedUsersCount(): number {
    return this.userSockets.size;
  }

  /**
   * Get the number of connected sockets for a user
   */
  getUserData(userId: string): { sockets: number; active: boolean } {
    const sockets = this.userSockets.get(userId);
    return {
      sockets: sockets?.size || 0,
      active: !!sockets && sockets.size > 0,
    };
  }

  /**
   * Broadcast company changes to all relevant clients
   */
  broadcastCompanyChange(companyId: string, change: {
    operation: 'created' | 'updated' | 'deleted' | 'archived' | 'restored';
    data?: any;
  }) {
    this.emitToCompany(companyId, 'company:change', {
      companyId,
      ...change,
      timestamp: new Date().toISOString(),
    });

    // Also emit to users who might have this company in their lists
    this.emitToAll('registry:change', {
      companyId,
      ...change,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Broadcast attachment changes
   */
  broadcastAttachmentChange(companyId: string, change: {
    operation: 'added' | 'removed' | 'updated';
    attachmentId?: string;
    type?: 'photo' | 'logo' | 'document';
  }) {
    this.emitToCompany(companyId, 'attachment:change', {
      companyId,
      ...change,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Send notification to user
   */
  sendNotification(userId: string, notification: {
    id: string;
    title: string;
    body: string;
    type?: 'info' | 'success' | 'warning' | 'error';
    action?: { label: string; url: string };
  }) {
    this.emitToUser(userId, 'notification:new', notification);
  }
}
