import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ThemesService } from './themes.service';
import { CreateThemeDto, UpdateThemeDto } from './dto/theme.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles, UserRole } from '../auth/decorators/roles.decorator';
import { PaginationDto } from '../common/dto/pagination.dto';

@ApiTags('themes')
@Controller('themes')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.PLATFORM_ADMIN)
@ApiBearerAuth()
export class ThemesController {
  constructor(private readonly service: ThemesService) {}

  @Get()
  @ApiOperation({ summary: 'List themes (admin)' })
  list(@Query() query: PaginationDto) {
    return this.service.list(query.page ?? 1, query.limit ?? 20);
  }

  @Post()
  @ApiOperation({ summary: 'Create a theme' })
  create(@Body() dto: CreateThemeDto) {
    return this.service.create(dto);
  }

  @Get(':themeId')
  @ApiOperation({ summary: 'Get theme by ID' })
  getById(@Param('themeId') themeId: string) {
    return this.service.getById(themeId);
  }

  @Patch(':themeId')
  @ApiOperation({ summary: 'Update a theme' })
  update(
    @Param('themeId') themeId: string,
    @Body() dto: UpdateThemeDto,
  ) {
    return this.service.update(themeId, dto);
  }

  @Delete(':themeId')
  @ApiOperation({ summary: 'Soft-delete a theme' })
  remove(@Param('themeId') themeId: string) {
    return this.service.remove(themeId);
  }

  @Post(':themeId/activate')
  @HttpCode(200)
  @ApiOperation({ summary: 'Activate a theme (deactivates all others in a transaction)' })
  activate(@Param('themeId') themeId: string) {
    return this.service.activate(themeId);
  }
}
