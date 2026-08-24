import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';

export class CreateCourseLevelDto {
  @ApiProperty({ description: 'Level name, for example Beginner' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ description: 'A stable code, for example BEGINNER' })
  @IsString()
  @IsNotEmpty()
  code: string;

  @ApiPropertyOptional({ description: 'What this level assumes a learner already knows' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: 'Sort order', default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  displayOrder?: number;

  @ApiPropertyOptional({ description: 'Whether this level is selectable', default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
