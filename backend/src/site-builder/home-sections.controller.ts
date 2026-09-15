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
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { HomeSectionsService } from './home-sections.service';
import { CreateHomeSectionDto, ReorderHomeSectionsDto, UpdateHomeSectionDto } from './dto/home-section.dto';
import { Public } from '../auth/decorators/public.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles, UserRole } from '../auth/decorators/roles.decorator';
import { PaginationDto } from '../common/dto/pagination.dto';

@ApiTags('home-sections')
@Controller('home-sections')
@UseGuards(JwtAuthGuard)
export class HomeSectionsController {
  constructor(private readonly service: HomeSectionsService) {}

  @Get('public')
  @Public()
  @ApiOperation({ summary: 'Get home sections for the public site (includes hidden flags)' })
  listPublic() {
    return this.service.listPublic();
  }

  @Put('reorder')
  @HttpCode(200)
  @UseGuards(RolesGuard)
  @Roles(UserRole.PLATFORM_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Reorder home sections atomically' })
  reorder(@Body() dto: ReorderHomeSectionsDto) {
    return this.service.reorder(dto.order);
  }

  @Get()
  @UseGuards(RolesGuard)
  @Roles(UserRole.PLATFORM_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List home sections (admin, paginated)' })
  list(@Query() query: PaginationDto) {
    return this.service.list(query.page ?? 1, query.limit ?? 50);
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles(UserRole.PLATFORM_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a home section' })
  create(@Body() dto: CreateHomeSectionDto) {
    return this.service.create(dto);
  }

  @Get(':sectionId')
  @UseGuards(RolesGuard)
  @Roles(UserRole.PLATFORM_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get home section by ID' })
  getById(@Param('sectionId') sectionId: string) {
    return this.service.getById(sectionId);
  }

  @Patch(':sectionId')
  @UseGuards(RolesGuard)
  @Roles(UserRole.PLATFORM_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a home section' })
  update(
    @Param('sectionId') sectionId: string,
    @Body() dto: UpdateHomeSectionDto,
  ) {
    return this.service.update(sectionId, dto);
  }

  @Delete(':sectionId')
  @UseGuards(RolesGuard)
  @Roles(UserRole.PLATFORM_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a home section' })
  remove(@Param('sectionId') sectionId: string) {
    return this.service.remove(sectionId);
  }
}
