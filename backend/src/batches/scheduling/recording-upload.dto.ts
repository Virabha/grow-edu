import { IsNotEmpty, IsString, IsNumber, IsOptional } from 'class-validator';

export class RecordingUploadDto {
  @IsString()
  @IsNotEmpty()
  bunnyUrl: string;

  @IsString()
  @IsOptional()
  bunnyVideoId?: string;

  @IsNumber()
  @IsOptional()
  recordingSize?: number;

  @IsString()
  @IsOptional()
  recordingDuration?: string;
}
