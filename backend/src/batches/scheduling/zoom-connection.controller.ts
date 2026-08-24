import {
  Body,
  Controller,
  Delete,
  Get,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";

import { CurrentUser } from "../../auth/decorators/current-user.decorator";
import { Roles, UserRole } from "../../auth/decorators/roles.decorator";
import { JwtAuthGuard } from "../../auth/guards/jwt-auth.guard";
import { RolesGuard } from "../../auth/guards/roles.guard";
import { ZoomConnectionService } from "./zoom-connection.service";

interface AuthedUser {
  userId: string;
  role: string;
}

@ApiTags("instructor-zoom")
@Controller("instructor/zoom")
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class ZoomConnectionController {
  constructor(private readonly connections: ZoomConnectionService) {}

  @ApiOperation({ summary: "Whether this instructor has connected Zoom" })
  @Roles(UserRole.INSTRUCTOR, UserRole.PLATFORM_ADMIN)
  @Get("connection")
  status(@CurrentUser() user: AuthedUser) {
    return this.connections.status(user.userId);
  }

  @ApiOperation({ summary: "Where to send the instructor to authorise Zoom" })
  @Roles(UserRole.INSTRUCTOR, UserRole.PLATFORM_ADMIN)
  @Get("authorize-url")
  authorizeUrl(@CurrentUser() user: AuthedUser) {
    return { url: this.connections.authorizeUrl(user.userId) };
  }

  @ApiOperation({ summary: "Finish the Zoom authorisation" })
  @Roles(UserRole.INSTRUCTOR, UserRole.PLATFORM_ADMIN)
  @Post("connection")
  connect(
    @Body() body: { code: string },
    @CurrentUser() user: AuthedUser,
  ) {
    return this.connections.connect(user.userId, body.code);
  }

  @ApiOperation({ summary: "Disconnect Zoom for this instructor" })
  @Roles(UserRole.INSTRUCTOR, UserRole.PLATFORM_ADMIN)
  @Delete("connection")
  disconnect(@CurrentUser() user: AuthedUser) {
    return this.connections.disconnect(user.userId);
  }
}
