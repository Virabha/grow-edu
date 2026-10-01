import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
  OnModuleInit,
} from "@nestjs/common";
import * as bcrypt from "bcrypt";
import { and, desc, eq, ilike, inArray, lte, sql } from "drizzle-orm";
import { PostgresJsDatabase } from "drizzle-orm/postgres-js";

import { UserRole } from "../auth/decorators/roles.decorator";
import { CLOCK, Clock } from "../common/clock";
import { AppConfigService } from "../config";
import { BatchAccessService } from "../batches/access/batch-access.service";
import { BatchEnrolmentService } from "../batches/enrolment/batch-enrolment.service";
import { DATABASE_CONNECTION } from "../database/database.module";
import * as schema from "../database/schema";
import { InvitationStatus, batches, invitations, users } from "../database/schema";
import { EmailService } from "../email/email.service";
import { JOB_QUEUE, JobQueue } from "../jobs/job-queue";
import { AcceptInvitationDto } from "./dto/accept-invitation.dto";
import { CreateInvitationsDto } from "./dto/create-invitations.dto";
import {
  FilterBatchInvitationsDto,
  FilterInvitationsDto,
} from "./dto/filter-invitations.dto";
import { isUniqueViolation } from "../common/unique-violation";
import {
  hashInvitationToken,
  isValidEmail,
  issueInvitationToken,
  normaliseEmail,
} from "./invitation-token";

export const SEND_INVITATION_JOB = "invitations.send";

const DEFAULT_EXPIRY_DAYS = 14;
const MAX_PAGE_LIMIT = 100;
const PASSWORD_COST = 10;
const MILLIS_PER_DAY = 24 * 60 * 60 * 1000;

export type InvitationOutcome =
  | "invited"
  | "already_enrolled"
  | "already_invited"
  | "invalid";

export type InvitationResult = {
  email: string;
  status: InvitationOutcome;
  invitationId?: string;
  userId?: string;
  expiresAt?: Date;
};

type SendInvitationPayload = {
  invitationId: string;
  token: string;
};

type Invitation = typeof invitations.$inferSelect;

@Injectable()
export class InvitationsService implements OnModuleInit {
  constructor(
    @Inject(DATABASE_CONNECTION)
    private readonly db: PostgresJsDatabase<typeof schema>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(JOB_QUEUE) private readonly jobs: JobQueue,
    private readonly config: AppConfigService,
    private readonly email: EmailService,
    private readonly access: BatchAccessService,
    private readonly enrolments: BatchEnrolmentService,
  ) {}

  onModuleInit(): void {
    this.jobs.register<SendInvitationPayload>(SEND_INVITATION_JOB, (payload) =>
      this.deliver(payload),
    );
  }

  async createMany(
    batchId: string,
    dto: CreateInvitationsDto,
    invitedBy: string,
  ) {
    await this.access.requireBatch(batchId);

    const now = this.clock.now();
    await this.expireStale(now);

    const role = dto.role ?? UserRole.LEARNER;
    const expiresAt = new Date(
      now.getTime() + (dto.expiresInDays ?? DEFAULT_EXPIRY_DAYS) * MILLIS_PER_DAY,
    );

    const seen = new Set<string>();
    const queue: { email: string; valid: boolean }[] = [];
    for (const raw of dto.emails) {
      const email = normaliseEmail(raw);
      if (!isValidEmail(email)) {
        queue.push({ email, valid: false });
        continue;
      }
      if (seen.has(email)) continue;
      seen.add(email);
      queue.push({ email, valid: true });
    }

    const accounts = await this.accountsFor([...seen]);

    const results: InvitationResult[] = [];
    const toSend: SendInvitationPayload[] = [];
    const freshlyEnrolled: string[] = [];

    for (const entry of queue) {
      if (!entry.valid) {
        results.push({ email: entry.email, status: "invalid" });
        continue;
      }

      const userId = accounts.get(entry.email);
      if (userId) {
        const alreadyIn = await this.access.isEnrolled(batchId, userId);
        await this.enrolments.grant(batchId, userId, {
          source: "ADMIN_GRANT",
          grantedBy: invitedBy,
        });
        if (!alreadyIn) freshlyEnrolled.push(userId);
        results.push({
          email: entry.email,
          status: "already_enrolled",
          userId,
        });
        continue;
      }

      const live = await this.livePendingFor(batchId, entry.email);
      if (live) {
        results.push({
          email: entry.email,
          status: "already_invited",
          invitationId: live.invitationId,
          expiresAt: live.expiresAt,
        });
        continue;
      }

      const token = issueInvitationToken();
      let created: Invitation;
      try {
        [created] = await this.db
          .insert(invitations)
          .values({
            email: entry.email,
            batchId,
            invitedBy,
            role,
            status: "PENDING",
            tokenHash: hashInvitationToken(token),
            expiresAt,
            createdAt: now,
            updatedAt: now,
          })
          .returning();
      } catch (error) {
        if (!isUniqueViolation(error)) throw error;
        const raced = await this.livePendingFor(batchId, entry.email);
        results.push({
          email: entry.email,
          status: "already_invited",
          invitationId: raced?.invitationId,
          expiresAt: raced?.expiresAt,
        });
        continue;
      }

      results.push({
        email: entry.email,
        status: "invited",
        invitationId: created.invitationId,
        expiresAt: created.expiresAt,
      });
      toSend.push({ invitationId: created.invitationId, token });
    }

    for (const userId of freshlyEnrolled) {
      await this.enrolments.announceEnrolment(batchId, userId);
    }
    for (const payload of toSend) {
      await this.jobs.enqueue<SendInvitationPayload>(
        SEND_INVITATION_JOB,
        payload,
      );
    }

    return { batchId, results, summary: tally(results) };
  }

  async list(filters: FilterInvitationsDto) {
    const now = this.clock.now();
    await this.expireStale(now);

    const page = filters.page ?? 1;
    const limit = Math.min(filters.limit ?? 20, MAX_PAGE_LIMIT);
    const offset = (page - 1) * limit;

    const conditions = [];
    if (filters.status) conditions.push(eq(invitations.status, filters.status));
    if (filters.batchId) {
      conditions.push(eq(invitations.batchId, filters.batchId));
    }
    if (filters.search) {
      conditions.push(ilike(invitations.email, `%${filters.search}%`));
    }
    const where = conditions.length > 0 ? and(...conditions) : undefined;

    const [rows, [{ count }]] = await Promise.all([
      this.db
        .select({
          invitation: invitations,
          batchTitle: batches.title,
          batchSlug: batches.slug,
        })
        .from(invitations)
        .leftJoin(batches, eq(invitations.batchId, batches.batchId))
        .where(where)
        .orderBy(desc(invitations.createdAt))
        .limit(limit)
        .offset(offset),
      this.db
        .select({ count: sql<number>`count(*)::int` })
        .from(invitations)
        .where(where),
    ]);

    return {
      data: rows.map((row) => ({
        ...publicView(row.invitation),
        batchTitle: row.batchTitle,
        batchSlug: row.batchSlug,
      })),
      pagination: {
        page,
        limit,
        total: count,
        totalPages: Math.ceil(count / limit),
      },
    };
  }

  async listForBatch(batchId: string, filters: FilterBatchInvitationsDto) {
    await this.access.requireBatch(batchId);
    return this.list({ ...filters, batchId });
  }

  async resend(invitationId: string) {
    const { updated, token, revived } = await this.rotateToken(invitationId);

    await this.jobs.enqueue<SendInvitationPayload>(SEND_INVITATION_JOB, {
      invitationId,
      token,
    });

    return { ...publicView(updated), resent: true, revived };
  }

  async getLink(invitationId: string) {
    const { updated, token, revived } = await this.rotateToken(invitationId);
    return { ...publicView(updated), acceptUrl: this.buildAcceptUrl(token), revived };
  }

  async revoke(invitationId: string) {
    const now = this.clock.now();
    await this.expireStale(now);
    const invitation = await this.findOrThrow(invitationId);

    if (invitation.status === "ACCEPTED") {
      throw new BadRequestException(
        "This invitation has already been accepted.",
      );
    }
    if (invitation.status === "REVOKED") {
      return { ...publicView(invitation), alreadyRevoked: true };
    }

    const [updated] = await this.db
      .update(invitations)
      .set({ status: "REVOKED", revokedAt: now, updatedAt: now })
      .where(eq(invitations.invitationId, invitationId))
      .returning();

    return { ...publicView(updated), alreadyRevoked: false };
  }

  async inspect(token: string) {
    const now = this.clock.now();
    await this.expireStale(now);

    const invitation = await this.byTokenHash(hashInvitationToken(token));
    if (
      !invitation ||
      invitation.status !== "PENDING" ||
      invitation.expiresAt.getTime() <= now.getTime()
    ) {
      throw unusableLink();
    }

    const [batch] = await this.db
      .select({ title: batches.title, slug: batches.slug })
      .from(batches)
      .where(
        and(
          eq(batches.batchId, invitation.batchId),
          eq(batches.isDeleted, false),
        ),
      )
      .limit(1);
    if (!batch) throw unusableLink();

    const accounts = await this.accountsFor([invitation.email]);

    return {
      email: invitation.email,
      role: invitation.role,
      batchId: invitation.batchId,
      batchTitle: batch.title,
      batchSlug: batch.slug,
      expiresAt: invitation.expiresAt,
      requiresPassword: !accounts.has(invitation.email),
    };
  }

  async accept(dto: AcceptInvitationDto) {
    const now = this.clock.now();
    await this.expireStale(now);

    const tokenHash = hashInvitationToken(dto.token);
    const outcome = await this.db.transaction(async (tx) => {
      const [invitation] = await tx
        .select()
        .from(invitations)
        .where(eq(invitations.tokenHash, tokenHash))
        .limit(1);
      if (!invitation) throw unusableLink();

      if (
        invitation.status !== "PENDING" ||
        invitation.expiresAt.getTime() <= now.getTime()
      ) {
        throw unusableLink();
      }

      const [batch] = await tx
        .select({ batchId: batches.batchId })
        .from(batches)
        .where(
          and(
            eq(batches.batchId, invitation.batchId),
            eq(batches.isDeleted, false),
          ),
        )
        .limit(1);
      if (!batch) throw unusableLink();

      const [existing] = await tx
        .select({ userId: users.userId })
        .from(users)
        .where(eq(sql`lower(${users.email})`, invitation.email))
        .limit(1);

      let userId = existing?.userId;
      let accountCreated = false;
      if (!userId) {
        const password = dto.password?.trim();
        if (!password) {
          throw new BadRequestException(
            "A password is required to create your account.",
          );
        }
        const [account] = await tx
          .insert(users)
          .values({
            email: invitation.email,
            password: await bcrypt.hash(password, PASSWORD_COST),
            firstName: dto.firstName?.trim() ?? null,
            lastName: dto.lastName?.trim() ?? null,
            role: invitation.role,
            emailVerified: true,
          })
          .returning({ userId: users.userId });
        userId = account.userId;
        accountCreated = true;
      }

      await this.enrolments.grant(invitation.batchId, userId, {
        source: "ADMIN_GRANT",
        grantedBy: invitation.invitedBy,
        tx,
      });

      await tx
        .update(invitations)
        .set({
          status: "ACCEPTED",
          acceptedAt: now,
          acceptedUserId: userId,
          updatedAt: now,
        })
        .where(eq(invitations.invitationId, invitation.invitationId));

      return {
        status: "accepted" as const,
        email: invitation.email,
        userId,
        batchId: invitation.batchId,
        accountCreated,
      };
    });

    await this.enrolments.announceEnrolment(outcome.batchId, outcome.userId);

    const [batch] = await this.db
      .select({ title: batches.title, slug: batches.slug })
      .from(batches)
      .where(eq(batches.batchId, outcome.batchId))
      .limit(1);

    return {
      status: outcome.status,
      email: outcome.email,
      userId: outcome.userId,
      batchId: outcome.batchId,
      batchTitle: batch?.title ?? null,
      batchSlug: batch?.slug ?? null,
      accountCreated: outcome.accountCreated,
    };
  }

  private buildAcceptUrl(token: string): string {
    const base = (this.config.learnerUrl ?? this.config.frontendUrl).replace(/\/+$/, "");
    return `${base}/invitations/accept?token=${encodeURIComponent(token)}`;
  }

  private async rotateToken(invitationId: string): Promise<{ updated: Invitation; token: string; revived: boolean }> {
    const now = this.clock.now();
    await this.expireStale(now);

    const invitation = await this.findOrThrow(invitationId);
    if (invitation.status === "ACCEPTED") {
      throw new BadRequestException(
        "This invitation has already been accepted.",
      );
    }
    const revived = invitation.status !== "PENDING";
    if (revived) {
      const live = await this.livePendingFor(
        invitation.batchId,
        invitation.email,
      );
      if (live) throw stillLive();

      const accounts = await this.accountsFor([invitation.email]);
      const userId = accounts.get(invitation.email);
      if (userId && (await this.access.isEnrolled(invitation.batchId, userId))) {
        throw new BadRequestException(
          "This address is already enrolled in the batch.",
        );
      }
    }

    const token = issueInvitationToken();
    const expiresAt = new Date(
      now.getTime() + DEFAULT_EXPIRY_DAYS * MILLIS_PER_DAY,
    );

    let updated: Invitation;
    try {
      [updated] = await this.db
        .update(invitations)
        .set({
          status: "PENDING",
          tokenHash: hashInvitationToken(token),
          expiresAt,
          revokedAt: null,
          lastSentAt: now,
          updatedAt: now,
        })
        .where(eq(invitations.invitationId, invitationId))
        .returning();
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
      throw stillLive();
    }

    return { updated, token, revived };
  }

  private async deliver(payload: SendInvitationPayload): Promise<void> {
    const [invitation] = await this.db
      .select()
      .from(invitations)
      .where(eq(invitations.invitationId, payload.invitationId))
      .limit(1);
    if (!invitation || invitation.status !== "PENDING") return;

    const [batch] = await this.db
      .select({ title: batches.title })
      .from(batches)
      .where(eq(batches.batchId, invitation.batchId))
      .limit(1);

    const courseName = batch?.title ?? "a course";
    const acceptUrl = this.buildAcceptUrl(payload.token);

    await this.email.sendNotificationEmail(
      invitation.email,
      `You have been invited to ${courseName}`,
      `An administrator has invited you to join ${courseName} on Grotutor.\nOpen the link below to set a password and start learning. The invitation expires on ${invitation.expiresAt.toISOString().slice(0, 10)}.`,
      acceptUrl,
    );

    await this.db
      .update(invitations)
      .set({ lastSentAt: this.clock.now() })
      .where(eq(invitations.invitationId, payload.invitationId));
  }

  private async expireStale(now: Date): Promise<void> {
    await this.db
      .update(invitations)
      .set({ status: "EXPIRED", updatedAt: now })
      .where(
        and(eq(invitations.status, "PENDING"), lte(invitations.expiresAt, now)),
      );
  }

  private async accountsFor(emails: string[]): Promise<Map<string, string>> {
    if (emails.length === 0) return new Map();
    const rows = await this.db
      .select({
        userId: users.userId,
        email: sql<string>`lower(${users.email})`,
      })
      .from(users)
      .where(inArray(sql`lower(${users.email})`, emails));
    return new Map(rows.map((row) => [row.email, row.userId]));
  }

  private async livePendingFor(
    batchId: string,
    email: string,
  ): Promise<Invitation | undefined> {
    const [row] = await this.db
      .select()
      .from(invitations)
      .where(
        and(
          eq(invitations.batchId, batchId),
          eq(invitations.email, email),
          eq(invitations.status, "PENDING"),
        ),
      )
      .limit(1);
    return row;
  }

  private async byTokenHash(
    tokenHash: string,
  ): Promise<Invitation | undefined> {
    const [row] = await this.db
      .select()
      .from(invitations)
      .where(eq(invitations.tokenHash, tokenHash))
      .limit(1);
    return row;
  }

  private async findOrThrow(invitationId: string): Promise<Invitation> {
    const [row] = await this.db
      .select()
      .from(invitations)
      .where(eq(invitations.invitationId, invitationId))
      .limit(1);
    if (!row) throw new NotFoundException("Invitation not found");
    return row;
  }
}

function unusableLink(): NotFoundException {
  return new NotFoundException({
    code: "INVITATION_LINK_NOT_USABLE",
    message: "This invitation link is no longer valid.",
  });
}

function stillLive(): BadRequestException {
  return new BadRequestException(
    "A live invitation already exists for this address on this batch.",
  );
}

function publicView(invitation: Invitation) {
  return {
    invitationId: invitation.invitationId,
    email: invitation.email,
    batchId: invitation.batchId,
    role: invitation.role,
    status: invitation.status,
    invitedBy: invitation.invitedBy,
    invitedAt: invitation.createdAt,
    lastSentAt: invitation.lastSentAt,
    expiresAt: invitation.expiresAt,
    acceptedAt: invitation.acceptedAt,
    revokedAt: invitation.revokedAt,
  };
}

function tally(results: InvitationResult[]): Record<InvitationOutcome, number> {
  const summary: Record<InvitationOutcome, number> = {
    invited: 0,
    already_enrolled: 0,
    already_invited: 0,
    invalid: 0,
  };
  for (const result of results) summary[result.status] += 1;
  return summary;
}

export type { InvitationStatus };
