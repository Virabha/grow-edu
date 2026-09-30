import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import {
  IsEnum,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from "class-validator";

export type BroadcastAudience = "BATCH" | "CORPORATE" | "SUB_GROUP" | "SEGMENT";

function trimmed(value: unknown): unknown {
  return typeof value === "string" ? value.trim() : value;
}

function trimmedOrUndefined(value: unknown): unknown {
  if (typeof value !== "string") return value;
  const next = value.trim();
  return next === "" ? undefined : next;
}

export class SendBroadcastDto {
  @ApiProperty({ enum: ["BATCH", "CORPORATE", "SUB_GROUP", "SEGMENT"] })
  @IsEnum(["BATCH", "CORPORATE", "SUB_GROUP", "SEGMENT"])
  audienceType: BroadcastAudience;

  @ApiPropertyOptional({
    description: "The batch, company or sub-group this is going to",
  })
  @IsOptional()
  @Transform(({ value }) => trimmedOrUndefined(value))
  @IsString()
  audienceId?: string;

  @ApiPropertyOptional({
    description:
      "Filters for a SEGMENT broadcast: role, companyId, joinedAfter. At least one is required.",
  })
  @IsOptional()
  @IsObject()
  segment?: Record<string, string>;

  @ApiProperty()
  @Transform(({ value }) => trimmed(value))
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  @MaxLength(200)
  title: string;

  @ApiProperty()
  @Transform(({ value }) => trimmed(value))
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  @MaxLength(5000)
  body: string;

  @ApiPropertyOptional({
    description:
      "An in-app path starting with / (for example /instructor/courses/<id>/edit) or an absolute https URL. Anything else is dropped.",
  })
  @IsOptional()
  @Transform(({ value }) => trimmedOrUndefined(value))
  @IsString()
  @MaxLength(500)
  link?: string;
}
