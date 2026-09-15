import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from "@nestjs/swagger";

import { CurrentUser } from "../../auth/decorators/current-user.decorator";
import { Public } from "../../auth/decorators/public.decorator";
import { Roles, UserRole } from "../../auth/decorators/roles.decorator";
import { JwtAuthGuard } from "../../auth/guards/jwt-auth.guard";
import { RolesGuard } from "../../auth/guards/roles.guard";
import { BatchAccess } from "../access/batch-access.decorator";
import { CourseRatingService } from "./course-rating.service";
import {
  CreateCourseRatingDto,
  HideCourseRatingDto,
  ReplyToRatingDto,
} from "../dto/course-rating.dto";

interface AuthedUser {
  userId: string;
  role: string;
}

@ApiTags("course-ratings")
@Controller()
export class CourseRatingController {
  constructor(private readonly ratings: CourseRatingService) {}

  @ApiOperation({ summary: "Published reviews for a course, with the average" })
  @Public()
  @Get("batches/:batchId/ratings")
  list(@Param("batchId") batchId: string) {
    return this.ratings.summaryFor(batchId);
  }

  @ApiOperation({ summary: "Leave or update your review of a course" })
  @ApiBearerAuth()
  @BatchAccess("READ")
  @Post("batches/:batchId/ratings")
  rate(
    @Param("batchId") batchId: string,
    @Body() dto: CreateCourseRatingDto,
    @CurrentUser() user: AuthedUser,
  ) {
    return this.ratings.rate(batchId, user, dto);
  }

  @ApiOperation({ summary: "Your own review of a course, if you left one" })
  @ApiBearerAuth()
  @BatchAccess("READ")
  @Get("batches/:batchId/ratings/mine")
  mine(@Param("batchId") batchId: string, @CurrentUser() user: AuthedUser) {
    return this.ratings.myRating(batchId, user);
  }

  @ApiOperation({ summary: "Reply to a review (instructor on that course)" })
  @ApiBearerAuth()
  @BatchAccess("READ")
  @Post("batches/:batchId/ratings/:ratingId/reply")
  reply(
    @Param("batchId") batchId: string,
    @Param("ratingId") ratingId: string,
    @Body() dto: ReplyToRatingDto,
    @CurrentUser() user: AuthedUser,
  ) {
    return this.ratings.reply(batchId, ratingId, user, dto.body);
  }

  @ApiOperation({ summary: "Every review across courses, for moderation" })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.PLATFORM_ADMIN)
  @ApiQuery({ name: "batchId", required: false })
  @ApiQuery({ name: "rating", required: false })
  @ApiQuery({ name: "status", required: false })
  @ApiQuery({ name: "q", required: false })
  @ApiQuery({ name: "page", required: false })
  @ApiQuery({ name: "limit", required: false })
  @Get("admin/course-ratings")
  moderationList(
    @Query("batchId") batchId?: string,
    @Query("rating") rating?: string,
    @Query("status") status?: "PUBLISHED" | "HIDDEN",
    @Query("q") q?: string,
    @Query("page") page?: string,
    @Query("limit") limit?: string,
  ) {
    return this.ratings.listForModeration({
      batchId,
      rating: rating ? Number(rating) : undefined,
      status,
      search: q,
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @ApiOperation({ summary: "Reply to a review as platform admin" })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.PLATFORM_ADMIN)
  @Post("admin/course-ratings/:ratingId/reply")
  adminReply(
    @Param("ratingId") ratingId: string,
    @Body() dto: ReplyToRatingDto,
    @CurrentUser() user: AuthedUser,
  ) {
    return this.ratings.adminReply(ratingId, user, dto.body);
  }

  @ApiOperation({ summary: "Hide a review, with a reason" })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.PLATFORM_ADMIN)
  @Post("admin/course-ratings/:ratingId/hide")
  hide(
    @Param("ratingId") ratingId: string,
    @Body() dto: HideCourseRatingDto,
    @CurrentUser() user: AuthedUser,
  ) {
    return this.ratings.hide(ratingId, user, dto.reason ?? "");
  }

  @ApiOperation({ summary: "Put a hidden review back" })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.PLATFORM_ADMIN)
  @Post("admin/course-ratings/:ratingId/publish")
  publish(@Param("ratingId") ratingId: string) {
    return this.ratings.publish(ratingId);
  }
}
