import { Module } from '@nestjs/common';
import { StorageService } from './storage.service';
import { StorageController } from './storage.controller';
import { BunnyUploadService } from './bunny-upload.service';

@Module({
  controllers: [StorageController],
  providers: [StorageService, BunnyUploadService],
  exports: [StorageService, BunnyUploadService],
})
export class StorageModule {}

