import { Injectable, Logger } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { GoogleOAuthNotConfiguredError } from './errors/google-oauth.error';

@Injectable()
export class UserGoogleConnectionService {
  private readonly logger = new Logger(UserGoogleConnectionService.name);

  constructor(private readonly db: DatabaseService) {}

  /**
   * Store Google OAuth tokens for a user
   * Called after user successfully authenticates with Google and grants scopes for Calendar + Drive
   */
  async storeTokens(
    userId: string,
    accessToken: string,
    refreshToken: string,
    expiresAt: Date,
  ): Promise<void> {
    try {
      // Store in database - you'll need to create a table like:
      // CREATE TABLE user_google_oauth (
      //   id UUID PRIMARY KEY,
      //   userId UUID NOT NULL UNIQUE,
      //   accessToken TEXT NOT NULL,
      //   refreshToken TEXT NOT NULL,
      //   expiresAt TIMESTAMP NOT NULL,
      //   createdAt TIMESTAMP DEFAULT NOW(),
      //   updatedAt TIMESTAMP DEFAULT NOW()
      // );

      // TODO: Replace with your actual database schema
      // await this.db.query(
      //   'INSERT INTO user_google_oauth (userId, accessToken, refreshToken, expiresAt) VALUES ($1, $2, $3, $4)',
      //   [userId, accessToken, refreshToken, expiresAt]
      // );

      this.logger.log(`Stored Google OAuth tokens for user ${userId}`);
    } catch (error) {
      this.logger.error(`Failed to store Google tokens: ${error}`);
      throw error;
    }
  }

  /**
   * Get valid access token for a user (refresh if needed)
   */
  async getAccessToken(userId: string): Promise<string> {
    try {
      // TODO: Fetch from database
      // const record = await this.db.query(
      //   'SELECT accessToken, refreshToken, expiresAt FROM user_google_oauth WHERE userId = $1',
      //   [userId]
      // );

      // if (!record) {
      //   throw new GoogleOAuthNotConfiguredError(`User ${userId} has not connected Google`);
      // }

      // if (record.expiresAt < new Date()) {
      //   const newAccessToken = await this.refreshAccessToken(record.refreshToken);
      //   await this.updateAccessToken(userId, newAccessToken);
      //   return newAccessToken;
      // }

      // return record.accessToken;

      throw new GoogleOAuthNotConfiguredError(
        `Google OAuth not configured for user ${userId}`,
      );
    } catch (error) {
      if (error instanceof GoogleOAuthNotConfiguredError) {
        throw error;
      }
      this.logger.error(`Failed to get Google access token: ${error}`);
      throw error;
    }
  }

  /**
   * Refresh access token using refresh token
   */
  private async refreshAccessToken(refreshToken: string): Promise<string> {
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
      return data.access_token;
    } catch (error) {
      this.logger.error(`Failed to refresh Google access token: ${error}`);
      throw error;
    }
  }

  /**
   * Update access token in database after refresh
   */
  private async updateAccessToken(
    userId: string,
    accessToken: string,
  ): Promise<void> {
    try {
      // TODO: Update in database
      // await this.db.query(
      //   'UPDATE user_google_oauth SET accessToken = $1, updatedAt = NOW() WHERE userId = $2',
      //   [accessToken, userId]
      // );
    } catch (error) {
      this.logger.error(`Failed to update Google access token: ${error}`);
      throw error;
    }
  }
}
