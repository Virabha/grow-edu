import { ApiProperty } from "@nestjs/swagger";
import { Type } from "class-transformer";
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  MinLength,
  Validate,
  ValidateIf,
  ValidateNested,
} from "class-validator";
import type {
  ValidationArguments,
  ValidatorConstraintInterface,
} from "class-validator";
import { ValidatorConstraint } from "class-validator";

@ValidatorConstraint({ name: "compareAtAbovePrice" })
export class CompareAtAbovePriceConstraint
  implements ValidatorConstraintInterface
{
  validate(compareAtPrice: unknown, args: ValidationArguments): boolean {
    if (typeof compareAtPrice !== "number") return true;
    const price = (args.object as { price?: unknown }).price;
    if (typeof price !== "number") return true;
    if (price === 0) return false;
    return compareAtPrice > price;
  }

  defaultMessage(args: ValidationArguments): string {
    const price = (args.object as { price?: unknown }).price;
    if (price === 0) {
      return "A free course cannot have a compare-at price";
    }
    return "compareAtPrice must be higher than price";
  }
}
import { AssignInstructorDto } from "./batch-content.dto";
import type { RichDocument } from "../../database/schema/batches";

export class CourseFaqEntryDto {
  @ApiProperty()
  @IsString()
  @MinLength(1)
  question: string;

  @ApiProperty()
  @IsString()
  @MinLength(1)
  answer: string;
}

export class CreateBatchDto {
  @ApiProperty()
  @IsString()
  @MinLength(1)
  title: string;

  @ApiProperty()
  @IsString()
  @MinLength(1)
  slug: string;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({
    required: false,
    description: "Rich document for the course description",
  })
  @IsArray()
  @IsOptional()
  @Type(() => Object)
  descriptionRich?: RichDocument;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  shortDescription?: string;

  @ApiProperty({ required: false, description: "e.g. NEET 2026, JEE Main 2026" })
  @IsString()
  @IsOptional()
  targetExam?: string;

  @ApiProperty({ default: "English" })
  @IsString()
  @IsOptional()
  language?: string;

  @ApiProperty({ required: false, description: "File key from /files/upload" })
  @IsString()
  @IsOptional()
  thumbnail?: string;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  bannerImage?: string;

  @ApiProperty({ default: 0, required: false })
  @IsNumber()
  @Min(0)
  @IsOptional()
  price?: number;

  @ApiProperty({ required: false })
  @IsNumber()
  @Min(0)
  @IsOptional()
  @Validate(CompareAtAbovePriceConstraint)
  compareAtPrice?: number;

  @ApiProperty({ default: "INR" })
  @IsString()
  @IsOptional()
  currency?: string;

  @ApiProperty({ required: false })
  @IsInt()
  @Min(1)
  @IsOptional()
  capacity?: number;

  @ApiProperty({ required: false, nullable: true })
  @IsDateString()
  @ValidateIf((_, value) => value !== null)
  @IsOptional()
  startDate?: string | null;

  @ApiProperty({ required: false, nullable: true })
  @IsDateString()
  @ValidateIf((_, value) => value !== null)
  @IsOptional()
  endDate?: string | null;

  @ApiProperty({
    enum: ["LIVE", "RECORDED", "HYBRID"],
    default: "LIVE",
    required: false,
  })
  @IsEnum(["LIVE", "RECORDED", "HYBRID"])
  @IsOptional()
  deliveryMode?: "LIVE" | "RECORDED" | "HYBRID";

  @ApiProperty({
    required: false,
    description:
      "Run this batch's live classes on the self-hosted Jitsi stack and record them automatically",
  })
  @IsBoolean()
  @IsOptional()
  selfHostedMeetings?: boolean;

  @ApiProperty({
    required: false,
    nullable: true,
    description:
      "Groups cohorts of the same course so learners can watch earlier batches' recordings",
  })
  @IsString()
  @ValidateIf((_, value) => value !== null)
  @IsOptional()
  courseFamilyId?: string | null;

  @ApiProperty({ type: [AssignInstructorDto], required: false })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AssignInstructorDto)
  @IsOptional()
  instructors?: AssignInstructorDto[];

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  categoryId?: string;

  @ApiProperty({
    enum: ["DRAFT", "UPCOMING", "ONGOING", "COMPLETED", "ARCHIVED"],
    default: "DRAFT",
    required: false,
  })
  @IsEnum(["DRAFT", "UPCOMING", "ONGOING", "COMPLETED", "ARCHIVED"])
  @IsOptional()
  status?: "DRAFT" | "UPCOMING" | "ONGOING" | "COMPLETED" | "ARCHIVED";

  @ApiProperty({
    enum: ["PUBLIC", "CORPORATE_ONLY", "UNLISTED"],
    default: "PUBLIC",
    required: false,
  })
  @IsEnum(["PUBLIC", "CORPORATE_ONLY", "UNLISTED"])
  @IsOptional()
  visibility?: "PUBLIC" | "CORPORATE_ONLY" | "UNLISTED";

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  certificateDesignId?: string;

  @ApiProperty({
    required: false,
    default: false,
    description: "Whether finishing this course awards a certificate",
  })
  @IsBoolean()
  @IsOptional()
  awardsCertificate?: boolean;

  @ApiProperty({
    enum: ["BEGINNER", "INTERMEDIATE", "ADVANCED", "ALL_LEVELS"],
    required: false,
  })
  @IsEnum(["BEGINNER", "INTERMEDIATE", "ADVANCED", "ALL_LEVELS"])
  @IsOptional()
  level?: "BEGINNER" | "INTERMEDIATE" | "ADVANCED" | "ALL_LEVELS";

  @ApiProperty({
    required: false,
    description: "The admin-managed course level this course is pitched at",
  })
  @IsString()
  @IsOptional()
  levelId?: string;

  @ApiProperty({ required: false, description: "Bunny Stream video id" })
  @IsString()
  @IsOptional()
  promoVideoId?: string;

  @ApiProperty({ type: [String], required: false })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  outcomes?: string[];

  @ApiProperty({ type: [String], required: false })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  requirements?: string[];

  @ApiProperty({ type: [String], required: false })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  targetAudience?: string[];

  @ApiProperty({ type: [String], required: false })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  skills?: string[];

  @ApiProperty({ type: [CourseFaqEntryDto], required: false })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CourseFaqEntryDto)
  @IsOptional()
  faq?: CourseFaqEntryDto[];

  @ApiProperty({ required: false })
  @IsInt()
  @Min(0)
  @IsOptional()
  estimatedDurationMinutes?: number;
}
