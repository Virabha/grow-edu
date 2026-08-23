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
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { AdminsService } from './admins.service';
import { CreateAdminDto } from './dto/create-admin.dto';
import { UpdateAdminDto } from './dto/update-admin.dto';
import { FilterAdminsDto } from './dto/filter-admins.dto';

@ApiTags('admins')
@Controller('admins')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.PLATFORM_ADMIN)
@ApiBearerAuth()
export class AdminsController {
  constructor(private readonly adminsService: AdminsService) {}

  @Get()
  @RequirePermissions('admins:read')
  @ApiOperation({ summary: 'List admins (paginated)' })
  findAll(@Query() query: FilterAdminsDto) {
    return this.adminsService.findAll({
      search: query.search,
      isActive: query.isActive !== undefined ? query.isActive === 'true' : undefined,
      page: query.page,
      limit: query.limit,
    });
  }

  @Get(':userId')
  @RequirePermissions('admins:read')
  @ApiOperation({ summary: 'Get admin by id' })
  @ApiResponse({ status: 404, description: 'Admin not found' })
  findOne(@Param('userId') userId: string) {
    return this.adminsService.findOne(userId);
  }

  @Post()
  @RequirePermissions('admins:write')
  @ApiOperation({ summary: 'Create a new admin account' })
  @ApiResponse({ status: 409, description: 'Email already in use' })
  create(@Body() dto: CreateAdminDto) {
    return this.adminsService.create(dto);
  }

  @Patch(':userId')
  @RequirePermissions('admins:write')
  @ApiOperation({ summary: 'Update admin name, role or active status' })
  @ApiResponse({ status: 403, description: 'Cannot demote yourself' })
  @ApiResponse({ status: 404, description: 'Admin not found' })
  update(
    @Param('userId') userId: string,
    @Body() dto: UpdateAdminDto,
    @CurrentUser() caller: { userId: string },
  ) {
    return this.adminsService.update(userId, dto, caller.userId);
  }

  @Delete(':userId')
  @RequirePermissions('admins:write')
  @ApiOperation({ summary: 'Revoke admin access (demotes to learner)' })
  @ApiResponse({ status: 403, description: 'Cannot revoke yourself or last admin' })
  @ApiResponse({ status: 404, description: 'Admin not found' })
  remove(
    @Param('userId') userId: string,
    @CurrentUser() caller: { userId: string },
  ) {
    return this.adminsService.remove(userId, caller.userId);
  }
}
