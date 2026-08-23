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
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles, UserRole } from '../../auth/decorators/roles.decorator';
import { RequirePermissions } from '../../auth/decorators/require-permissions.decorator';
import { AdminRolesService } from './admin-roles.service';
import { CreateAdminRoleDto } from './dto/create-admin-role.dto';
import { UpdateAdminRoleDto } from './dto/update-admin-role.dto';
import { FilterAdminRolesDto } from './dto/filter-admin-roles.dto';

@ApiTags('admin-roles')
@Controller('admin-roles')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.PLATFORM_ADMIN)
@ApiBearerAuth()
export class AdminRolesController {
  constructor(private readonly adminRolesService: AdminRolesService) {}

  @Get()
  @RequirePermissions('roles:read')
  @ApiOperation({ summary: 'List admin roles (paginated)' })
  findAll(@Query() query: FilterAdminRolesDto) {
    return this.adminRolesService.findAll({
      search: query.search,
      page: query.page,
      limit: query.limit,
    });
  }

  @Get(':roleId')
  @RequirePermissions('roles:read')
  @ApiOperation({ summary: 'Get an admin role by id' })
  @ApiResponse({ status: 404, description: 'Role not found' })
  findOne(@Param('roleId') roleId: string) {
    return this.adminRolesService.findOne(roleId);
  }

  @Post()
  @RequirePermissions('roles:write')
  @ApiOperation({ summary: 'Create a new admin role' })
  create(@Body() dto: CreateAdminRoleDto) {
    return this.adminRolesService.create(dto);
  }

  @Patch(':roleId')
  @RequirePermissions('roles:write')
  @ApiOperation({ summary: 'Update an admin role' })
  @ApiResponse({ status: 403, description: 'System roles cannot be modified' })
  @ApiResponse({ status: 404, description: 'Role not found' })
  update(@Param('roleId') roleId: string, @Body() dto: UpdateAdminRoleDto) {
    return this.adminRolesService.update(roleId, dto);
  }

  @Delete(':roleId')
  @RequirePermissions('roles:delete')
  @ApiOperation({ summary: 'Soft-delete an admin role' })
  @ApiResponse({ status: 403, description: 'System roles cannot be deleted' })
  @ApiResponse({ status: 404, description: 'Role not found' })
  remove(@Param('roleId') roleId: string) {
    return this.adminRolesService.remove(roleId);
  }
}
