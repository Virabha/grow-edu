import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from "@nestjs/common";
import { and, asc, desc, eq, isNotNull, isNull, lte, or, sql } from "drizzle-orm";
import {
  isRichDocument,
  richDocumentToPlainText,
} from "../../common/rich-document/rich-document";
import { PostgresJsDatabase } from "drizzle-orm/postgres-js";

import { DATABASE_CONNECTION } from "../../database/database.module";
import * as schema from "../../database/schema";
import {
  aiDoubtAnswers,
  batchAnnouncements,
  batchDoubtReplies,
  batchDoubts,
  batchQuizQuestions,
  batchQuizzes,
  batchResources,
  batchSubjects,
  lessons,
  subjectLessons,
  users,
} from "../../database/schema";
import { NotificationsService } from "../../notifications/notifications.service";
import {
  BatchAccessService,
  SignedInViewer,
  Viewer,
} from "../access/batch-access.service";
import { BatchMediaService } from "../batch-media.service";
import {
  FilesService,
  type FileAvailability,
} from "../../files/files.service";
import { CLOCK, Clock } from "../../common/clock";
import {
  JOB_QUEUE,
  JobQueue,
  registerAndRepeat,
} from "../../jobs/job-queue";
import {
  CreateBatchAnnouncementDto,
  UpdateBatchAnnouncementDto,
} from "../dto/batch-announcement.dto";
import {
  CreateBatchDoubtDto,
  CreateDoubtReplyDto,
  UpdateBatchDoubtDto,
} from "../dto/batch-doubt.dto";
import {
  CreateBatchResourceDto,
  UpdateBatchResourceDto,
} from "../dto/batch-resource.dto";

const ANNOUNCE_BATCH_JOB = "batch.announcement.fanout";

type AnnouncementFanout = {
  batchId: string;
  title: string;
  body: string;
  slug: string;
};

const AUTHOR_COLUMNS = {
  userId: users.userId,
  firstName: users.firstName,
  lastName: users.lastName,
  profileImage: users.profileImage,
  role: users.role,
} as const;

type AnchorContext =
  | { type: "LESSON"; lessonId: string; title: string }
  | { type: "QUESTION"; questionId: string; prompt: string }
  | null;

export const CLOSE_STALE_DOUBTS_JOB = "batches.doubts.close-stale";
const STALE_DOUBT_DAYS = 7;
const WARN_BEFORE_DAYS = 6;
const MILLIS_PER_DAY = 86_400_000;
const EVERY_HOUR = 60 * 60 * 1000;

type DoubtStatus = "OPEN" | "ANSWERED" | "CLOSED";

function nextStatusAfterReply(
  current: DoubtStatus,
  fromStaff: boolean,
): DoubtStatus {
  if (fromStaff) return "ANSWERED";
  return current === "ANSWERED" ? "OPEN" : current;
}

@Injectable()
export class BatchEngagementService implements OnModuleInit {
  constructor(
    @Inject(DATABASE_CONNECTION)
    private readonly db: PostgresJsDatabase<typeof schema>,
    private readonly access: BatchAccessService,
    private readonly media: BatchMediaService,
    private readonly files: FilesService,
    private readonly notifications: NotificationsService,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(JOB_QUEUE) private readonly jobs: JobQueue,
  ) {}

  private readonly logger = new Logger(BatchEngagementService.name);

  onModuleInit(): void {
    this.jobs.register<AnnouncementFanout>(
      ANNOUNCE_BATCH_JOB,
      async ({ batchId, title, body, slug }) => {
        await this.notifications.fanout(
          await this.access.enrolledUserIds(batchId),
          {
            type: "BATCH_ANNOUNCEMENT",
            title: `Announcement: ${title}`,
            body: body.slice(0, 200),
            link: `/batches/${slug}?tab=announcements`,
            batchId,
          },
        );
      },
    );

    registerAndRepeat(
      this.jobs,
      CLOSE_STALE_DOUBTS_JOB,
      async () => {
        await this.closeStaleDoubts();
      },
      EVERY_HOUR,
      (err) => this.logger.error("Could not close stale doubts", err),
    );
  }

  async listAnnouncements(batchId: string, viewer: Viewer) {
    await this.access.require(batchId, viewer, "READ");
    return this.db
      .select()
      .from(batchAnnouncements)
      .where(
        and(
          eq(batchAnnouncements.batchId, batchId),
          eq(batchAnnouncements.isDeleted, false),
        ),
      )
      .orderBy(
        desc(batchAnnouncements.pinned),
        desc(batchAnnouncements.createdAt),
      )
      .limit(200);
  }

  async createAnnouncement(
    batchId: string,
    dto: CreateBatchAnnouncementDto,
    authorId: string,
  ) {
    const batch = await this.access.requireBatch(batchId);
    const [created] = await this.db
      .insert(batchAnnouncements)
      .values({
        batchId,
        authorId,
        title: dto.title,
        body: dto.body,
        pinned: dto.pinned ?? false,
      })
      .returning();

    await this.jobs.enqueue<AnnouncementFanout>(ANNOUNCE_BATCH_JOB, {
      batchId,
      title: dto.title,
      body: dto.body,
      slug: batch.slug,
    });
    return created;
  }

  async updateAnnouncement(
    batchId: string,
    announcementId: string,
    dto: UpdateBatchAnnouncementDto,
  ) {
    await this.requireAnnouncement(batchId, announcementId);
    const [updated] = await this.db
      .update(batchAnnouncements)
      .set({
        ...(dto.title !== undefined && { title: dto.title }),
        ...(dto.body !== undefined && { body: dto.body }),
        ...(dto.pinned !== undefined && { pinned: dto.pinned }),
        updatedAt: new Date(),
      })
      .where(eq(batchAnnouncements.announcementId, announcementId))
      .returning();
    return updated;
  }

  async deleteAnnouncement(batchId: string, announcementId: string) {
    await this.requireAnnouncement(batchId, announcementId);
    await this.db
      .update(batchAnnouncements)
      .set({ isDeleted: true, updatedAt: new Date() })
      .where(eq(batchAnnouncements.announcementId, announcementId));
    return { success: true };
  }

  async listResources(
    batchId: string,
    viewer: Viewer,
    filters: {
      type?: "DPP" | "NOTES" | "REFERENCE";
      subjectId?: string;
      attachedToLessonId?: string;
    },
  ) {
    const { isStaff } = await this.access.require(batchId, viewer, "READ");
    const conditions = [
      eq(batchResources.batchId, batchId),
      eq(batchResources.isDeleted, false),
    ];
    if (filters.type) conditions.push(eq(batchResources.type, filters.type));
    if (filters.subjectId) {
      conditions.push(eq(batchResources.subjectId, filters.subjectId));
    }
    if (filters.attachedToLessonId) {
      conditions.push(
        eq(batchResources.attachedToLessonId, filters.attachedToLessonId),
      );
    }
    if (!isStaff) {
      const now = this.clock.now();
      const published = or(
        isNull(batchResources.publishAt),
        lte(batchResources.publishAt, now),
      );
      if (published) conditions.push(published);
    }

    const rows = await this.db
      .select()
      .from(batchResources)
      .where(and(...conditions))
      .orderBy(
        asc(batchResources.type),
        asc(batchResources.dayNumber),
        desc(batchResources.createdAt),
      )
      .limit(500);

    const fileKeys = rows.map((r) => r.fileKey).filter((k): k is string => !!k);
    const availability = await this.files.checkBulkAvailability(fileKeys);
    return rows.map((r) => this.presentResource(r, isStaff, availability));
  }

  async resolveDoubt(
    batchId: string,
    doubtId: string,
    viewer: SignedInViewer,
  ) {
    const { isStaff } = await this.access.require(batchId, viewer, "READ");
    const doubt = await this.requireDoubt(batchId, doubtId);

    if (!isStaff && doubt.askedBy !== viewer.userId) {
      throw new NotFoundException("Doubt not found");
    }

    const [updated] = await this.db
      .update(batchDoubts)
      .set({ status: "CLOSED", updatedAt: this.clock.now() })
      .where(eq(batchDoubts.doubtId, doubtId))
      .returning();

    return updated;
  }

  async reopenDoubt(batchId: string, doubtId: string, viewer: SignedInViewer) {
    const { isStaff } = await this.access.require(batchId, viewer, "READ");
    const doubt = await this.requireDoubt(batchId, doubtId);

    if (!isStaff && doubt.askedBy !== viewer.userId) {
      throw new NotFoundException("Doubt not found");
    }

    const [updated] = await this.db
      .update(batchDoubts)
      .set({
        status: "OPEN",
        answeredAt: null,
        updatedAt: this.clock.now(),
      })
      .where(eq(batchDoubts.doubtId, doubtId))
      .returning();

    return updated;
  }

  async closeStaleDoubts(): Promise<number> {
    const now = this.clock.now();
    const closeCutoff = new Date(now.getTime() - STALE_DOUBT_DAYS * MILLIS_PER_DAY);
    const warnCutoff = new Date(now.getTime() - WARN_BEFORE_DAYS * MILLIS_PER_DAY);

    const toWarn = await this.db
      .select({
        doubtId: batchDoubts.doubtId,
        batchId: batchDoubts.batchId,
        askedBy: batchDoubts.askedBy,
        title: batchDoubts.title,
      })
      .from(batchDoubts)
      .where(
        and(
          eq(batchDoubts.status, "ANSWERED"),
          eq(batchDoubts.isDeleted, false),
          isNotNull(batchDoubts.answeredAt),
          lte(batchDoubts.answeredAt, warnCutoff),
          isNull(batchDoubts.staleWarnedAt),
        ),
      );

    for (const doubt of toWarn) {
      await this.db
        .update(batchDoubts)
        .set({ staleWarnedAt: now, updatedAt: now })
        .where(eq(batchDoubts.doubtId, doubt.doubtId));

      await this.notifications.create({
        userId: doubt.askedBy,
        type: "BATCH_DOUBT_REPLY",
        title: `Your doubt will close soon: ${doubt.title}`,
        body: "Your doubt has been answered. Reply if you still need help, or it will close automatically.",
        batchId: doubt.batchId,
      });
    }

    const closed = await this.db
      .update(batchDoubts)
      .set({ status: "CLOSED", updatedAt: now })
      .where(
        and(
          eq(batchDoubts.status, "ANSWERED"),
          eq(batchDoubts.isDeleted, false),
          isNotNull(batchDoubts.answeredAt),
          lte(batchDoubts.answeredAt, closeCutoff),
        ),
      )
      .returning({ doubtId: batchDoubts.doubtId });

    return closed.length;
  }

  async createResource(
    batchId: string,
    dto: CreateBatchResourceDto,
    uploadedBy: string,
  ) {
    const batch = await this.access.requireBatch(batchId);
    const [created] = await this.db
      .insert(batchResources)
      .values({
        batchId,
        subjectId: dto.subjectId,
        attachedToLessonId: dto.attachedToLessonId,
        title: dto.title,
        description: dto.description,
        type: dto.type,
        fileKey: dto.fileKey,
        fileSize: dto.fileSize,
        pageCount: dto.pageCount,
        dayNumber: dto.dayNumber,
        publishAt: dto.publishAt ? new Date(dto.publishAt) : null,
        isDownloadable: dto.isDownloadable ?? false,
        uploadedBy,
      })
      .returning();

    const linked = dto.attachedToLessonId
      ? created
      : await this.mirrorResourceToLesson(created, uploadedBy);

    if (!dto.publishAt || new Date(dto.publishAt) <= this.clock.now()) {
      const label =
        dto.type === "DPP"
          ? "DPP"
          : dto.type === "NOTES"
            ? "notes"
            : "resource";
      await this.notifications.fanout(
        await this.access.enrolledUserIds(batchId),
        {
          type: "BATCH_RESOURCE_ADDED",
          title: `New ${label}: ${dto.title}`,
          link: `/batches/${batch.slug}?tab=resources`,
          batchId,
        },
      );
    }
    return linked;
  }

  async updateResource(
    batchId: string,
    resourceId: string,
    dto: UpdateBatchResourceDto,
  ) {
    await this.requireResource(batchId, resourceId);
    const [updated] = await this.db
      .update(batchResources)
      .set({
        ...(dto.title !== undefined && { title: dto.title }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.type !== undefined && { type: dto.type }),
        ...(dto.subjectId !== undefined && { subjectId: dto.subjectId }),
        ...(dto.fileKey !== undefined && { fileKey: dto.fileKey }),
        ...(dto.fileSize !== undefined && { fileSize: dto.fileSize }),
        ...(dto.pageCount !== undefined && { pageCount: dto.pageCount }),
        ...(dto.dayNumber !== undefined && { dayNumber: dto.dayNumber }),
        ...(dto.publishAt !== undefined && {
          publishAt: dto.publishAt ? new Date(dto.publishAt) : null,
        }),
        ...(dto.isDownloadable !== undefined && {
          isDownloadable: dto.isDownloadable,
        }),
        updatedAt: new Date(),
      })
      .where(eq(batchResources.resourceId, resourceId))
      .returning();
    return updated;
  }

  async deleteResource(batchId: string, resourceId: string) {
    const resource = await this.requireResource(batchId, resourceId);
    const now = this.clock.now();
    await this.db
      .update(batchResources)
      .set({ isDeleted: true, updatedAt: now })
      .where(eq(batchResources.resourceId, resourceId));

    if (resource.lessonId !== null) {
      await this.db
        .update(lessons)
        .set({ isDeleted: true, updatedAt: now })
        .where(eq(lessons.lessonId, resource.lessonId));
      await this.db
        .update(subjectLessons)
        .set({ isDeleted: true })
        .where(eq(subjectLessons.lessonId, resource.lessonId));
    }
    return { success: true };
  }

  private async mirrorResourceToLesson(
    resource: typeof batchResources.$inferSelect,
    createdBy: string,
  ): Promise<typeof batchResources.$inferSelect> {
    const subjectId =
      resource.subjectId ?? (await this.firstSubjectOf(resource.batchId));
    if (subjectId === null) return resource;

    const now = this.clock.now();
    const [placed] = await this.db
      .select({
        next: sql<number>`coalesce(max(${subjectLessons.order}), 0) + 1`,
      })
      .from(subjectLessons)
      .where(eq(subjectLessons.subjectId, subjectId));
    const order = placed?.next ?? 1;

    const [lesson] = await this.db
      .insert(lessons)
      .values({
        subjectId,
        title: resource.title,
        description: resource.description,
        type: "DOCUMENT",
        documentFileKey: resource.fileKey,
        documentPageCount: resource.pageCount,
        resourceId: resource.resourceId,
        status: "READY",
        order,
        createdBy,
        publishAt: resource.publishAt,
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    await this.db.insert(subjectLessons).values({
      subjectId,
      lessonId: lesson.lessonId,
      order,
      unlockAt: resource.publishAt,
    });

    const [updated] = await this.db
      .update(batchResources)
      .set({ lessonId: lesson.lessonId, updatedAt: now })
      .where(eq(batchResources.resourceId, resource.resourceId))
      .returning();
    return updated;
  }

  private async firstSubjectOf(batchId: string): Promise<string | null> {
    const [subject] = await this.db
      .select({ subjectId: batchSubjects.subjectId })
      .from(batchSubjects)
      .where(
        and(
          eq(batchSubjects.batchId, batchId),
          eq(batchSubjects.isDeleted, false),
        ),
      )
      .orderBy(asc(batchSubjects.displayOrder))
      .limit(1);
    return subject?.subjectId ?? null;
  }

  async listResourceLibrary(batchId: string, viewer: Viewer) {
    const { isStaff } = await this.access.require(batchId, viewer, "READ");
    const conditions = [
      eq(batchResources.batchId, batchId),
      eq(batchResources.isDeleted, false),
    ];
    if (!isStaff) {
      const now = this.clock.now();
      const published = or(
        isNull(batchResources.publishAt),
        lte(batchResources.publishAt, now),
      );
      if (published) conditions.push(published);
    }

    const rows = await this.db
      .select()
      .from(batchResources)
      .where(and(...conditions))
      .orderBy(
        asc(batchResources.subjectId),
        asc(batchResources.type),
        asc(batchResources.dayNumber),
        desc(batchResources.createdAt),
      );

    const libFileKeys = rows.map((r) => r.fileKey).filter((k): k is string => !!k);
    const libAvailability = await this.files.checkBulkAvailability(libFileKeys);

    type Row = (typeof rows)[number];
    const grouped = new Map<string | null, Map<string, Row[]>>();

    for (const row of rows) {
      const subjectKey = row.subjectId;
      let typeMap = grouped.get(subjectKey);
      if (!typeMap) {
        typeMap = new Map<string, Row[]>();
        grouped.set(subjectKey, typeMap);
      }
      let bucket = typeMap.get(row.type);
      if (!bucket) {
        bucket = [];
        typeMap.set(row.type, bucket);
      }
      bucket.push(row);
    }

    return [...grouped.entries()].map(([subjectId, typeMap]) => ({
      subjectId,
      groups: [...typeMap.entries()].map(([type, resources]) => ({
        type,
        resources: resources.map((r) => this.presentResource(r, isStaff, libAvailability)),
      })),
    }));
  }

  async listDoubts(
    batchId: string,
    viewer: SignedInViewer,
    filters: { mine?: boolean; status?: string; anchorId?: string },
  ) {
    const { isStaff } = await this.access.require(batchId, viewer, "READ");
    const conditions = [
      eq(batchDoubts.batchId, batchId),
      eq(batchDoubts.isDeleted, false),
    ];
    if (!isStaff) {
      conditions.push(eq(batchDoubts.askedBy, viewer.userId));
    } else if (filters.mine) {
      conditions.push(eq(batchDoubts.askedBy, viewer.userId));
    }
    if (filters.status) {
      conditions.push(
        eq(
          batchDoubts.status,
          filters.status as "OPEN" | "ANSWERED" | "CLOSED",
        ),
      );
    }
    if (filters.anchorId) {
      conditions.push(eq(batchDoubts.anchorId, filters.anchorId));
    }

    const rows = await this.db
      .select({ doubt: batchDoubts, author: AUTHOR_COLUMNS })
      .from(batchDoubts)
      .innerJoin(users, eq(batchDoubts.askedBy, users.userId))
      .where(and(...conditions))
      .orderBy(desc(batchDoubts.createdAt));

    return rows.map((r) => ({
      ...r.doubt,
      author: this.presentAuthor(r.author),
    }));
  }

  async getDoubt(batchId: string, doubtId: string, viewer: SignedInViewer) {
    const { isStaff } = await this.access.require(batchId, viewer, "READ");
    const [row] = await this.db
      .select({ doubt: batchDoubts, author: AUTHOR_COLUMNS })
      .from(batchDoubts)
      .innerJoin(users, eq(batchDoubts.askedBy, users.userId))
      .where(
        and(
          eq(batchDoubts.doubtId, doubtId),
          eq(batchDoubts.batchId, batchId),
          eq(batchDoubts.isDeleted, false),
        ),
      )
      .limit(1);
    if (!row) throw new NotFoundException("Doubt not found");
    if (!isStaff && row.doubt.askedBy !== viewer.userId) {
      throw new NotFoundException("Doubt not found");
    }

    const replies = await this.db
      .select({ reply: batchDoubtReplies, author: AUTHOR_COLUMNS })
      .from(batchDoubtReplies)
      .innerJoin(users, eq(batchDoubtReplies.authorId, users.userId))
      .where(
        and(
          eq(batchDoubtReplies.doubtId, doubtId),
          eq(batchDoubtReplies.isDeleted, false),
        ),
      )
      .orderBy(asc(batchDoubtReplies.createdAt));

    const anchorContext = await this.resolveAnchorContext(
      row.doubt.anchorType,
      row.doubt.anchorId,
    );

    const [aiAnswerRow] = await this.db
      .select({
        answerText: aiDoubtAnswers.answerText,
        source: aiDoubtAnswers.source,
        status: aiDoubtAnswers.status,
        citations: aiDoubtAnswers.citations,
        markedUnhelpfulAt: aiDoubtAnswers.markedUnhelpfulAt,
      })
      .from(aiDoubtAnswers)
      .where(eq(aiDoubtAnswers.doubtId, doubtId))
      .limit(1);

    return {
      ...row.doubt,
      author: this.presentAuthor(row.author),
      anchorContext,
      aiAnswer: aiAnswerRow ?? null,
      replies: replies.map((r) => ({
        ...r.reply,
        author: this.presentAuthor(r.author),
      })),
    };
  }

  async createDoubt(
    batchId: string,
    dto: CreateBatchDoubtDto,
    viewer: SignedInViewer,
  ) {
    await this.access.require(batchId, viewer, "READ");

    const anchorType = dto.anchorType ?? "BATCH";

    if (anchorType === "LESSON") {
      if (!dto.anchorId) {
        throw new BadRequestException("anchorId is required for LESSON anchor");
      }
      await this.requireLessonInBatch(batchId, dto.anchorId);
    } else if (anchorType === "QUESTION") {
      if (!dto.anchorId) {
        throw new BadRequestException(
          "anchorId is required for QUESTION anchor",
        );
      }
      await this.requireQuestionInBatch(batchId, dto.anchorId);
    }

    const [created] = await this.db
      .insert(batchDoubts)
      .values({
        batchId,
        askedBy: viewer.userId,
        title: dto.title,
        body: dto.body,
        subjectId: dto.subjectId,
        consentToAttribution: dto.consentToAttribution ?? false,
        createdAt: this.clock.now(),
        updatedAt: this.clock.now(),
        anchorType,
        anchorId: dto.anchorId ?? null,
        attachments: dto.attachments ?? [],
      })
      .returning();
    return created;
  }

  async updateDoubt(
    batchId: string,
    doubtId: string,
    dto: UpdateBatchDoubtDto,
    viewer: Viewer,
  ) {
    await this.access.require(batchId, viewer, "READ");
    const existing = await this.requireDoubt(batchId, doubtId);
    const isAuthor = existing.askedBy === viewer.userId;
    const isAdmin = viewer.role === "PLATFORM_ADMIN";
    if (!isAuthor && !isAdmin) {
      throw new ForbiddenException("Cannot edit this doubt");
    }

    const [updated] = await this.db
      .update(batchDoubts)
      .set({
        ...(dto.title !== undefined && { title: dto.title }),
        ...(dto.body !== undefined && { body: dto.body }),
        ...(dto.subjectId !== undefined && { subjectId: dto.subjectId }),
        ...(dto.attachments !== undefined && { attachments: dto.attachments }),
        ...(dto.consentToAttribution !== undefined &&
          isAuthor && { consentToAttribution: dto.consentToAttribution }),
        ...(dto.status !== undefined && isAdmin && { status: dto.status }),
        updatedAt: new Date(),
      })
      .where(eq(batchDoubts.doubtId, doubtId))
      .returning();
    return updated;
  }

  async deleteDoubt(batchId: string, doubtId: string, viewer: Viewer) {
    await this.access.require(batchId, viewer, "READ");
    const existing = await this.requireDoubt(batchId, doubtId);
    if (
      existing.askedBy !== viewer.userId &&
      viewer.role !== "PLATFORM_ADMIN"
    ) {
      throw new ForbiddenException("Cannot delete this doubt");
    }
    await this.db
      .update(batchDoubts)
      .set({ isDeleted: true, updatedAt: new Date() })
      .where(eq(batchDoubts.doubtId, doubtId));
    return { success: true };
  }

  async addDoubtReply(
    batchId: string,
    doubtId: string,
    dto: CreateDoubtReplyDto,
    viewer: SignedInViewer,
  ) {
    const { batch, isStaff } = await this.access.require(
      batchId,
      viewer,
      "READ",
    );
    const doubt = await this.requireDoubt(batchId, doubtId);

    const richDoc =
      dto.bodyRich !== undefined && isRichDocument(dto.bodyRich)
        ? dto.bodyRich
        : null;
    const plainBody = richDoc
      ? richDocumentToPlainText(richDoc)
      : (dto.body ?? "");

    if (!plainBody && !richDoc) {
      throw new BadRequestException("Reply body is required");
    }

    const [reply] = await this.db
      .insert(batchDoubtReplies)
      .values({
        doubtId,
        authorId: viewer.userId,
        body: plainBody,
        bodyRich: richDoc ?? undefined,
        attachments: dto.attachments ?? [],
        isOfficial: isStaff,
      })
      .returning();

    await this.db
      .update(batchDoubts)
      .set({
        replyCount: sql`${batchDoubts.replyCount} + 1`,
        status: nextStatusAfterReply(doubt.status, isStaff),
        answeredAt: isStaff ? this.clock.now() : null,
        staleWarnedAt: null,
        updatedAt: this.clock.now(),
      })
      .where(eq(batchDoubts.doubtId, doubtId));

    if (doubt.askedBy !== viewer.userId) {
      await this.notifications.create({
        userId: doubt.askedBy,
        type: "BATCH_DOUBT_REPLY",
        title: isStaff
          ? `Your doubt was answered: ${doubt.title}`
          : `New reply on: ${doubt.title}`,
        body: plainBody.slice(0, 200),
        link: `/batches/${batch.slug}/doubts/${doubtId}`,
        batchId,
      });
    }

    return reply;
  }

  async deleteDoubtReply(
    batchId: string,
    doubtId: string,
    replyId: string,
    viewer: Viewer,
  ) {
    await this.access.require(batchId, viewer, "READ");
    await this.requireDoubt(batchId, doubtId);
    const [reply] = await this.db
      .select()
      .from(batchDoubtReplies)
      .where(
        and(
          eq(batchDoubtReplies.replyId, replyId),
          eq(batchDoubtReplies.doubtId, doubtId),
        ),
      )
      .limit(1);
    if (!reply) throw new NotFoundException("Reply not found");
    if (reply.authorId !== viewer.userId && viewer.role !== "PLATFORM_ADMIN") {
      throw new ForbiddenException("Cannot delete this reply");
    }
    await this.db
      .update(batchDoubtReplies)
      .set({ isDeleted: true, updatedAt: new Date() })
      .where(eq(batchDoubtReplies.replyId, replyId));
    return { success: true };
  }

  private async resolveAnchorContext(
    anchorType: "BATCH" | "LESSON" | "QUESTION",
    anchorId: string | null,
  ): Promise<AnchorContext> {
    if (anchorType === "LESSON" && anchorId) {
      const [lesson] = await this.db
        .select({ lessonId: lessons.lessonId, title: lessons.title })
        .from(lessons)
        .where(eq(lessons.lessonId, anchorId))
        .limit(1);
      if (!lesson) return null;
      return { type: "LESSON", lessonId: lesson.lessonId, title: lesson.title };
    }
    if (anchorType === "QUESTION" && anchorId) {
      const [question] = await this.db
        .select({
          questionId: batchQuizQuestions.questionId,
          prompt: batchQuizQuestions.prompt,
        })
        .from(batchQuizQuestions)
        .where(eq(batchQuizQuestions.questionId, anchorId))
        .limit(1);
      if (!question) return null;
      return {
        type: "QUESTION",
        questionId: question.questionId,
        prompt: question.prompt,
      };
    }
    return null;
  }

  private async requireLessonInBatch(
    batchId: string,
    lessonId: string,
  ): Promise<void> {
    const [row] = await this.db
      .select({ lessonId: lessons.lessonId })
      .from(subjectLessons)
      .innerJoin(lessons, eq(lessons.lessonId, subjectLessons.lessonId))
      .innerJoin(
        batchSubjects,
        eq(batchSubjects.subjectId, subjectLessons.subjectId),
      )
      .where(
        and(
          eq(subjectLessons.lessonId, lessonId),
          eq(subjectLessons.isDeleted, false),
          eq(batchSubjects.batchId, batchId),
          eq(lessons.isDeleted, false),
        ),
      )
      .limit(1);
    if (!row) {
      throw new BadRequestException(
        "Anchor lesson does not belong to this batch",
      );
    }
  }

  private async requireQuestionInBatch(
    batchId: string,
    questionId: string,
  ): Promise<void> {
    const [row] = await this.db
      .select({ questionId: batchQuizQuestions.questionId })
      .from(batchQuizQuestions)
      .innerJoin(
        batchQuizzes,
        eq(batchQuizzes.quizId, batchQuizQuestions.quizId),
      )
      .where(
        and(
          eq(batchQuizQuestions.questionId, questionId),
          eq(batchQuizzes.batchId, batchId),
          eq(batchQuizQuestions.isDeleted, false),
        ),
      )
      .limit(1);
    if (!row) {
      throw new BadRequestException(
        "Anchor question does not belong to this batch",
      );
    }
  }

  private presentResource(
    row: typeof batchResources.$inferSelect,
    isStaff: boolean,
    availability: Map<string, FileAvailability>,
  ) {
    const key = row.fileKey;
    const fileAvailability: FileAvailability = key
      ? (availability.get(key) ?? "unknown")
      : "available";
    const fileMissing = fileAvailability === "missing";
    const url = fileMissing ? null : this.media.url(key);
    return {
      ...row,
      fileUrl: url,
      viewUrl: url,
      downloadUrl: row.isDownloadable || isStaff ? url : null,
      fileMissing,
      fileAvailability,
    };
  }

  private presentAuthor(author: {
    userId: string;
    firstName: string | null;
    lastName: string | null;
    profileImage: string | null;
    role: string;
  }) {
    return { ...author, profileImage: this.media.url(author.profileImage) };
  }

  private async requireDoubt(batchId: string, doubtId: string) {
    const [doubt] = await this.db
      .select()
      .from(batchDoubts)
      .where(
        and(
          eq(batchDoubts.doubtId, doubtId),
          eq(batchDoubts.batchId, batchId),
          eq(batchDoubts.isDeleted, false),
        ),
      )
      .limit(1);
    if (!doubt) throw new NotFoundException("Doubt not found");
    return doubt;
  }

  private async requireAnnouncement(batchId: string, announcementId: string) {
    const [announcement] = await this.db
      .select()
      .from(batchAnnouncements)
      .where(
        and(
          eq(batchAnnouncements.announcementId, announcementId),
          eq(batchAnnouncements.batchId, batchId),
          eq(batchAnnouncements.isDeleted, false),
        ),
      )
      .limit(1);
    if (!announcement) throw new NotFoundException("Announcement not found");
    return announcement;
  }

  private async requireResource(batchId: string, resourceId: string) {
    const [resource] = await this.db
      .select()
      .from(batchResources)
      .where(
        and(
          eq(batchResources.resourceId, resourceId),
          eq(batchResources.batchId, batchId),
          eq(batchResources.isDeleted, false),
        ),
      )
      .limit(1);
    if (!resource) throw new NotFoundException("Resource not found");
    return resource;
  }
}
