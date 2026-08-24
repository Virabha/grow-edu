import {
  Inject,
  Injectable,
  Logger,
  OnModuleInit,
  ServiceUnavailableException,
} from "@nestjs/common";
import { createHash, randomBytes } from "crypto";
import { and, count, eq, gt, gte, inArray, isNull, lte, ne } from "drizzle-orm";
import { PostgresJsDatabase } from "drizzle-orm/postgres-js";

import { AuditLogService } from "../../audit/audit-log.service";
import { CLOCK, Clock } from "../../common/clock";
import { AppConfigService } from "../../config";
import { DATABASE_CONNECTION } from "../../database/database.module";
import * as schema from "../../database/schema";
import { batchSessions, batches, jibriWorkers } from "../../database/schema";
import { JOB_QUEUE, JobQueue, registerAndRepeat } from "../../jobs/job-queue";
import { HETZNER_CLIENT, HetznerClient } from "./hetzner-client";
import { JitsiMeetingProvider } from "./jitsi-meeting.provider";

export const JIBRI_PROVISION_JOB = "batch.jibri.provision";
export const JIBRI_REAP_JOB = "batch.jibri.reap";

const PROVISION_INTERVAL_MS = 60 * 1000;
const REAP_INTERVAL_MS = 2 * 60 * 1000;
const MAX_PROVISION_ATTEMPTS = 2;
const WORKER_LABEL = "groedu-role";
const WORKER_LABEL_VALUE = "jibri";

export const ACTIVE_WORKER_STATUSES = [
  "PENDING",
  "BOOTING",
  "READY",
  "RECORDING",
  "UPLOADING",
] as const;

export interface BootstrapMaterial {
  workerId: string;
  token: string;
}

@Injectable()
export class JibriWorkerService implements OnModuleInit {
  private readonly logger = new Logger(JibriWorkerService.name);

  constructor(
    @Inject(DATABASE_CONNECTION)
    private readonly db: PostgresJsDatabase<typeof schema>,
    private readonly config: AppConfigService,
    private readonly auditLog: AuditLogService,
    private readonly jitsi: JitsiMeetingProvider,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(JOB_QUEUE) private readonly jobs: JobQueue,
    @Inject(HETZNER_CLIENT) private readonly hetzner: HetznerClient,
  ) {}

  onModuleInit(): void {
    if (!this.config.jibriEnabled) return;

    registerAndRepeat(
      this.jobs,
      JIBRI_PROVISION_JOB,
      async () => {
        await this.provisionDue();
      },
      PROVISION_INTERVAL_MS,
      (err) => this.logScheduleFailure(JIBRI_PROVISION_JOB, err),
    );

    registerAndRepeat(
      this.jobs,
      JIBRI_REAP_JOB,
      async () => {
        await this.reap();
      },
      REAP_INTERVAL_MS,
      (err) => this.logScheduleFailure(JIBRI_REAP_JOB, err),
    );
  }

  async concurrentRecordingsBetween(
    startsAt: Date,
    endsAt: Date,
    excludeSessionId?: string,
  ): Promise<number> {
    const conditions = [
      eq(batchSessions.type, "LIVE"),
      eq(batchSessions.autoRecord, true),
      eq(batchSessions.isDeleted, false),
      ne(batchSessions.status, "CANCELLED"),
      gt(batchSessions.scheduledEndAt, startsAt),
      lte(batchSessions.scheduledStartAt, endsAt),
      eq(batches.selfHostedMeetings, true),
    ];
    if (excludeSessionId) {
      conditions.push(ne(batchSessions.sessionId, excludeSessionId));
    }

    const [row] = await this.db
      .select({ total: count() })
      .from(batchSessions)
      .innerJoin(batches, eq(batches.batchId, batchSessions.batchId))
      .where(and(...conditions));

    return row?.total ?? 0;
  }

  async assertCapacityFor(
    startsAt: Date,
    endsAt: Date,
    excludeSessionId?: string,
  ): Promise<void> {
    if (!this.config.jibriEnabled) return;

    const limit = this.config.jibriMaxConcurrent;
    const existing = await this.concurrentRecordingsBetween(
      startsAt,
      endsAt,
      excludeSessionId,
    );
    if (existing < limit) return;

    throw new ServiceUnavailableException({
      code: "RECORDING_CAPACITY_EXCEEDED",
      message: `${existing} recorded live classes already overlap this slot and the recorder limit is ${limit}. Move this class, or raise JIBRI_MAX_CONCURRENT once Hetzner has capacity for more recorders.`,
    });
  }

  async provisionDue(): Promise<{ considered: number; booted: number }> {
    const now = this.clock.now();
    const horizon = new Date(
      now.getTime() + this.config.jibriBootLeadMinutes * 60 * 1000,
    );

    const due = await this.db
      .select({ session: batchSessions })
      .from(batchSessions)
      .innerJoin(batches, eq(batches.batchId, batchSessions.batchId))
      .leftJoin(
        jibriWorkers,
        eq(jibriWorkers.batchSessionId, batchSessions.sessionId),
      )
      .where(
        and(
          eq(batchSessions.type, "LIVE"),
          eq(batchSessions.autoRecord, true),
          eq(batchSessions.isDeleted, false),
          ne(batchSessions.status, "CANCELLED"),
          eq(batchSessions.liveProvider, "JITSI"),
          eq(batches.selfHostedMeetings, true),
          isNull(batchSessions.recordingVideoId),
          isNull(batchSessions.recordingSkippedReason),
          isNull(jibriWorkers.workerId),
          lte(batchSessions.scheduledStartAt, horizon),
          gt(batchSessions.scheduledEndAt, now),
        ),
      )
      .limit(this.config.jibriMaxConcurrent * 2);

    let booted = 0;
    for (const { session } of due) {
      const active = await this.activeWorkerCount();
      if (active >= this.config.jibriMaxConcurrent) {
        this.logger.warn(
          `Recorder limit ${this.config.jibriMaxConcurrent} reached; ${session.sessionId} will run unrecorded`,
        );
        await this.markUnrecorded(session, "RECORDER_CAPACITY_EXCEEDED");
        continue;
      }
      if (await this.boot(session)) booted += 1;
    }

    await this.retryFailedBoots();

    return { considered: due.length, booted };
  }

  private async boot(
    session: typeof batchSessions.$inferSelect,
  ): Promise<boolean> {
    const claim = await this.claimSession(session);
    if (!claim) return false;

    return this.createServerFor(claim.workerId, session, claim.token, 1);
  }

  private async claimSession(
    session: typeof batchSessions.$inferSelect,
  ): Promise<BootstrapMaterial | null> {
    const now = this.clock.now();
    const startsAt = session.scheduledStartAt ?? now;
    const endsAt = session.scheduledEndAt ?? new Date(now.getTime() + 3_600_000);
    const token = randomBytes(32).toString("base64url");

    try {
      const [created] = await this.db
        .insert(jibriWorkers)
        .values({
          organizationId: session.organizationId,
          batchSessionId: session.sessionId,
          batchId: session.batchId ?? "",
          roomName: session.externalMeetingRef ?? this.jitsi.roomFor(session.sessionId),
          status: "PENDING",
          bootstrapTokenHash: hashToken(token),
          idleDeadlineAt: new Date(
            startsAt.getTime() +
              this.config.jibriIdleTimeoutMinutes * 60 * 1000,
          ),
          reapAt: new Date(
            endsAt.getTime() +
              this.config.jibriLifetimeGraceMinutes * 60 * 1000,
          ),
          attempts: 1,
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoNothing()
        .returning({ workerId: jibriWorkers.workerId });

      if (!created) return null;
      return { workerId: created.workerId, token };
    } catch (error) {
      this.logger.error(
        `Could not claim a recorder for ${session.sessionId}: ${message(error)}`,
      );
      return null;
    }
  }

  private async createServerFor(
    workerId: string,
    session: typeof batchSessions.$inferSelect,
    token: string,
    attempt: number,
  ): Promise<boolean> {
    try {
      const server = await this.hetzner.createServer({
        name: `jibri-${workerId.slice(0, 12)}`,
        userData: this.userDataFor(workerId, token),
        labels: {
          [WORKER_LABEL]: WORKER_LABEL_VALUE,
          "groedu-worker": workerId,
        },
      });

      await this.db
        .update(jibriWorkers)
        .set({
          status: "BOOTING",
          providerServerId: server.id,
          ipAddress: server.ipAddress,
          updatedAt: this.clock.now(),
        })
        .where(eq(jibriWorkers.workerId, workerId));

      await this.auditLog.record({
        action: "session.recorder.booted",
        targetType: "batchSession",
        targetId: session.sessionId,
        after: { workerId, serverId: server.id, attempt },
      });

      return true;
    } catch (error) {
      await this.db
        .update(jibriWorkers)
        .set({
          attempts: attempt,
          lastError: message(error).slice(0, 2_000),
          updatedAt: this.clock.now(),
        })
        .where(eq(jibriWorkers.workerId, workerId));

      this.logger.error(
        `Recorder boot attempt ${attempt} for ${session.sessionId} failed: ${message(error)}`,
      );
      return false;
    }
  }

  private async retryFailedBoots(): Promise<void> {
    const now = this.clock.now();
    const stalled = await this.db
      .select()
      .from(jibriWorkers)
      .where(
        and(
          eq(jibriWorkers.status, "PENDING"),
          isNull(jibriWorkers.providerServerId),
          gt(jibriWorkers.reapAt, now),
        ),
      )
      .limit(this.config.jibriMaxConcurrent);

    for (const worker of stalled) {
      if (worker.attempts >= MAX_PROVISION_ATTEMPTS) {
        await this.giveUp(worker);
        continue;
      }

      const token = randomBytes(32).toString("base64url");
      await this.db
        .update(jibriWorkers)
        .set({
          bootstrapTokenHash: hashToken(token),
          attempts: worker.attempts + 1,
          updatedAt: now,
        })
        .where(eq(jibriWorkers.workerId, worker.workerId));

      const [session] = await this.db
        .select()
        .from(batchSessions)
        .where(eq(batchSessions.sessionId, worker.batchSessionId))
        .limit(1);
      if (!session) continue;

      await this.createServerFor(
        worker.workerId,
        session,
        token,
        worker.attempts + 1,
      );
    }
  }

  private async giveUp(
    worker: typeof jibriWorkers.$inferSelect,
  ): Promise<void> {
    await this.db
      .update(jibriWorkers)
      .set({ status: "FAILED", updatedAt: this.clock.now() })
      .where(eq(jibriWorkers.workerId, worker.workerId));

    const [session] = await this.db
      .select()
      .from(batchSessions)
      .where(eq(batchSessions.sessionId, worker.batchSessionId))
      .limit(1);
    if (session) {
      await this.markUnrecorded(session, "RECORDER_BOOT_FAILED");
    }
  }

  private async markUnrecorded(
    session: typeof batchSessions.$inferSelect,
    reason: string,
  ): Promise<void> {
    await this.db
      .update(batchSessions)
      .set({ recordingSkippedReason: reason, updatedAt: this.clock.now() })
      .where(eq(batchSessions.sessionId, session.sessionId));

    await this.auditLog.record({
      action: "session.recording.skipped",
      targetType: "batchSession",
      targetId: session.sessionId,
      after: { reason, batchId: session.batchId },
    });
  }

  async reap(): Promise<{ destroyed: number; orphans: number }> {
    const now = this.clock.now();
    let destroyed = 0;

    const finished = await this.db
      .select()
      .from(jibriWorkers)
      .where(
        and(
          isNull(jibriWorkers.destroyedAt),
          inArray(jibriWorkers.status, ["COMPLETED", "FAILED"]),
        ),
      );

    for (const worker of finished) {
      await this.destroy(worker, `RUN_${worker.status}`);
      destroyed += 1;
    }

    const expired = await this.db
      .select()
      .from(jibriWorkers)
      .where(
        and(
          isNull(jibriWorkers.destroyedAt),
          inArray(jibriWorkers.status, [...ACTIVE_WORKER_STATUSES]),
          lte(jibriWorkers.reapAt, now),
        ),
      );

    for (const worker of expired) {
      await this.destroy(worker, "LIFETIME_EXCEEDED");
      destroyed += 1;
    }

    const noShows = await this.db
      .select()
      .from(jibriWorkers)
      .where(
        and(
          isNull(jibriWorkers.destroyedAt),
          inArray(jibriWorkers.status, ["BOOTING", "READY"]),
          isNull(jibriWorkers.firstParticipantAt),
          lte(jibriWorkers.idleDeadlineAt, now),
        ),
      );

    for (const worker of noShows) {
      await this.destroy(worker, "NO_SHOW");
      const [session] = await this.db
        .select()
        .from(batchSessions)
        .where(eq(batchSessions.sessionId, worker.batchSessionId))
        .limit(1);
      if (session) await this.markUnrecorded(session, "NO_SHOW");
      destroyed += 1;
    }

    const orphans = await this.destroyOrphans();

    return { destroyed, orphans };
  }

  async destroy(
    worker: typeof jibriWorkers.$inferSelect,
    reason: string,
  ): Promise<void> {
    if (worker.providerServerId) {
      try {
        await this.hetzner.deleteServer(worker.providerServerId);
      } catch (error) {
        this.logger.error(
          `Could not destroy recorder ${worker.providerServerId}: ${message(error)}`,
        );
        return;
      }
    }

    await this.db
      .update(jibriWorkers)
      .set({
        status:
          worker.status === "COMPLETED" || worker.status === "FAILED"
            ? worker.status
            : "DESTROYED",
        destroyedAt: this.clock.now(),
        updatedAt: this.clock.now(),
      })
      .where(eq(jibriWorkers.workerId, worker.workerId));

    await this.auditLog.record({
      action: "session.recorder.destroyed",
      targetType: "batchSession",
      targetId: worker.batchSessionId,
      after: { workerId: worker.workerId, reason },
    });
  }

  private async destroyOrphans(): Promise<number> {
    let servers;
    try {
      servers = await this.hetzner.listServers(
        `${WORKER_LABEL}=${WORKER_LABEL_VALUE}`,
      );
    } catch (error) {
      this.logger.error(`Could not list recorders: ${message(error)}`);
      return 0;
    }
    if (servers.length === 0) return 0;

    const known = await this.db
      .select({ providerServerId: jibriWorkers.providerServerId })
      .from(jibriWorkers)
      .where(
        and(
          inArray(jibriWorkers.status, [...ACTIVE_WORKER_STATUSES]),
          gt(jibriWorkers.reapAt, this.clock.now()),
        ),
      );

    const live = new Set(
      known
        .map((row) => row.providerServerId)
        .filter((value): value is string => value !== null),
    );

    let removed = 0;
    for (const server of servers) {
      if (live.has(server.id)) continue;
      try {
        await this.hetzner.deleteServer(server.id);
        removed += 1;
        this.logger.warn(`Destroyed orphaned recorder ${server.id}`);
      } catch (error) {
        this.logger.error(
          `Could not destroy orphaned recorder ${server.id}: ${message(error)}`,
        );
      }
    }

    return removed;
  }

  private async activeWorkerCount(): Promise<number> {
    const [row] = await this.db
      .select({ total: count() })
      .from(jibriWorkers)
      .where(
        and(
          inArray(jibriWorkers.status, [...ACTIVE_WORKER_STATUSES]),
          gte(jibriWorkers.reapAt, this.clock.now()),
        ),
      );
    return row?.total ?? 0;
  }

  private userDataFor(workerId: string, token: string): string {
    const apiUrl = this.config.backendUrl;
    return [
      "#cloud-config",
      "write_files:",
      "  - path: /etc/groedu-jibri.env",
      "    permissions: '0600'",
      "    owner: root:root",
      "    content: |",
      `      GROEDU_API_URL=${apiUrl}`,
      `      GROEDU_WORKER_ID=${workerId}`,
      `      GROEDU_BOOTSTRAP_TOKEN=${token}`,
      "runcmd:",
      "  - systemctl start groedu-jibri-bootstrap.service",
      "",
    ].join("\n");
  }

  private logScheduleFailure(job: string, err: unknown): void {
    this.logger.error(`Could not schedule ${job}: ${message(err)}`);
  }
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function message(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
