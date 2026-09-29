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

export class CreateAssignmentDto {
  @ApiProperty()
  @IsString({ message: "title — please enter an assignment title" })
  @MinLength(1, { message: "title — assignment title cannot be empty" })
  title: string;

  @ApiProperty()
  @IsString({ message: "batchId — please select a course" })
  batchId: string;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  instructions?: string;

  @ApiProperty({ enum: ["FILE", "TEXT", "LINK"] })
  @IsEnum(["FILE", "TEXT", "LINK"], {
    message: "submissionType — please choose a submission type (FILE, TEXT, or LINK)",
  })
  submissionType: "FILE" | "TEXT" | "LINK";

  @ApiProperty({ default: 100 })
  @IsInt({ message: "maxMarks — maximum marks must be a whole number" })
  @Min(1, { message: "maxMarks — maximum marks must be at least 1" })
  @Type(() => Number)
  maxMarks: number;

  @ApiProperty({ default: 40 })
  @IsInt({ message: "passMarks — pass mark must be a whole number" })
  @Min(0, { message: "passMarks — pass mark cannot be negative" })
  @Type(() => Number)
  passMarks: number;

  @ApiProperty({ required: false })
  @Transform(({ value }) => (value === "" || value === null ? undefined : value))
  @IsDateString({}, { message: "dueAt — please enter a valid due date" })
  @IsOptional()
  dueAt?: string;

  @ApiProperty({ required: false, default: false })
  @IsBoolean()
  @IsOptional()
  allowResubmission?: boolean;

  @ApiProperty({ required: false, default: false })
  @IsBoolean()
  @IsOptional()
  isPublished?: boolean;
}
