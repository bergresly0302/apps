import { Module, forwardRef } from '@nestjs/common';
import { AttachmentsController } from './attachments.controller';
import { AttachmentsService } from './attachments.service';
import { AttachmentMatchingService } from './attachment-matching.service';
import { PrismaModule } from '../common/prisma/prisma.module';
import { CompaniesModule } from '../companies/companies.module';

@Module({
  imports: [
    PrismaModule,
    forwardRef(() => CompaniesModule),
  ],
  controllers: [AttachmentsController],
  providers: [AttachmentsService, AttachmentMatchingService],
  exports: [AttachmentsService, AttachmentMatchingService],
})
export class AttachmentsModule {}
