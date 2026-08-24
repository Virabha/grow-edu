import { Global, Module } from '@nestjs/common';

import { DatabaseModule } from '../database/database.module';
import { AccountSuspensionService } from './account-suspension.service';
import { DeviceActivityService } from './device-activity.service';
import { DeviceRevocationService } from './device-revocation.service';

@Global()
@Module({
  imports: [DatabaseModule],
  providers: [
    DeviceRevocationService,
    DeviceActivityService,
    AccountSuspensionService,
  ],
  exports: [
    DeviceRevocationService,
    DeviceActivityService,
    AccountSuspensionService,
  ],
})
export class SessionIntegrityModule {}
