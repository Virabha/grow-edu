import { ApiProperty, PartialType } from "@nestjs/swagger";
import {
  ArrayMinSize,
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Min,
  MinLength,
  ValidateNested,
} from "class-validator";
import { Type } from "class-transformer";

export class CreateBatchSubjectDto {
  @ApiProperty()
  @IsString()
  @MinLength(1)
  name: string;

  @ApiProperty({ required: false, description: "Hex color like #2563eb" })
  @IsString()
  @IsOptional()
  @Matches(/^#[0-9a-fA-F]{6}$/, { message: "color must be a hex like #2563eb" })
  color?: string;

  @ApiProperty({ required: false, default: 0 })
  @IsInt()
  @IsOptional()
  displayOrder?: number;
}

export class UpdateBatchSubjectDto extends PartialType(CreateBatchSubjectDto) {}

export class ReorderSubjectDto {
  @ApiProperty()
  @IsString()
  subjectId: string;

  @ApiProperty()
  @IsInt()
  @Min(0)
  displayOrder: number;
}

export class ReorderSubjectsDto {
  @ApiProperty({ type: [ReorderSubjectDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ReorderSubjectDto)
  subjects: ReorderSubjectDto[];
}
