import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { MenusService } from './menus.service';
import { CreateMenuItemDto, ReorderMenuItemsDto, UpdateMenuItemDto } from './dto/menu-item.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles, UserRole } from '../auth/decorators/roles.decorator';
import { PaginationDto } from '../common/dto/pagination.dto';

@ApiTags('menu-items')
@Controller('menu-items')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.PLATFORM_ADMIN)
@ApiBearerAuth()
export class MenuItemsController {
  constructor(private readonly service: MenusService) {}

  @Put('reorder')
  @HttpCode(200)
  @ApiOperation({ summary: 'Reorder menu items atomically (all IDs must belong to same menu)' })
  reorder(@Body() dto: ReorderMenuItemsDto) {
    return this.service.reorderMenuItems(dto.order);
  }

  @Get()
  @ApiOperation({ summary: 'List all menu items (admin, paginated)' })
  list(@Query() query: PaginationDto) {
    return this.service.listMenuItems(query.page ?? 1, query.limit ?? 100);
  }

  @Post()
  @ApiOperation({ summary: 'Create a menu item' })
  create(@Body() dto: CreateMenuItemDto) {
    return this.service.createMenuItem(dto);
  }

  @Patch(':itemId')
  @ApiOperation({ summary: 'Update a menu item' })
  update(
    @Param('itemId') itemId: string,
    @Body() dto: UpdateMenuItemDto,
  ) {
    return this.service.updateMenuItem(itemId, dto);
  }

  @Delete(':itemId')
  @ApiOperation({ summary: 'Delete a menu item' })
  remove(@Param('itemId') itemId: string) {
    return this.service.deleteMenuItem(itemId);
  }
}
