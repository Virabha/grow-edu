import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

const trimmed = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

const normalisedEmail = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

export class CreateAdminDto {
  @ApiProperty({ description: 'Full name of the admin' })
  @Transform(trimmed)
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name: string;

  @ApiProperty({ description: 'Email address, stored lower-cased' })
  @Transform(normalisedEmail)
  @IsEmail(
    {},
    { message: 'Enter a valid email address, for example name@example.com' },
  )
  @MaxLength(255)
  email: string;

  @ApiPropertyOptional({ description: 'Admin role id from /admin-roles' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  roleId?: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
