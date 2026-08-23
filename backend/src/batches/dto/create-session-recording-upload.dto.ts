import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateSessionRecordingUploadDto {
  @ApiPropertyOptional({ description: 'Video title; defaults to the session title when omitted' })
  @IsString()
  @IsOptional()
  @MaxLength(200)
  title?: string;
}
