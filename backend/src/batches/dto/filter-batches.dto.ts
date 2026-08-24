import { ApiProperty } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
} from "class-validator";
import { PaginationDto } from "../../common/dto/pagination.dto";

export const BATCH_ORDER_BY_VALUES = [
  "newest",
  "oldest",
  "title_asc",
  "title_desc",
] as const;

export type BatchOrderBy = (typeof BATCH_ORDER_BY_VALUES)[number];

export class FilterBatchesDto extends PaginationDto {
  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  search?: string;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  targetExam?: string;

  @ApiProperty({
    enum: ["DRAFT", "UPCOMING", "ONGOING", "COMPLETED", "ARCHIVED"],
    required: false,
  })
  @IsEnum(["DRAFT", "UPCOMING", "ONGOING", "COMPLETED", "ARCHIVED"])
  @IsOptional()
  status?: "DRAFT" | "UPCOMING" | "ONGOING" | "COMPLETED" | "ARCHIVED";

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  categoryId?: string;

  @ApiProperty({ enum: ["LIVE", "RECORDED", "HYBRID"], required: false })
  @IsEnum(["LIVE", "RECORDED", "HYBRID"])
  @IsOptional()
  deliveryMode?: "LIVE" | "RECORDED" | "HYBRID";

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  instructorId?: string;

  @ApiProperty({
    enum: ["DRAFT", "PENDING_REVIEW", "CHANGES_REQUESTED", "APPROVED"],
    required: false,
  })
  @IsEnum(["DRAFT", "PENDING_REVIEW", "CHANGES_REQUESTED", "APPROVED"])
  @IsOptional()
  reviewState?: "DRAFT" | "PENDING_REVIEW" | "CHANGES_REQUESTED" | "APPROVED";

  @ApiProperty({ required: false, type: Boolean })
  @IsOptional()
  @Transform(({ value }) => {
    if (value === "true" || value === true) return true;
    if (value === "false" || value === false) return false;
    return undefined;
  })
  @IsBoolean()
  isActive?: boolean;

  @ApiProperty({ required: false, description: "YYYY-MM-DD inclusive lower bound on createdAt (UTC date comparison)" })
  @IsDateString()
  @IsOptional()
  createdFrom?: string;

  @ApiProperty({ required: false, description: "YYYY-MM-DD inclusive upper bound on createdAt (UTC date comparison)" })
  @IsDateString()
  @IsOptional()
  createdTo?: string;

  @ApiProperty({ enum: BATCH_ORDER_BY_VALUES, required: false })
  @IsEnum(BATCH_ORDER_BY_VALUES)
  @IsOptional()
  orderBy?: BatchOrderBy;
}
