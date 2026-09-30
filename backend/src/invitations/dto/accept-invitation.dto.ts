import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsOptional, IsString, MaxLength, MinLength } from "class-validator";

import { INVITE_TOKEN_MIN_LENGTH } from "../invitation-token";

export class InspectInvitationDto {
  @ApiProperty()
  @IsString()
  @MinLength(INVITE_TOKEN_MIN_LENGTH)
  @MaxLength(512)
  token: string;
}

export class AcceptInvitationDto {
  @ApiProperty()
  @IsString()
  @MinLength(INVITE_TOKEN_MIN_LENGTH)
  @MaxLength(512)
  token: string;

  @ApiPropertyOptional({
    description: "Required only when the email has no account yet",
  })
  @IsOptional()
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(80)
  firstName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(80)
  lastName?: string;
}
