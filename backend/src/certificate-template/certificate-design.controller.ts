import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";

import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { Roles, UserRole } from "../auth/decorators/roles.decorator";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { RolesGuard } from "../auth/guards/roles.guard";
import {
  CreateCertificateDesignDto,
  UpdateCertificateDesignDto,
} from "./certificate-design.dto";
import { CertificateDesignService } from "./certificate-design.service";

interface AuthedUser {
  userId: string;
  role: string;
}

@ApiTags("certificate-designs")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.PLATFORM_ADMIN)
@Controller("certificate-designs")
export class CertificateDesignController {
  constructor(private readonly designs: CertificateDesignService) {}

  @ApiOperation({ summary: "The built-in template gallery" })
  @Get("presets")
  presets() {
    return this.designs.presets();
  }

  @ApiOperation({ summary: "Every saved certificate template" })
  @Get()
  list(@Query("includeArchived") includeArchived?: string) {
    return this.designs.list(includeArchived === "true");
  }

  @ApiOperation({ summary: "Read one template" })
  @Get(":designId")
  read(@Param("designId") designId: string) {
    return this.designs.read(designId);
  }

  @ApiOperation({ summary: "Save a new template, optionally from a preset" })
  @Post()
  create(
    @Body() dto: CreateCertificateDesignDto,
    @CurrentUser() user: AuthedUser,
  ) {
    return this.designs.create(dto, user.userId);
  }

  @ApiOperation({ summary: "Update a template" })
  @Put(":designId")
  update(
    @Param("designId") designId: string,
    @Body() dto: UpdateCertificateDesignDto,
  ) {
    return this.designs.update(designId, dto);
  }

  @ApiOperation({ summary: "Copy a template so you can vary it" })
  @Post(":designId/duplicate")
  duplicate(
    @Param("designId") designId: string,
    @CurrentUser() user: AuthedUser,
  ) {
    return this.designs.duplicate(designId, user.userId);
  }

  @ApiOperation({ summary: "Use this template whenever a course has no own" })
  @Post(":designId/default")
  makeDefault(@Param("designId") designId: string) {
    return this.designs.makeDefault(designId);
  }

  @ApiOperation({ summary: "Delete a template" })
  @Delete(":designId")
  remove(@Param("designId") designId: string) {
    return this.designs.remove(designId);
  }

  @ApiOperation({ summary: "Point a course at a template" })
  @Put("assign/:batchId")
  assign(
    @Param("batchId") batchId: string,
    @Body() body: { designId: string | null },
  ) {
    return this.designs.assignToBatch(batchId, body.designId ?? null);
  }
}
