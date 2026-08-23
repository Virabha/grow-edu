import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../auth/decorators/public.decorator';
import { SettingsService } from '../settings/settings.service';

@ApiTags('public')
@Controller('public')
@Public()
export class PublicConfigController {
  constructor(private readonly settings: SettingsService) {}

  @Get('maintenance')
  @ApiOperation({ summary: 'Get current maintenance mode status' })
  async getMaintenanceStatus() {
    const group = await this.settings.getGroup('maintenance');
    return {
      enabled: group.values['enabled'] === true,
      title:
        typeof group.values['title'] === 'string'
          ? group.values['title']
          : "We'll be back soon",
      message:
        typeof group.values['message'] === 'string'
          ? group.values['message']
          : 'We are currently performing scheduled maintenance.',
      expectedBack:
        typeof group.values['expectedBack'] === 'string'
          ? group.values['expectedBack']
          : '',
    };
  }

  @Get('analytics-config')
  @ApiOperation({ summary: 'Get analytics and GTM configuration for the learner frontend' })
  async getAnalyticsConfig() {
    const [analytics, gtm] = await Promise.all([
      this.settings.getGroup('analytics'),
      this.settings.getGroup('gtm'),
    ]);
    const analyticsEnabled = analytics.values['enabled'] === true;
    const gtmEnabled = gtm.values['enabled'] === true;
    return {
      analyticsEnabled,
      ga4MeasurementId:
        analyticsEnabled && typeof analytics.values['ga4MeasurementId'] === 'string'
          ? analytics.values['ga4MeasurementId']
          : null,
      gtmEnabled,
      gtmContainerId:
        gtmEnabled && typeof gtm.values['containerId'] === 'string'
          ? gtm.values['containerId']
          : null,
    };
  }
}
