import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import {
  ArrayMaxSize,
  IsArray,
  IsDefined,
  IsOptional,
  IsString,
  MinLength,
  ValidateNested,
} from "class-validator";

export class QuizAnswerEntryDto {
  @ApiProperty({ description: "Question this answer belongs to" })
  @IsString()
  @MinLength(1)
  questionId: string;

  @ApiPropertyOptional({
    description:
      "MCQ_SINGLE: option id. MCQ_MULTI / FILL_BLANK: array. NUMERICAL: number. " +
      "TRUE_FALSE: boolean. SHORT_ANSWER: text. Omit or send null to clear.",
  })
  @IsOptional()
  @IsDefined()
  response?: unknown;
}

export class SaveQuizAnswersDto {
  @ApiProperty({ type: [QuizAnswerEntryDto] })
  @IsArray()
  @ArrayMaxSize(500)
  @ValidateNested({ each: true })
  @Type(() => QuizAnswerEntryDto)
  answers: QuizAnswerEntryDto[];
}
