import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
} from "@nestjs/common";
import { and, eq, isNull, sql } from "drizzle-orm";
import { PostgresJsDatabase } from "drizzle-orm/postgres-js";

import { CLOCK, Clock } from "../../common/clock";
import { DATABASE_CONNECTION } from "../../database/database.module";
import * as schema from "../../database/schema";
import {
  batchAttendance,
  batchSessions,
  jibriWorkers,
} from "../../database/schema";

export type ProsodyOccupantEvent = "occupant-joined" | "occupant-left";

export interface ProsodyAttendancePayload {
  event: ProsodyOccupantEvent;
  room: string;
  userId: string;
  occurredAt: Date;
}

export interface ProsodyAttendanceResult {
  accepted: true;
  matched: boolean;
  ignored?: "RECORDER" | "UNKNOWN_ROOM" | "NOT_ENROLLED";
}

const RECORDER_IDENTITY_PREFIX = "groedu-recorder";
const ATTENDANCE_SOURCE = "PROSODY";

@Injectable()
export class ProsodyAttendanceService {
  private readonly logger = new Logger(ProsodyAttendanceService.name);

  constructor(
    @Inject(DATABASE_CONNECTION)
    private readonly db: PostgresJsDatabase<typeof schema>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async handle(
    payload: ProsodyAttendancePayload,
  ): Promise<ProsodyAttendanceResult> {
    if (payload.userId.startsWith(RECORDER_IDENTITY_PREFIX)) {
      return { accepted: true, matched: false, ignored: "RECORDER" };
    }

    const [session] = await this.db
      .select()
      .from(batchSessions)
      .where(
        and(
          eq(batchSessions.externalMeetingRef, payload.room),
          eq(batchSessions.type, "LIVE"),
          eq(batchSessions.liveProvider, "JITSI"),
          eq(batchSessions.isDeleted, false),
        ),
      )
      .limit(1);

    if (!session || !session.batchId) {
      return { accepted: true, matched: false, ignored: "UNKNOWN_ROOM" };
    }

    if (payload.event === "occupant-joined") {
      await this.recordJoin(session.sessionId, session.batchId, payload);
      await this.markFirstParticipant(session.sessionId, payload.occurredAt);
    } else {
      await this.recordLeave(session.sessionId, payload);
    }

    return { accepted: true, matched: true };
  }

  private async recordJoin(
    sessionId: string,
    batchId: string,
    payload: ProsodyAttendancePayload,
  ): Promise<void> {
    await this.db
      .insert(batchAttendance)
      .values({
        batchId,
        sessionId,
        userId: payload.userId,
        joinedAt: payload.occurredAt,
        source: ATTENDANCE_SOURCE,
      })
      .onConflictDoNothing();
  }

  private async recordLeave(
    sessionId: string,
    payload: ProsodyAttendancePayload,
  ): Promise<void> {
    const [existing] = await this.db
      .select()
      .from(batchAttendance)
      .where(
        and(
          eq(batchAttendance.sessionId, sessionId),
          eq(batchAttendance.userId, payload.userId),
        ),
      )
      .limit(1);

    if (!existing) return;
    if (existing.correctedBy) return;

    const elapsed = Math.max(
      0,
      Math.floor(
        (payload.occurredAt.getTime() - existing.joinedAt.getTime()) / 1000,
      ),
    );
    if (elapsed === 0) return;

    await this.db
      .update(batchAttendance)
      .set({
        durationSeconds: sql`greatest(coalesce(${batchAttendance.durationSeconds}, 0), ${elapsed})`,
      })
      .where(eq(batchAttendance.attendanceId, existing.attendanceId));
  }

  private async markFirstParticipant(
    sessionId: string,
    occurredAt: Date,
  ): Promise<void> {
    await this.db
      .update(jibriWorkers)
      .set({ firstParticipantAt: occurredAt, updatedAt: this.clock.now() })
      .where(
        and(
          eq(jibriWorkers.batchSessionId, sessionId),
          isNull(jibriWorkers.firstParticipantAt),
        ),
      );
  }
}

export function parseProsodyAttendance(
  value: unknown,
): ProsodyAttendancePayload {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new BadRequestException("Webhook body must be an object");
  }
  const body = value as Record<string, unknown>;

  const event = body.event;
  if (event !== "occupant-joined" && event !== "occupant-left") {
    throw new BadRequestException(
      "event must be occupant-joined or occupant-left",
    );
  }

  const room = requireString(body.room, "room", 512);
  const userId = requireString(body.userId, "userId", 512);

  const timestamp = body.timestamp;
  if (
    !Number.isSafeInteger(timestamp) ||
    (timestamp as number) <= 0 ||
    (timestamp as number) > 4_102_444_800
  ) {
    throw new BadRequestException("timestamp must be a unix epoch in seconds");
  }

  return {
    event,
    room,
    userId,
    occurredAt: new Date((timestamp as number) * 1000),
  };
}

function requireString(value: unknown, label: string, max: number): string {
  if (typeof value !== "string" || value.length === 0 || value.length > max) {
    throw new BadRequestException(`${label} must be a non-empty string`);
  }
  return value;
}
