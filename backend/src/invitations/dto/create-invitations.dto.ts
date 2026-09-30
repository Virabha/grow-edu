import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from "class-validator";

import { UserRole } from "../../auth/decorators/roles.decorator";

export const MAX_EMAILS_PER_REQUEST = 200;

export class CreateInvitationsDto {
  @ApiProperty({ type: [String], description: "Email addresses to invite" })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(MAX_EMAILS_PER_REQUEST)
  @IsString({ each: true })
  emails: string[];

  @ApiPropertyOptional({ enum: UserRole, default: UserRole.LEARNER })
  @IsOptional()
  @IsEnum(UserRole)
  role?: UserRole;

  @ApiPropertyOptional({
    description: "How many days the invitation stays valid",
    minimum: 1,
    maximum: 90,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(90)
  expiresInDays?: number;
}
