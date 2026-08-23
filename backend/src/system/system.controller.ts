import { Controller, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles, UserRole } from '../auth/decorators/roles.decorator';
import { CacheService } from '../cache/cache.service';

@ApiTags('system')
@Controller('system')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.PLATFORM_ADMIN)
@ApiBearerAuth()
export class SystemController {
  constructor(private readonly cacheService: CacheService) {}

  @Post('clear-cache')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Clear the in-process cache (admin)' })
  async clearCache() {
    await this.cacheService.delByPrefix('');
    return { message: 'Cache cleared' };
  }

  @Post('clear-database')
  @HttpCode(HttpStatus.NOT_IMPLEMENTED)
  @ApiOperation({ summary: 'Not implemented — destructive database wipe is not available' })
  clearDatabase() {
    return {
      statusCode: 501,
      message:
        'Database wipe is not implemented. This operation is irreversible and has not been authorised.',
    };
  }
}
