import { Injectable, Logger } from '@nestjs/common';
import { eq } from 'drizzle-orm';

import { DatabaseService } from '../database/database.service';
import { instructorMeetingCredentials } from '../database/schema';
import { GoogleOAuthNotConfiguredError } from './errors/google-oauth.error';

const REFRESH_MARGIN_MS = 120 * 1000;

@Injectable()
export class UserGoogleConnectionService {
  private readonly logger = new Logger(UserGoogleConnectionService.name);

  constructor(private readonly db: DatabaseService) {}

  async storeTokens(
    userId: string,
    accessToken: string,
    refreshToken: string,
    expiresAt: Date,
  ): Promise<void> {
    try {
      await this.db
        .getDb()
        .insert(instructorMeetingCredentials)
        .values({
          userId,
          googleAccessToken: accessToken,
          googleRefreshToken: refreshToken,
          googleTokenExpiresAt: expiresAt,
        })
        .onConflictDoUpdate({
          target: [
            instructorMeetingCredentials.organizationId,
            instructorMeetingCredentials.userId,
          ],
          set: {
            googleAccessToken: accessToken,
            googleRefreshToken: refreshToken,
            googleTokenExpiresAt: expiresAt,
            updatedAt: new Date(),
          },
        });

      this.logger.log(`Stored Google OAuth tokens for user ${userId}`);
    } catch (error) {
      this.logger.error(`Failed to store Google tokens: ${error}`);
      throw error;
    }
  }

  async getAccessToken(userId: string): Promise<string> {
    try {
      const [row] = await this.db
        .getDb()
        .select({
          accessToken: instructorMeetingCredentials.googleAccessToken,
          refreshToken: instructorMeetingCredentials.googleRefreshToken,
          expiresAt: instructorMeetingCredentials.googleTokenExpiresAt,
        })
        .from(instructorMeetingCredentials)
        .where(eq(instructorMeetingCredentials.userId, userId))
        .limit(1);

      if (!row?.accessToken || !row.refreshToken) {
        throw new GoogleOAuthNotConfiguredError(
          `User ${userId} has not connected Google`,
        );
      }

      const stillValid =
        row.expiresAt !== null &&
        row.expiresAt.getTime() - REFRESH_MARGIN_MS > Date.now();

      if (stillValid) return row.accessToken;

      const { accessToken: newAccessToken, expiresAt: newExpiresAt } =
        await this.refreshAccessToken(row.refreshToken);
      await this.updateAccessToken(userId, newAccessToken, newExpiresAt);
      return newAccessToken;
    } catch (error) {
      if (error instanceof GoogleOAuthNotConfiguredError) {
        throw error;
      }
      this.logger.error(`Failed to get Google access token: ${error}`);
      throw error;
    }
  }

  private async refreshAccessToken(
    refreshToken: string,
  ): Promise<{ accessToken: string; expiresAt: Date }> {
    try {
      const response = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          client_id: process.env.GOOGLE_CLIENT_ID || '',
          client_secret: process.env.GOOGLE_CLIENT_SECRET || '',
          refresh_token: refreshToken,
          grant_type: 'refresh_token',
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to refresh token: ${response.statusText}`);
      }

      const data = (await response.json()) as {
        access_token: string;
        expires_in: number;
      };
      const expiresAt = new Date(Date.now() + data.expires_in * 1000);
      return { accessToken: data.access_token, expiresAt };
    } catch (error) {
      this.logger.error(`Failed to refresh Google access token: ${error}`);
      throw error;
    }
  }

  private async updateAccessToken(
    userId: string,
    accessToken: string,
    expiresAt: Date,
  ): Promise<void> {
    try {
      await this.db
        .getDb()
        .update(instructorMeetingCredentials)
        .set({
          googleAccessToken: accessToken,
          googleTokenExpiresAt: expiresAt,
          updatedAt: new Date(),
        })
        .where(eq(instructorMeetingCredentials.userId, userId));
    } catch (error) {
      this.logger.error(`Failed to update Google access token: ${error}`);
      throw error;
    }
  }
}
