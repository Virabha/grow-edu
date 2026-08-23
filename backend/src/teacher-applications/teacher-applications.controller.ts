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
import { Throttle } from '@nestjs/throttler';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles, UserRole } from '../auth/decorators/roles.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { TeacherApplicationsService } from './teacher-applications.service';
import { CreateTeacherApplicationDto } from './dto/create-teacher-application.dto';
import { FilterTeacherApplicationsDto } from './dto/filter-teacher-applications.dto';
import { UpdateTeacherApplicationStatusDto } from './dto/update-application-status.dto';

@ApiTags('teacher-applications')
@Controller('teacher-applications')
export class TeacherApplicationsController {
  constructor(private readonly service: TeacherApplicationsService) {}

  @Post()
  @Public()
  @Throttle({ default: { ttl: 60_000, limit: 3 } })
  @ApiOperation({ summary: 'Submit a teacher application (public)' })
  submit(@Body() dto: CreateTeacherApplicationDto) {
    return this.service.submit(dto);
  }

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.PLATFORM_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List teacher applications (admin)' })
  findAll(@Query() query: FilterTeacherApplicationsDto) {
    return this.service.findAll(query);
  }

  @Get(':applicationId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.PLATFORM_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get a teacher application (admin)' })
  findOne(@Param('applicationId') applicationId: string) {
    return this.service.findOne(applicationId);
  }

  @Patch(':applicationId/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.PLATFORM_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update application status (admin)' })
  updateStatus(@Param('applicationId') applicationId: string, @Body() dto: UpdateTeacherApplicationStatusDto) {
    return this.service.updateStatus(applicationId, dto);
  }

  @Delete(':applicationId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.PLATFORM_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a teacher application (admin)' })
  remove(@Param('applicationId') applicationId: string) {
    return this.service.remove(applicationId);
  }
}
