import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from "@nestjs/common";
import { and, desc, eq, inArray, isNotNull, lte, sql } from "drizzle-orm";
import { PostgresJsDatabase } from "drizzle-orm/postgres-js";

import { AuditLogService } from "../../audit/audit-log.service";
import { CacheService } from "../../cache/cache.service";
import { CLOCK, Clock } from "../../common/clock";
import { DATABASE_CONNECTION } from "../../database/database.module";
import * as schema from "../../database/schema";
import {
  batchInstructors,
  batchReviewEvents,
  batchReviewers,
  batchSubjects,
  batches,
  lessons,
  users,
} from "../../database/schema";
import { Queryable } from "../../database/transaction";
import { readinessOf, type Readiness } from "./publishable";
import {
  JOB_QUEUE,
  JobQueue,
  registerAndRepeat,
} from "../../jobs/job-queue";

export const PUBLISH_DUE_COURSES_JOB = "course.publish.scheduled";
const EVERY_FIVE_MINUTES = 5 * 60 * 1000;
import { NotificationsService } from "../../notifications/notifications.service";
import { CACHE_PREFIX } from "../catalogue/batch-catalogue.service";
import {
  AssignReviewersDto,
  ReviewDecisionDto,
  SetActiveDto,
  SubmitForReviewDto,
  WithdrawSubmissionDto,
} from "./course-review.dto";

type BatchRow = typeof batches.$inferSelect;
type ReviewEvent = (typeof batchReviewEvents.$inferSelect)["event"];

export interface Actor {
  userId: string;
  role: string;
}

const REVIEWER_ROLES = new Set(["PLATFORM_ADMIN"]);

@Injectable()
export class CourseReviewService implements OnModuleInit {
  constructor(
    @Inject(DATABASE_CONNECTION)
    private readonly db: PostgresJsDatabase<typeof schema>,
    @Inject(CLOCK) private readonly clock: Clock,
    private readonly audit: AuditLogService,
    private readonly notifications: NotificationsService,
    private readonly cache: CacheService,
    @Inject(JOB_QUEUE) private readonly jobs: JobQueue,
  ) {}

  private readonly logger = new Logger(CourseReviewService.name);

  private async invalidate(): Promise<void> {
    await this.cache.delByPrefix(CACHE_PREFIX);
  }

  onModuleInit(): void {
    registerAndRepeat(
      this.jobs,
      PUBLISH_DUE_COURSES_JOB,
      async () => {
        await this.publishDueCourses();
      },
      EVERY_FIVE_MINUTES,
      (err) =>
        this.logger.error("Could not schedule course publication", err),
    );
  }

  async submit(batchId: string, dto: SubmitForReviewDto, actor: Actor) {
    const batch = await this.requireBatch(batchId);
    await this.requireAuthor(batch, actor);

    if (batch.reviewState === "PENDING_REVIEW") {
      throw new BadRequestException("This course is already waiting for review");
    }
    if (batch.reviewState === "APPROVED" && batch.publishedAt) {
      throw new BadRequestException(
        "This course is already approved and published. Edit it and submit again only after making changes.",
      );
    }

    await this.assertReadyForReview(batch);

    const unchanged = await this.resubmittedWithoutChanges(batch, dto);

    const now = this.clock.now();
    const historyNote = unchanged
      ? [
          dto.notes?.trim(),
          "Resubmitted with no changes since the reviewer asked for changes.",
        ]
          .filter((part) => Boolean(part))
          .join("\n\n")
      : dto.notes;

    const updated = await this.db.transaction(async (tx) => {
      const [row] = await tx
        .update(batches)
        .set({
          reviewState: "PENDING_REVIEW",
          submittedBy: actor.userId,
          submittedAt: now,
          reviewNotes: dto.notes ?? null,
          reviewedBy: null,
          reviewedAt: null,
          updatedAt: now,
        })
        .where(eq(batches.batchId, batchId))
        .returning();

      await this.recordEvent(
        batchId,
        "SUBMITTED",
        actor.userId,
        historyNote,
        tx,
      );
      await this.audit.record({
        action: "course.submit-for-review",
        targetType: "batch",
        targetId: batchId,
        before: { reviewState: batch.reviewState },
        after: {
          reviewState: "PENDING_REVIEW",
          noChangesSinceReview: unchanged,
        },
        tx,
      });

      return row;
    });

    if (dto.reviewerIds?.length) {
      await this.assignReviewers(
        batchId,
        { reviewerIds: dto.reviewerIds },
        actor,
      );
    }

    await this.notifyReviewers(batchId, updated.title, actor.userId);
    await this.invalidate();

    return this.present(updated);
  }

  private async resubmittedWithoutChanges(
    batch: BatchRow,
    dto: SubmitForReviewDto,
  ): Promise<boolean> {
    if (batch.reviewState !== "CHANGES_REQUESTED") return false;

    const requestedAt = await this.lastReviewEventAt(
      batch.batchId,
      "CHANGES_REQUESTED",
    );
    if (requestedAt === null) return false;

    const changedAt = await this.lastContentChangeAt(batch);
    if (changedAt.getTime() > requestedAt.getTime()) return false;

    if (dto.confirmNoChanges === true) return true;

    throw new BadRequestException({
      code: "NO_CHANGES_SINCE_REVIEW",
      message:
        "Nothing has changed since the reviewer asked for changes. Make the edits they asked for, or confirm you want to send it back unchanged.",
      changesRequestedAt: requestedAt.toISOString(),
    });
  }

  async withdraw(
    batchId: string,
    dto: WithdrawSubmissionDto,
    actor: Actor,
  ) {
    const batch = await this.requireBatch(batchId);
    await this.requireAuthor(batch, actor);

    if (batch.reviewState !== "PENDING_REVIEW") {
      throw new BadRequestException(
        "Only a course waiting for review can be withdrawn",
      );
    }

    const now = this.clock.now();
    const updated = await this.db.transaction(async (tx) => {
      const [row] = await tx
        .update(batches)
        .set({
          reviewState: "DRAFT",
          submittedBy: null,
          submittedAt: null,
          updatedAt: now,
        })
        .where(eq(batches.batchId, batchId))
        .returning();

      await this.recordEvent(batchId, "WITHDRAWN", actor.userId, dto.notes, tx);
      await this.audit.record({
        action: "course.withdraw-review",
        targetType: "batch",
        targetId: batchId,
        before: { reviewState: batch.reviewState },
        after: { reviewState: "DRAFT" },
        tx,
      });

      return row;
    });

    await this.invalidate();
    return this.present(updated);
  }

  async decide(batchId: string, dto: ReviewDecisionDto, actor: Actor) {
    const batch = await this.requireBatch(batchId);
    await this.requireReviewer(batchId, actor);

    if (batch.reviewState !== "PENDING_REVIEW") {
      throw new BadRequestException(
        "This course is not waiting for a review decision",
      );
    }
    if (dto.decision === "REQUEST_CHANGES" && !dto.notes?.trim()) {
      throw new BadRequestException(
        "Say what needs changing so the author can act on it",
      );
    }

    const now = this.clock.now();
    const approved = dto.decision === "APPROVE";
    const publishNow = approved && dto.publishNow === true;

    if (approved && batch.awardsCertificate && !batch.certificateDesignId) {
      throw new BadRequestException(
        "This course says it awards a certificate. Choose a template before approving it.",
      );
    }

    if (publishNow) this.assertWouldBeServable(batch, now);

    const before = this.servableState(batch);

    const updated = await this.db.transaction(async (tx) => {
      if (approved) {
        await this.readyLessonsOf(batchId, now, tx);
      }

      const [row] = await tx
        .update(batches)
        .set({
          reviewState: approved ? "APPROVED" : "CHANGES_REQUESTED",
          reviewedBy: actor.userId,
          reviewedAt: now,
          reviewNotes: dto.notes ?? null,
          ...(publishNow
            ? {
                publishedAt: now,
                isActive: true,
                status: this.statusFor(batch, now),
                scheduledPublishAt: null,
              }
            : {}),
          updatedAt: now,
        })
        .where(eq(batches.batchId, batchId))
        .returning();

      await this.recordEvent(
        batchId,
        approved ? "APPROVED" : "CHANGES_REQUESTED",
        actor.userId,
        dto.notes,
        tx,
      );
      if (publishNow) {
        await this.recordEvent(batchId, "PUBLISHED", actor.userId, null, tx);
      }

      await this.audit.record({
        action: approved ? "course.approve" : "course.request-changes",
        targetType: "batch",
        targetId: batchId,
        before,
        after: this.servableState(row),
        tx,
      });

      return row;
    });

    await this.notifyAuthor(batch, updated, approved, dto.notes);
    await this.invalidate();

    return this.present(updated);
  }

  async publish(batchId: string, actor: Actor) {
    const batch = await this.requireBatch(batchId);

    if (batch.reviewState !== "APPROVED") {
      throw new BadRequestException(
        "A course must be approved before it can be published",
      );
    }
    if (batch.publishedAt) {
      throw new BadRequestException("This course is already published");
    }

    const now = this.clock.now();
    this.assertWouldBeServable(batch, now);

    const before = this.servableState(batch);

    const updated = await this.db.transaction(async (tx) => {
      await this.readyLessonsOf(batchId, now, tx);

      const [row] = await tx
        .update(batches)
        .set({
          publishedAt: now,
          isActive: true,
          status: this.statusFor(batch, now),
          scheduledPublishAt: null,
          updatedAt: now,
        })
        .where(eq(batches.batchId, batchId))
        .returning();

      await this.recordEvent(batchId, "PUBLISHED", actor.userId, null, tx);
      await this.audit.record({
        action: "course.publish",
        targetType: "batch",
        targetId: batchId,
        before,
        after: this.servableState(row),
        tx,
      });

      return row;
    });

    await this.invalidate();
    return this.present(updated);
  }

  async unpublish(batchId: string, actor: Actor) {
    const batch = await this.requireBatch(batchId);
    if (!batch.publishedAt) {
      throw new BadRequestException("This course is not published");
    }

    const now = this.clock.now();
    const before = this.servableState(batch);

    const updated = await this.db.transaction(async (tx) => {
      const [row] = await tx
        .update(batches)
        .set({
          publishedAt: null,
          status: "DRAFT",
          isActive: false,
          scheduledPublishAt: null,
          updatedAt: now,
        })
        .where(eq(batches.batchId, batchId))
        .returning();

      await this.recordEvent(batchId, "UNPUBLISHED", actor.userId, null, tx);
      await this.audit.record({
        action: "course.unpublish",
        targetType: "batch",
        targetId: batchId,
        before,
        after: this.servableState(row),
        tx,
      });

      return row;
    });

    await this.invalidate();
    return this.present(updated);
  }

  async setActive(batchId: string, dto: SetActiveDto, actor: Actor) {
    const batch = await this.requireBatch(batchId);

    if (dto.isActive && !batch.publishedAt) {
      throw new BadRequestException(
        "Publish the course before making it active",
      );
    }
    if (batch.isActive === dto.isActive) {
      return this.present(batch);
    }

    const now = this.clock.now();
    const before = this.servableState(batch);

    const updated = await this.db.transaction(async (tx) => {
      const [row] = await tx
        .update(batches)
        .set({ isActive: dto.isActive, updatedAt: now })
        .where(eq(batches.batchId, batchId))
        .returning();

      await this.recordEvent(
        batchId,
        dto.isActive ? "ACTIVATED" : "DEACTIVATED",
        actor.userId,
        dto.reason,
        tx,
      );
      await this.audit.record({
        action: dto.isActive ? "course.activate" : "course.deactivate",
        targetType: "batch",
        targetId: batchId,
        before,
        after: this.servableState(row),
        tx,
      });

      return row;
    });

    await this.invalidate();
    return this.present(updated);
  }

  async queueCount(): Promise<{ count: number }> {
    const [row] = await this.db
      .select({ total: sql<number>`count(*)::int` })
      .from(batches)
      .where(
        and(eq(batches.isDeleted, false), eq(batches.reviewState, "PENDING_REVIEW")),
      );
    return { count: row?.total ?? 0 };
  }

  async queue(actor: Actor, mine: boolean) {
    const conditions = [
      eq(batches.isDeleted, false),
      eq(batches.reviewState, "PENDING_REVIEW"),
    ];

    if (mine) {
      const assigned = await this.db
        .select({ batchId: batchReviewers.batchId })
        .from(batchReviewers)
        .where(eq(batchReviewers.reviewerId, actor.userId));
      const ids = assigned.map((row) => row.batchId);
      if (ids.length === 0) return [];
      conditions.push(inArray(batches.batchId, ids));
    }

    const rows = await this.db
      .select()
      .from(batches)
      .where(and(...conditions))
      .orderBy(desc(batches.submittedAt));

    const ids = rows.map((row) => row.batchId);
    const [submitters, reviewers] = await Promise.all([
      this.namesFor(rows.map((row) => row.submittedBy)),
      this.reviewersFor(ids),
    ]);

    return rows.map((row) => ({
      ...this.present(row),
      submittedByName: row.submittedBy
        ? (submitters.get(row.submittedBy) ?? null)
        : null,
      reviewers: reviewers.get(row.batchId) ?? [],
    }));
  }

  async assignReviewers(
    batchId: string,
    dto: AssignReviewersDto,
    actor: Actor,
  ) {
    await this.requireBatch(batchId);

    const unique = [...new Set(dto.reviewerIds)];
    if (unique.length > 0) {
      const found = await this.db
        .select({ userId: users.userId, role: users.role })
        .from(users)
        .where(inArray(users.userId, unique));

      if (found.length !== unique.length) {
        throw new BadRequestException("One of those reviewers does not exist");
      }
      const notReviewer = found.find((row) => !REVIEWER_ROLES.has(row.role));
      if (notReviewer) {
        throw new BadRequestException(
          "Only platform admins can be assigned as course reviewers",
        );
      }
    }

    await this.db
      .delete(batchReviewers)
      .where(eq(batchReviewers.batchId, batchId));

    if (unique.length > 0) {
      await this.db.insert(batchReviewers).values(
        unique.map((reviewerId) => ({
          batchId,
          reviewerId,
          assignedBy: actor.userId,
          createdAt: this.clock.now(),
        })),
      );
    }

    return (await this.reviewersFor([batchId])).get(batchId) ?? [];
  }

  async listReviewers(batchId: string) {
    await this.requireBatch(batchId);
    return (await this.reviewersFor([batchId])).get(batchId) ?? [];
  }

  async history(batchId: string) {
    await this.requireBatch(batchId);
    const rows = await this.db
      .select()
      .from(batchReviewEvents)
      .where(eq(batchReviewEvents.batchId, batchId))
      .orderBy(desc(batchReviewEvents.createdAt));

    const info = await this.actorInfoFor(rows.map((row) => row.actorId));
    return rows.map((row) => ({
      reviewEventId: row.reviewEventId,
      event: row.event,
      actorId: row.actorId,
      actorName: info.get(row.actorId)?.name ?? null,
      actorRole: info.get(row.actorId)?.role ?? null,
      notes: row.notes,
      createdAt: row.createdAt,
    }));
  }

  private servableState(batch: BatchRow): Record<string, unknown> {
    return {
      publishedAt: batch.publishedAt ? batch.publishedAt.toISOString() : null,
      status: batch.status,
      isActive: batch.isActive,
      visibility: batch.visibility,
      reviewState: batch.reviewState,
      slug: batch.slug,
      servable: batch.publishedAt !== null && batch.isActive,
    };
  }

  private assertWouldBeServable(batch: BatchRow, now: Date): void {
    if (!batch.slug?.trim()) {
      throw new BadRequestException(
        "This course has no URL slug, so the public course page would not resolve. Add one before publishing.",
      );
    }
    if (this.statusFor(batch, now) === "COMPLETED") {
      throw new BadRequestException(
        "This course's end date has already passed, so publishing it would leave it out of the catalogue. Update the dates first.",
      );
    }
  }

  private async lastReviewEventAt(
    batchId: string,
    event: ReviewEvent,
  ): Promise<Date | null> {
    const [row] = await this.db
      .select({ createdAt: batchReviewEvents.createdAt })
      .from(batchReviewEvents)
      .where(
        and(
          eq(batchReviewEvents.batchId, batchId),
          eq(batchReviewEvents.event, event),
        ),
      )
      .orderBy(desc(batchReviewEvents.createdAt))
      .limit(1);
    return row?.createdAt ?? null;
  }

  private async lastContentChangeAt(batch: BatchRow): Promise<Date> {
    let latest = batch.updatedAt;

    const sections = await this.db
      .select({
        subjectId: batchSubjects.subjectId,
        updatedAt: batchSubjects.updatedAt,
      })
      .from(batchSubjects)
      .where(
        and(
          eq(batchSubjects.batchId, batch.batchId),
          eq(batchSubjects.isDeleted, false),
        ),
      );

    for (const section of sections) {
      if (section.updatedAt.getTime() > latest.getTime()) {
        latest = section.updatedAt;
      }
    }

    if (sections.length === 0) return latest;

    const items = await this.db
      .select({ updatedAt: lessons.updatedAt })
      .from(lessons)
      .where(
        and(
          inArray(
            lessons.subjectId,
            sections.map((section) => section.subjectId),
          ),
          eq(lessons.isDeleted, false),
        ),
      );

    for (const item of items) {
      if (item.updatedAt.getTime() > latest.getTime()) {
        latest = item.updatedAt;
      }
    }

    return latest;
  }

  private statusFor(batch: BatchRow, now: Date): BatchRow["status"] {
    if (batch.endDate && batch.endDate.getTime() < now.getTime()) {
      return "COMPLETED";
    }
    if (batch.startDate && batch.startDate.getTime() <= now.getTime()) {
      return "ONGOING";
    }
    if (!batch.startDate && !batch.endDate) return "ONGOING";
    return "UPCOMING";
  }

  private async readyLessonsOf(
    batchId: string,
    now: Date,
    tx?: Queryable,
  ): Promise<void> {
    const db = tx ?? this.db;
    const sections = await db
      .select({ subjectId: batchSubjects.subjectId })
      .from(batchSubjects)
      .where(
        and(
          eq(batchSubjects.batchId, batchId),
          eq(batchSubjects.isDeleted, false),
        ),
      );
    if (sections.length === 0) return;

    await db
      .update(lessons)
      .set({ status: "READY", updatedAt: now })
      .where(
        and(
          inArray(
            lessons.subjectId,
            sections.map((section) => section.subjectId),
          ),
          eq(lessons.isDeleted, false),
        ),
      );
  }

  async readinessFor(batchId: string): Promise<Readiness> {
    const batch = await this.requireBatch(batchId);
    return this.readinessOfBatch(batch);
  }

  private async readinessOfBatch(batch: BatchRow): Promise<Readiness> {
    const [[{ instructorCount }], sections] = await Promise.all([
      this.db
        .select({ instructorCount: sql<number>`count(*)::int` })
        .from(batchInstructors)
        .where(eq(batchInstructors.batchId, batch.batchId)),
      this.db
        .select({ subjectId: batchSubjects.subjectId })
        .from(batchSubjects)
        .where(
          and(
            eq(batchSubjects.batchId, batch.batchId),
            eq(batchSubjects.isDeleted, false),
          ),
        ),
    ]);

    const subjectIds = sections.map((section) => section.subjectId);
    const items =
      subjectIds.length === 0
        ? []
        : await this.db
            .select()
            .from(lessons)
            .where(
              and(
                inArray(lessons.subjectId, subjectIds),
                eq(lessons.isDeleted, false),
              ),
            );

    return readinessOf({
      batch,
      instructorCount,
      sectionCount: sections.length,
      items,
    });
  }

  private async assertReadyForReview(batch: BatchRow): Promise<void> {
    const readiness = await this.readinessOfBatch(batch);
    if (readiness.submittable) return;

    throw new BadRequestException({
      code: "COURSE_NOT_READY",
      message: "This course is not ready to go for review yet",
      missing: readiness.missing.filter((entry) => entry.blocksSubmission),
    });
  }


  private async requireBatch(batchId: string): Promise<BatchRow> {
    const [batch] = await this.db
      .select()
      .from(batches)
      .where(and(eq(batches.batchId, batchId), eq(batches.isDeleted, false)))
      .limit(1);
    if (!batch) throw new NotFoundException("Course not found");
    return batch;
  }

  private async requireAuthor(batch: BatchRow, actor: Actor): Promise<void> {
    if (actor.role === "PLATFORM_ADMIN") return;
    if (batch.createdBy === actor.userId) return;

    const [teaching] = await this.db
      .select({ id: batchInstructors.batchInstructorId })
      .from(batchInstructors)
      .where(
        and(
          eq(batchInstructors.batchId, batch.batchId),
          eq(batchInstructors.instructorId, actor.userId),
        ),
      )
      .limit(1);
    if (!teaching) {
      throw new ForbiddenException("This is not your course to submit");
    }
  }

  private async requireReviewer(batchId: string, actor: Actor): Promise<void> {
    if (!REVIEWER_ROLES.has(actor.role)) {
      throw new ForbiddenException("Only a reviewer can decide on a course");
    }
    const assigned = await this.db
      .select({ id: batchReviewers.batchReviewerId })
      .from(batchReviewers)
      .where(eq(batchReviewers.batchId, batchId));

    if (assigned.length === 0) return;

    const [mine] = await this.db
      .select({ id: batchReviewers.batchReviewerId })
      .from(batchReviewers)
      .where(
        and(
          eq(batchReviewers.batchId, batchId),
          eq(batchReviewers.reviewerId, actor.userId),
        ),
      )
      .limit(1);
    if (!mine) {
      throw new ForbiddenException(
        "This course is routed to specific reviewers and you are not one of them",
      );
    }
  }

  private async recordEvent(
    batchId: string,
    event: ReviewEvent,
    actorId: string,
    notes?: string | null,
    tx?: Queryable,
  ): Promise<void> {
    await (tx ?? this.db).insert(batchReviewEvents).values({
      batchId,
      event,
      actorId,
      notes: notes?.trim() ? notes.trim() : null,
      createdAt: this.clock.now(),
    });
  }

  private async namesFor(
    ids: (string | null)[],
  ): Promise<Map<string, string>> {
    const unique = [...new Set(ids.filter((id): id is string => Boolean(id)))];
    if (unique.length === 0) return new Map();
    const rows = await this.db
      .select({
        userId: users.userId,
        firstName: users.firstName,
        lastName: users.lastName,
        email: users.email,
      })
      .from(users)
      .where(inArray(users.userId, unique));
    return new Map(
      rows.map((row) => [
        row.userId,
        [row.firstName, row.lastName].filter(Boolean).join(" ").trim() ||
          row.email,
      ]),
    );
  }

  private async actorInfoFor(
    ids: (string | null)[],
  ): Promise<Map<string, { name: string; role: string }>> {
    const unique = [...new Set(ids.filter((id): id is string => Boolean(id)))];
    if (unique.length === 0) return new Map();
    const rows = await this.db
      .select({
        userId: users.userId,
        firstName: users.firstName,
        lastName: users.lastName,
        email: users.email,
        role: users.role,
      })
      .from(users)
      .where(inArray(users.userId, unique));
    return new Map(
      rows.map((row) => [
        row.userId,
        {
          name:
            [row.firstName, row.lastName].filter(Boolean).join(" ").trim() ||
            row.email,
          role: row.role,
        },
      ]),
    );
  }

  private async reviewersFor(batchIds: string[]) {
    const map = new Map<
      string,
      { reviewerId: string; name: string; email: string }[]
    >();
    if (batchIds.length === 0) return map;

    const rows = await this.db
      .select({
        batchId: batchReviewers.batchId,
        reviewerId: batchReviewers.reviewerId,
        firstName: users.firstName,
        lastName: users.lastName,
        email: users.email,
      })
      .from(batchReviewers)
      .leftJoin(users, eq(users.userId, batchReviewers.reviewerId))
      .where(inArray(batchReviewers.batchId, batchIds));

    for (const row of rows) {
      const list = map.get(row.batchId) ?? [];
      list.push({
        reviewerId: row.reviewerId,
        name:
          [row.firstName, row.lastName].filter(Boolean).join(" ").trim() ||
          (row.email ?? "Unknown"),
        email: row.email ?? "",
      });
      map.set(row.batchId, list);
    }
    return map;
  }

  private async notifyReviewers(
    batchId: string,
    title: string,
    actorId: string,
  ): Promise<void> {
    const assigned = await this.db
      .select({ reviewerId: batchReviewers.reviewerId })
      .from(batchReviewers)
      .where(eq(batchReviewers.batchId, batchId));

    const targets =
      assigned.length > 0
        ? assigned.map((row) => row.reviewerId)
        : (
            await this.db
              .select({ userId: users.userId })
              .from(users)
              .where(eq(users.role, "PLATFORM_ADMIN"))
          ).map((row) => row.userId);

    for (const reviewerId of targets) {
      if (reviewerId === actorId) continue;
      await this.notifications.notify({
        userId: reviewerId,
        type: "COURSE_REVIEW_REQUESTED",
        vars: {
          courseTitle: title,
          body: `${title} is waiting for your review.`,
        },
        link: `/admin/courses/review/${batchId}`,
        dedupeKey: `course-review:${batchId}:${actorId}`,
      });
    }
  }

  async schedulePublication(
    batchId: string,
    publishAt: string,
    _actor: Actor,
  ) {
    const batch = await this.requireBatch(batchId);
    if (batch.reviewState !== "APPROVED") {
      throw new BadRequestException(
        "Only an approved course can be scheduled to publish",
      );
    }

    const when = new Date(publishAt);
    if (when.getTime() <= this.clock.now().getTime()) {
      throw new BadRequestException(
        "A scheduled publication has to be in the future",
      );
    }

    const [updated] = await this.db
      .update(batches)
      .set({ scheduledPublishAt: when, updatedAt: this.clock.now() })
      .where(eq(batches.batchId, batchId))
      .returning();

    await this.audit.record({
      action: "course.schedule-publication",
      targetType: "batch",
      targetId: batchId,
      after: { scheduledPublishAt: when.toISOString() },
    });

    return this.present(updated);
  }

  async cancelScheduledPublication(batchId: string, _actor: Actor) {
    await this.requireBatch(batchId);

    const [updated] = await this.db
      .update(batches)
      .set({ scheduledPublishAt: null, updatedAt: this.clock.now() })
      .where(eq(batches.batchId, batchId))
      .returning();

    await this.audit.record({
      action: "course.cancel-scheduled-publication",
      targetType: "batch",
      targetId: batchId,
      after: { scheduledPublishAt: null },
    });

    return this.present(updated);
  }

  async publishDueCourses(): Promise<number> {
    const now = this.clock.now();
    const due = await this.db
      .select()
      .from(batches)
      .where(
        and(
          eq(batches.reviewState, "APPROVED"),
          eq(batches.isDeleted, false),
          isNotNull(batches.scheduledPublishAt),
          lte(batches.scheduledPublishAt, now),
        ),
      );

    let published = 0;

    for (const batch of due) {
      const before = this.servableState(batch);

      if (this.statusFor(batch, now) === "COMPLETED" || !batch.slug?.trim()) {
        await this.db
          .update(batches)
          .set({ scheduledPublishAt: null, updatedAt: now })
          .where(eq(batches.batchId, batch.batchId));
        await this.audit.record({
          action: "course.publish.scheduled.skipped",
          targetType: "batch",
          targetId: batch.batchId,
          before,
          after: {
            ...before,
            scheduledPublishAt: null,
            reason: !batch.slug?.trim()
              ? "The course has no URL slug"
              : "The course's end date has already passed",
          },
        });
        this.logger.warn(
          `Scheduled publication of ${batch.batchId} was skipped: it would not have been reachable`,
        );
        continue;
      }

      await this.db.transaction(async (tx) => {
        await this.readyLessonsOf(batch.batchId, now, tx);

        const [row] = await tx
          .update(batches)
          .set({
            publishedAt: now,
            isActive: true,
            status: this.statusFor(batch, now),
            scheduledPublishAt: null,
            updatedAt: now,
          })
          .where(eq(batches.batchId, batch.batchId))
          .returning();

        await this.recordEvent(
          batch.batchId,
          "PUBLISHED",
          batch.createdBy,
          null,
          tx,
        );
        await this.audit.record({
          action: "course.publish.scheduled",
          targetType: "batch",
          targetId: batch.batchId,
          before,
          after: this.servableState(row),
          tx,
        });
      });

      published += 1;
    }

    if (published > 0) await this.invalidate();
    return published;
  }

  private async notifyAuthor(
    before: BatchRow,
    after: BatchRow,
    approved: boolean,
    notes?: string,
  ): Promise<void> {
    const author = before.submittedBy ?? before.createdBy;
    if (!author) return;
    await this.notifications.notify({
      userId: author,
      type: approved ? "COURSE_APPROVED" : "COURSE_CHANGES_REQUESTED",
      vars: {
        courseTitle: after.title,
        body: approved
          ? `${after.title} was approved.`
          : `${after.title} needs changes: ${notes ?? ""}`.trim(),
      },
      link: `course-edit:${after.batchId}`,
      dedupeKey: `course-decision:${after.batchId}:${after.reviewedAt?.toISOString() ?? ""}`,
    });
  }

  private present(batch: BatchRow) {
    return {
      batchId: batch.batchId,
      title: batch.title,
      slug: batch.slug,
      status: batch.status,
      reviewState: batch.reviewState,
      isActive: batch.isActive,
      visibility: batch.visibility,
      publishedAt: batch.publishedAt,
      submittedBy: batch.submittedBy,
      submittedAt: batch.submittedAt,
      reviewedBy: batch.reviewedBy,
      reviewedAt: batch.reviewedAt,
      reviewNotes: batch.reviewNotes,
      startDate: batch.startDate,
      endDate: batch.endDate,
      thumbnail: batch.thumbnail,
      price: Number(batch.price),
      compareAtPrice: batch.compareAtPrice == null ? null : Number(batch.compareAtPrice),
      currency: batch.currency,
      categoryId: batch.categoryId,
      createdBy: batch.createdBy,
      createdAt: batch.createdAt,
      updatedAt: batch.updatedAt,
    };
  }
}
