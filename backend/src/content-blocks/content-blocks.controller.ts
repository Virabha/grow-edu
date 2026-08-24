import { Body, Controller, Get, Param, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ContentBlocksService } from './content-blocks.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles, UserRole } from '../auth/decorators/roles.decorator';

@ApiTags('content-blocks')
@Controller('content-blocks')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.PLATFORM_ADMIN)
@ApiBearerAuth()
export class ContentBlocksController {
  constructor(private readonly service: ContentBlocksService) {}

  @Get()
  @ApiOperation({ summary: 'List the available content block keys' })
  list() {
    return { data: this.service.listKeys() };
  }

  @Get(':key')
  @ApiOperation({ summary: 'Get one content block with its field definitions' })
  getBlock(@Param('key') key: string) {
    return this.service.getBlock(key);
  }

  @Put(':key')
  @ApiOperation({ summary: 'Save one content block' })
  putBlock(
    @Param('key') key: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.service.putBlock(key, body);
  }
}
