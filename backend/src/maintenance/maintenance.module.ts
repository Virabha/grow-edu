import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { MaintenanceInterceptor } from './maintenance.interceptor';
import { PublicConfigController } from './public-config.controller';

@Module({
  controllers: [PublicConfigController],
  providers: [
    { provide: APP_INTERCEPTOR, useClass: MaintenanceInterceptor },
  ],
})
export class MaintenanceModule {}
