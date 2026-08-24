import { Global, Module } from '@nestjs/common';
import { SiteConfigController } from './site-config.controller';
import { SiteConfigService } from './site-config.service';
import { RevalidationService } from './revalidation.service';
import { ContentBlocksModule } from '../content-blocks/content-blocks.module';

@Global()
@Module({
  imports: [ContentBlocksModule],
  controllers: [SiteConfigController],
  providers: [SiteConfigService, RevalidationService],
  exports: [SiteConfigService, RevalidationService],
})
export class SiteConfigModule {}
