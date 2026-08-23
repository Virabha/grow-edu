import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { MenusService } from './menus.service';
import { CreateMenuDto, UpdateMenuDto } from './dto/menu.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles, UserRole } from '../auth/decorators/roles.decorator';
import { PaginationDto } from '../common/dto/pagination.dto';

@ApiTags('menus')
@Controller('menus')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.PLATFORM_ADMIN)
@ApiBearerAuth()
export class MenusController {
  constructor(private readonly service: MenusService) {}

  @Get()
  @ApiOperation({ summary: 'List menus (admin)' })
  list(@Query() query: PaginationDto) {
    return this.service.listMenus(query.page ?? 1, query.limit ?? 20);
  }

  @Post()
  @ApiOperation({ summary: 'Create a menu' })
  create(@Body() dto: CreateMenuDto) {
    return this.service.createMenu(dto);
  }

  @Get(':menuKey')
  @ApiOperation({ summary: 'Get menu by key with item tree' })
  getByKey(@Param('menuKey') menuKey: string) {
    return this.service.getMenuByKey(menuKey);
  }

  @Patch(':menuId')
  @ApiOperation({ summary: 'Update a menu' })
  update(
    @Param('menuId') menuId: string,
    @Body() dto: UpdateMenuDto,
  ) {
    return this.service.updateMenu(menuId, dto);
  }

  @Delete(':menuId')
  @ApiOperation({ summary: 'Delete a menu and all its items' })
  remove(@Param('menuId') menuId: string) {
    return this.service.deleteMenu(menuId);
  }
}
