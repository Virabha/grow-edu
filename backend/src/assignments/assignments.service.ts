import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from "@nestjs/common";
import { and, desc, eq, ilike, sql } from "drizzle-orm";
import { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import { DATABASE_CONNECTION } from "../database/database.module";
import * as schema from "../database/schema";
import {
  assignments,
  assignmentSubmissions,
  batchInstructors,
  batches,
  users,
} from "../database/schema";
import { CreateAssignmentDto } from "./dto/create-assignment.dto";
import { UpdateAssignmentDto } from "./dto/update-assignment.dto";
import { FilterAssignmentsDto } from "./dto/filter-assignments.dto";
import {
  AssignmentSubmissionType,
  SubmitAssignmentDto,
} from "./dto/submit-assignment.dto";
import { GradeSubmissionDto } from "./dto/grade-submission.dto";
import { FilterSubmissionsDto } from "./dto/filter-submissions.dto";
import { PaginationDto } from "../common/dto/pagination.dto";
import { BatchAccessService } from "../batches/access/batch-access.service";
import { CLOCK, Clock } from "../common/clock";

const MAX_PAGE_LIMIT = 100;

const MISSING_SUBMISSION_MESSAGE: Record<AssignmentSubmissionType, string> = {
  TEXT: "Write your answer before submitting this assignment.",
  FILE: "Upload your file before submitting this assignment.",
  LINK: "Add the link to your work before submitting this assignment.",
};

type DbType = PostgresJsDatabase<typeof schema>;

function trimmedOrNull(value: string | null | undefined): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

@Injectable()
export class AssignmentsService {
  constructor(
    @Inject(DATABASE_CONNECTION) private readonly db: DbType,
    private readonly access: BatchAccessService,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async listAssignments(userId: string, role: string, filters: FilterAssignmentsDto) {
    const page = filters.page ?? 1;
    const limit = Math.min(filters.limit ?? 20, MAX_PAGE_LIMIT);
    const offset = (page - 1) * limit;

    const conditions = [eq(assignments.isDeleted, false)];
    if (role !== "PLATFORM_ADMIN") {
      conditions.push(eq(assignments.instructorId, userId));
    }
    if (filters.submissionType && filters.submissionType !== "all") {
      conditions.push(
        eq(assignments.submissionType, filters.submissionType as "FILE" | "TEXT" | "LINK"),
      );
    }
    if (filters.search) {
      conditions.push(ilike(assignments.title, `%${filters.search}%`));
    }

    const where = and(...conditions);

    const [rows, countRows] = await Promise.all([
      this.db
        .select({
          id: assignments.id,
          title: assignments.title,
          batchId: assignments.batchId,
          batchTitle: batches.title,
          submissionType: assignments.submissionType,
          dueAt: assignments.dueAt,
          isPublished: assignments.isPublished,
          submissions: sql<number>`count(${assignmentSubmissions.id})::int`,
          graded: sql<number>`count(case when ${assignmentSubmissions.status} = 'GRADED' then 1 end)::int`,
        })
        .from(assignments)
        .leftJoin(batches, eq(assignments.batchId, batches.batchId))
        .leftJoin(
          assignmentSubmissions,
          eq(assignments.id, assignmentSubmissions.assignmentId),
        )
        .where(where)
        .groupBy(assignments.id, batches.title)
        .orderBy(desc(assignments.createdAt))
        .limit(limit)
        .offset(offset),
      this.db
        .select({ total: sql<number>`count(*)::int` })
        .from(assignments)
        .where(where),
    ]);

    const total = countRows[0]?.total ?? 0;
    return {
      data: rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async createAssignment(userId: string, role: string, dto: CreateAssignmentDto) {
    if (dto.passMarks > dto.maxMarks) {
      throw new BadRequestException(
        "passMarks — pass mark can't be greater than maximum marks",
      );
    }

    const [batch] = await this.db
      .select({ batchId: batches.batchId })
      .from(batches)
      .where(and(eq(batches.batchId, dto.batchId), eq(batches.isDeleted, false)))
      .limit(1);

    if (!batch) {
      throw new NotFoundException("Batch not found");
    }
    if (role !== "PLATFORM_ADMIN") {
      const [assignment] = await this.db
        .select({ batchId: batchInstructors.batchId })
        .from(batchInstructors)
        .where(
          and(
            eq(batchInstructors.batchId, dto.batchId),
            eq(batchInstructors.instructorId, userId),
          ),
        )
        .limit(1);
      if (!assignment) {
        throw new ForbiddenException(
          "You can only create assignments for batches you teach",
        );
      }
    }

    const [created] = await this.db
      .insert(assignments)
      .values({
        batchId: dto.batchId,
        instructorId: userId,
        title: dto.title,
        instructions: dto.instructions ?? null,
        submissionType: dto.submissionType,
        maxMarks: dto.maxMarks,
        passMarks: dto.passMarks,
        dueAt: dto.dueAt ? new Date(dto.dueAt) : null,
        allowResubmission: dto.allowResubmission ?? false,
        isPublished: dto.isPublished ?? false,
      })
      .returning();

    return created;
  }

  async getAssignment(assignmentId: string, userId: string, role: string) {
    const [row] = await this.db
      .select({
        id: assignments.id,
        batchId: assignments.batchId,
        instructorId: assignments.instructorId,
        title: assignments.title,
        instructions: assignments.instructions,
        submissionType: assignments.submissionType,
        maxMarks: assignments.maxMarks,
        passMarks: assignments.passMarks,
        dueAt: assignments.dueAt,
        allowResubmission: assignments.allowResubmission,
        isPublished: assignments.isPublished,
        createdAt: assignments.createdAt,
        updatedAt: assignments.updatedAt,
        batchTitle: batches.title,
      })
      .from(assignments)
      .leftJoin(batches, eq(assignments.batchId, batches.batchId))
      .where(and(eq(assignments.id, assignmentId), eq(assignments.isDeleted, false)))
      .limit(1);

    if (!row) {
      throw new NotFoundException("Assignment not found");
    }
    if (role !== "PLATFORM_ADMIN" && row.instructorId !== userId) {
      throw new ForbiddenException("Access denied");
    }

    return row;
  }

  async updateAssignment(
    assignmentId: string,
    userId: string,
    role: string,
    dto: UpdateAssignmentDto,
  ) {
    const [existing] = await this.db
      .select({
        id: assignments.id,
        instructorId: assignments.instructorId,
        maxMarks: assignments.maxMarks,
        passMarks: assignments.passMarks,
      })
      .from(assignments)
      .where(and(eq(assignments.id, assignmentId), eq(assignments.isDeleted, false)))
      .limit(1);

    if (!existing) {
      throw new NotFoundException("Assignment not found");
    }
    if (role !== "PLATFORM_ADMIN" && existing.instructorId !== userId) {
      throw new ForbiddenException("You can only edit your own assignments");
    }

    const resolvedMax = dto.maxMarks ?? existing.maxMarks;
    const resolvedPass = dto.passMarks ?? existing.passMarks;
    if (resolvedPass > resolvedMax) {
      throw new BadRequestException(
        "passMarks — pass mark can't be greater than maximum marks",
      );
    }

    const [updated] = await this.db
      .update(assignments)
      .set({
        ...(dto.title !== undefined && { title: dto.title }),
        ...(dto.instructions !== undefined && { instructions: dto.instructions }),
        ...(dto.submissionType !== undefined && { submissionType: dto.submissionType }),
        ...(dto.maxMarks !== undefined && { maxMarks: dto.maxMarks }),
        ...(dto.passMarks !== undefined && { passMarks: dto.passMarks }),
        ...(dto.dueAt !== undefined && { dueAt: new Date(dto.dueAt) }),
        ...(dto.allowResubmission !== undefined && { allowResubmission: dto.allowResubmission }),
        ...(dto.isPublished !== undefined && { isPublished: dto.isPublished }),
        updatedAt: new Date(),
      })
      .where(eq(assignments.id, assignmentId))
      .returning();

    return updated;
  }

  async deleteAssignment(assignmentId: string, userId: string, role: string) {
    const [existing] = await this.db
      .select({ id: assignments.id, instructorId: assignments.instructorId })
      .from(assignments)
      .where(and(eq(assignments.id, assignmentId), eq(assignments.isDeleted, false)))
      .limit(1);

    if (!existing) {
      throw new NotFoundException("Assignment not found");
    }
    if (role !== "PLATFORM_ADMIN" && existing.instructorId !== userId) {
      throw new ForbiddenException("You can only delete your own assignments");
    }

    await this.db
      .update(assignments)
      .set({ isDeleted: true, updatedAt: new Date() })
      .where(eq(assignments.id, assignmentId));

    return { deleted: true };
  }

  async listAssignmentSubmissions(
    assignmentId: string,
    userId: string,
    role: string,
    filters: PaginationDto,
  ) {
    const [assignment] = await this.db
      .select({ id: assignments.id, instructorId: assignments.instructorId })
      .from(assignments)
      .where(and(eq(assignments.id, assignmentId), eq(assignments.isDeleted, false)))
      .limit(1);

    if (!assignment) {
      throw new NotFoundException("Assignment not found");
    }
    if (role !== "PLATFORM_ADMIN" && assignment.instructorId !== userId) {
      throw new ForbiddenException("Access denied");
    }

    const page = filters.page ?? 1;
    const limit = Math.min(filters.limit ?? 20, MAX_PAGE_LIMIT);
    const offset = (page - 1) * limit;

    const where = eq(assignmentSubmissions.assignmentId, assignmentId);

    const [rows, countRows] = await Promise.all([
      this.db
        .select({
          id: assignmentSubmissions.id,
          assignmentId: assignmentSubmissions.assignmentId,
          userId: assignmentSubmissions.userId,
          attempt: assignmentSubmissions.attemptNo,
          fileKey: assignmentSubmissions.fileKey,
          textAnswer: assignmentSubmissions.textAnswer,
          linkUrl: assignmentSubmissions.linkUrl,
          status: assignmentSubmissions.status,
          marks: assignmentSubmissions.marks,
          feedback: assignmentSubmissions.feedback,
          gradedBy: assignmentSubmissions.gradedBy,
          gradedAt: assignmentSubmissions.gradedAt,
          submittedAt: assignmentSubmissions.submittedAt,
          learnerName: sql<string>`concat(${users.firstName}, ' ', ${users.lastName})`,
          learnerEmail: users.email,
          assignmentTitle: assignments.title,
        })
        .from(assignmentSubmissions)
        .leftJoin(users, eq(assignmentSubmissions.userId, users.userId))
        .leftJoin(assignments, eq(assignmentSubmissions.assignmentId, assignments.id))
        .where(where)
        .orderBy(desc(assignmentSubmissions.submittedAt))
        .limit(limit)
        .offset(offset),
      this.db
        .select({ total: sql<number>`count(*)::int` })
        .from(assignmentSubmissions)
        .where(where),
    ]);

    const total = countRows[0]?.total ?? 0;
    return {
      data: rows,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async listAllSubmissions(userId: string, role: string, filters: FilterSubmissionsDto) {
    const page = filters.page ?? 1;
    const limit = Math.min(filters.limit ?? 25, MAX_PAGE_LIMIT);
    const offset = (page - 1) * limit;

    const conditions: ReturnType<typeof eq>[] = [];
    if (role !== "PLATFORM_ADMIN") {
      conditions.push(eq(assignments.instructorId, userId));
    }
    if (filters.status && filters.status !== "all") {
      conditions.push(
        eq(assignmentSubmissions.status, filters.status as "SUBMITTED" | "GRADED" | "RETURNED"),
      );
    }

    const where = conditions.length > 0 ? and(...conditions) : undefined;

    const [rows, countRows] = await Promise.all([
      this.db
        .select({
          id: assignmentSubmissions.id,
          assignmentId: assignmentSubmissions.assignmentId,
          userId: assignmentSubmissions.userId,
          attempt: assignmentSubmissions.attemptNo,
          fileKey: assignmentSubmissions.fileKey,
          textAnswer: assignmentSubmissions.textAnswer,
          linkUrl: assignmentSubmissions.linkUrl,
          status: assignmentSubmissions.status,
          marks: assignmentSubmissions.marks,
          feedback: assignmentSubmissions.feedback,
          submittedAt: assignmentSubmissions.submittedAt,
          learnerName: sql<string>`concat(${users.firstName}, ' ', ${users.lastName})`,
          learnerEmail: users.email,
          assignmentTitle: assignments.title,
        })
        .from(assignmentSubmissions)
        .leftJoin(users, eq(assignmentSubmissions.userId, users.userId))
        .leftJoin(assignments, eq(assignmentSubmissions.assignmentId, assignments.id))
        .where(where)
        .orderBy(desc(assignmentSubmissions.submittedAt))
        .limit(limit)
        .offset(offset),
      this.db
        .select({ total: sql<number>`count(*)::int` })
        .from(assignmentSubmissions)
        .leftJoin(assignments, eq(assignmentSubmissions.assignmentId, assignments.id))
        .where(where),
    ]);

    const total = countRows[0]?.total ?? 0;
    return {
      data: rows,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async submitAssignment(assignmentId: string, userId: string, dto: SubmitAssignmentDto) {
    const [assignment] = await this.db
      .select({
        id: assignments.id,
        batchId: assignments.batchId,
        submissionType: assignments.submissionType,
        dueAt: assignments.dueAt,
        allowResubmission: assignments.allowResubmission,
        isPublished: assignments.isPublished,
        isDeleted: assignments.isDeleted,
      })
      .from(assignments)
      .where(and(eq(assignments.id, assignmentId), eq(assignments.isDeleted, false)))
      .limit(1);

    if (!assignment || !assignment.isPublished) {
      throw new NotFoundException("Assignment not found");
    }

    if (assignment.dueAt && this.clock.now() > assignment.dueAt) {
      throw new UnprocessableEntityException("Assignment is past its due date");
    }

    const submissionType = this.resolveSubmissionType(
      dto,
      assignment.submissionType,
    );
    const answer = {
      fileKey: submissionType === "FILE" ? trimmedOrNull(dto.fileKey) : null,
      textAnswer: submissionType === "TEXT" ? trimmedOrNull(dto.textAnswer) : null,
      linkUrl: submissionType === "LINK" ? trimmedOrNull(dto.linkUrl) : null,
    };

    if (
      answer.fileKey === null &&
      answer.textAnswer === null &&
      answer.linkUrl === null
    ) {
      throw new BadRequestException(MISSING_SUBMISSION_MESSAGE[submissionType]);
    }

    if (!(await this.access.isEnrolled(assignment.batchId, userId))) {
      throw new ForbiddenException(
        "You must be enrolled in this batch to submit assignments",
      );
    }

    const [latestSub] = await this.db
      .select({ attemptNo: assignmentSubmissions.attemptNo })
      .from(assignmentSubmissions)
      .where(
        and(
          eq(assignmentSubmissions.assignmentId, assignmentId),
          eq(assignmentSubmissions.userId, userId),
        ),
      )
      .orderBy(desc(assignmentSubmissions.attemptNo))
      .limit(1);

    if (latestSub) {
      if (!assignment.allowResubmission) {
        throw new BadRequestException("This assignment does not allow resubmission");
      }
    }

    const attemptNo = latestSub ? latestSub.attemptNo + 1 : 1;

    const [submission] = await this.db
      .insert(assignmentSubmissions)
      .values({
        assignmentId,
        userId,
        attemptNo,
        fileKey: answer.fileKey,
        textAnswer: answer.textAnswer,
        linkUrl: answer.linkUrl,
        status: "SUBMITTED",
        submittedAt: new Date(),
      })
      .returning();

    return submission;
  }

  private resolveSubmissionType(
    dto: SubmitAssignmentDto,
    configured: AssignmentSubmissionType,
  ): AssignmentSubmissionType {
    if (dto.submissionType !== undefined && dto.submissionType !== null) {
      return dto.submissionType;
    }
    const supplied: AssignmentSubmissionType[] = [];
    if (trimmedOrNull(dto.textAnswer) !== null) supplied.push("TEXT");
    if (trimmedOrNull(dto.fileKey) !== null) supplied.push("FILE");
    if (trimmedOrNull(dto.linkUrl) !== null) supplied.push("LINK");
    const [only] = supplied;
    if (supplied.length === 1 && only !== undefined) return only;
    return configured;
  }

  async getAssignmentBrief(assignmentId: string, userId: string) {
    const [assignment] = await this.db
      .select({
        assignmentId: assignments.id,
        batchId: assignments.batchId,
        title: assignments.title,
        instructions: assignments.instructions,
        submissionType: assignments.submissionType,
        maxMarks: assignments.maxMarks,
        passMarks: assignments.passMarks,
        dueAt: assignments.dueAt,
        allowResubmission: assignments.allowResubmission,
        isPublished: assignments.isPublished,
      })
      .from(assignments)
      .where(and(eq(assignments.id, assignmentId), eq(assignments.isDeleted, false)))
      .limit(1);

    if (!assignment || !assignment.isPublished) {
      throw new NotFoundException("Assignment not found");
    }
    if (!(await this.access.isEnrolled(assignment.batchId, userId))) {
      throw new NotFoundException("Assignment not found");
    }

    const [latest] = await this.db
      .select({
        submissionId: assignmentSubmissions.id,
        attemptNo: assignmentSubmissions.attemptNo,
        status: assignmentSubmissions.status,
        marks: assignmentSubmissions.marks,
        feedback: assignmentSubmissions.feedback,
        submittedAt: assignmentSubmissions.submittedAt,
      })
      .from(assignmentSubmissions)
      .where(
        and(
          eq(assignmentSubmissions.assignmentId, assignmentId),
          eq(assignmentSubmissions.userId, userId),
        ),
      )
      .orderBy(desc(assignmentSubmissions.attemptNo))
      .limit(1);

    return {
      assignmentId: assignment.assignmentId,
      batchId: assignment.batchId,
      title: assignment.title,
      instructions: assignment.instructions,
      submissionType: assignment.submissionType,
      maxMarks: assignment.maxMarks,
      passMarks: assignment.passMarks,
      dueAt: assignment.dueAt,
      allowResubmission: assignment.allowResubmission,
      latestSubmission: latest ?? null,
    };
  }

  async gradeSubmission(
    submissionId: string,
    graderId: string,
    graderRole: string,
    dto: GradeSubmissionDto,
  ) {
    const [sub] = await this.db
      .select({
        id: assignmentSubmissions.id,
        assignmentId: assignmentSubmissions.assignmentId,
      })
      .from(assignmentSubmissions)
      .where(eq(assignmentSubmissions.id, submissionId))
      .limit(1);

    if (!sub) {
      throw new NotFoundException("Submission not found");
    }

    const [assignment] = await this.db
      .select({
        id: assignments.id,
        maxMarks: assignments.maxMarks,
        instructorId: assignments.instructorId,
      })
      .from(assignments)
      .where(eq(assignments.id, sub.assignmentId))
      .limit(1);

    if (!assignment) {
      throw new NotFoundException("Assignment not found");
    }
    if (graderRole !== "PLATFORM_ADMIN" && assignment.instructorId !== graderId) {
      throw new ForbiddenException("You can only grade submissions for your own assignments");
    }
    if (dto.marks < 0 || dto.marks > assignment.maxMarks) {
      throw new BadRequestException(
        `Marks must be between 0 and ${assignment.maxMarks}`,
      );
    }

    const [updated] = await this.db
      .update(assignmentSubmissions)
      .set({
        marks: dto.marks,
        feedback: dto.feedback ?? null,
        status: dto.status ?? "GRADED",
        gradedBy: graderId,
        gradedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(assignmentSubmissions.id, submissionId))
      .returning();

    return updated;
  }
}
