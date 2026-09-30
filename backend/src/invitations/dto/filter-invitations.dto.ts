import { ApiPropertyOptional } from "@nestjs/swagger";
import { IsIn, IsOptional, IsString } from "class-validator";

import { PaginationDto } from "../../common/dto/pagination.dto";
import { INVITATION_STATUSES, InvitationStatus } from "../../database/schema";

export class FilterInvitationsDto extends PaginationDto {
  @ApiPropertyOptional({ enum: INVITATION_STATUSES })
  @IsOptional()
  @IsIn(INVITATION_STATUSES)
  status?: InvitationStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  batchId?: string;

  @ApiPropertyOptional({ description: "Match part of an email address" })
  @IsOptional()
  @IsString()
  search?: string;
}

export class FilterBatchInvitationsDto extends PaginationDto {
  @ApiPropertyOptional({ enum: INVITATION_STATUSES })
  @IsOptional()
  @IsIn(INVITATION_STATUSES)
  status?: InvitationStatus;

  @ApiPropertyOptional({ description: "Match part of an email address" })
  @IsOptional()
  @IsString()
  search?: string;
}
