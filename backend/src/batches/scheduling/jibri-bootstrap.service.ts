import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";
import { timingSafeEqual } from "crypto";
import { and, eq } from "drizzle-orm";
import { PostgresJsDatabase } from "drizzle-orm/postgres-js";

import { AuditLogService } from "../../audit/audit-log.service";
import { CLOCK, Clock } from "../../common/clock";
import { AppConfigService } from "../../config";
import { DATABASE_CONNECTION } from "../../database/database.module";
import * as schema from "../../database/schema";
import { batchSessions, jibriWorkers } from "../../database/schema";
import { BUNNY_CLIENT, BunnyClient } from "../../video-encoding/bunny-client";
import { JitsiMeetingProvider } from "./jitsi-meeting.provider";
import { hashToken } from "./jibri-worker.service";
import { RecordingService } from "./recording.service";

export interface JibriBootstrapGrant {
  workerId: string;
  roomName: string;
  domain: string;
  boshUrl: string;
  moderatorToken: string;
  xmppServer: string;
  jibriXmppUser: string;
  jibriXmppPassword: string;
  jibriRecorderUser: string;
  jibriRecorderPassword: string;
  jibriBreweryMuc: string;
  bunnyLibraryId: string;
  bunnyVideoId: string;
  bunnyUploadUrl: string;
  bunnyAccessKey: string;
  callbackUrl: string;
  maxDurationSeconds: number;
}

export interface JibriUploadReport {
  workerId: string;
  durationSeconds: number;
  succeeded: boolean;
  error?: string;
}

const RECORDER_IDENTITY_PREFIX = "groedu-recorder";

@Injectable()
export class JibriBootstrapService {
  private readonly logger = new Logger(JibriBootstrapService.name);

  constructor(
    @Inject(DATABASE_CONNECTION)
    private readonly db: PostgresJsDatabase<typeof schema>,
    private readonly config: AppConfigService,
    private readonly auditLog: AuditLogService,
    private readonly jitsi: JitsiMeetingProvider,
    private readonly recordings: RecordingService,
    @Inject(BUNNY_CLIENT) private readonly bunny: BunnyClient,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async redeem(
    workerId: string,
    presentedToken: string,
  ): Promise<JibriBootstrapGrant> {
    const worker = await this.requireWorker(workerId);

    if (!matches(worker.bootstrapTokenHash, presentedToken)) {
      throw new UnauthorizedException("Invalid recorder bootstrap token");
    }
    if (worker.bootstrapUsedAt) {
      throw new ConflictException("This bootstrap token was already redeemed");
    }
    if (worker.reapAt.getTime() <= this.clock.now().getTime()) {
      throw new ConflictException("This recorder lease has already expired");
    }

    const [session] = await this.db
      .select()
      .from(batchSessions)
      .where(eq(batchSessions.sessionId, worker.batchSessionId))
      .limit(1);
    if (!session) throw new NotFoundException("The class no longer exists");
    if (session.status === "CANCELLED") {
      throw new ConflictException("This class was cancelled");
    }

    const libraryId = this.requireBunnyLibrary();
    const video = await this.bunny.createVideo(
      libraryId,
      `${session.title} - live class recording`,
    );

    const claimed = await this.db
      .update(jibriWorkers)
      .set({
        status: "READY",
        bootstrapUsedAt: this.clock.now(),
        bunnyVideoId: video.guid,
        updatedAt: this.clock.now(),
      })
      .where(
        and(
          eq(jibriWorkers.workerId, workerId),
          eq(jibriWorkers.status, "BOOTING"),
        ),
      )
      .returning({ workerId: jibriWorkers.workerId });

    if (claimed.length === 0) {
      await this.discard(libraryId, video.guid);
      throw new ConflictException("This recorder is no longer awaiting bootstrap");
    }

    const moderatorToken = await this.jitsi.tokenFor(worker.roomName, {
      userId: `${RECORDER_IDENTITY_PREFIX}-${workerId}`,
      name: "Groedu Recorder",
      email: "",
      moderator: true,
      hidden: true,
    });
    if (!moderatorToken) {
      await this.discard(libraryId, video.guid);
      throw new ServiceUnavailableException(
        "A recorder moderator token could not be issued",
      );
    }

    const client = this.jitsi.clientConfigFor(worker.roomName);

    await this.auditLog.record({
      action: "session.recorder.bootstrapped",
      targetType: "batchSession",
      targetId: worker.batchSessionId,
      after: { workerId, bunnyVideoId: video.guid },
    });

    return {
      workerId,
      roomName: client.roomName,
      domain: client.domain,
      boshUrl: `https://${client.domain}/http-bind`,
      moderatorToken,
      xmppServer: client.domain,
      jibriXmppUser: this.config.jibriXmppUser,
      jibriXmppPassword: this.requireSecret(
        this.config.jibriXmppPassword,
        "JIBRI_XMPP_PASSWORD",
      ),
      jibriRecorderUser: this.config.jibriRecorderUser,
      jibriRecorderPassword: this.requireSecret(
        this.config.jibriRecorderPassword,
        "JIBRI_RECORDER_PASSWORD",
      ),
      jibriBreweryMuc: this.config.jibriBreweryMuc,
      bunnyLibraryId: libraryId,
      bunnyVideoId: video.guid,
      bunnyUploadUrl: `https://video.bunnycdn.com/library/${encodeURIComponent(libraryId)}/videos/${encodeURIComponent(video.guid)}`,
      bunnyAccessKey: this.requireBunnyKey(),
      callbackUrl: `${this.config.backendUrl}/webhooks/jibri/${encodeURIComponent(workerId)}/uploaded`,
      maxDurationSeconds: Math.max(
        60,
        Math.floor((worker.reapAt.getTime() - this.clock.now().getTime()) / 1000),
      ),
    };
  }

  async markRecording(
    workerId: string,
    presentedToken: string,
  ): Promise<{ acknowledged: true }> {
    const worker = await this.requireWorker(workerId);
    if (!matches(worker.bootstrapTokenHash, presentedToken)) {
      throw new UnauthorizedException("Invalid recorder token");
    }

    await this.db
      .update(jibriWorkers)
      .set({
        status: "RECORDING",
        recordingStartedAt: worker.recordingStartedAt ?? this.clock.now(),
        updatedAt: this.clock.now(),
      })
      .where(eq(jibriWorkers.workerId, workerId));

    return { acknowledged: true };
  }

  async reportUpload(
    report: JibriUploadReport,
    presentedToken: string,
  ): Promise<{ accepted: true; alreadyAttached: boolean }> {
    const worker = await this.requireWorker(report.workerId);
    if (!matches(worker.bootstrapTokenHash, presentedToken)) {
      throw new UnauthorizedException("Invalid recorder token");
    }
    if (!worker.bunnyVideoId) {
      throw new ConflictException("This recorder has no reserved video");
    }

    if (!report.succeeded) {
      await this.db
        .update(jibriWorkers)
        .set({
          status: "FAILED",
          lastError: (report.error ?? "Recorder reported failure").slice(0, 2_000),
          updatedAt: this.clock.now(),
        })
        .where(eq(jibriWorkers.workerId, report.workerId));

      await this.discard(this.requireBunnyLibrary(), worker.bunnyVideoId);
      await this.db
        .update(batchSessions)
        .set({
          recordingSkippedReason: "RECORDER_UPLOAD_FAILED",
          updatedAt: this.clock.now(),
        })
        .where(eq(batchSessions.sessionId, worker.batchSessionId));

      return { accepted: true, alreadyAttached: false };
    }

    const attached = await this.recordings.attachRecording(
      worker.batchId,
      worker.batchSessionId,
      {
        videoId: worker.bunnyVideoId,
        durationSeconds: report.durationSeconds,
      },
    );

    await this.db
      .update(jibriWorkers)
      .set({
        status: "COMPLETED",
        uploadedAt: this.clock.now(),
        updatedAt: this.clock.now(),
      })
      .where(eq(jibriWorkers.workerId, report.workerId));

    await this.auditLog.record({
      action: "session.recorder.uploaded",
      targetType: "batchSession",
      targetId: worker.batchSessionId,
      after: {
        workerId: report.workerId,
        bunnyVideoId: worker.bunnyVideoId,
        durationSeconds: report.durationSeconds,
      },
    });

    return { accepted: true, alreadyAttached: attached.alreadyAttached };
  }

  private async requireWorker(workerId: string) {
    if (!workerId || workerId.length > 128) {
      throw new BadRequestException("A valid recorder id is required");
    }
    const [worker] = await this.db
      .select()
      .from(jibriWorkers)
      .where(eq(jibriWorkers.workerId, workerId))
      .limit(1);
    if (!worker) throw new NotFoundException("Unknown recorder");
    return worker;
  }

  private requireBunnyLibrary(): string {
    const libraryId = this.config.bunnyStreamLibraryId;
    if (!libraryId) {
      throw new ServiceUnavailableException(
        "BUNNY_STREAM_LIBRARY_ID is not configured",
      );
    }
    return libraryId;
  }

  private requireSecret(value: string | undefined, name: string): string {
    if (!value) {
      throw new ServiceUnavailableException(`${name} is not configured`);
    }
    return value;
  }

  private requireBunnyKey(): string {
    const key = this.config.bunnyStreamApiKey;
    if (!key) {
      throw new ServiceUnavailableException(
        "BUNNY_STREAM_API_KEY is not configured",
      );
    }
    return key;
  }

  private async discard(libraryId: string, videoId: string): Promise<void> {
    try {
      await this.bunny.deleteVideo(libraryId, videoId);
    } catch (error) {
      this.logger.warn(
        `Could not remove reserved video ${videoId}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }
}

function matches(storedHash: string, presentedToken: string): boolean {
  if (!presentedToken) return false;
  const expected = Buffer.from(storedHash, "utf8");
  const actual = Buffer.from(hashToken(presentedToken), "utf8");
  if (expected.length !== actual.length) return false;
  return timingSafeEqual(expected, actual);
}
