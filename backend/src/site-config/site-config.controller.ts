import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../auth/decorators/public.decorator';
import { SiteConfigService } from './site-config.service';

@ApiTags('public')
@Controller('public')
@Public()
export class SiteConfigController {
  constructor(private readonly siteConfig: SiteConfigService) {}

  @Get('site-config')
  @ApiOperation({
    summary:
      'Public site chrome: whitelisted settings, navigation menus, brands and social links',
  })
  getSiteConfig() {
    return this.siteConfig.getSiteConfig();
  }
}
