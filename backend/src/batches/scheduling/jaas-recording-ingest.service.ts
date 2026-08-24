import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from "@nestjs/common";
import { randomUUID } from "crypto";
import { and, eq, sql } from "drizzle-orm";
import { PostgresJsDatabase } from "drizzle-orm/postgres-js";

import { AppConfigService } from "../../config";
import { CLOCK, Clock } from "../../common/clock";
import { DATABASE_CONNECTION } from "../../database/database.module";
import * as schema from "../../database/schema";
import { batchSessions, jaasRecordingImports } from "../../database/schema";
import { BUNNY_CLIENT, BunnyClient } from "../../video-encoding/bunny-client";
import { RecordingService } from "./recording.service";

export interface JaasRecordingUploadedPayload {
  idempotencyKey: string;
  appId: string;
  eventType: "RECORDING_UPLOADED";
  sessionId: string;
  timestamp: number;
  fqn: string;
  data: {
    preAuthenticatedLink: string;
    durationSec: number;
    participants: { id: string }[];
  };
}

export interface JaasRecordingIngestResult {
  accepted: true;
  alreadyProcessed: boolean;
  sessionId: string;
  videoId: string;
  bytesUploaded: number | null;
}

const INGEST_LEASE_MS = 4 * 60 * 60 * 1_000;

interface RecordingClaim {
  session: typeof batchSessions.$inferSelect;
  batchId: string;
  videoId: string | null;
  importKey: string;
  leaseToken: string;
}

@Injectable()
export class JaasRecordingIngestService {
  constructor(
    @Inject(DATABASE_CONNECTION)
    private readonly db: PostgresJsDatabase<typeof schema>,
    @Inject(BUNNY_CLIENT) private readonly bunny: BunnyClient,
    private readonly config: AppConfigService,
    private readonly recordings: RecordingService,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async ingest(
    payload: JaasRecordingUploadedPayload,
  ): Promise<JaasRecordingIngestResult> {
    const room = this.roomFrom(payload);
    const claim = await this.claim(payload, room);
    if ("alreadyProcessed" in claim) return claim;

    let videoId = claim.videoId;
    try {
      if (!videoId) {
        videoId = await this.createAndReserveVideo(claim);
      }

      // The large network transfer deliberately happens without an open DB
      // transaction or advisory lock. The durable lease serializes deliveries.
      const upload = await this.bunny.uploadVideoFromUrl(
        this.libraryId(),
        videoId,
        payload.data.preAuthenticatedLink,
        this.config.jitsiJaasRecordingMaxBytes,
      );

      await this.renewLease(claim.importKey, claim.leaseToken);
      await this.recordings.attachRecording(
        claim.batchId,
        claim.session.sessionId,
        {
          videoId,
          durationSeconds: payload.data.durationSec,
          attendeeUserIds: uniqueParticipantIds(payload.data.participants),
        },
      );
      await this.completeLease(claim.importKey, claim.leaseToken);

      return {
        accepted: true,
        alreadyProcessed: false,
        sessionId: claim.session.sessionId,
        videoId,
        bytesUploaded: upload.bytesUploaded,
      };
    } catch (error) {
      await this.recordFailure(claim.importKey, claim.leaseToken, error);
      throw new BadGatewayException(
        "The JaaS recording could not be preserved; the webhook may be retried",
      );
    }
  }

  private async claim(
    payload: JaasRecordingUploadedPayload,
    room: string,
  ): Promise<RecordingClaim | JaasRecordingIngestResult> {
    return this.db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${payload.fqn}, 0))`,
      );

      const matches = await tx
        .select()
        .from(batchSessions)
        .where(
          and(
            eq(batchSessions.externalMeetingRef, room),
            eq(batchSessions.type, "LIVE"),
            eq(batchSessions.liveProvider, "JITSI"),
            eq(batchSessions.isDeleted, false),
          ),
        )
        .limit(2);

      if (matches.length === 0) {
        throw new NotFoundException("No hosted class matches this JaaS room");
      }
      if (matches.length > 1) {
        throw new ConflictException(
          "More than one class matches this JaaS room",
        );
      }

      const session = matches[0];
      const batchId = session.batchId;
      if (!batchId) {
        throw new NotFoundException(
          "The hosted class is not attached to a batch",
        );
      }
      if (session.status === "CANCELLED") {
        throw new ConflictException(
          "A cancelled class cannot receive a recording",
        );
      }

      const [importById] = await tx
        .select()
        .from(jaasRecordingImports)
        .where(eq(jaasRecordingImports.idempotencyKey, payload.idempotencyKey))
        .limit(1);
      const [importBySession] = await tx
        .select()
        .from(jaasRecordingImports)
        .where(eq(jaasRecordingImports.batchSessionId, session.sessionId))
        .limit(1);

      if (
        importById &&
        (importById.fqn !== payload.fqn ||
          importById.batchSessionId !== session.sessionId)
      ) {
        throw new ConflictException(
          "JaaS idempotency key was already used for another recording",
        );
      }
      if (
        importById &&
        importBySession &&
        importById.idempotencyKey !== importBySession.idempotencyKey
      ) {
        throw new ConflictException("Conflicting recording imports exist");
      }
      const existingImport = importById ?? importBySession;

      if (session.recordingVideoId) {
        const attempts = existingImport?.attempts ?? 0;
        if (existingImport) {
          await tx
            .update(jaasRecordingImports)
            .set({
              bunnyVideoId: session.recordingVideoId,
              status: "COMPLETED",
              leaseToken: null,
              leaseExpiresAt: null,
              lastError: null,
              updatedAt: this.clock.now(),
            })
            .where(
              eq(
                jaasRecordingImports.idempotencyKey,
                existingImport.idempotencyKey,
              ),
            );
        } else {
          await tx.insert(jaasRecordingImports).values({
            organizationId: session.organizationId,
            idempotencyKey: payload.idempotencyKey,
            batchSessionId: session.sessionId,
            fqn: payload.fqn,
            bunnyVideoId: session.recordingVideoId,
            status: "COMPLETED",
            attempts,
            createdAt: this.clock.now(),
            updatedAt: this.clock.now(),
          });
        }
        return {
          accepted: true,
          alreadyProcessed: true,
          sessionId: session.sessionId,
          videoId: session.recordingVideoId,
          bytesUploaded: null,
        };
      }

      const now = this.clock.now();
      if (
        existingImport?.status === "PROCESSING" &&
        existingImport.leaseExpiresAt &&
        existingImport.leaseExpiresAt.getTime() > now.getTime()
      ) {
        throw new ServiceUnavailableException(
          "This recording import is already in progress; retry later",
        );
      }

      const leaseToken = randomUUID();
      const leaseExpiresAt = new Date(now.getTime() + INGEST_LEASE_MS);
      if (existingImport) {
        await tx
          .update(jaasRecordingImports)
          .set({
            status: "PROCESSING",
            leaseToken,
            leaseExpiresAt,
            attempts: existingImport.attempts + 1,
            lastError: null,
            updatedAt: now,
          })
          .where(
            eq(
              jaasRecordingImports.idempotencyKey,
              existingImport.idempotencyKey,
            ),
          );
      } else {
        await tx.insert(jaasRecordingImports).values({
          organizationId: session.organizationId,
          idempotencyKey: payload.idempotencyKey,
          batchSessionId: session.sessionId,
          fqn: payload.fqn,
          status: "PROCESSING",
          leaseToken,
          leaseExpiresAt,
          attempts: 1,
          createdAt: now,
          updatedAt: now,
        });
      }

      return {
        session,
        batchId,
        videoId: existingImport?.bunnyVideoId ?? null,
        importKey: existingImport?.idempotencyKey ?? payload.idempotencyKey,
        leaseToken,
      };
    });
  }

  private roomFrom(payload: JaasRecordingUploadedPayload): string {
    const appId = this.config.jitsiAppId;
    if (!appId) {
      throw new ServiceUnavailableException("JITSI_APP_ID is not configured");
    }
    if (payload.appId !== appId) {
      throw new ForbiddenException("Webhook event belongs to another JaaS app");
    }

    const prefix = `${appId}/`;
    if (!payload.fqn.startsWith(prefix)) {
      throw new BadRequestException(
        "JaaS fqn does not match the configured app",
      );
    }
    const room = payload.fqn.slice(prefix.length);
    if (!room || room.includes("/")) {
      throw new BadRequestException("JaaS fqn contains an invalid room name");
    }
    return room;
  }

  private libraryId(): string {
    const libraryId = this.config.bunnyStreamLibraryId;
    if (!libraryId || !this.config.bunnyStreamApiKey) {
      throw new ServiceUnavailableException(
        "Bunny Stream is not configured for recording preservation",
      );
    }
    return libraryId;
  }

  private async createAndReserveVideo(
    claim: RecordingClaim,
  ): Promise<string> {
    const video = await this.bunny.createVideo(
      this.libraryId(),
      `${claim.session.title} - live class recording`,
    );

    try {
      const reserved = await this.db
        .update(jaasRecordingImports)
        .set({
          bunnyVideoId: video.guid,
          updatedAt: this.clock.now(),
        })
        .where(
          and(
            eq(jaasRecordingImports.idempotencyKey, claim.importKey),
            eq(jaasRecordingImports.leaseToken, claim.leaseToken),
          ),
        )
        .returning({ idempotencyKey: jaasRecordingImports.idempotencyKey });
      if (reserved.length === 0) {
        throw new Error(
          "Recording import lease was lost during video allocation",
        );
      }
    } catch (error) {
      try {
        await this.bunny.deleteVideo(this.libraryId(), video.guid);
      } catch {
        // The database error is the actionable one; an orphan cleanup failure
        // must not replace it or expose provider details to the webhook caller.
      }
      throw error;
    }

    return video.guid;
  }

  private async renewLease(
    importKey: string,
    leaseToken: string,
  ): Promise<void> {
    const now = this.clock.now();
    const renewed = await this.db
      .update(jaasRecordingImports)
      .set({
        leaseExpiresAt: new Date(now.getTime() + INGEST_LEASE_MS),
        updatedAt: now,
      })
      .where(
        and(
          eq(jaasRecordingImports.idempotencyKey, importKey),
          eq(jaasRecordingImports.leaseToken, leaseToken),
          eq(jaasRecordingImports.status, "PROCESSING"),
        ),
      )
      .returning({ idempotencyKey: jaasRecordingImports.idempotencyKey });
    if (renewed.length === 0) {
      throw new Error("Recording import lease expired before attachment");
    }
  }

  private async completeLease(
    importKey: string,
    leaseToken: string,
  ): Promise<void> {
    const completed = await this.db
      .update(jaasRecordingImports)
      .set({
        status: "COMPLETED",
        leaseToken: null,
        leaseExpiresAt: null,
        lastError: null,
        updatedAt: this.clock.now(),
      })
      .where(
        and(
          eq(jaasRecordingImports.idempotencyKey, importKey),
          eq(jaasRecordingImports.leaseToken, leaseToken),
        ),
      )
      .returning({ idempotencyKey: jaasRecordingImports.idempotencyKey });
    if (completed.length === 0) {
      throw new Error("Recording import lease was lost during attachment");
    }
  }

  private async recordFailure(
    idempotencyKey: string,
    leaseToken: string,
    error: unknown,
  ): Promise<void> {
    try {
      await this.db
        .update(jaasRecordingImports)
        .set({
          status: "FAILED",
          leaseToken: null,
          leaseExpiresAt: null,
          lastError: errorMessage(error),
          updatedAt: this.clock.now(),
        })
        .where(
          and(
            eq(jaasRecordingImports.idempotencyKey, idempotencyKey),
            eq(jaasRecordingImports.leaseToken, leaseToken),
          ),
        );
    } catch {
      // Preserve the original ingest failure for the webhook retry response.
    }
  }
}

export function parseJaasRecordingUploaded(
  value: unknown,
): JaasRecordingUploadedPayload {
  const root = objectValue(value, "Webhook body");
  const eventType = stringValue(root.eventType, "eventType", 64);
  if (eventType !== "RECORDING_UPLOADED") {
    throw new BadRequestException(
      "Only RECORDING_UPLOADED events are accepted",
    );
  }

  const data = objectValue(root.data, "data");
  const sourceUrl = stringValue(
    data.preAuthenticatedLink,
    "data.preAuthenticatedLink",
    8_192,
  );
  let parsedSource: URL;
  try {
    parsedSource = new URL(sourceUrl);
  } catch {
    throw new BadRequestException("Recording link is invalid");
  }
  if (
    parsedSource.protocol !== "https:" ||
    parsedSource.username ||
    parsedSource.password
  ) {
    throw new BadRequestException(
      "Recording link must use HTTPS and cannot contain credentials",
    );
  }

  const durationSec = integerValue(data.durationSec, "data.durationSec");
  if (durationSec < 0 || durationSec > 7 * 24 * 60 * 60) {
    throw new BadRequestException("Recording duration is outside valid bounds");
  }

  if (!Array.isArray(data.participants) || data.participants.length > 10_000) {
    throw new BadRequestException("data.participants must be a bounded array");
  }
  const participants = data.participants.map((participant, index) => {
    const item = objectValue(participant, `data.participants[${index}]`);
    return {
      id: stringValue(item.id, `data.participants[${index}].id`, 512),
    };
  });

  return {
    idempotencyKey: stringValue(root.idempotencyKey, "idempotencyKey", 512),
    appId: stringValue(root.appId, "appId", 512),
    eventType: "RECORDING_UPLOADED",
    sessionId: stringValue(root.sessionId, "sessionId", 512),
    timestamp: integerValue(root.timestamp, "timestamp"),
    fqn: stringValue(root.fqn, "fqn", 1_024),
    data: {
      preAuthenticatedLink: parsedSource.toString(),
      durationSec,
      participants,
    },
  };
}

function objectValue(value: unknown, label: string): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new BadRequestException(`${label} must be an object`);
  }
  return value as Record<string, unknown>;
}

function stringValue(value: unknown, label: string, maxLength: number): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > maxLength
  ) {
    throw new BadRequestException(`${label} must be a non-empty string`);
  }
  return value;
}

function integerValue(value: unknown, label: string): number {
  if (!Number.isSafeInteger(value)) {
    throw new BadRequestException(`${label} must be an integer`);
  }
  return value as number;
}

function uniqueParticipantIds(participants: { id: string }[]): string[] {
  return [...new Set(participants.map(({ id }) => id))];
}

function errorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  return message.replace(/https?:\/\/\S+/gi, "[redacted URL]").slice(0, 2_000);
}
