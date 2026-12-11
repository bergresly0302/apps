import { Module, forwardRef } from '@nestjs/common';
import {WebSocketGateway, WebSocketServer, SubscribeMessage, OnGatewayConnection, OnGatewayDisconnect, NamespaceDecorator} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { PrismaService } from '../common/prisma/prisma.module';

@Module({
  providers: [WsService],
  exports: [WsService],
})
export class WebSocketModule {}
