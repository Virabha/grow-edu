import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty, IsOptional, IsString, MaxLength, MinLength, ValidateIf } from 'class-validator';

export class UpdateAdminDto {
  @ApiPropertyOptional({ description: 'Full name of the admin' })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name?: string;

  @ApiPropertyOptional({ description: 'Admin role id; send null to clear the role assignment', nullable: true })
  @IsOptional()
  @ValidateIf((o: UpdateAdminDto) => o.roleId !== null)
  @IsString()
  @IsNotEmpty()
  roleId?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
