import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsOptional, IsString, MaxLength, MinLength } from "class-validator";

export class CreateReviewCommentDto {
  @ApiProperty({ description: "What needs changing" })
  @IsString()
  @MinLength(1)
  @MaxLength(4000)
  body: string;

  @ApiPropertyOptional({ description: "Anchor the comment to a section" })
  @IsOptional()
  @IsString()
  subjectId?: string;

  @ApiPropertyOptional({ description: "Anchor the comment to a single lesson" })
  @IsOptional()
  @IsString()
  lessonId?: string;

  @ApiPropertyOptional({
    description:
      "Anchor the comment to a named field within the section or lesson",
  })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  fieldName?: string;
}
