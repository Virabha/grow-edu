import { ApiProperty } from "@nestjs/swagger";
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Min,
  MinLength,
} from "class-validator";
import { Transform, Type } from "class-transformer";

export class UpdateAssignmentDto {
  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  batchId?: string;

  @ApiProperty({ required: false })
  @IsString({ message: "title — please enter an assignment title" })
  @MinLength(1, { message: "title — assignment title cannot be empty" })
  @IsOptional()
  title?: string;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  instructions?: string;

  @ApiProperty({ enum: ["FILE", "TEXT", "LINK"], required: false })
  @IsEnum(["FILE", "TEXT", "LINK"], {
    message: "submissionType — please choose a submission type (FILE, TEXT, or LINK)",
  })
  @IsOptional()
  submissionType?: "FILE" | "TEXT" | "LINK";

  @ApiProperty({ required: false })
  @IsInt({ message: "maxMarks — maximum marks must be a whole number" })
  @Min(1, { message: "maxMarks — maximum marks must be at least 1" })
  @Type(() => Number)
  @IsOptional()
  maxMarks?: number;

  @ApiProperty({ required: false })
  @IsInt({ message: "passMarks — pass mark must be a whole number" })
  @Min(0, { message: "passMarks — pass mark cannot be negative" })
  @Type(() => Number)
  @IsOptional()
  passMarks?: number;

  @ApiProperty({ required: false })
  @Transform(({ value }) => (value === "" || value === null ? undefined : value))
  @IsDateString({}, { message: "dueAt — please enter a valid due date" })
  @IsOptional()
  dueAt?: string;

  @ApiProperty({ required: false })
  @IsBoolean()
  @IsOptional()
  allowResubmission?: boolean;

  @ApiProperty({ required: false })
  @IsBoolean()
  @IsOptional()
  isPublished?: boolean;
}
