import { ApiProperty } from "@nestjs/swagger";
import { IsIn, IsOptional, IsString, IsUrl } from "class-validator";

export const ASSIGNMENT_SUBMISSION_TYPES = ["FILE", "TEXT", "LINK"] as const;

export type AssignmentSubmissionType =
  (typeof ASSIGNMENT_SUBMISSION_TYPES)[number];

export class SubmitAssignmentDto {
  @ApiProperty({
    required: false,
    enum: ASSIGNMENT_SUBMISSION_TYPES,
    description:
      "Which kind of answer this payload carries. Defaults to the shape of the payload, then to the assignment's configured type.",
  })
  @IsIn(ASSIGNMENT_SUBMISSION_TYPES)
  @IsOptional()
  submissionType?: AssignmentSubmissionType;

  @ApiProperty({
    required: false,
    description: "File key from /files/upload (required when submissionType is FILE)",
  })
  @IsString()
  @IsOptional()
  fileKey?: string;

  @ApiProperty({
    required: false,
    description: "Written answer (required when submissionType is TEXT)",
  })
  @IsString()
  @IsOptional()
  textAnswer?: string;

  @ApiProperty({
    required: false,
    description: "External URL (required when submissionType is LINK)",
  })
  @IsUrl()
  @IsOptional()
  linkUrl?: string;
}
