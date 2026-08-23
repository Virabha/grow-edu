import { ApiProperty } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import { IsBoolean, IsEnum, IsOptional, IsString } from "class-validator";
import { PaginationDto } from "../../common/dto/pagination.dto";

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
}
