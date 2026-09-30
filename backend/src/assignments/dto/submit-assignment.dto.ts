import { ApiProperty } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import {
  IsIn,
  IsOptional,
  IsString,
  IsUrl,
  registerDecorator,
  ValidationArguments,
  ValidationOptions,
} from "class-validator";

export const ASSIGNMENT_SUBMISSION_TYPES = ["FILE", "TEXT", "LINK"] as const;

export type AssignmentSubmissionType =
  (typeof ASSIGNMENT_SUBMISSION_TYPES)[number];

const FOREIGN_FIELD_MESSAGE: Record<AssignmentSubmissionType, string> = {
  FILE: "a file upload",
  TEXT: "a written answer",
  LINK: "a link",
};

function BlankToUndefined() {
  return Transform(({ value }) => {
    if (typeof value !== "string") return value;
    const trimmed = value.trim();
    return trimmed === "" ? undefined : trimmed;
  });
}

function OnlyForSubmissionType(
  owner: AssignmentSubmissionType,
  options?: ValidationOptions,
) {
  return function (target: object, propertyName: string) {
    registerDecorator({
      name: "onlyForSubmissionType",
      target: target.constructor,
      propertyName,
      options,
      validator: {
        validate(value: unknown, args: ValidationArguments) {
          const declared = (args.object as SubmitAssignmentDto).submissionType;
          if (declared === undefined || declared === null) return true;
          if (declared === owner) return true;
          return value === undefined || value === null || value === "";
        },
        defaultMessage(args: ValidationArguments) {
          const declared = (args.object as SubmitAssignmentDto)
            .submissionType as AssignmentSubmissionType;
          return `${args.property} — this submission is ${FOREIGN_FIELD_MESSAGE[declared]}, so ${args.property} must not be sent`;
        },
      },
    });
  };
}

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
  @OnlyForSubmissionType("FILE")
  @IsString()
  @IsOptional()
  @BlankToUndefined()
  fileKey?: string;

  @ApiProperty({
    required: false,
    description: "Written answer (required when submissionType is TEXT)",
  })
  @OnlyForSubmissionType("TEXT")
  @IsString()
  @IsOptional()
  @BlankToUndefined()
  textAnswer?: string;

  @ApiProperty({
    required: false,
    description: "External URL (required when submissionType is LINK)",
  })
  @OnlyForSubmissionType("LINK")
  @IsUrl()
  @IsOptional()
  @BlankToUndefined()
  linkUrl?: string;
}
