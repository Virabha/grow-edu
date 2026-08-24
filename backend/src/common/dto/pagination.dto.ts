import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

/**
 * Shared pagination DTO.
 * Matches the canonical schema in packages/contracts/src/primitives.ts:
 *   perPage  max 100, default 20
 *   page     min 1,   default 1
 */
export class PaginationDto {
  @ApiPropertyOptional({ description: 'Page number (1-based)', default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({
    description: 'Items per page',
    default: 20,
    minimum: 1,
    maximum: 100,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;

  /**
   * The admin list screens send sort/order for every collection. Validation runs
   * with forbidNonWhitelisted, so a list DTO that does not declare these rejects
   * the entire request with 400 rather than ignoring the hint. Accept them here
   * once; individual services apply their own ordering.
   */
  @ApiPropertyOptional({ description: 'Sort field hint' })
  @IsOptional()
  @IsString()
  sort?: string;

  @ApiPropertyOptional({ enum: ['asc', 'desc'] })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  order?: 'asc' | 'desc';
}
