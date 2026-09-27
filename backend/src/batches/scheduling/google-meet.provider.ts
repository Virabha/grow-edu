import { Injectable, Logger } from '@nestjs/common';

import {
  MeetingProvider,
  MeetingRequest,
  ProvisionedMeeting,
  UNPROVISIONED,
  type LiveProvider,
} from './meeting-provider';
import { ComposioService } from '../../common/composio.service';
import { DatabaseService } from '../../database/database.service';
import { instructorMeetingCredentials } from '../../database/schema';
import { eq } from 'drizzle-orm';

const DEFAULT_DURATION_MINUTES = 60;

@Injectable()
export class GoogleMeetProvider implements MeetingProvider {
  private readonly logger = new Logger(GoogleMeetProvider.name);

  constructor(
    private readonly composio: ComposioService,
    private readonly db: DatabaseService,
  ) {}

  supports(provider: LiveProvider): boolean {
    return provider === 'GOOGLE_MEET';
  }

  canRecord(): boolean {
    return true;
  }

  async provision(request: MeetingRequest): Promise<ProvisionedMeeting> {
    const connectionId = await this.getComposioConnectionId(request.hostUserId);
    if (connectionId === null) return UNPROVISIONED;

    try {
      const event = await this.composio.createCalendarEventWithMeet({
        connectionId,
        title: request.title,
        description: `groEdu Session - Batch: ${request.batchId || 'N/A'}`,
        startsAt: request.startsAt,
        endsAt: request.endsAt,
        autoRecord: request.autoRecord,
      });

      return {
        joinUrl: event.meetLink || null,
        meetingId: event.id || null,
        meetingPasscode: null,
        externalRef: event.id,
        autoRecordHonoured: request.autoRecord,
      };
    } catch (error) {
      this.logger.error(
        `Failed to provision Google Meet: ${error instanceof Error ? error.message : error}`,
      );
      return UNPROVISIONED;
    }
  }

  async reschedule(
    request: MeetingRequest,
    externalRef: string,
  ): Promise<ProvisionedMeeting> {
    const connectionId = await this.getComposioConnectionId(request.hostUserId);
    if (connectionId === null) return UNPROVISIONED;

    try {
      const event = await this.composio.updateCalendarEventWithMeet({
        connectionId,
        eventId: externalRef,
        title: request.title,
        startsAt: request.startsAt,
        endsAt: request.endsAt,
        autoRecord: request.autoRecord,
      });

      return {
        joinUrl: event.meetLink || null,
        meetingId: event.id || null,
        meetingPasscode: null,
        externalRef: event.id,
        autoRecordHonoured: request.autoRecord,
      };
    } catch (error) {
      this.logger.error(
        `Failed to reschedule Google Meet: ${error instanceof Error ? error.message : error}`,
      );
      return UNPROVISIONED;
    }
  }

  async cancel(
    provider: LiveProvider,
    externalRef: string,
    hostUserId: string | null,
  ): Promise<void> {
    if (!this.supports(provider)) return;

    const connectionId = await this.getComposioConnectionId(hostUserId);
    if (connectionId === null) return;

    try {
      await this.composio.deleteCalendarEvent({
        connectionId,
        eventId: externalRef,
      });
    } catch (error) {
      this.logger.error(
        `Failed to cancel Google Meet: ${error instanceof Error ? error.message : error}`,
      );
    }
  }

  private async getComposioConnectionId(
    hostUserId: string | null,
  ): Promise<string | null> {
    if (hostUserId === null) return null;
    try {
      const [row] = await this.db
        .getDb()
        .select({
          connectionId: instructorMeetingCredentials.composioConnectionId,
        })
        .from(instructorMeetingCredentials)
        .where(eq(instructorMeetingCredentials.userId, hostUserId))
        .limit(1);

      if (!row?.connectionId) {
        this.logger.warn(
          `No Composio connection for user ${hostUserId}; the session stays un-provisioned`,
        );
        return null;
      }

      return row.connectionId;
    } catch (error) {
      this.logger.warn(
        `Failed to get Composio connection for ${hostUserId}: ${error instanceof Error ? error.message : error}`,
      );
      return null;
    }
  }
}
