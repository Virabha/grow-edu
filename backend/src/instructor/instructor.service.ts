import { Injectable, Inject } from "@nestjs/common";
import { DATABASE_CONNECTION } from "../database/database.module";
import { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "../database/schema";
import { and, count, desc, eq, inArray, sql, sum } from "drizzle-orm";
import { FilesService } from "../files/files.service";

const COMMISSION_RATE = 30;

const MAX_PAGE_LIMIT = 100;

@Injectable()
export class InstructorService {
  constructor(
    @Inject(DATABASE_CONNECTION)
    private readonly db: PostgresJsDatabase<typeof schema>,
    private readonly filesService: FilesService,
  ) {}

  private ensureThumbnailUrl(thumbnail: string | null): string | null {
    if (!thumbnail) return null;
    if (thumbnail.startsWith("http")) return thumbnail;
    return this.filesService.getDownloadUrl(thumbnail);
  }

  private async assignedBatchIds(instructorId: string): Promise<string[]> {
    const rows = await this.db
      .select({ batchId: schema.batchInstructors.batchId })
      .from(schema.batchInstructors)
      .where(eq(schema.batchInstructors.instructorId, instructorId));
    return rows.map((r) => r.batchId);
  }

  async getDashboardStats(instructorId: string) {
    const batchIds = await this.assignedBatchIds(instructorId);

    if (batchIds.length === 0) {
      return {
        totalBatches: 0,
        totalStudents: 0,
        totalRevenue: 0,
        recentBatches: [],
      };
    }

    const [[students], [revenue], recentBatches] = await Promise.all([
      this.db
        .select({
          count: sql<number>`count(distinct ${schema.batchEnrollments.userId})::int`,
        })
        .from(schema.batchEnrollments)
        .where(
          and(
            inArray(schema.batchEnrollments.batchId, batchIds),
            eq(schema.batchEnrollments.status, "ACTIVE"),
          ),
        ),
      this.db
        .select({ total: sum(schema.payments.amount) })
        .from(schema.payments)
        .where(
          and(
            inArray(schema.payments.batchId, batchIds),
            eq(schema.payments.status, "COMPLETED"),
          ),
        ),
      this.db
        .select({
          batch: schema.batches,
          enrollmentCount: sql<number>`(
            select count(*)::int from batch_enrollments be
            where be.batch_id = ${schema.batches.batchId}
              and be.status = 'ACTIVE'
          )`,
        })
        .from(schema.batches)
        .where(
          and(
            inArray(schema.batches.batchId, batchIds),
            eq(schema.batches.isDeleted, false),
          ),
        )
        .orderBy(desc(schema.batches.createdAt))
        .limit(5),
    ]);

    return {
      totalBatches: batchIds.length,
      totalStudents: students.count,
      totalRevenue: revenue.total ? parseFloat(revenue.total) : 0,
      recentBatches: recentBatches.map((r) => ({
        ...r.batch,
        thumbnail: this.ensureThumbnailUrl(r.batch.thumbnail),
        enrollmentCount: Number(r.enrollmentCount),
      })),
    };
  }

  async getInstructorDashboard(instructorId: string) {
    const batchIds = await this.assignedBatchIds(instructorId);

    const empty = {
      stats: {
        courses: 0,
        publishedCourses: 0,
        learners: 0,
        revenue: 0,
        currency: "INR",
        averageRating: 0,
        pendingPayout: 0,
        lifetimeEarnings: 0,
      },
      revenueTrend: [],
    };

    if (batchIds.length === 0) return empty;

    const [publishedBatches, [students], [revenue], trend] = await Promise.all([
      this.db
        .select({ count: count() })
        .from(schema.batches)
        .where(
          and(
            inArray(schema.batches.batchId, batchIds),
            inArray(schema.batches.status, ["UPCOMING", "ONGOING"]),
            eq(schema.batches.isDeleted, false),
          ),
        ),
      this.db
        .select({
          count: sql<number>`count(distinct ${schema.batchEnrollments.userId})::int`,
        })
        .from(schema.batchEnrollments)
        .where(
          and(
            inArray(schema.batchEnrollments.batchId, batchIds),
            eq(schema.batchEnrollments.status, "ACTIVE"),
          ),
        ),
      this.db
        .select({ total: sum(schema.payments.amount) })
        .from(schema.payments)
        .where(
          and(
            inArray(schema.payments.batchId, batchIds),
            eq(schema.payments.status, "COMPLETED"),
          ),
        ),
      this.db
        .select({
          month: sql<string>`TO_CHAR(DATE_TRUNC('month', ${schema.payments.createdAt}), 'Mon YYYY')`,
          value: sql<string>`ROUND(SUM(${schema.payments.amount}::numeric) * ${(100 - COMMISSION_RATE) / 100}, 2)::text`,
        })
        .from(schema.payments)
        .where(
          and(
            inArray(schema.payments.batchId, batchIds),
            eq(schema.payments.status, "COMPLETED"),
            sql`${schema.payments.createdAt} >= NOW() - INTERVAL '12 months'`,
          ),
        )
        .groupBy(sql`DATE_TRUNC('month', ${schema.payments.createdAt})`)
        .orderBy(sql`DATE_TRUNC('month', ${schema.payments.createdAt}) ASC`),
    ]);

    const grossRevenue = revenue.total ? parseFloat(revenue.total) : 0;
    const lifetimeEarnings = parseFloat(
      (grossRevenue * (1 - COMMISSION_RATE / 100)).toFixed(2),
    );

    return {
      stats: {
        courses: batchIds.length,
        publishedCourses: publishedBatches[0]?.count ?? 0,
        learners: students.count,
        revenue: grossRevenue,
        currency: "INR",
        averageRating: 0,
        pendingPayout: lifetimeEarnings,
        lifetimeEarnings,
      },
      revenueTrend: trend.map((r) => ({
        month: r.month,
        value: parseFloat(r.value ?? "0"),
      })),
    };
  }

  async getInstructorSales(instructorId: string, page = 1, limit = 20) {
    const effectiveLimit = Math.min(limit, MAX_PAGE_LIMIT);
    const offset = (page - 1) * effectiveLimit;
    const batchIds = await this.assignedBatchIds(instructorId);

    if (batchIds.length === 0) {
      return {
        data: [],
        pagination: { page, limit: effectiveLimit, total: 0, totalPages: 0 },
      };
    }

    const batchWhere = and(
      inArray(schema.batches.batchId, batchIds),
      eq(schema.batches.isDeleted, false),
    );

    const [rows, [totalRow]] = await Promise.all([
      this.db
        .select({
          batchId: schema.batches.batchId,
          title: schema.batches.title,
          unitsSold: sql<number>`COUNT(${schema.payments.paymentId})::int`,
          grossRevenue: sql<string>`COALESCE(SUM(${schema.payments.amount}::numeric), 0)::text`,
        })
        .from(schema.batches)
        .leftJoin(
          schema.payments,
          and(
            eq(schema.payments.batchId, schema.batches.batchId),
            eq(schema.payments.status, "COMPLETED"),
          ),
        )
        .where(batchWhere)
        .groupBy(schema.batches.batchId, schema.batches.title)
        .orderBy(sql`SUM(${schema.payments.amount}::numeric) DESC NULLS LAST`)
        .limit(effectiveLimit)
        .offset(offset),
      this.db.select({ count: count() }).from(schema.batches).where(batchWhere),
    ]);

    const total = totalRow.count;

    return {
      data: rows.map((r) => {
        const gross = parseFloat(r.grossRevenue ?? "0");
        const net = parseFloat(
          (gross * (1 - COMMISSION_RATE / 100)).toFixed(2),
        );
        return {
          id: r.batchId,
          courseTitle: r.title,
          unitsSold: Number(r.unitsSold ?? 0),
          grossRevenue: gross,
          commissionRate: COMMISSION_RATE,
          netEarnings: net,
        };
      }),
      pagination: {
        page,
        limit: effectiveLimit,
        total,
        totalPages: Math.ceil(total / effectiveLimit),
      },
    };
  }

  async getInstructorCourses(instructorId: string, page = 1, limit = 50) {
    const effectiveLimit = Math.min(limit, MAX_PAGE_LIMIT);
    const offset = (page - 1) * effectiveLimit;
    const batchIds = await this.assignedBatchIds(instructorId);

    if (batchIds.length === 0) {
      return {
        data: [],
        pagination: { page, limit: effectiveLimit, total: 0, totalPages: 0 },
      };
    }

    const where = and(
      inArray(schema.batches.batchId, batchIds),
      eq(schema.batches.isDeleted, false),
    );

    const [rows, [total]] = await Promise.all([
      this.db
        .select({
          batchId: schema.batches.batchId,
          title: schema.batches.title,
          status: schema.batches.status,
        })
        .from(schema.batches)
        .where(where)
        .orderBy(desc(schema.batches.createdAt))
        .limit(effectiveLimit)
        .offset(offset),
      this.db.select({ count: count() }).from(schema.batches).where(where),
    ]);

    return {
      data: rows.map((r) => ({
        courseId: r.batchId,
        batchId: r.batchId,
        title: r.title,
        status: r.status,
      })),
      pagination: {
        page,
        limit: effectiveLimit,
        total: total.count,
        totalPages: Math.ceil(total.count / effectiveLimit),
      },
    };
  }

  async getInstructorBatches(instructorId: string, page = 1, limit = 10) {
    const effectiveLimit = Math.min(limit, MAX_PAGE_LIMIT);
    const offset = (page - 1) * effectiveLimit;
    const batchIds = await this.assignedBatchIds(instructorId);

    if (batchIds.length === 0) {
      return {
        data: [],
        meta: { total: 0, page, limit: effectiveLimit, totalPages: 0 },
      };
    }

    const where = and(
      inArray(schema.batches.batchId, batchIds),
      eq(schema.batches.isDeleted, false),
    );

    const [rows, [total]] = await Promise.all([
      this.db
        .select({
          batch: schema.batches,
          role: schema.batchInstructors.role,
          enrollmentCount: sql<number>`(
            select count(*)::int from batch_enrollments be
            where be.batch_id = ${schema.batches.batchId}
              and be.status = 'ACTIVE'
          )`,
        })
        .from(schema.batches)
        .innerJoin(
          schema.batchInstructors,
          and(
            eq(schema.batchInstructors.batchId, schema.batches.batchId),
            eq(schema.batchInstructors.instructorId, instructorId),
          ),
        )
        .where(where)
        .orderBy(desc(schema.batches.createdAt))
        .limit(effectiveLimit)
        .offset(offset),
      this.db.select({ count: count() }).from(schema.batches).where(where),
    ]);

    return {
      data: rows.map((r) => ({
        ...r.batch,
        thumbnail: this.ensureThumbnailUrl(r.batch.thumbnail),
        myRole: r.role,
        enrollmentCount: Number(r.enrollmentCount),
      })),
      meta: {
        total: total.count,
        page,
        limit: effectiveLimit,
        totalPages: Math.ceil(total.count / effectiveLimit),
      },
    };
  }
}
