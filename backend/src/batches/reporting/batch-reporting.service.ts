import { Inject, Injectable } from "@nestjs/common";
import { and, asc, desc, eq, inArray, or, sql } from "drizzle-orm";
import { PostgresJsDatabase } from "drizzle-orm/postgres-js";

import { hasAttemptsLeft } from "../../common/attempt-limit";
import { DATABASE_CONNECTION } from "../../database/database.module";
import * as schema from "../../database/schema";
import {
  batchAnnouncements,
  batchAttendance,
  batchCertificates,
  batchDoubts,
  batchEnrollments,
  batchQuizAttempts,
  batchQuizzes,
  batchResources,
  batchSessions,
  batchSubjects,
  batches,
  lessonProgress,
  lessons,
  subjectLessons,
  users,
} from "../../database/schema";
import {
  BatchAccessService,
  SignedInViewer,
} from "../access/batch-access.service";
import { BatchEnrolmentService } from "../enrolment/batch-enrolment.service";
import { BatchSchedulingService } from "../scheduling/batch-scheduling.service";

@Injectable()
export class BatchReportingService {
  constructor(
    @Inject(DATABASE_CONNECTION)
    private readonly db: PostgresJsDatabase<typeof schema>,
    private readonly access: BatchAccessService,
    private readonly enrolments: BatchEnrolmentService,
    private readonly scheduling: BatchSchedulingService,
  ) {}

  async studentsAtRisk(batchId: string, viewer: SignedInViewer) {
    await this.access.require(batchId, viewer, "MANAGE");

    const learners = await this.db
      .select({
        userId: users.userId,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
      })
      .from(batchEnrollments)
      .innerJoin(users, eq(users.userId, batchEnrollments.userId))
      .where(
        and(
          eq(batchEnrollments.batchId, batchId),
          eq(batchEnrollments.status, "ACTIVE"),
        ),
      );

    const rows = await Promise.all(
      learners.map(async (learner) => {
        const attendance = await this.scheduling.attendanceFor(
          batchId,
          learner.userId,
        );
        const scorePercent = await this.averageQuizPercent(
          batchId,
          learner.userId,
        );
        const name = [learner.firstName, learner.lastName]
          .filter(Boolean)
          .join(" ");

        const reasons: string[] = [];
        if (attendance.percent !== null && attendance.percent < 60) {
          reasons.push("attendance below 60%");
        }
        if (scorePercent !== null && scorePercent < 40) {
          reasons.push("average score below 40%");
        }

        return {
          userId: learner.userId,
          name: name.length > 0 ? name : learner.email,
          email: learner.email,
          attendancePercent: attendance.percent,
          sessionsAttended: attendance.attended,
          sessionsHeld: attendance.liveTotal,
          averageScorePercent: scorePercent,
          reasons,
          atRisk: reasons.length > 0,
        };
      }),
    );

    return rows.sort(
      (a, b) => (a.attendancePercent ?? 101) - (b.attendancePercent ?? 101),
    );
  }

  private async averageQuizPercent(
    batchId: string,
    userId: string,
  ): Promise<number | null> {
    const [row] = await this.db
      .select({
        scored: sql<string>`coalesce(sum(${batchQuizAttempts.score}), 0)`,
        possible: sql<string>`coalesce(sum(${batchQuizAttempts.maxScore}), 0)`,
      })
      .from(batchQuizAttempts)
      .innerJoin(
        batchQuizzes,
        eq(batchQuizzes.quizId, batchQuizAttempts.quizId),
      )
      .where(
        and(
          eq(batchQuizzes.batchId, batchId),
          eq(batchQuizAttempts.userId, userId),
          eq(batchQuizAttempts.status, "SUBMITTED"),
        ),
      );

    const possible = Number(row?.possible ?? 0);
    if (possible <= 0) return null;
    return Math.round((Number(row?.scored ?? 0) / possible) * 100);
  }

  async analytics(batchId: string) {
    await this.access.requireBatch(batchId);

    const [
      [{ enrollmentCount }],
      [{ liveCount }],
      [{ recordingCount }],
      [{ resourceCount }],
      [{ doubtCount }],
      [{ openDoubtCount }],
      [{ quizCount }],
      attendanceRows,
      quizAvgRow,
    ] = await Promise.all([
      this.db
        .select({ enrollmentCount: sql<number>`count(*)::int` })
        .from(batchEnrollments)
        .where(
          and(
            eq(batchEnrollments.batchId, batchId),
            eq(batchEnrollments.status, "ACTIVE"),
          ),
        ),
      this.db
        .select({ liveCount: sql<number>`count(*)::int` })
        .from(batchSessions)
        .where(
          and(
            eq(batchSessions.batchId, batchId),
            eq(batchSessions.type, "LIVE"),
            eq(batchSessions.isDeleted, false),
          ),
        ),
      this.db
        .select({ recordingCount: sql<number>`count(*)::int` })
        .from(batchSessions)
        .where(
          and(
            eq(batchSessions.batchId, batchId),
            eq(batchSessions.type, "RECORDING"),
            eq(batchSessions.isDeleted, false),
          ),
        ),
      this.db
        .select({ resourceCount: sql<number>`count(*)::int` })
        .from(batchResources)
        .where(
          and(
            eq(batchResources.batchId, batchId),
            eq(batchResources.isDeleted, false),
          ),
        ),
      this.db
        .select({ doubtCount: sql<number>`count(*)::int` })
        .from(batchDoubts)
        .where(
          and(eq(batchDoubts.batchId, batchId), eq(batchDoubts.isDeleted, false)),
        ),
      this.db
        .select({ openDoubtCount: sql<number>`count(*)::int` })
        .from(batchDoubts)
        .where(
          and(
            eq(batchDoubts.batchId, batchId),
            eq(batchDoubts.isDeleted, false),
            eq(batchDoubts.status, "OPEN"),
          ),
        ),
      this.db
        .select({ quizCount: sql<number>`count(*)::int` })
        .from(batchQuizzes)
        .where(
          and(
            eq(batchQuizzes.batchId, batchId),
            eq(batchQuizzes.isDeleted, false),
          ),
        ),
      this.db
        .select({
          sessionId: batchAttendance.sessionId,
          attended: sql<number>`count(*)::int`,
        })
        .from(batchAttendance)
        .where(eq(batchAttendance.batchId, batchId))
        .groupBy(batchAttendance.sessionId),
      this.db
        .select({
          avgScore: sql<number>`avg(
            (cast(${batchQuizAttempts.score} as numeric) /
             nullif(cast(${batchQuizAttempts.maxScore} as numeric), 0)) * 100
          )::float`,
        })
        .from(batchQuizAttempts)
        .innerJoin(
          batchQuizzes,
          eq(batchQuizAttempts.quizId, batchQuizzes.quizId),
        )
        .where(
          and(
            eq(batchQuizzes.batchId, batchId),
            eq(batchQuizAttempts.status, "SUBMITTED"),
          ),
        ),
    ]);

    const totalAttendanceEvents = attendanceRows.reduce(
      (sum, r) => sum + Number(r.attended),
      0,
    );
    const avgAttendancePerSession =
      liveCount > 0 && enrollmentCount > 0
        ? (totalAttendanceEvents / (liveCount * enrollmentCount)) * 100
        : 0;

    return {
      enrollmentCount,
      liveSessions: liveCount,
      recordings: recordingCount,
      resources: resourceCount,
      doubts: doubtCount,
      openDoubts: openDoubtCount,
      quizzes: quizCount,
      avgAttendancePercent: Number(avgAttendancePerSession.toFixed(1)),
      avgQuizScorePercent:
        quizAvgRow.length > 0 && quizAvgRow[0].avgScore != null
          ? Number(quizAvgRow[0].avgScore.toFixed(1))
          : null,
    };
  }

  async myDashboard(userId: string) {
    const myBatches = await this.enrolments.findMine(userId);
    const batchIds = myBatches.map((b) => b.batchId);

    if (batchIds.length === 0) {
      return {
        batches: myBatches,
        upcomingLive: [],
        openQuizzes: [],
        recentAnnouncements: [],
        myCertificates: [],
      };
    }

    const batchColumns = {
      batchId: batches.batchId,
      title: batches.title,
      slug: batches.slug,
    };

    const [upcomingLive, openQuizzes, recentAnnouncements, myCertificates] =
      await Promise.all([
        this.db
          .select({ session: batchSessions, batch: batchColumns })
          .from(batchSessions)
          .innerJoin(batches, eq(batchSessions.batchId, batches.batchId))
          .where(
            and(
              inArray(batchSessions.batchId, batchIds),
              eq(batchSessions.type, "LIVE"),
              eq(batchSessions.isDeleted, false),
              sql`${batchSessions.scheduledStartAt} >= now() - interval '15 minutes'`,
            ),
          )
          .orderBy(asc(batchSessions.scheduledStartAt))
          .limit(10),
        this.db
          .select({ quiz: batchQuizzes, batch: batchColumns })
          .from(batchQuizzes)
          .innerJoin(batches, eq(batchQuizzes.batchId, batches.batchId))
          .where(
            and(
              inArray(batchQuizzes.batchId, batchIds),
              eq(batchQuizzes.isDeleted, false),
              sql`${batchQuizzes.publishedAt} IS NOT NULL`,
              or(
                sql`${batchQuizzes.closesAt} IS NULL`,
                sql`${batchQuizzes.closesAt} >= now()`,
              ),
            ),
          )
          .orderBy(desc(batchQuizzes.createdAt))
          .limit(50),
        this.db
          .select({ announcement: batchAnnouncements, batch: batchColumns })
          .from(batchAnnouncements)
          .innerJoin(batches, eq(batchAnnouncements.batchId, batches.batchId))
          .where(
            and(
              inArray(batchAnnouncements.batchId, batchIds),
              eq(batchAnnouncements.isDeleted, false),
            ),
          )
          .orderBy(desc(batchAnnouncements.createdAt))
          .limit(10),
        this.db
          .select({ cert: batchCertificates, batch: batchColumns })
          .from(batchCertificates)
          .innerJoin(batches, eq(batchCertificates.batchId, batches.batchId))
          .where(
            and(
              eq(batchCertificates.userId, userId),
              sql`${batchCertificates.revokedAt} IS NULL`,
            ),
          )
          .limit(10),
      ]);

    let filteredOpenQuizzes = openQuizzes;
    if (openQuizzes.length > 0) {
      const quizIds = openQuizzes.map((r) => r.quiz.quizId);
      const attemptCounts = await this.db
        .select({
          quizId: batchQuizAttempts.quizId,
          used: sql<number>`count(*)::int`,
        })
        .from(batchQuizAttempts)
        .where(
          and(
            eq(batchQuizAttempts.userId, userId),
            inArray(batchQuizAttempts.quizId, quizIds),
            inArray(batchQuizAttempts.status, ["SUBMITTED", "EXPIRED"]),
          ),
        )
        .groupBy(batchQuizAttempts.quizId);

      const usedByQuiz = new Map(
        attemptCounts.map((r) => [r.quizId, r.used]),
      );

      filteredOpenQuizzes = openQuizzes
        .filter((r) =>
          hasAttemptsLeft(
            usedByQuiz.get(r.quiz.quizId) ?? 0,
            r.quiz.maxAttempts,
          ),
        )
        .slice(0, 10);
    }

    return {
      batches: myBatches,
      upcomingLive: upcomingLive.map((r) => ({ ...r.session, batch: r.batch })),
      openQuizzes: filteredOpenQuizzes.map((r) => ({ ...r.quiz, batch: r.batch })),
      recentAnnouncements: recentAnnouncements.map((r) => ({
        ...r.announcement,
        batch: r.batch,
      })),
      myCertificates,
    };
  }

  async myProgress(batchId: string, viewer: SignedInViewer) {
    await this.access.require(batchId, viewer, "READ");
    const userId = viewer.userId;

    const [
      attendance,
      [{ recordingTotal }],
      [{ quizTotal }],
      [{ lessonTotal }],
      [{ lessonsDone }],
      myAttempts,
    ] = await Promise.all([
      this.scheduling.attendanceFor(batchId, userId),
      this.db
        .select({ recordingTotal: sql<number>`count(*)::int` })
        .from(batchSessions)
        .where(
          and(
            eq(batchSessions.batchId, batchId),
            eq(batchSessions.type, "RECORDING"),
            eq(batchSessions.isDeleted, false),
          ),
        ),
      this.db
        .select({ quizTotal: sql<number>`count(*)::int` })
        .from(batchQuizzes)
        .where(
          and(
            eq(batchQuizzes.batchId, batchId),
            eq(batchQuizzes.isDeleted, false),
            sql`${batchQuizzes.publishedAt} IS NOT NULL`,
          ),
        ),
      this.db
        .select({ lessonTotal: sql<number>`count(*)::int` })
        .from(subjectLessons)
        .innerJoin(lessons, eq(lessons.lessonId, subjectLessons.lessonId))
        .innerJoin(
          batchSubjects,
          eq(batchSubjects.subjectId, subjectLessons.subjectId),
        )
        .where(
          and(
            eq(batchSubjects.batchId, batchId),
            eq(subjectLessons.isDeleted, false),
            eq(lessons.isDeleted, false),
            eq(lessons.status, "READY"),
          ),
        ),
      this.db
        .select({ lessonsDone: sql<number>`count(*)::int` })
        .from(lessonProgress)
        .where(
          and(
            eq(lessonProgress.batchId, batchId),
            eq(lessonProgress.userId, userId),
            eq(lessonProgress.completed, true),
          ),
        ),
      this.db
        .select({
          quizId: batchQuizAttempts.quizId,
          score: batchQuizAttempts.score,
          maxScore: batchQuizAttempts.maxScore,
        })
        .from(batchQuizAttempts)
        .innerJoin(
          batchQuizzes,
          eq(batchQuizAttempts.quizId, batchQuizzes.quizId),
        )
        .where(
          and(
            eq(batchQuizzes.batchId, batchId),
            eq(batchQuizAttempts.userId, userId),
            eq(batchQuizAttempts.status, "SUBMITTED"),
          ),
        ),
    ]);

    const distinctQuizIds = new Set(myAttempts.map((a) => a.quizId));
    const totalScore = myAttempts.reduce(
      (s, a) => s + (a.score ? Number(a.score) : 0),
      0,
    );
    const totalMax = myAttempts.reduce(
      (s, a) => s + (a.maxScore ? Number(a.maxScore) : 0),
      0,
    );
    const avgPercent = totalMax > 0 ? (totalScore / totalMax) * 100 : null;

    return {
      sessions: {
        liveTotal: attendance.liveTotal,
        attended: attendance.attended,
        attendancePercent: attendance.percent,
        recordings: recordingTotal,
      },
      lessons: {
        total: lessonTotal,
        completed: lessonsDone,
        completionPercent:
          lessonTotal > 0
            ? Number(((lessonsDone / lessonTotal) * 100).toFixed(1))
            : 0,
      },
      quizzes: {
        total: quizTotal,
        attempted: distinctQuizIds.size,
        averageScorePercent:
          avgPercent != null ? Number(avgPercent.toFixed(1)) : null,
      },
    };
  }
}
