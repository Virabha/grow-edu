import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  OnModuleInit,
} from "@nestjs/common";
import { and, eq, gte, isNotNull, lte } from "drizzle-orm";
import { PostgresJsDatabase } from "drizzle-orm/postgres-js";

import { CLOCK, Clock } from "../../common/clock";
import { AppConfigService } from "../../config";
import { DATABASE_CONNECTION } from "../../database/database.module";
import * as schema from "../../database/schema";
import { batchSessions, instructorMeetingCredentials } from "../../database/schema";
import { JOB_QUEUE, JobQueue, registerAndRepeat } from "../../jobs/job-queue";
import { ZOOM_API, ZoomApi, ZoomNotConfiguredError } from "./zoom-api";

const REFRESH_MARGIN_SECONDS = 120;
const EXPIRING_SOON_SECONDS = 24 * 60 * 60;
const PREFLIGHT_LOOKAHEAD_MS = 48 * 60 * 60 * 1000;
const PREFLIGHT_REPEAT_MS = 60 * 60 * 1000;
export const ZOOM_PREFLIGHT_JOB = "zoom.token.preflight";

export type ZoomHealthStatus =
  | "NOT_CONNECTED"
  | "HEALTHY"
  | "EXPIRING_SOON"
  | "EXPIRED";

export interface ZoomConnectionView {
  connected: boolean;
  accountId: string | null;
  expiresAt: string | null;
  healthStatus: ZoomHealthStatus;
}

@Injectable()
export class ZoomConnectionService implements OnModuleInit {
  private readonly logger = new Logger(ZoomConnectionService.name);

  constructor(
    @Inject(DATABASE_CONNECTION)
    private readonly db: PostgresJsDatabase<typeof schema>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(ZOOM_API) private readonly zoom: ZoomApi,
    private readonly config: AppConfigService,
    @Inject(JOB_QUEUE) private readonly jobs: JobQueue,
  ) {}

  onModuleInit(): void {
    registerAndRepeat(
      this.jobs,
      ZOOM_PREFLIGHT_JOB,
      async () => {
        await this.preflightRefresh();
      },
      PREFLIGHT_REPEAT_MS,
      (err) =>
        this.logger.error(
          `Could not schedule ${ZOOM_PREFLIGHT_JOB}: ${
            err instanceof Error ? err.message : String(err)
          }`,
        ),
    );
  }

  async preflightRefresh(): Promise<void> {
    const now = this.clock.now();
    const lookaheadEnd = new Date(now.getTime() + PREFLIGHT_LOOKAHEAD_MS);

    const sessions = await this.db
      .select({ teacherId: batchSessions.teacherId })
      .from(batchSessions)
      .where(
        and(
          eq(batchSessions.liveProvider, "ZOOM"),
          eq(batchSessions.isDeleted, false),
          isNotNull(batchSessions.teacherId),
          gte(batchSessions.scheduledStartAt, now),
          lte(batchSessions.scheduledStartAt, lookaheadEnd),
        ),
      );

    const uniqueTeachers = [
      ...new Set(
        sessions
          .map((s) => s.teacherId)
          .filter((id): id is string => id !== null),
      ),
    ];

    for (const teacherId of uniqueTeachers) {
      try {
        await this.accessTokenFor(teacherId);
      } catch (err) {
        if (err instanceof ZoomNotConfiguredError) continue;
        this.logger.warn(
          `Zoom token preflight failed for instructor ${teacherId}: ${
            err instanceof Error ? err.message : String(err)
          }`,
        );
      }
    }
  }

  authorizeUrl(state: string): string {
    const clientId = this.config.zoomClientId;
    if (!clientId) {
      throw new BadRequestException("Zoom is not configured on this platform");
    }
    const params = new URLSearchParams({
      response_type: "code",
      client_id: clientId,
      redirect_uri: this.redirectUri(),
      state,
    });
    return `https://zoom.us/oauth/authorize?${params.toString()}`;
  }

  async connect(userId: string, code: string): Promise<ZoomConnectionView> {
    const tokens = await this.zoom.exchangeCode(code, this.redirectUri());
    const expiresAt = new Date(
      this.clock.now().getTime() + tokens.expiresInSeconds * 1000,
    );

    await this.db
      .insert(instructorMeetingCredentials)
      .values({
        userId,
        zoomAccessToken: tokens.accessToken,
        zoomRefreshToken: tokens.refreshToken,
        zoomTokenExpiresAt: expiresAt,
        zoomAccountId: tokens.accountId,
      })
      .onConflictDoUpdate({
        target: [
          instructorMeetingCredentials.organizationId,
          instructorMeetingCredentials.userId,
        ],
        set: {
          zoomAccessToken: tokens.accessToken,
          zoomRefreshToken: tokens.refreshToken,
          zoomTokenExpiresAt: expiresAt,
          zoomAccountId: tokens.accountId,
          updatedAt: this.clock.now(),
        },
      });

    return this.status(userId);
  }

  async status(userId: string): Promise<ZoomConnectionView> {
    const [row] = await this.db
      .select({
        accessToken: instructorMeetingCredentials.zoomAccessToken,
        accountId: instructorMeetingCredentials.zoomAccountId,
        expiresAt: instructorMeetingCredentials.zoomTokenExpiresAt,
      })
      .from(instructorMeetingCredentials)
      .where(eq(instructorMeetingCredentials.userId, userId))
      .limit(1);

    const connected = !!row?.accessToken;
    const expiresAt = row?.expiresAt ?? null;
    const healthStatus = this.computeHealthStatus(connected, expiresAt);

    return {
      connected,
      accountId: row?.accountId ?? null,
      expiresAt: expiresAt?.toISOString() ?? null,
      healthStatus,
    };
  }

  private computeHealthStatus(
    connected: boolean,
    expiresAt: Date | null,
  ): ZoomHealthStatus {
    if (!connected) return "NOT_CONNECTED";
    if (expiresAt === null) return "HEALTHY";
    const now = this.clock.now();
    const secsUntilExpiry = (expiresAt.getTime() - now.getTime()) / 1000;
    if (secsUntilExpiry <= 0) return "EXPIRED";
    if (secsUntilExpiry <= EXPIRING_SOON_SECONDS) return "EXPIRING_SOON";
    return "HEALTHY";
  }

  async disconnect(userId: string): Promise<ZoomConnectionView> {
    const [row] = await this.db
      .select({ accessToken: instructorMeetingCredentials.zoomAccessToken })
      .from(instructorMeetingCredentials)
      .where(eq(instructorMeetingCredentials.userId, userId))
      .limit(1);

    if (row?.accessToken) {
      try {
        await this.zoom.revoke(row.accessToken);
      } catch (error) {
        this.logger.warn(`Zoom rejected a revoke for ${userId}`, error);
      }
    }

    await this.db
      .update(instructorMeetingCredentials)
      .set({
        zoomAccessToken: null,
        zoomRefreshToken: null,
        zoomTokenExpiresAt: null,
        zoomAccountId: null,
        updatedAt: this.clock.now(),
      })
      .where(eq(instructorMeetingCredentials.userId, userId));

    return this.status(userId);
  }

  async accessTokenFor(userId: string): Promise<string> {
    const [row] = await this.db
      .select({
        accessToken: instructorMeetingCredentials.zoomAccessToken,
        refreshToken: instructorMeetingCredentials.zoomRefreshToken,
        expiresAt: instructorMeetingCredentials.zoomTokenExpiresAt,
      })
      .from(instructorMeetingCredentials)
      .where(eq(instructorMeetingCredentials.userId, userId))
      .limit(1);

    if (!row?.accessToken || !row.refreshToken) {
      throw new ZoomNotConfiguredError();
    }

    const margin = REFRESH_MARGIN_SECONDS * 1000;
    const stillValid =
      row.expiresAt !== null &&
      row.expiresAt.getTime() - margin > this.clock.now().getTime();
    if (stillValid) return row.accessToken;

    const tokens = await this.zoom.refresh(row.refreshToken);
    const expiresAt = new Date(
      this.clock.now().getTime() + tokens.expiresInSeconds * 1000,
    );

    await this.db
      .update(instructorMeetingCredentials)
      .set({
        zoomAccessToken: tokens.accessToken,
        zoomRefreshToken: tokens.refreshToken,
        zoomTokenExpiresAt: expiresAt,
        updatedAt: this.clock.now(),
      })
      .where(eq(instructorMeetingCredentials.userId, userId));

    return tokens.accessToken;
  }

  private redirectUri(): string {
    return `${this.config.backendUrl}/instructor/zoom/callback`;
  }
}
