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
import { CourseLanguagesService } from './course-languages.service';
import { CreateCourseLanguageDto } from './dto/create-course-language.dto';
import { UpdateCourseLanguageDto } from './dto/update-course-language.dto';
import { FilterCourseLanguagesDto } from './dto/filter-course-languages.dto';

@ApiTags('course-languages')
@Controller('course-languages')
export class CourseLanguagesController {
  constructor(private readonly service: CourseLanguagesService) {}

  @Get()
  @Public()
  @ApiOperation({ summary: 'List course languages' })
  @ApiResponse({ status: 200 })
  findAll(@Query() query: FilterCourseLanguagesDto) {
    return this.service.findAll(query);
  }

  @Get(':courseLanguageId')
  @Public()
  @ApiOperation({ summary: 'Get a single course language' })
  findOne(@Param('courseLanguageId') courseLanguageId: string) {
    return this.service.findOne(courseLanguageId);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.PLATFORM_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a course language (admin)' })
  create(@Body() dto: CreateCourseLanguageDto) {
    return this.service.create(dto);
  }

  @Patch(':courseLanguageId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.PLATFORM_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a course language (admin)' })
  update(@Param('courseLanguageId') courseLanguageId: string, @Body() dto: UpdateCourseLanguageDto) {
    return this.service.update(courseLanguageId, dto);
  }

  @Delete(':courseLanguageId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.PLATFORM_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a course language (admin)' })
  remove(@Param('courseLanguageId') courseLanguageId: string) {
    return this.service.remove(courseLanguageId);
  }
}
