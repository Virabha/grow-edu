import { Module } from "@nestjs/common";

import { PerTokenThrottlerGuard } from "../auth/guards/per-token-throttler.guard";
import { AppConfigModule } from "../config/config.module";
import { BatchesModule } from "../batches/batches.module";
import { DatabaseModule } from "../database/database.module";
import { EmailModule } from "../email/email.module";
import { BatchInvitationsController } from "./batch-invitations.controller";
import { InvitationsController } from "./invitations.controller";
import { InvitationsService } from "./invitations.service";

@Module({
  imports: [AppConfigModule, DatabaseModule, EmailModule, BatchesModule],
  controllers: [InvitationsController, BatchInvitationsController],
  providers: [InvitationsService, PerTokenThrottlerGuard],
  exports: [InvitationsService],
})
export class InvitationsModule {}
