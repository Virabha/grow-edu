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

import { CurrentUser } from "../../auth/decorators/current-user.decorator";
import { Roles, UserRole } from "../../auth/decorators/roles.decorator";
import { RequirePermissions } from "../../auth/decorators/require-permissions.decorator";
import { JwtAuthGuard } from "../../auth/guards/jwt-auth.guard";
import { RolesGuard } from "../../auth/guards/roles.guard";
import {
  AssignReviewersDto,
  ReviewDecisionDto,
  SetActiveDto,
  SubmitForReviewDto,
  WithdrawSubmissionDto,
} from "./course-review.dto";
import { SchedulePublicationDto } from "../dto/unlock-rule.dto";
import { CourseReviewService } from "./course-review.service";
import { CreateReviewCommentDto } from "./review-comment.dto";
import { ReviewCommentService } from "./review-comment.service";

interface AuthedUser {
  userId: string;
  role: string;
}

@ApiTags("course-review")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller()
export class CourseReviewController {
  constructor(
    private readonly review: CourseReviewService,
    private readonly comments: ReviewCommentService,
  ) {}

  @ApiOperation({ summary: "Review notes left on a course, section by section" })
  @Roles(UserRole.PLATFORM_ADMIN, UserRole.INSTRUCTOR)
  @RequirePermissions("courses:read")
  @Get("admin/courses/:batchId/comments")
  listComments(
    @Param("batchId") batchId: string,
    @CurrentUser() user: AuthedUser,
  ) {
    return this.comments.list(batchId, user);
  }

  @ApiOperation({ summary: "Leave a note on a course, a section or a lesson" })
  @Roles(UserRole.PLATFORM_ADMIN)
  @RequirePermissions("courses:publish")
  @Post("admin/courses/:batchId/comments")
  addComment(
    @Param("batchId") batchId: string,
    @Body() dto: CreateReviewCommentDto,
    @CurrentUser() user: AuthedUser,
  ) {
    return this.comments.add(batchId, dto, user);
  }

  @ApiOperation({ summary: "Mark a review note as dealt with" })
  @Roles(UserRole.PLATFORM_ADMIN, UserRole.INSTRUCTOR)
  @RequirePermissions("courses:write")
  @Post("admin/courses/:batchId/comments/:commentId/resolve")
  resolveComment(
    @Param("batchId") batchId: string,
    @Param("commentId") commentId: string,
    @CurrentUser() user: AuthedUser,
  ) {
    return this.comments.resolve(batchId, commentId, user);
  }

  @ApiOperation({ summary: "Reopen a review note" })
  @Roles(UserRole.PLATFORM_ADMIN, UserRole.INSTRUCTOR)
  @RequirePermissions("courses:write")
  @Post("admin/courses/:batchId/comments/:commentId/reopen")
  reopenComment(
    @Param("batchId") batchId: string,
    @Param("commentId") commentId: string,
    @CurrentUser() user: AuthedUser,
  ) {
    return this.comments.reopen(batchId, commentId, user);
  }

  @ApiOperation({ summary: "Delete a review note" })
  @Roles(UserRole.PLATFORM_ADMIN)
  @RequirePermissions("courses:publish")
  @Delete("admin/courses/:batchId/comments/:commentId")
  removeComment(
    @Param("batchId") batchId: string,
    @Param("commentId") commentId: string,
    @CurrentUser() user: AuthedUser,
  ) {
    return this.comments.remove(batchId, commentId, user);
  }

  @ApiOperation({ summary: "How many courses are waiting for a review decision" })
  @Roles(UserRole.PLATFORM_ADMIN)
  @RequirePermissions("courses:read")
  @Get("admin/courses/review-queue/count")
  queueCount() {
    return this.review.queueCount();
  }

  @ApiOperation({ summary: "Courses waiting for a review decision" })
  @Roles(UserRole.PLATFORM_ADMIN)
  @RequirePermissions("courses:read")
  @Get("admin/courses/review-queue")
  queue(@CurrentUser() user: AuthedUser, @Query("mine") mine?: string) {
    return this.review.queue(user, mine === "true");
  }

  @ApiOperation({ summary: "Send a course for review" })
  @Roles(UserRole.PLATFORM_ADMIN, UserRole.INSTRUCTOR)
  @RequirePermissions("courses:write")
  @Post("admin/courses/:batchId/submit-for-review")
  submit(
    @Param("batchId") batchId: string,
    @Body() dto: SubmitForReviewDto,
    @CurrentUser() user: AuthedUser,
  ) {
    return this.review.submit(batchId, dto, user);
  }

  @ApiOperation({ summary: "Pull a course back out of the review queue" })
  @Roles(UserRole.PLATFORM_ADMIN, UserRole.INSTRUCTOR)
  @RequirePermissions("courses:write")
  @Post("admin/courses/:batchId/withdraw-review")
  withdraw(
    @Param("batchId") batchId: string,
    @Body() dto: WithdrawSubmissionDto,
    @CurrentUser() user: AuthedUser,
  ) {
    return this.review.withdraw(batchId, dto, user);
  }

  @ApiOperation({ summary: "Approve a course or send it back for changes" })
  @Roles(UserRole.PLATFORM_ADMIN)
  @RequirePermissions("courses:publish")
  @Post("admin/courses/:batchId/review-decision")
  decide(
    @Param("batchId") batchId: string,
    @Body() dto: ReviewDecisionDto,
    @CurrentUser() user: AuthedUser,
  ) {
    return this.review.decide(batchId, dto, user);
  }

  @ApiOperation({ summary: "What a course still needs before review" })
  @Roles(UserRole.PLATFORM_ADMIN, UserRole.INSTRUCTOR)
  @RequirePermissions("courses:read")
  @Get("admin/courses/:batchId/readiness")
  readiness(@Param("batchId") batchId: string) {
    return this.review.readinessFor(batchId);
  }

  @ApiOperation({ summary: "Schedule an approved course to publish (admin)" })
  @Roles(UserRole.PLATFORM_ADMIN)
  @Post("admin/courses/:batchId/schedule-publication")
  schedulePublication(
    @Param("batchId") batchId: string,
    @Body() dto: SchedulePublicationDto,
    @CurrentUser() user: AuthedUser,
  ) {
    return this.review.schedulePublication(batchId, dto.publishAt ?? "", user);
  }

  @ApiOperation({ summary: "Cancel a scheduled publication (admin)" })
  @Roles(UserRole.PLATFORM_ADMIN)
  @Delete("admin/courses/:batchId/schedule-publication")
  cancelScheduledPublication(
    @Param("batchId") batchId: string,
    @CurrentUser() user: AuthedUser,
  ) {
    return this.review.cancelScheduledPublication(batchId, user);
  }

  @ApiOperation({ summary: "Publish an approved course (admin)" })
  @Roles(UserRole.PLATFORM_ADMIN)
  @RequirePermissions("courses:publish")
  @Post("admin/courses/:batchId/publish")
  publish(
    @Param("batchId") batchId: string,
    @CurrentUser() user: AuthedUser,
  ) {
    return this.review.publish(batchId, user);
  }

  @ApiOperation({ summary: "Take a course back out of the catalogue" })
  @Roles(UserRole.PLATFORM_ADMIN)
  @RequirePermissions("courses:publish")
  @Post("admin/courses/:batchId/unpublish")
  unpublish(
    @Param("batchId") batchId: string,
    @CurrentUser() user: AuthedUser,
  ) {
    return this.review.unpublish(batchId, user);
  }

  @ApiOperation({ summary: "Make a published course active or inactive" })
  @Roles(UserRole.PLATFORM_ADMIN)
  @RequirePermissions("courses:publish")
  @Post("admin/courses/:batchId/active")
  setActive(
    @Param("batchId") batchId: string,
    @Body() dto: SetActiveDto,
    @CurrentUser() user: AuthedUser,
  ) {
    return this.review.setActive(batchId, dto, user);
  }

  @ApiOperation({ summary: "Who can review this course" })
  @Roles(UserRole.PLATFORM_ADMIN, UserRole.INSTRUCTOR)
  @RequirePermissions("courses:read")
  @Get("admin/courses/:batchId/reviewers")
  listReviewers(@Param("batchId") batchId: string) {
    return this.review.listReviewers(batchId);
  }

  @ApiOperation({ summary: "Route this course to specific reviewers" })
  @Roles(UserRole.PLATFORM_ADMIN, UserRole.INSTRUCTOR)
  @RequirePermissions("courses:write")
  @Put("admin/courses/:batchId/reviewers")
  assignReviewers(
    @Param("batchId") batchId: string,
    @Body() dto: AssignReviewersDto,
    @CurrentUser() user: AuthedUser,
  ) {
    return this.review.assignReviewers(batchId, dto, user);
  }

  @ApiOperation({ summary: "The full review trail for a course" })
  @Roles(UserRole.PLATFORM_ADMIN, UserRole.INSTRUCTOR)
  @RequirePermissions("courses:read")
  @Get("admin/courses/:batchId/review-history")
  history(@Param("batchId") batchId: string) {
    return this.review.history(batchId);
  }
}
