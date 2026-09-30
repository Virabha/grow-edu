import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

export class ListContractsDto {
  @ApiPropertyOptional({
    description: 'Scope the list to one company. Must not be blank when sent.',
  })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty({
    message: 'companyId — leave it out entirely to list every company',
  })
  companyId?: string;

  @ApiPropertyOptional({
    description: 'Only contracts lapsing within this many days.',
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(365)
  expiringWithinDays?: number;
}
