import { ApiProperty } from "@nestjs/swagger";
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsOptional,
  IsString,
} from "class-validator";

export const MAX_ENROLMENT_TARGETS = 500;

export class CreateBatchEnrollmentsDto {
  @ApiProperty({ type: [String], required: false })
  @IsArray()
  @ArrayMaxSize(MAX_ENROLMENT_TARGETS)
  @IsString({ each: true })
  @IsOptional()
  userIds?: string[];

  @ApiProperty({
    type: [String],
    required: false,
    description:
      "Email addresses of existing accounts. Unknown or malformed addresses come back in the result array, they do not fail the request.",
  })
  @IsArray()
  @ArrayMaxSize(MAX_ENROLMENT_TARGETS)
  @IsString({ each: true })
  @IsOptional()
  emails?: string[];

  @ApiProperty({ required: false })
  @IsDateString()
  @IsOptional()
  accessEndsAt?: string;
}

export class BulkEnrollmentsDto {
  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  identifiers: string[];
}
