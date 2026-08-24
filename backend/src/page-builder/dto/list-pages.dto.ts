import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString } from 'class-validator';
import { PaginationDto } from '../../common/dto/pagination.dto';

/** Admin page list query — accepts optional sort/order for client compatibility. */
export class ListPagesDto extends PaginationDto {
  @ApiPropertyOptional({
    description: 'Sort field (accepted for compatibility; results are ordered by createdAt)',
  })
  @IsOptional()
  @IsString()
  sort?: string;

  @ApiPropertyOptional({ enum: ['asc', 'desc'] })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  order?: 'asc' | 'desc';
}
