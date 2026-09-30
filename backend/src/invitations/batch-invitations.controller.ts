import { Body, Controller, Get, Param, Post, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";

import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { Roles, UserRole } from "../auth/decorators/roles.decorator";
import { CreateInvitationsDto } from "./dto/create-invitations.dto";
import { FilterBatchInvitationsDto } from "./dto/filter-invitations.dto";
import { InvitationsService } from "./invitations.service";

@ApiTags("invitations")
@ApiBearerAuth()
@Controller("batches/:batchId/invitations")
export class BatchInvitationsController {
  constructor(private readonly invitations: InvitationsService) {}

  @ApiOperation({
    summary: "Invite email addresses to a batch, one result per address",
  })
  @Roles(UserRole.PLATFORM_ADMIN)
  @Post()
  create(
    @Param("batchId") batchId: string,
    @Body() dto: CreateInvitationsDto,
    @CurrentUser() user: { userId: string },
  ) {
    return this.invitations.createMany(batchId, dto, user.userId);
  }

  @ApiOperation({ summary: "List the invitations issued for a batch" })
  @Roles(UserRole.PLATFORM_ADMIN)
  @Get()
  list(
    @Param("batchId") batchId: string,
    @Query() query: FilterBatchInvitationsDto,
  ) {
    return this.invitations.listForBatch(batchId, query);
  }
}
