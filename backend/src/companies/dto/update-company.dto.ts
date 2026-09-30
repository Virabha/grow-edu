import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  ValidateIf,
} from 'class-validator';

export const CLEARABLE_COMPANY_FIELDS = ['email', 'phone', 'address'] as const;

export type ClearableCompanyField = (typeof CLEARABLE_COMPANY_FIELDS)[number];

function trimmed({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

function blankToNull({ value }: { value: unknown }): unknown {
  if (typeof value !== 'string') return value;
  const next = value.trim();
  return next === '' ? null : next;
}

export class UpdateCompanyDto {
  @ApiPropertyOptional({ example: 'Acme Corporation' })
  @IsOptional()
  @Transform(trimmed)
  @IsString({ message: 'name — please enter a company name' })
  @IsNotEmpty({ message: 'name — company name cannot be blank' })
  name?: string;

  @ApiPropertyOptional({
    example: 'contact@acme.com',
    nullable: true,
    description: 'Send null (or an empty string) to clear the stored value.',
  })
  @IsOptional()
  @Transform(blankToNull)
  @ValidateIf((dto: UpdateCompanyDto) => dto.email !== null)
  @IsString({ message: 'email — please enter a contact email' })
  email?: string | null;

  @ApiPropertyOptional({
    example: '+919876543210',
    nullable: true,
    description: 'Send null (or an empty string) to clear the stored value.',
  })
  @IsOptional()
  @Transform(blankToNull)
  @ValidateIf((dto: UpdateCompanyDto) => dto.phone !== null)
  @IsString({ message: 'phone — please enter a phone number' })
  @Matches(/^\+?[\d\s\-().]{7,20}$/, {
    message: 'phone — please enter a valid phone number (e.g. +919876543210)',
  })
  phone?: string | null;

  @ApiPropertyOptional({
    example: '123 Main St, City, Country',
    nullable: true,
    description: 'Send null (or an empty string) to clear the stored value.',
  })
  @IsOptional()
  @Transform(blankToNull)
  @ValidateIf((dto: UpdateCompanyDto) => dto.address !== null)
  @IsString({ message: 'address — please enter an address' })
  address?: string | null;
}
