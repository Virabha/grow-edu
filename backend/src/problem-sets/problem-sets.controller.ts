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
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { Authenticated } from '../auth/decorators/authenticated.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles, UserRole } from '../auth/decorators/roles.decorator';
import { isStaffRole } from '../auth/staff';
import {
  AddProblemSetItemDto,
  CreateProblemSetDto,
  ReorderProblemSetItemsDto,
  UpdateProblemSetDto,
} from './dto/problem-set.dto';
import { ProblemSetsService } from './problem-sets.service';

interface AuthedUser {
  userId: string;
  role: string;
}

const STAFF_ROLES = [UserRole.PLATFORM_ADMIN, UserRole.INSTRUCTOR] as const;

@ApiTags('problem-sets')
@ApiBearerAuth()
@Controller('problem-sets')
export class ProblemSetsController {
  constructor(private readonly service: ProblemSetsService) {}

  @Roles(...STAFF_ROLES)
  @ApiOperation({ summary: 'Create a problem set' })
  @Post()
  create(@Body() dto: CreateProblemSetDto, @CurrentUser() user: AuthedUser) {
    return this.service.create(dto, user.userId);
  }

  @Roles(...STAFF_ROLES)
  @ApiOperation({ summary: 'List all problem sets' })
  @Get()
  list() {
    return this.service.list();
  }

  @Authenticated()
  @ApiOperation({ summary: 'Get a problem set with its items' })
  @Get(':setId')
  findOne(@Param('setId') setId: string, @CurrentUser() user: AuthedUser) {
    if (isStaffRole(user.role)) {
      return this.service.findOneAsStaff(setId);
    }
    return this.service.findOneAsStudent(setId, user.userId);
  }

  @Roles(...STAFF_ROLES)
  @ApiOperation({ summary: 'Update a problem set' })
  @Patch(':setId')
  update(@Param('setId') setId: string, @Body() dto: UpdateProblemSetDto) {
    return this.service.update(setId, dto);
  }

  @Roles(...STAFF_ROLES)
  @ApiOperation({ summary: 'Soft-delete a problem set' })
  @Delete(':setId')
  @HttpCode(200)
  remove(@Param('setId') setId: string) {
    return this.service.remove(setId);
  }

  @Roles(...STAFF_ROLES)
  @ApiOperation({ summary: 'Add a problem to a problem set' })
  @Post(':setId/items')
  addItem(@Param('setId') setId: string, @Body() dto: AddProblemSetItemDto) {
    return this.service.addItem(setId, dto);
  }

  @Roles(...STAFF_ROLES)
  @ApiOperation({ summary: 'Reorder items in a problem set' })
  @Put(':setId/items/reorder')
  reorderItems(
    @Param('setId') setId: string,
    @Body() dto: ReorderProblemSetItemsDto,
  ) {
    return this.service.reorderItems(setId, dto);
  }

  @Roles(...STAFF_ROLES)
  @ApiOperation({ summary: 'Remove a problem from a problem set' })
  @Delete(':setId/items/:itemId')
  @HttpCode(200)
  removeItem(
    @Param('setId') setId: string,
    @Param('itemId') itemId: string,
  ) {
    return this.service.removeItem(setId, itemId);
  }
}
