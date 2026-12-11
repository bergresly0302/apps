import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './common/prisma/prisma.module';
import { CompaniesModule } from './companies/companies.module';
import { AttachmentsModule } from './attachments/attachments.module';
import { CategoriesModule } from './categories/categories.module';
import { StatusesModule } from './statuses/statuses.module';
import { ImportsExportsModule } from './imports.exports/imports-exports.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { AuditModule } from './audit/audit.module';
import { SyncModule } from './sync/sync.module';
import { WebSocketModule } from './websocket/websocket.module';
import { NotificationsModule } from './notifications/notifications.module';
import { ReportsModule } from './reports/reports.module';
import { StorageModule } from './common/storage/storage.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    PrismaModule,
    WebSocketModule,
    CompaniesModule,
    AttachmentsModule,
    CategoriesModule,
    StatusesModule,
    ImportsExportsModule,
    AuthModule,
    UsersModule,
    AuditModule,
    SyncModule,
    NotificationsModule,
    ReportsModule,
    StorageModule,
  ],
})
export class AppModule {}
