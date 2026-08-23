import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { AuthModule } from '../auth/auth.module';
import { MaintenanceInterceptor } from './maintenance.interceptor';
import { PublicConfigController } from './public-config.controller';

@Module({
  imports: [AuthModule],
  controllers: [PublicConfigController],
  providers: [
    { provide: APP_INTERCEPTOR, useClass: MaintenanceInterceptor },
  ],
})
export class MaintenanceModule {}
