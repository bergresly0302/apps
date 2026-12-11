import { Module, forwardRef } from '@nestjs/common';
import { ImportsExportsController } from './imports-exports.controller';
import { ImportService } from './import.service';
import { ExportService } from './export.service';
import { PrismaModule } from '../common/prisma/prisma.module';
import { AttachmentsModule } from '../attachments/attachments.module';
import { WebSocketModule } from '../websocket/websocket.module';

@Module({
  imports: [
    PrismaModule,
    forwardRef(() => AttachmentsModule),
    WebSocketModule,
  ],
  controllers: [ImportsExportsController],
  providers: [ImportService, ExportService],
  exports: [ImportService, ExportService],
})
export class ImportsExportsModule {}
