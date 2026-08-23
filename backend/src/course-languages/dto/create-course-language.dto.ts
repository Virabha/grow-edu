import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';

export class CreateCourseLanguageDto {
  @ApiProperty({ description: 'Language name' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ description: 'ISO 639-1 or similar code' })
  @IsString()
  @IsNotEmpty()
  code: string;

  @ApiPropertyOptional({ description: 'Sort order', default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  displayOrder?: number;

  @ApiPropertyOptional({ description: 'Whether this language is selectable', default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
