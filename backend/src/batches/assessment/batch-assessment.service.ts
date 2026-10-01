import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { PostgresJsDatabase } from "drizzle-orm/postgres-js";

import {
  attemptsRemaining,
  describeAttemptLimit,
  hasAttemptsLeft,
} from "../../common/attempt-limit";
import { DATABASE_CONNECTION } from "../../database/database.module";
import * as schema from "../../database/schema";
import {
  batchEnrollments,
  batchQuizAttemptGrants,
  batchQuizAttempts,
  batchQuizQuestions,
  batchQuizzes,
  users,
} from "../../database/schema";
import { Queryable } from "../../database/transaction";
import { NotificationsService } from "../../notifications/notifications.service";
import { AuditLogService } from "../../audit/audit-log.service";
import { BatchAccessService, SignedInViewer, Viewer } from "../access/batch-access.service";
import { CLOCK, Clock } from "../../common/clock";
import { BatchMediaService } from "../batch-media.service";
import {
  CreateBatchQuizDto,
  CreateQuizQuestionDto,
  SubmitQuizAnswerDto,
  UpdateBatchQuizDto,
  UpdateQuizQuestionDto,
} from "../dto/batch-quiz.dto";
import { SaveQuizAnswersDto } from "./dto/save-quiz-answers.dto";
import { fractionEarned, validateQuestionShape } from "./quiz-grading";
import { richDocumentToPlainText } from "../../common/rich-document/rich-document";
import type { RichDocument } from "../../database/schema/batches";
import { LessonProgressService } from "../enrolment/lesson-progress.service";

function plainTextOf(document: RichDocument | undefined): string {
  return document ? richDocumentToPlainText(document) : "";
}

@Injectable()
export class BatchAssessmentService {
  private readonly logger = new Logger(BatchAssessmentService.name);

  constructor(
    @Inject(DATABASE_CONNECTION)
    private readonly db: PostgresJsDatabase<typeof schema>,
    private readonly access: BatchAccessService,
    private readonly media: BatchMediaService,
    private readonly notifications: NotificationsService,
    @Inject(CLOCK) private readonly clock: Clock,
    private readonly lessonProgress: LessonProgressService,
    private readonly auditLog: AuditLogService,
  ) {}

  async listQuizzes(batchId: string, viewer: SignedInViewer) {
    const { isStaff } = await this.access.require(batchId, viewer, "READ");

    const conditions = [
      eq(batchQuizzes.batchId, batchId),
      eq(batchQuizzes.isDeleted, false),
    ];
    if (!isStaff) {
      conditions.push(sql`${batchQuizzes.publishedAt} IS NOT NULL`);
    }

    const quizzes = await this.db
      .select()
      .from(batchQuizzes)
      .where(and(...conditions))
      .orderBy(desc(batchQuizzes.createdAt));

    if (isStaff || quizzes.length === 0) return quizzes;

    const userAttempts = await this.db
      .select({
        quizId: batchQuizAttempts.quizId,
        score: batchQuizAttempts.score,
        maxScore: batchQuizAttempts.maxScore,
        submittedAt: batchQuizAttempts.submittedAt,
        status: batchQuizAttempts.status,
      })
      .from(batchQuizAttempts)
      .where(
        and(
          eq(batchQuizAttempts.userId, viewer.userId),
          inArray(
            batchQuizAttempts.quizId,
            quizzes.map((q) => q.quizId),
          ),
        ),
      );

    const best = new Map<
      string,
      {
        score: number | null;
        maxScore: number | null;
        submittedAt: Date | null;
        status: string;
      }
    >();
    for (const a of userAttempts) {
      const prev = best.get(a.quizId);
      const score = a.score ? Number(a.score) : 0;
      if (!prev || score > (prev.score ?? 0)) {
        best.set(a.quizId, {
          score: a.score ? Number(a.score) : null,
          maxScore: a.maxScore ? Number(a.maxScore) : null,
          submittedAt: a.submittedAt,
          status: a.status,
        });
      }
    }

    return quizzes.map((q) => ({
      ...q,
      myBestAttempt: best.get(q.quizId) ?? null,
    }));
  }

  async getQuiz(
    batchId: string,
    quizId: string,
    viewer: Viewer,
    includeAnswers = false,
  ) {
    const { isStaff } = await this.access.require(batchId, viewer, "READ");
    const quiz = await this.requireQuiz(batchId, quizId);
    if (!isStaff && !quiz.publishedAt) {
      throw new NotFoundException("Quiz not found");
    }

    const questions = await this.db
      .select()
      .from(batchQuizQuestions)
      .where(
        and(
          eq(batchQuizQuestions.quizId, quizId),
          eq(batchQuizQuestions.isDeleted, false),
        ),
      )
      .orderBy(asc(batchQuizQuestions.order));

    const safeQuestions =
      isStaff || includeAnswers
        ? questions
        : questions.map((q) => ({
            ...q,
            correctAnswer: null as unknown,
            explanation: null as string | null,
          }));

    const used =
      viewer.userId === undefined
        ? 0
        : await this.consumedAttempts(quizId, viewer.userId);

    const granted =
      viewer.userId !== undefined
        ? await this.getGrantedExtra(quizId, viewer.userId)
        : 0;

    const priorAttemptRows =
      viewer.userId !== undefined
        ? await this.db
            .select({
              attemptId: batchQuizAttempts.attemptId,
              attemptNo: batchQuizAttempts.attemptNo,
              submittedAt: batchQuizAttempts.submittedAt,
              score: batchQuizAttempts.score,
              maxScore: batchQuizAttempts.maxScore,
            })
            .from(batchQuizAttempts)
            .where(
              and(
                eq(batchQuizAttempts.quizId, quizId),
                eq(batchQuizAttempts.userId, viewer.userId),
                inArray(batchQuizAttempts.status, ["SUBMITTED", "EXPIRED"]),
              ),
            )
            .orderBy(asc(batchQuizAttempts.attemptNo))
        : [];

    const passingPercent = Number(quiz.passingPercent);

    let bestScore: number | null = null;
    const priorAttempts = priorAttemptRows.map((a) => {
      const score = a.score ? Number(a.score) : 0;
      const maxScore = a.maxScore ? Number(a.maxScore) : 0;
      const pct = maxScore > 0 ? (score / maxScore) * 100 : 0;
      if (bestScore === null || score > bestScore) bestScore = score;
      return {
        attemptId: a.attemptId,
        attemptNo: a.attemptNo,
        submittedAt: a.submittedAt,
        score,
        maxScore,
        passed: pct >= passingPercent,
      };
    });

    const now = this.clock.now();
    let canStart = true;
    let reason: string | undefined;

    if (!quiz.publishedAt) {
      canStart = false;
      reason = "not_published";
    } else if (quiz.opensAt && quiz.opensAt.getTime() > now.getTime()) {
      canStart = false;
      reason = "not_yet_open";
    } else if (quiz.closesAt && quiz.closesAt.getTime() < now.getTime()) {
      canStart = false;
      reason = "quiz_closed";
    } else if (!hasAttemptsLeft(used, quiz.maxAttempts, granted)) {
      canStart = false;
      reason = "attempts_exhausted";
    }

    return {
      ...quiz,
      questions: safeQuestions,
      attemptsUsed: used,
      attemptsRemaining: attemptsRemaining(used, quiz.maxAttempts, granted),
      passMark: passingPercent,
      bestScore,
      canStart,
      ...(reason !== undefined && { reason }),
      priorAttempts,
    };
  }

  private async consumedAttempts(
    quizId: string,
    userId: string,
  ): Promise<number> {
    const [{ used }] = await this.db
      .select({ used: sql<number>`count(*)::int` })
      .from(batchQuizAttempts)
      .where(
        and(
          eq(batchQuizAttempts.quizId, quizId),
          eq(batchQuizAttempts.userId, userId),
          inArray(batchQuizAttempts.status, ["SUBMITTED", "EXPIRED"]),
        ),
      );
    return used;
  }

  async createQuiz(
    batchId: string,
    dto: CreateBatchQuizDto,
    createdBy: string,
  ) {
    const batch = await this.access.requireBatch(batchId);
    if (
      dto.opensAt &&
      dto.closesAt &&
      new Date(dto.closesAt) <= new Date(dto.opensAt)
    ) {
      throw new BadRequestException("closesAt must be after opensAt");
    }
    const [created] = await this.db
      .insert(batchQuizzes)
      .values({
        batchId,
        subjectId: dto.subjectId,
        title: dto.title,
        description: dto.description,
        durationMinutes: dto.durationMinutes,
        maxAttempts: dto.maxAttempts,
        negativeMarkPercent: dto.negativeMarkPercent.toString(),
        passingPercent: dto.passingPercent.toString(),
        showLeaderboard: dto.showLeaderboard ?? true,
        showSolutions: dto.showSolutions ?? true,
        opensAt: dto.opensAt ? new Date(dto.opensAt) : null,
        closesAt: dto.closesAt ? new Date(dto.closesAt) : null,
        publishedAt: dto.publish ? new Date() : null,
        createdBy,
      })
      .returning();

    if (dto.publish) {
      const enrolledIds = await this.access.enrolledUserIds(batchId);
      await this.notifications.fanout(enrolledIds, {
        type: "BATCH_QUIZ_PUBLISHED",
        title: `New test: ${dto.title}`,
        body: `${dto.durationMinutes} min · ${describeAttemptLimit(dto.maxAttempts).toLowerCase()}`,
        link: `/batches/${batch.slug}/quizzes/${created.quizId}`,
        batchId,
      });
    }
    return created;
  }

  async updateQuiz(batchId: string, quizId: string, dto: UpdateBatchQuizDto) {
    const existing = await this.requireQuiz(batchId, quizId);

    const [updated] = await this.db
      .update(batchQuizzes)
      .set({
        ...(dto.title !== undefined && { title: dto.title }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.subjectId !== undefined && { subjectId: dto.subjectId }),
        ...(dto.durationMinutes !== undefined && {
          durationMinutes: dto.durationMinutes,
        }),
        ...(dto.maxAttempts !== undefined && { maxAttempts: dto.maxAttempts }),
        ...(dto.negativeMarkPercent !== undefined && {
          negativeMarkPercent: dto.negativeMarkPercent.toString(),
        }),
        ...(dto.passingPercent !== undefined && {
          passingPercent: dto.passingPercent.toString(),
        }),
        ...(dto.showLeaderboard !== undefined && {
          showLeaderboard: dto.showLeaderboard,
        }),
        ...(dto.showSolutions !== undefined && {
          showSolutions: dto.showSolutions,
        }),
        ...(dto.opensAt !== undefined && {
          opensAt: dto.opensAt ? new Date(dto.opensAt) : null,
        }),
        ...(dto.closesAt !== undefined && {
          closesAt: dto.closesAt ? new Date(dto.closesAt) : null,
        }),
        ...(dto.publish === true &&
          !existing.publishedAt && { publishedAt: new Date() }),
        ...(dto.publish === false && { publishedAt: null }),
        updatedAt: new Date(),
      })
      .where(eq(batchQuizzes.quizId, quizId))
      .returning();
    return updated;
  }

  async deleteQuiz(batchId: string, quizId: string) {
    await this.requireQuiz(batchId, quizId);
    await this.db
      .update(batchQuizzes)
      .set({ isDeleted: true, updatedAt: new Date() })
      .where(eq(batchQuizzes.quizId, quizId));
    return { success: true };
  }

  async createQuestion(
    batchId: string,
    quizId: string,
    dto: CreateQuizQuestionDto,
  ) {
    await this.requireQuiz(batchId, quizId);
    validateQuestionShape(dto);
    const [created] = await this.db.transaction(async (tx) => {
      const rows = await tx
        .insert(batchQuizQuestions)
        .values({
          quizId,
          order: dto.order,
          type: dto.type,
          prompt: dto.prompt,
          options: dto.options ?? [],
          correctAnswer: dto.correctAnswer,
          allowPartialCredit: dto.allowPartialCredit ?? false,
          marks: dto.marks.toString(),
          explanation: dto.explanation ?? plainTextOf(dto.explanationRich),
          promptRich: dto.promptRich,
          explanationRich: dto.explanationRich,
        })
        .returning();
      await this.bumpVersion(tx, quizId);
      return rows;
    });
    return created;
  }

  async updateQuestion(
    batchId: string,
    quizId: string,
    questionId: string,
    dto: UpdateQuizQuestionDto,
  ) {
    await this.requireQuiz(batchId, quizId);
    const [existing] = await this.db
      .select()
      .from(batchQuizQuestions)
      .where(
        and(
          eq(batchQuizQuestions.questionId, questionId),
          eq(batchQuizQuestions.quizId, quizId),
          eq(batchQuizQuestions.isDeleted, false),
        ),
      )
      .limit(1);
    if (!existing) throw new NotFoundException("Question not found");

    if (dto.type || dto.correctAnswer !== undefined) {
      validateQuestionShape({
        type: dto.type ?? existing.type,
        options: dto.options ?? existing.options,
        correctAnswer:
          dto.correctAnswer !== undefined
            ? dto.correctAnswer
            : existing.correctAnswer,
      });
    }

    const [updated] = await this.db.transaction(async (tx) => {
      const rows = await tx
        .update(batchQuizQuestions)
        .set({
          ...(dto.order !== undefined && { order: dto.order }),
          ...(dto.type !== undefined && { type: dto.type }),
          ...(dto.prompt !== undefined && { prompt: dto.prompt }),
          ...(dto.options !== undefined && { options: dto.options }),
          ...(dto.correctAnswer !== undefined && {
            correctAnswer: dto.correctAnswer,
          }),
          ...(dto.allowPartialCredit !== undefined && {
            allowPartialCredit: dto.allowPartialCredit,
          }),
          ...(dto.marks !== undefined && { marks: dto.marks.toString() }),
          ...(dto.explanation !== undefined && {
            explanation: dto.explanation,
          }),
          ...(dto.promptRich !== undefined && {
            promptRich: dto.promptRich,
            prompt: plainTextOf(dto.promptRich) || existing.prompt,
          }),
          ...(dto.explanationRich !== undefined && {
            explanationRich: dto.explanationRich,
            explanation: plainTextOf(dto.explanationRich),
          }),
          updatedAt: this.clock.now(),
        })
        .where(eq(batchQuizQuestions.questionId, questionId))
        .returning();
      await this.bumpVersion(tx, quizId);
      return rows;
    });
    return updated;
  }

  async deleteQuestion(batchId: string, quizId: string, questionId: string) {
    await this.requireQuiz(batchId, quizId);
    await this.db.transaction(async (tx) => {
      await tx
        .update(batchQuizQuestions)
        .set({ isDeleted: true, updatedAt: new Date() })
        .where(
          and(
            eq(batchQuizQuestions.questionId, questionId),
            eq(batchQuizQuestions.quizId, quizId),
          ),
        );
      await this.bumpVersion(tx, quizId);
    });
    return { success: true };
  }

  async startAttempt(batchId: string, quizId: string, viewer: SignedInViewer) {
    await this.access.require(batchId, viewer, "READ");
    const userId = viewer.userId;
    const quiz = await this.requireQuiz(batchId, quizId);

    if (!quiz.publishedAt) throw new BadRequestException("Quiz not published");
    const now = this.clock.epochMillis();
    if (quiz.opensAt && quiz.opensAt.getTime() > now) {
      throw new BadRequestException("Quiz hasn't opened yet");
    }
    if (quiz.closesAt && quiz.closesAt.getTime() < now) {
      throw new BadRequestException("Quiz has closed");
    }

    const [inProgress] = await this.db
      .select()
      .from(batchQuizAttempts)
      .where(
        and(
          eq(batchQuizAttempts.quizId, quizId),
          eq(batchQuizAttempts.userId, userId),
          eq(batchQuizAttempts.status, "IN_PROGRESS"),
        ),
      )
      .limit(1);
    if (inProgress) return inProgress;

    const [{ used }] = await this.db
      .select({ used: sql<number>`count(*)::int` })
      .from(batchQuizAttempts)
      .where(
        and(
          eq(batchQuizAttempts.quizId, quizId),
          eq(batchQuizAttempts.userId, userId),
          inArray(batchQuizAttempts.status, ["SUBMITTED", "EXPIRED"]),
        ),
      );
    const granted = await this.getGrantedExtra(quizId, userId);
    if (!hasAttemptsLeft(used, quiz.maxAttempts, granted)) {
      throw new BadRequestException("Maximum attempts reached");
    }

    const [created] = await this.db
      .insert(batchQuizAttempts)
      .values({
        quizId,
        userId,
        quizVersion: quiz.version,
        attemptNo: used + 1,
        status: "IN_PROGRESS",
        expiresAt: new Date(
          this.clock.epochMillis() + quiz.durationMinutes * 60_000,
        ),
        answers: {},
      })
      .returning();
    return created;
  }

  async saveAnswers(
    batchId: string,
    quizId: string,
    attemptId: string,
    dto: SaveQuizAnswersDto,
    viewer: SignedInViewer,
  ) {
    await this.access.require(batchId, viewer, "READ");

    const attempt = await this.requireOwnAttempt(
      quizId,
      attemptId,
      viewer.userId,
    );
    if (attempt.status !== "IN_PROGRESS") {
      throw new BadRequestException("Attempt already finalized");
    }

    const questionRows = await this.db
      .select({ questionId: batchQuizQuestions.questionId })
      .from(batchQuizQuestions)
      .where(
        and(
          eq(batchQuizQuestions.quizId, quizId),
          eq(batchQuizQuestions.isDeleted, false),
        ),
      );
    const known = new Set(questionRows.map((row) => row.questionId));

    const merged: Record<string, unknown> = { ...attempt.answers };
    for (const entry of dto.answers) {
      if (!known.has(entry.questionId)) continue;
      if (entry.response === undefined || entry.response === null) {
        delete merged[entry.questionId];
        continue;
      }
      merged[entry.questionId] = entry.response;
    }

    const [updated] = await this.db
      .update(batchQuizAttempts)
      .set({ answers: merged, updatedAt: this.clock.now() })
      .where(eq(batchQuizAttempts.attemptId, attemptId))
      .returning();

    return {
      attemptId: updated.attemptId,
      quizId: updated.quizId,
      status: updated.status,
      expiresAt: updated.expiresAt,
      answers: updated.answers,
      updatedAt: updated.updatedAt,
    };
  }

  async submitAttempt(
    batchId: string,
    quizId: string,
    attemptId: string,
    dto: SubmitQuizAnswerDto,
    viewer: SignedInViewer,
  ) {
    await this.access.require(batchId, viewer, "READ");
    const userId = viewer.userId;

    const attempt = await this.requireOwnAttempt(quizId, attemptId, userId);
    if (attempt.status !== "IN_PROGRESS") {
      throw new BadRequestException("Attempt already finalized");
    }

    const quiz = await this.requireQuiz(batchId, quizId);
    const questions = await this.db
      .select()
      .from(batchQuizQuestions)
      .where(
        and(
          eq(batchQuizQuestions.quizId, quizId),
          eq(batchQuizQuestions.isDeleted, false),
        ),
      );

    const answers: Record<string, unknown> = {
      ...attempt.answers,
      ...dto.answers,
    };

    const marked = this.mark(
      questions,
      answers,
      Number(quiz.negativeMarkPercent) / 100,
    );
    const expired = attempt.expiresAt.getTime() < this.clock.epochMillis();

    const [updated] = await this.db
      .update(batchQuizAttempts)
      .set({
        status: expired ? "EXPIRED" : "SUBMITTED",
        submittedAt: new Date(),
        score: marked.earned.toString(),
        maxScore: marked.total.toString(),
        correctCount: marked.correctCount,
        wrongCount: marked.wrongCount,
        skippedCount: marked.skippedCount,
        answers,
        updatedAt: new Date(),
      })
      .where(eq(batchQuizAttempts.attemptId, attemptId))
      .returning();

    await this.notifyQuizSubmitted(quizId, userId, batchId);

    return updated;
  }

  async getAttempt(
    batchId: string,
    quizId: string,
    attemptId: string,
    viewer: Viewer,
  ) {
    const [attempt] = await this.db
      .select()
      .from(batchQuizAttempts)
      .where(
        and(
          eq(batchQuizAttempts.attemptId, attemptId),
          eq(batchQuizAttempts.quizId, quizId),
        ),
      )
      .limit(1);
    if (!attempt) throw new NotFoundException("Attempt not found");

    if (attempt.userId === viewer.userId) {
      await this.access.require(batchId, viewer, "READ");
      return attempt;
    }
    await this.access.require(batchId, viewer, "MANAGE");
    return attempt;
  }

  async listMyAttempts(batchId: string, quizId: string, viewer: SignedInViewer) {
    await this.access.require(batchId, viewer, "READ");
    return this.db
      .select()
      .from(batchQuizAttempts)
      .where(
        and(
          eq(batchQuizAttempts.quizId, quizId),
          eq(batchQuizAttempts.userId, viewer.userId),
        ),
      )
      .orderBy(desc(batchQuizAttempts.startedAt));
  }

  async getSolutions(
    batchId: string,
    quizId: string,
    attemptId: string,
    viewer: SignedInViewer,
  ) {
    await this.access.require(batchId, viewer, "READ");
    const quiz = await this.requireQuiz(batchId, quizId);

    if (!quiz.showSolutions) {
      throw new ForbiddenException("Solutions are not available for this quiz");
    }

    const [attempt] = await this.db
      .select()
      .from(batchQuizAttempts)
      .where(
        and(
          eq(batchQuizAttempts.attemptId, attemptId),
          eq(batchQuizAttempts.quizId, quizId),
          eq(batchQuizAttempts.userId, viewer.userId),
        ),
      )
      .limit(1);

    if (!attempt) throw new NotFoundException("Attempt not found");
    if (attempt.status === "IN_PROGRESS") {
      throw new BadRequestException(
        "Solutions are not available while the attempt is in progress",
      );
    }

    const questions = await this.db
      .select()
      .from(batchQuizQuestions)
      .where(
        and(
          eq(batchQuizQuestions.quizId, quizId),
          eq(batchQuizQuestions.isDeleted, false),
        ),
      )
      .orderBy(asc(batchQuizQuestions.order));

    return {
      attemptId: attempt.attemptId,
      quizId,
      status: attempt.status,
      score: attempt.score ? Number(attempt.score) : null,
      maxScore: attempt.maxScore ? Number(attempt.maxScore) : null,
      correctCount: attempt.correctCount,
      wrongCount: attempt.wrongCount,
      skippedCount: attempt.skippedCount,
      questions: questions.map((q) => ({
        questionId: q.questionId,
        type: q.type,
        order: q.order,
        prompt: q.prompt,
        promptRich: q.promptRich ?? null,
        options: q.options ?? [],
        correctAnswer: q.correctAnswer,
        explanation: q.explanation ?? null,
        explanationRich: q.explanationRich ?? null,
        marks: Number(q.marks),
        userAnswer: attempt.answers[q.questionId] ?? null,
      })),
    };
  }

  async leaderboard(batchId: string, quizId: string, viewer: Viewer) {
    const { isStaff } = await this.access.require(batchId, viewer, "READ");
    const quiz = await this.requireQuiz(batchId, quizId);
    if (!quiz.showLeaderboard) {
      throw new ForbiddenException("Leaderboard disabled for this quiz");
    }

    const rows = await this.db
      .selectDistinctOn([batchQuizAttempts.userId], {
        attempt: batchQuizAttempts,
        user: {
          userId: users.userId,
          firstName: users.firstName,
          lastName: users.lastName,
          profileImage: users.profileImage,
        },
      })
      .from(batchQuizAttempts)
      .innerJoin(users, eq(batchQuizAttempts.userId, users.userId))
      .where(
        and(
          eq(batchQuizAttempts.quizId, quizId),
          eq(batchQuizAttempts.status, "SUBMITTED"),
        ),
      )
      .orderBy(
        asc(batchQuizAttempts.userId),
        desc(batchQuizAttempts.score),
        asc(batchQuizAttempts.submittedAt),
      );

    const ranked = [...rows]
      .sort((a, b) => {
        const byScore = Number(b.attempt.score ?? 0) - Number(a.attempt.score ?? 0);
        if (byScore !== 0) return byScore;
        return (
          (a.attempt.submittedAt?.getTime() ?? 0) -
          (b.attempt.submittedAt?.getTime() ?? 0)
        );
      })
      .slice(0, 50);

    const leaderboard = [];
    let rank = 0;
    for (const r of ranked) {
      rank++;
      const isYou = r.user.userId === viewer.userId;
      const showIdentity = isStaff || isYou;
      leaderboard.push({
        userId: showIdentity ? r.user.userId : null,
        isYou,
        name: showIdentity
          ? [r.user.firstName, r.user.lastName].filter(Boolean).join(" ") ||
            "Student"
          : leaderboardDisplayName(r.user.firstName, r.user.lastName),
        profileImage: showIdentity ? this.media.url(r.user.profileImage) : null,
        score: r.attempt.score ? Number(r.attempt.score) : null,
        maxScore: r.attempt.maxScore ? Number(r.attempt.maxScore) : null,
        submittedAt: r.attempt.submittedAt,
        rank,
      });
    }
    return leaderboard;
  }

  private mark(
    questions: (typeof batchQuizQuestions.$inferSelect)[],
    answers: Record<string, unknown>,
    negativeFraction: number,
  ) {
    let total = 0;
    let earned = 0;
    let correctCount = 0;
    let wrongCount = 0;
    let skippedCount = 0;

    for (const q of questions) {
      const marks = Number(q.marks);
      total += marks;
      const given = answers[q.questionId];

      if (given === undefined || given === null || given === "") {
        skippedCount++;
        continue;
      }

      const fraction = fractionEarned(q, given);
      if (fraction >= 1) {
        earned += marks;
        correctCount++;
      } else if (fraction > 0) {
        earned += marks * fraction;
        correctCount++;
      } else {
        earned -= marks * negativeFraction;
        wrongCount++;
      }
    }

    return {
      total,
      earned: Math.max(0, Number(earned.toFixed(2))),
      correctCount,
      wrongCount,
      skippedCount,
    };
  }

  private async notifyQuizSubmitted(
    quizId: string,
    userId: string,
    batchId: string,
  ): Promise<void> {
    try {
      await this.lessonProgress.markLessonCompleteForQuiz(batchId, quizId, userId);
    } catch (err) {
      this.logger.warn(
        `Failed to sync lesson progress for quiz ${quizId}, user ${userId}: ${
          err instanceof Error ? err.message : String(err)
        }`,
      );
    }
  }

  async grantExtraAttempt(
    batchId: string,
    quizId: string,
    targetUserId: string,
    viewer: SignedInViewer,
  ) {
    await this.requireQuiz(batchId, quizId);

    const [enrollment] = await this.db
      .select({ enrollmentId: batchEnrollments.enrollmentId })
      .from(batchEnrollments)
      .where(
        and(
          eq(batchEnrollments.batchId, batchId),
          eq(batchEnrollments.userId, targetUserId),
          eq(batchEnrollments.status, "ACTIVE"),
        ),
      )
      .limit(1);
    if (!enrollment) throw new NotFoundException("Learner not enrolled in batch");

    const existing = await this.db
      .select({
        grantId: batchQuizAttemptGrants.grantId,
        extraAttempts: batchQuizAttemptGrants.extraAttempts,
      })
      .from(batchQuizAttemptGrants)
      .where(
        and(
          eq(batchQuizAttemptGrants.quizId, quizId),
          eq(batchQuizAttemptGrants.userId, targetUserId),
        ),
      )
      .limit(1);

    const now = this.clock.now();
    let result: { grantId: string; quizId: string; userId: string; extraAttempts: number };

    if (existing.length > 0) {
      const row = existing[0];
      const [updated] = await this.db
        .update(batchQuizAttemptGrants)
        .set({
          extraAttempts: row.extraAttempts + 1,
          grantedBy: viewer.userId,
          updatedAt: now,
        })
        .where(eq(batchQuizAttemptGrants.grantId, row.grantId))
        .returning({
          grantId: batchQuizAttemptGrants.grantId,
          quizId: batchQuizAttemptGrants.quizId,
          userId: batchQuizAttemptGrants.userId,
          extraAttempts: batchQuizAttemptGrants.extraAttempts,
        });
      result = updated;
    } else {
      const [inserted] = await this.db
        .insert(batchQuizAttemptGrants)
        .values({
          quizId,
          userId: targetUserId,
          extraAttempts: 1,
          grantedBy: viewer.userId,
          createdAt: now,
          updatedAt: now,
        })
        .returning({
          grantId: batchQuizAttemptGrants.grantId,
          quizId: batchQuizAttemptGrants.quizId,
          userId: batchQuizAttemptGrants.userId,
          extraAttempts: batchQuizAttemptGrants.extraAttempts,
        });
      result = inserted;
    }

    await this.auditLog.record({
      action: "quiz.attempt_grant",
      targetType: "batch_quiz",
      targetId: quizId,
      after: {
        grantId: result.grantId,
        userId: targetUserId,
        extraAttempts: result.extraAttempts,
        grantedBy: viewer.userId,
      },
    });

    return result;
  }

  private async getGrantedExtra(quizId: string, userId: string): Promise<number> {
    const [row] = await this.db
      .select({ extraAttempts: batchQuizAttemptGrants.extraAttempts })
      .from(batchQuizAttemptGrants)
      .where(
        and(
          eq(batchQuizAttemptGrants.quizId, quizId),
          eq(batchQuizAttemptGrants.userId, userId),
        ),
      )
      .limit(1);
    return row?.extraAttempts ?? 0;
  }

  private async bumpVersion(tx: Queryable, quizId: string): Promise<void> {
    await tx
      .update(batchQuizzes)
      .set({ version: sql`${batchQuizzes.version} + 1`, updatedAt: new Date() })
      .where(eq(batchQuizzes.quizId, quizId));
  }

  private async requireOwnAttempt(
    quizId: string,
    attemptId: string,
    userId: string,
  ) {
    const [attempt] = await this.db
      .select()
      .from(batchQuizAttempts)
      .where(
        and(
          eq(batchQuizAttempts.attemptId, attemptId),
          eq(batchQuizAttempts.quizId, quizId),
          eq(batchQuizAttempts.userId, userId),
        ),
      )
      .limit(1);
    if (!attempt) throw new NotFoundException("Attempt not found");
    return attempt;
  }

  private async requireQuiz(batchId: string, quizId: string) {
    const [quiz] = await this.db
      .select()
      .from(batchQuizzes)
      .where(
        and(
          eq(batchQuizzes.quizId, quizId),
          eq(batchQuizzes.batchId, batchId),
          eq(batchQuizzes.isDeleted, false),
        ),
      )
      .limit(1);
    if (!quiz) throw new NotFoundException("Quiz not found");
    return quiz;
  }
}

export function leaderboardDisplayName(
  firstName: string | null,
  lastName: string | null,
): string {
  const first = firstName?.trim() ?? "";
  const initial = lastName?.trim().charAt(0).toUpperCase() ?? "";
  if (!first) return "Student";
  return initial ? `${first} ${initial}.` : first;
}
