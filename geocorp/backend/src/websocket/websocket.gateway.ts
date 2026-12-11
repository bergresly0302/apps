import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  Namespace,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { WsService } from './ws.service';
import { PrismaService } from '../common/prisma/prisma.module';

@WebSocketGateway({
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
  },
  namespace: 'geocorp',
})
export class WebsocketGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  constructor(
    private wsService: WsService,
    private prisma: PrismaService,
  ) {
    this.wsService.setServer(this.server);
  }

  async handleConnection(client: Socket) {
    // Client is already authenticated via middleware
    const userId = client.data.userId;

    // Join user's personal room
    client.join(`user:${userId}`);

    // Subscribe to all company updates (client can filter)
    client.join('all:companies');

    // Send connection confirmation
    client.emit('connected', {
      userId,
      timestamp: new Date().toISOString(),
      connectedUsers: this.wsService.getConnectedUsersCount(),
    });

    // Send initial state for any companies the user might be interested in
    // This would be based on previous subscriptions
  }

  async handleDisconnect(client: Socket) {
    const userId = client.data.userId;
    client.leave(`user:${userId}`);
  }

  @SubscribeMessage('subscribe:company')
  async subscribeToCompany(client: Socket, companyId: string) {
    client.join(`company:${companyId}`);
    return { success: true, companyId, subscribedAt: new Date().toISOString() };
  }

  @SubscribeMessage('unsubscribe:company')
  async unsubscribeFromCompany(client: Socket, companyId: string) {
    client.leave(`company:${companyId}`);
    return { success: true, companyId, unsubscribedAt: new Date().toISOString() };
  }

  @SubscribeMessage('subscribe:all')
  async subscribeToAll(client: Socket) {
    client.join('all:companies');
    client.join('all:categories');
    client.join('all:attachments');
    return { success: true, subscribedAt: new Date().toISOString() };
  }

  @SubscribeMessage('unsubscribe:all')
  async unsubscribeFromAll(client: Socket) {
    client.leave('all:companies');
    client.leave('all:categories');
    client.leave('all:attachments');
    return { success: true, unsubscribedAt: new Date().toISOString() };
  }

  @SubscribeMessage('ping')
  async ping(client: Socket) {
    return {
      pong: true,
      timestamp: new Date().toISOString(),
      userId: client.data.userId,
    };
  }

  @SubscribeMessage('get:state')
  async getState(client: Socket) {
    const userId = client.data.userId;
    
    // Get user's pending sync count
    const pendingSync = await this.prisma.syncQueue.count({
      where: { userId, processedAt: null },
    });

    // Get user subscriptions (would be stored in a map)
    const subscriptions = {
      companies: [],
      categories: [],
    };

    return {
      userId,
      pendingSync,
      subscriptions,
      connectedAt: client.handshake.time,
    };
  }
}
