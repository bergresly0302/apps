import { Module, forwardRef } from '@nestjs/common';
import { SyncController } from './sync.controller';
import { SyncService } from './sync.service';
import { ConflictResolverService } from './conflict-resolver.service';
import { PrismaModule } from '../common/prisma/prisma.module';
import { CompaniesModule } from '../companies/companies.module';
import { AttachmentsModule } from '../attachments/attachments.module';
import { AuditModule } from '../audit/audit.module';
import { WebSocketModule } from '../websocket/websocket.module';

@Module({
  imports: [
    PrismaModule,
    forwardRef(() => CompaniesModule),
    forwardRef(() => AttachmentsModule),
    forwardRef(() => AuditModule),
    WebSocketModule,
  ],
  controllers: [SyncController],
  providers: [SyncService, ConflictResolverService],
  exports: [SyncService, ConflictResolverService],
})
export class SyncModule {}
