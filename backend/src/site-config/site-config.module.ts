import { Global, Module } from '@nestjs/common';
import { SiteConfigController } from './site-config.controller';
import { SiteConfigService } from './site-config.service';
import { RevalidationService } from './revalidation.service';

@Global()
@Module({
  controllers: [SiteConfigController],
  providers: [SiteConfigService, RevalidationService],
  exports: [SiteConfigService, RevalidationService],
})
export class SiteConfigModule {}
