import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
} from "@nestjs/common";
import { eq } from "drizzle-orm";
import { PostgresJsDatabase } from "drizzle-orm/postgres-js";

import { CLOCK, Clock } from "../../common/clock";
import { AppConfigService } from "../../config";
import { DATABASE_CONNECTION } from "../../database/database.module";
import * as schema from "../../database/schema";
import { instructorMeetingCredentials } from "../../database/schema";
import { ZOOM_API, ZoomApi, ZoomNotConfiguredError } from "./zoom-api";

const REFRESH_MARGIN_SECONDS = 120;

export interface ZoomConnectionView {
  connected: boolean;
  accountId: string | null;
  expiresAt: string | null;
}

@Injectable()
export class ZoomConnectionService {
  private readonly logger = new Logger(ZoomConnectionService.name);

  constructor(
    @Inject(DATABASE_CONNECTION)
    private readonly db: PostgresJsDatabase<typeof schema>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(ZOOM_API) private readonly zoom: ZoomApi,
    private readonly config: AppConfigService,
  ) {}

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

    return {
      connected: !!row?.accessToken,
      accountId: row?.accountId ?? null,
      expiresAt: row?.expiresAt?.toISOString() ?? null,
    };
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
