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
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles, UserRole } from '../auth/decorators/roles.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { CourseLevelsService } from './course-levels.service';
import { CreateCourseLevelDto } from './dto/create-course-level.dto';
import { UpdateCourseLevelDto } from './dto/update-course-level.dto';
import { FilterCourseLevelsDto } from './dto/filter-course-levels.dto';

@ApiTags('course-levels')
@Controller('course-levels')
export class CourseLevelsController {
  constructor(private readonly service: CourseLevelsService) {}

  @Get()
  @Public()
  @ApiOperation({ summary: 'List course levels' })
  @ApiResponse({ status: 200 })
  findAll(@Query() query: FilterCourseLevelsDto) {
    return this.service.findAll(query);
  }

  @Get(':courseLevelId')
  @Public()
  @ApiOperation({ summary: 'Get a single course level' })
  findOne(@Param('courseLevelId') courseLevelId: string) {
    return this.service.findOne(courseLevelId);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.PLATFORM_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a course level (admin)' })
  create(@Body() dto: CreateCourseLevelDto) {
    return this.service.create(dto);
  }

  @Patch(':courseLevelId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.PLATFORM_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a course level (admin)' })
  update(@Param('courseLevelId') courseLevelId: string, @Body() dto: UpdateCourseLevelDto) {
    return this.service.update(courseLevelId, dto);
  }

  @Delete(':courseLevelId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.PLATFORM_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a course level (admin)' })
  remove(@Param('courseLevelId') courseLevelId: string) {
    return this.service.remove(courseLevelId);
  }
}
