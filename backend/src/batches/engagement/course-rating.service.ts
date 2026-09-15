import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { and, desc, eq, ilike, or, sql, SQL } from "drizzle-orm";
import { PostgresJsDatabase } from "drizzle-orm/postgres-js";

import { CLOCK, Clock } from "../../common/clock";
import { DATABASE_CONNECTION } from "../../database/database.module";
import * as schema from "../../database/schema";
import { batches, courseRatings, users } from "../../database/schema";
import {
  BatchAccessService,
  SignedInViewer,
  Viewer,
} from "../access/batch-access.service";

export interface RatingSummary {
  items: PresentedRating[];
  average: number | null;
  count: number;
  distribution: Record<string, number>;
  hiddenCount?: number;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

interface PresentedRating {
  ratingId: string;
  rating: number;
  title: string | null;
  body: string | null;
  status: string;
  hiddenBy: string | null;
  hiddenReason: string | null;
  instructorReply: string | null;
  repliedAt: Date | null;
  createdAt: Date;
  author: { userId: string; name: string; email: string | null } | null;
  batchId: string;
  batchTitle?: string;
}

const EMPTY_DISTRIBUTION = { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0 };
const DEFAULT_PAGE_LIMIT = 25;
const MAX_PAGE_LIMIT = 100;

@Injectable()
export class CourseRatingService {
  constructor(
    @Inject(DATABASE_CONNECTION)
    private readonly db: PostgresJsDatabase<typeof schema>,
    @Inject(CLOCK) private readonly clock: Clock,
    private readonly access: BatchAccessService,
  ) {}

  async rate(
    batchId: string,
    viewer: SignedInViewer,
    input: { rating: number; title?: string; body?: string },
  ) {
    if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) {
      throw new BadRequestException("A rating is a whole number from 1 to 5");
    }

    const access = await this.access.require(batchId, viewer, "READ");
    if (!access.enrollment && !access.isStaff) {
      throw new NotFoundException("Batch not found");
    }

    const now = this.clock.now();
    const [saved] = await this.db
      .insert(courseRatings)
      .values({
        batchId,
        userId: viewer.userId,
        rating: input.rating,
        title: input.title ?? null,
        body: input.body ?? null,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: [courseRatings.batchId, courseRatings.userId],
        set: {
          rating: input.rating,
          title: input.title ?? null,
          body: input.body ?? null,
          updatedAt: now,
        },
      })
      .returning();

    return saved;
  }

  async summaryFor(batchId: string): Promise<RatingSummary> {
    const rows = await this.db
      .select({ rating: courseRatings, author: users })
      .from(courseRatings)
      .leftJoin(users, eq(users.userId, courseRatings.userId))
      .where(
        and(
          eq(courseRatings.batchId, batchId),
          eq(courseRatings.status, "PUBLISHED"),
          eq(courseRatings.isDeleted, false),
        ),
      )
      .orderBy(desc(courseRatings.createdAt));

    return this.summarise(rows);
  }

  async listForModeration(filters: {
    batchId?: string;
    rating?: number;
    status?: "PUBLISHED" | "HIDDEN";
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<RatingSummary> {
    const page = Math.max(1, filters.page ?? 1);
    const limit = Math.min(
      Math.max(1, filters.limit ?? DEFAULT_PAGE_LIMIT),
      MAX_PAGE_LIMIT,
    );
    const offset = (page - 1) * limit;

    const conditions: SQL[] = [eq(courseRatings.isDeleted, false)];
    if (filters.batchId) {
      conditions.push(eq(courseRatings.batchId, filters.batchId));
    }
    if (filters.rating) {
      conditions.push(eq(courseRatings.rating, filters.rating));
    }
    if (filters.status) {
      conditions.push(eq(courseRatings.status, filters.status));
    }
    const term = filters.search?.trim();
    if (term) {
      const pattern = `%${term}%`;
      const searchCondition = or(
        ilike(courseRatings.title, pattern),
        ilike(courseRatings.body, pattern),
        ilike(users.firstName, pattern),
        ilike(users.lastName, pattern),
        ilike(users.email, pattern),
        ilike(batches.title, pattern),
      );
      if (searchCondition) conditions.push(searchCondition);
    }

    const where = and(...conditions);

    const [statRows, [{ total }], rows] = await Promise.all([
      this.db
        .select({
          rating: courseRatings.rating,
          status: courseRatings.status,
        })
        .from(courseRatings)
        .leftJoin(users, eq(users.userId, courseRatings.userId))
        .leftJoin(batches, eq(batches.batchId, courseRatings.batchId))
        .where(where),
      this.db
        .select({ total: sql<number>`count(*)::int` })
        .from(courseRatings)
        .leftJoin(users, eq(users.userId, courseRatings.userId))
        .leftJoin(batches, eq(batches.batchId, courseRatings.batchId))
        .where(where),
      this.db
        .select({ rating: courseRatings, author: users, batch: batches })
        .from(courseRatings)
        .leftJoin(users, eq(users.userId, courseRatings.userId))
        .leftJoin(batches, eq(batches.batchId, courseRatings.batchId))
        .where(where)
        .orderBy(desc(courseRatings.createdAt))
        .limit(limit)
        .offset(offset),
    ]);

    const summary = this.summarise(
      rows.map((row) => ({ rating: row.rating, author: row.author })),
      { fromStats: statRows },
    );
    summary.items = summary.items.map((item, index) => ({
      ...item,
      batchTitle: rows[index]?.batch?.title ?? undefined,
    }));
    summary.pagination = {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
    return summary;
  }

  async hide(ratingId: string, viewer: SignedInViewer, reason: string) {
    if (!reason?.trim()) {
      throw new BadRequestException(
        "Say why this review is being hidden, so the decision is answerable",
      );
    }
    await this.requireRating(ratingId);

    const [updated] = await this.db
      .update(courseRatings)
      .set({
        status: "HIDDEN",
        hiddenBy: viewer.userId,
        hiddenReason: reason.trim(),
        updatedAt: this.clock.now(),
      })
      .where(eq(courseRatings.ratingId, ratingId))
      .returning();

    return updated;
  }

  async publish(ratingId: string) {
    await this.requireRating(ratingId);

    const [updated] = await this.db
      .update(courseRatings)
      .set({
        status: "PUBLISHED",
        hiddenBy: null,
        hiddenReason: null,
        updatedAt: this.clock.now(),
      })
      .where(eq(courseRatings.ratingId, ratingId))
      .returning();

    return updated;
  }

  async reply(
    batchId: string,
    ratingId: string,
    viewer: SignedInViewer,
    body: string,
  ) {
    const isStaff = await this.access.isStaff(batchId, viewer);
    if (!isStaff) {
      throw new ForbiddenException(
        "Only an instructor on this course can reply to its reviews",
      );
    }
    if (!body?.trim()) {
      throw new BadRequestException("Write something to reply with");
    }

    const rating = await this.requireRating(ratingId);
    if (rating.batchId !== batchId) {
      throw new NotFoundException("Review not found");
    }

    return this.writeReply(ratingId, viewer.userId, body);
  }

  async adminReply(ratingId: string, viewer: SignedInViewer, body: string) {
    if (!body?.trim()) {
      throw new BadRequestException("Write something to reply with");
    }
    await this.requireRating(ratingId);
    return this.writeReply(ratingId, viewer.userId, body);
  }

  async myRating(batchId: string, viewer: Viewer) {
    if (!viewer.userId) return null;
    const [row] = await this.db
      .select()
      .from(courseRatings)
      .where(
        and(
          eq(courseRatings.batchId, batchId),
          eq(courseRatings.userId, viewer.userId),
          eq(courseRatings.isDeleted, false),
        ),
      )
      .limit(1);
    return row ?? null;
  }

  private async requireRating(ratingId: string) {
    const [row] = await this.db
      .select()
      .from(courseRatings)
      .where(
        and(
          eq(courseRatings.ratingId, ratingId),
          eq(courseRatings.isDeleted, false),
        ),
      )
      .limit(1);
    if (!row) throw new NotFoundException("Review not found");
    return row;
  }

  private async writeReply(ratingId: string, userId: string, body: string) {
    const [updated] = await this.db
      .update(courseRatings)
      .set({
        instructorReply: body.trim(),
        repliedBy: userId,
        repliedAt: this.clock.now(),
        updatedAt: this.clock.now(),
      })
      .where(eq(courseRatings.ratingId, ratingId))
      .returning();

    return updated;
  }

  private summarise(
    rows: Array<{
      rating: typeof courseRatings.$inferSelect;
      author: typeof users.$inferSelect | null;
    }>,
    opts?: {
      fromStats?: Array<{ rating: number; status: string }>;
    },
  ): RatingSummary {
    const distribution: Record<string, number> = { ...EMPTY_DISTRIBUTION };
    let total = 0;
    let counted = 0;
    let hiddenCount = 0;

    const forStats = opts?.fromStats ?? rows.map((row) => row.rating);
    for (const row of forStats) {
      const key = String(row.rating);
      distribution[key] = (distribution[key] ?? 0) + 1;
      if (row.status === "PUBLISHED") {
        total += row.rating;
        counted += 1;
      } else if (row.status === "HIDDEN") {
        hiddenCount += 1;
      }
    }

    return {
      items: rows.map((row) => ({
        ratingId: row.rating.ratingId,
        rating: row.rating.rating,
        title: row.rating.title,
        body: row.rating.body,
        status: row.rating.status,
        hiddenBy: row.rating.hiddenBy,
        hiddenReason: row.rating.hiddenReason,
        instructorReply: row.rating.instructorReply,
        repliedAt: row.rating.repliedAt,
        createdAt: row.rating.createdAt,
        batchId: row.rating.batchId,
        author: row.author
          ? {
              userId: row.author.userId,
              name:
                [row.author.firstName, row.author.lastName]
                  .filter(Boolean)
                  .join(" ") || "A learner",
              email: row.author.email ?? null,
            }
          : null,
      })),
      average: counted === 0 ? null : round(total / counted),
      count: counted,
      distribution,
      hiddenCount,
    };
  }
}

function round(value: number): number {
  return Math.round(value * 10) / 10;
}
