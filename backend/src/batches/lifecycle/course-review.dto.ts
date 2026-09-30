import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from "class-validator";

export class SubmitForReviewDto {
  @ApiPropertyOptional({
    description: "A note for the reviewer explaining what changed",
  })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;

  @ApiPropertyOptional({
    description:
      "User ids to route this course to. When empty every reviewer sees it in the shared queue.",
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  reviewerIds?: string[];

  @ApiPropertyOptional({
    description:
      "Send the course back to review even though nothing changed since the reviewer asked for changes",
  })
  @IsOptional()
  @IsBoolean()
  confirmNoChanges?: boolean;
}

export class ReviewDecisionDto {
  @ApiProperty({ enum: ["APPROVE", "REQUEST_CHANGES"] })
  @IsIn(["APPROVE", "REQUEST_CHANGES"])
  decision: "APPROVE" | "REQUEST_CHANGES";

  @ApiPropertyOptional({
    description: "Required when asking for changes, so the author knows why",
  })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;

  @ApiPropertyOptional({
    description: "Publish straight away when approving",
  })
  @IsOptional()
  @IsBoolean()
  publishNow?: boolean;
}

export class SetActiveDto {
  @ApiProperty()
  @IsBoolean()
  isActive: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  reason?: string;
}

export class AssignReviewersDto {
  @ApiProperty({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  reviewerIds: string[];
}

export class WithdrawSubmissionDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(2000)
  notes?: string;
}
