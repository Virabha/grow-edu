import { IsString, MaxLength, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ChangePasswordDto {
  @ApiProperty({ description: 'The password you sign in with today' })
  @IsString()
  @MaxLength(128)
  currentPassword: string;

  @ApiProperty({ minLength: 8, description: 'The password you want instead' })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  newPassword: string;
}
