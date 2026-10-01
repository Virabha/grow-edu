import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";

import { Public } from "../auth/decorators/public.decorator";
import { Roles, UserRole } from "../auth/decorators/roles.decorator";
import { PerTokenThrottlerGuard } from "../auth/guards/per-token-throttler.guard";
import {
  AcceptInvitationDto,
  InspectInvitationDto,
} from "./dto/accept-invitation.dto";
import { FilterInvitationsDto } from "./dto/filter-invitations.dto";
import { InvitationsService } from "./invitations.service";

@ApiTags("invitations")
@Controller("invitations")
export class InvitationsController {
  constructor(private readonly invitations: InvitationsService) {}

  @ApiOperation({ summary: "Read an invitation from its emailed link" })
  @Public()
  @Throttle({ default: { ttl: 60_000, limit: 60 } })
  @Get("accept")
  inspect(@Query() query: InspectInvitationDto) {
    return this.invitations.inspect(query.token);
  }

  @ApiOperation({
    summary: "Accept an invitation, creating the account if it is new",
  })
  @Public()
  @Throttle({ default: { ttl: 60_000, limit: 30 } })
  @UseGuards(PerTokenThrottlerGuard)
  @HttpCode(HttpStatus.OK)
  @Post("accept")
  accept(@Body() dto: AcceptInvitationDto) {
    return this.invitations.accept(dto);
  }

  @ApiOperation({ summary: "List invitations across batches (admin)" })
  @ApiBearerAuth()
  @Roles(UserRole.PLATFORM_ADMIN)
  @Get()
  list(@Query() query: FilterInvitationsDto) {
    return this.invitations.list(query);
  }

  @ApiOperation({ summary: "Send an invitation again and refresh its expiry" })
  @ApiBearerAuth()
  @Roles(UserRole.PLATFORM_ADMIN)
  @Throttle({ default: { ttl: 60_000, limit: 20 } })
  @HttpCode(HttpStatus.OK)
  @Post(":invitationId/resend")
  resend(@Param("invitationId") invitationId: string) {
    return this.invitations.resend(invitationId);
  }

  @ApiOperation({ summary: "Revoke a pending invitation" })
  @ApiBearerAuth()
  @Roles(UserRole.PLATFORM_ADMIN)
  @HttpCode(HttpStatus.OK)
  @Post(":invitationId/revoke")
  revoke(@Param("invitationId") invitationId: string) {
    return this.invitations.revoke(invitationId);
  }

  @ApiOperation({ summary: "Rotate the token and return the accept URL (no email sent)" })
  @ApiBearerAuth()
  @Roles(UserRole.PLATFORM_ADMIN)
  @Throttle({ default: { ttl: 60_000, limit: 20 } })
  @HttpCode(HttpStatus.OK)
  @Post(":invitationId/get-link")
  getLink(@Param("invitationId") invitationId: string) {
    return this.invitations.getLink(invitationId);
  }
}
