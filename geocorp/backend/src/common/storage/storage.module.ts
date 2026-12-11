import { Module } from '@nestjs/common';
import { StorageService } from './s3.storage';

@Module({
  providers: [StorageService],
  exports: [StorageService],
})
export class StorageModule {}
