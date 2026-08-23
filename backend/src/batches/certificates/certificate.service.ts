import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { and, eq } from "drizzle-orm";
import { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import { CLOCK, Clock } from "../../common/clock";
import { DATABASE_CONNECTION } from "../../database/database.module";
import * as schema from "../../database/schema";
import {
  batchCertificates,
  batchCompletionCriteria,
  batchQuizAttempts,
  batchQuizzes,
  batches,
  users,
} from "../../database/schema";
import { NotificationsService } from "../../notifications/notifications.service";
import { CertificateTemplateService } from "../../certificate-template/certificate-template.service";
import { CertificateDesignService } from "../../certificate-template/certificate-design.service";
import { CertificateIssuanceService } from "./certificate-issuance.service";
import { renderCertificatePdf } from "../../certificate-template/certificate-pdf.renderer";
import { BatchAccessService } from "../access/batch-access.service";
import { BatchSchedulingService } from "../scheduling/batch-scheduling.service";

type DbType = PostgresJsDatabase<typeof schema>;

export interface CertificateRow {
  certificateId: string;
  batchId: string;
  userId: string;
  certificateNumber: string;
  issuedAt: Date;
  revokedAt: Date | null;
}

@Injectable()
export class CertificateService {
  constructor(
    @Inject(DATABASE_CONNECTION) private readonly db: DbType,
    @Inject(CLOCK) private readonly clock: Clock,
    private readonly notificationsService: NotificationsService,
    private readonly certificateTemplateService: CertificateTemplateService,
    private readonly certificateDesignService: CertificateDesignService,
    private readonly issuance: CertificateIssuanceService,
    private readonly scheduling: BatchSchedulingService,
    private readonly access: BatchAccessService,
  ) {}

  private generateCertificateNumber(batchId: string, userId: string): string {
    const year = this.clock.now().getFullYear();
    const b = batchId.slice(0, 6).toUpperCase();
    const u = userId.slice(0, 6).toUpperCase();
    return `GRO-${b}-${u}-${year}`;
  }

  async issue(
    batchId: string,
    userId: string,
    opts: { requireCompletion?: boolean } = {}
  ): Promise<CertificateRow> {
    const batch = await this.access.requireBatch(batchId);

    if (!(await this.access.isEnrolled(batchId, userId))) {
      throw new BadRequestException("Student is not enrolled");
    }

    if (opts.requireCompletion) {
      const eligibility = await this.issuance.evaluate(batchId, userId);
      if (eligibility.hasCriteria && !eligibility.eligible) {
        const unmet = eligibility.requirements
          .filter((requirement) => !requirement.met)
          .map(
            (requirement) =>
              `${requirement.label} ${requirement.achieved === null ? "not attempted" : `${requirement.achieved.toFixed(0)}%`} (needs ${requirement.required}%)`,
          );
        throw new BadRequestException(
          `This learner has not met the completion criteria: ${unmet.join("; ")}`,
        );
      }
    }

    const [existing] = await this.db
      .select()
      .from(batchCertificates)
      .where(
        and(
          eq(batchCertificates.batchId, batchId),
          eq(batchCertificates.userId, userId)
        )
      )
      .limit(1);
    if (existing) return existing as CertificateRow;

    const [created] = await this.db
      .insert(batchCertificates)
      .values({
        batchId,
        userId,
        certificateNumber: this.generateCertificateNumber(batchId, userId),
      })
      .returning();

    await this.notificationsService.create({
      userId,
      type: "BATCH_CERTIFICATE",
      title: `Certificate issued — ${batch.title}`,
      body: `Your certificate ${created.certificateNumber} is ready to download.`,
      link: `/batches/${batch.slug}/certificate`,
      batchId,
    });

    return created as CertificateRow;
  }

  async revoke(
    batchId: string,
    userId: string,
    revokedBy: string,
    revocationReason?: string,
  ) {
    await this.db
      .update(batchCertificates)
      .set({
        revokedAt: this.clock.now(),
        revokedBy,
        revocationReason: revocationReason ?? null,
      })
      .where(
        and(
          eq(batchCertificates.batchId, batchId),
          eq(batchCertificates.userId, userId)
        )
      );
    return { success: true };
  }

  async getForUser(batchId: string, userId: string) {
    const [cert] = await this.db
      .select()
      .from(batchCertificates)
      .where(
        and(
          eq(batchCertificates.batchId, batchId),
          eq(batchCertificates.userId, userId)
        )
      )
      .limit(1);
    return cert ?? null;
  }

  async listForBatch(batchId: string) {
    return this.db
      .select({
        cert: batchCertificates,
        user: {
          userId: users.userId,
          email: users.email,
          firstName: users.firstName,
          lastName: users.lastName,
        },
      })
      .from(batchCertificates)
      .innerJoin(users, eq(batchCertificates.userId, users.userId))
      .where(eq(batchCertificates.batchId, batchId));
  }

  async listMyCertificates(userId: string) {
    return this.db
      .select({
        cert: batchCertificates,
        batch: {
          batchId: batches.batchId,
          title: batches.title,
          slug: batches.slug,
        },
      })
      .from(batchCertificates)
      .innerJoin(batches, eq(batchCertificates.batchId, batches.batchId))
      .where(eq(batchCertificates.userId, userId));
  }

  async verify(verificationCode: string) {
    const [row] = await this.db
      .select({
        cert: {
          issuedAt: batchCertificates.issuedAt,
          revokedAt: batchCertificates.revokedAt,
        },
        batch: { title: batches.title },
        user: {
          firstName: users.firstName,
          lastName: users.lastName,
        },
      })
      .from(batchCertificates)
      .innerJoin(batches, eq(batchCertificates.batchId, batches.batchId))
      .innerJoin(users, eq(batchCertificates.userId, users.userId))
      .where(eq(batchCertificates.verificationCode, verificationCode))
      .limit(1);

    if (!row) return null;

    const template = await this.certificateTemplateService.get();
    const issuerName = template.signatoryName || "groEdu";
    const holderName =
      [row.user.firstName, row.user.lastName].filter(Boolean).join(" ") ||
      "Certificate Holder";

    return {
      holderName,
      batchTitle: row.batch.title,
      issuedAt: row.cert.issuedAt.toISOString(),
      issuerName,
      revoked: row.cert.revokedAt !== null,
      revokedAt: row.cert.revokedAt ? row.cert.revokedAt.toISOString() : null,
    };
  }

  async renderPdf(batchId: string, userId: string): Promise<Buffer> {
    const [cert] = await this.db
      .select()
      .from(batchCertificates)
      .where(
        and(
          eq(batchCertificates.batchId, batchId),
          eq(batchCertificates.userId, userId)
        )
      )
      .limit(1);
    if (!cert) throw new NotFoundException("Certificate not found");
    if (cert.revokedAt) throw new ForbiddenException("Certificate revoked");

    const [batch] = await this.db
      .select()
      .from(batches)
      .where(eq(batches.batchId, batchId))
      .limit(1);
    const [user] = await this.db
      .select()
      .from(users)
      .where(eq(users.userId, userId))
      .limit(1);
    if (!batch || !user) throw new NotFoundException("Source data missing");

    const attendance = await this.scheduling.attendanceFor(batchId, userId);
    const myQuizAttempts = await this.db
      .select({
        score: batchQuizAttempts.score,
        maxScore: batchQuizAttempts.maxScore,
        quizId: batchQuizAttempts.quizId,
      })
      .from(batchQuizAttempts)
      .innerJoin(batchQuizzes, eq(batchQuizAttempts.quizId, batchQuizzes.quizId))
      .where(
        and(
          eq(batchQuizzes.batchId, batchId),
          eq(batchQuizAttempts.userId, userId),
          eq(batchQuizAttempts.status, "SUBMITTED")
        )
      );
    const bestByQuiz = new Map<string, { score: number; max: number }>();
    for (const a of myQuizAttempts) {
      const s = a.score ? Number(a.score) : 0;
      const m = a.maxScore ? Number(a.maxScore) : 0;
      const prev = bestByQuiz.get(a.quizId);
      if (!prev || s > prev.score) bestByQuiz.set(a.quizId, { score: s, max: m });
    }
    const totalScore = [...bestByQuiz.values()].reduce((s, v) => s + v.score, 0);
    const totalMax = [...bestByQuiz.values()].reduce((s, v) => s + v.max, 0);
    const quizPct = totalMax > 0 ? (totalScore / totalMax) * 100 : null;
    const attendancePct = attendance.percent;

    const learnerName =
      [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email;

    const issuedDate = new Date(cert.issuedAt).toLocaleDateString(undefined, {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

    const design = await this.certificateDesignService.designFor(batchId);
    const grade =
      quizPct != null
        ? `${quizPct.toFixed(0)}%`
        : attendancePct != null
          ? `${attendancePct.toFixed(0)}% attendance`
          : "Pass";

    return renderCertificatePdf(design, {
      learnerName,
      courseTitle: batch.title,
      completionDate: issuedDate,
      certificateId: cert.certificateNumber,
      grade,
      verifyUrl: this.verificationUrlFor(cert.verificationCode),
    });
  }

  private verificationUrlFor(code: string): string {
    const base = (process.env.PUBLIC_WEB_URL ?? "").replace(/\/$/, "");
    return base
      ? `${base}/verify/${code}`
      : `https://grotutor.com/verify/${code}`;
  }

}
