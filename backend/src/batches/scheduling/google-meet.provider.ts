import { Inject, Injectable, Logger } from '@nestjs/common';

import {
  MeetingProvider,
  MeetingRequest,
  ProvisionedMeeting,
  UNPROVISIONED,
  type LiveProvider,
} from './meeting-provider';
import { ComposioService } from '../../common/composio.service';
import { UserGoogleConnectionService } from '../../users/google-connection.service';

const DEFAULT_DURATION_MINUTES = 60;

@Injectable()
export class GoogleMeetProvider implements MeetingProvider {
  private readonly logger = new Logger(GoogleMeetProvider.name);

  constructor(
    private readonly composio: ComposioService,
    private readonly googleConnections: UserGoogleConnectionService,
  ) {}

  supports(provider: LiveProvider): boolean {
    return provider === 'GOOGLE_MEET';
  }

  canRecord(): boolean {
    return true;
  }

  async provision(request: MeetingRequest): Promise<ProvisionedMeeting> {
    const accessToken = await this.tokenFor(request.hostUserId);
    if (accessToken === null) return UNPROVISIONED;

    try {
      const event = await this.composio.createCalendarEventWithMeet({
        accessToken,
        title: request.title,
        description: `groEdu Session - Batch: ${request.batchId || 'N/A'}`,
        startsAt: request.startsAt,
        endsAt: request.endsAt,
        autoRecord: request.autoRecord,
      });

      return {
        joinUrl: event.meetLink || null,
        meetingId: event.id || null,
        meetingPasscode: null, // Google Meet doesn't have passcodes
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
    const accessToken = await this.tokenFor(request.hostUserId);
    if (accessToken === null) return UNPROVISIONED;

    try {
      const event = await this.composio.updateCalendarEventWithMeet({
        accessToken,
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

    const accessToken = await this.tokenFor(hostUserId);
    if (accessToken === null) return;

    try {
      await this.composio.deleteCalendarEvent({
        accessToken,
        eventId: externalRef,
      });
    } catch (error) {
      this.logger.error(
        `Failed to cancel Google Meet: ${error instanceof Error ? error.message : error}`,
      );
    }
  }

  private async tokenFor(hostUserId: string | null): Promise<string | null> {
    if (hostUserId === null) return null;
    try {
      return await this.googleConnections.getAccessToken(hostUserId);
    } catch (error) {
      this.logger.warn(
        `No Google connection for ${hostUserId}; the session stays un-provisioned`,
      );
      return null;
    }
  }
}
