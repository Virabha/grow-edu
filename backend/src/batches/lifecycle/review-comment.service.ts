import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import { PostgresJsDatabase } from "drizzle-orm/postgres-js";

import { CLOCK, Clock } from "../../common/clock";
import { DATABASE_CONNECTION } from "../../database/database.module";
import * as schema from "../../database/schema";
import {
  batchInstructors,
  batchReviewComments,
  batchSubjects,
  batches,
  lessons,
  users,
} from "../../database/schema";
import { NotificationsService } from "../../notifications/notifications.service";
import { CreateReviewCommentDto } from "./review-comment.dto";

interface Actor {
  userId: string;
  role: string;
}

@Injectable()
export class ReviewCommentService {
  constructor(
    @Inject(DATABASE_CONNECTION)
    private readonly db: PostgresJsDatabase<typeof schema>,
    @Inject(CLOCK) private readonly clock: Clock,
    private readonly notifications: NotificationsService,
  ) {}

  async list(batchId: string, actor: Actor) {
    await this.requireVisible(batchId, actor);

    const rows = await this.db
      .select({
        comment: batchReviewComments,
        subjectName: batchSubjects.name,
        lessonTitle: lessons.title,
        authorFirst: users.firstName,
        authorLast: users.lastName,
        authorEmail: users.email,
      })
      .from(batchReviewComments)
      .leftJoin(
        batchSubjects,
        eq(batchSubjects.subjectId, batchReviewComments.subjectId),
      )
      .leftJoin(lessons, eq(lessons.lessonId, batchReviewComments.lessonId))
      .leftJoin(users, eq(users.userId, batchReviewComments.authorId))
      .where(eq(batchReviewComments.batchId, batchId))
      .orderBy(desc(batchReviewComments.createdAt));

    return rows.map((row) => ({
      commentId: row.comment.commentId,
      batchId: row.comment.batchId,
      subjectId: row.comment.subjectId,
      subjectName: row.subjectName,
      lessonId: row.comment.lessonId,
      lessonTitle: row.lessonTitle,
      fieldName: row.comment.fieldName,
      body: row.comment.body,
      authorId: row.comment.authorId,
      authorName:
        [row.authorFirst, row.authorLast].filter(Boolean).join(" ").trim() ||
        row.authorEmail ||
        "Reviewer",
      resolvedAt: row.comment.resolvedAt,
      resolvedBy: row.comment.resolvedBy,
      createdAt: row.comment.createdAt,
    }));
  }

  async add(batchId: string, dto: CreateReviewCommentDto, actor: Actor) {
    const batch = await this.requireBatch(batchId);
    if (actor.role !== "PLATFORM_ADMIN") {
      throw new ForbiddenException("Only a reviewer can leave review comments");
    }

    if (dto.subjectId) await this.requireSubject(batchId, dto.subjectId);

    const now = this.clock.now();
    const [created] = await this.db
      .insert(batchReviewComments)
      .values({
        batchId,
        subjectId: dto.subjectId ?? null,
        lessonId: dto.lessonId ?? null,
        fieldName: dto.fieldName ?? null,
        body: dto.body.trim(),
        authorId: actor.userId,
        createdAt: now,
      })
      .returning();

    const author = batch.submittedBy ?? batch.createdBy;
    if (author && author !== actor.userId) {
      await this.notifications.notify({
        userId: author,
        type: "COURSE_CHANGES_REQUESTED",
        vars: {
          courseTitle: batch.title,
          body: `A reviewer left a note on ${batch.title}: ${dto.body.trim().slice(0, 160)}`,
        },
        link: `/admin/courses/${batchId}/edit`,
        dedupeKey: `course-comment:${created.commentId}`,
      });
    }

    return created;
  }

  async resolve(batchId: string, commentId: string, actor: Actor) {
    await this.requireVisible(batchId, actor);
    const [existing] = await this.db
      .select()
      .from(batchReviewComments)
      .where(
        and(
          eq(batchReviewComments.commentId, commentId),
          eq(batchReviewComments.batchId, batchId),
        ),
      )
      .limit(1);
    if (!existing) throw new NotFoundException("Comment not found");

    const [updated] = await this.db
      .update(batchReviewComments)
      .set({ resolvedAt: this.clock.now(), resolvedBy: actor.userId })
      .where(eq(batchReviewComments.commentId, commentId))
      .returning();
    return updated;
  }

  async reopen(batchId: string, commentId: string, actor: Actor) {
    await this.requireVisible(batchId, actor);
    const [updated] = await this.db
      .update(batchReviewComments)
      .set({ resolvedAt: null, resolvedBy: null })
      .where(
        and(
          eq(batchReviewComments.commentId, commentId),
          eq(batchReviewComments.batchId, batchId),
        ),
      )
      .returning();
    if (!updated) throw new NotFoundException("Comment not found");
    return updated;
  }

  async remove(batchId: string, commentId: string, actor: Actor) {
    if (actor.role !== "PLATFORM_ADMIN") {
      throw new ForbiddenException("Only a reviewer can delete a comment");
    }
    const deleted = await this.db
      .delete(batchReviewComments)
      .where(
        and(
          eq(batchReviewComments.commentId, commentId),
          eq(batchReviewComments.batchId, batchId),
        ),
      )
      .returning({ commentId: batchReviewComments.commentId });
    if (deleted.length === 0) throw new NotFoundException("Comment not found");
    return { success: true };
  }

  async openCount(batchId: string): Promise<number> {
    const rows = await this.db
      .select({ commentId: batchReviewComments.commentId })
      .from(batchReviewComments)
      .where(
        and(
          eq(batchReviewComments.batchId, batchId),
          isNull(batchReviewComments.resolvedAt),
        ),
      );
    return rows.length;
  }

  async openCountsFor(batchIds: string[]): Promise<Map<string, number>> {
    const map = new Map<string, number>();
    if (batchIds.length === 0) return map;
    const rows = await this.db
      .select({ batchId: batchReviewComments.batchId })
      .from(batchReviewComments)
      .where(
        and(
          inArray(batchReviewComments.batchId, batchIds),
          isNull(batchReviewComments.resolvedAt),
        ),
      );
    for (const row of rows) {
      map.set(row.batchId, (map.get(row.batchId) ?? 0) + 1);
    }
    return map;
  }

  private async requireBatch(batchId: string) {
    const [batch] = await this.db
      .select()
      .from(batches)
      .where(and(eq(batches.batchId, batchId), eq(batches.isDeleted, false)))
      .limit(1);
    if (!batch) throw new NotFoundException("Course not found");
    return batch;
  }

  private async requireSubject(batchId: string, subjectId: string) {
    const [subject] = await this.db
      .select({ subjectId: batchSubjects.subjectId })
      .from(batchSubjects)
      .where(
        and(
          eq(batchSubjects.subjectId, subjectId),
          eq(batchSubjects.batchId, batchId),
        ),
      )
      .limit(1);
    if (!subject) {
      throw new NotFoundException("That section is not part of this course");
    }
  }

  private async requireVisible(batchId: string, actor: Actor): Promise<void> {
    const batch = await this.requireBatch(batchId);
    if (actor.role === "PLATFORM_ADMIN") return;
    if (batch.createdBy === actor.userId) return;

    const [teaching] = await this.db
      .select({ id: batchInstructors.batchInstructorId })
      .from(batchInstructors)
      .where(
        and(
          eq(batchInstructors.batchId, batchId),
          eq(batchInstructors.instructorId, actor.userId),
        ),
      )
      .limit(1);
    if (!teaching) {
      throw new ForbiddenException("You cannot see this course's review notes");
    }
  }
}
