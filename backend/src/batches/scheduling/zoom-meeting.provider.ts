import { Inject, Injectable, Logger } from "@nestjs/common";

import {
  MeetingProvider,
  MeetingRequest,
  ProvisionedMeeting,
  UNPROVISIONED,
  type LiveProvider,
} from "./meeting-provider";
import { ZOOM_API, ZoomApi, ZoomNotConfiguredError } from "./zoom-api";
import { ZoomConnectionService } from "./zoom-connection.service";

const DEFAULT_DURATION_MINUTES = 60;

@Injectable()
export class ZoomMeetingProvider implements MeetingProvider {
  private readonly logger = new Logger(ZoomMeetingProvider.name);

  constructor(
    @Inject(ZOOM_API) private readonly zoom: ZoomApi,
    private readonly connections: ZoomConnectionService,
  ) {}

  supports(provider: LiveProvider): boolean {
    return provider === "ZOOM";
  }

  canRecord(): boolean {
    return true;
  }

  async provision(request: MeetingRequest): Promise<ProvisionedMeeting> {
    const accessToken = await this.tokenFor(request.hostUserId);
    if (accessToken === null) return UNPROVISIONED;

    const meeting = await this.zoom.createMeeting({
      accessToken,
      topic: request.title,
      startsAt: request.startsAt,
      durationMinutes: durationOf(request),
      autoRecord: request.autoRecord,
    });

    return {
      joinUrl: meeting.joinUrl,
      meetingId: meeting.meetingId,
      meetingPasscode: meeting.passcode,
      externalRef: meeting.meetingId,
      autoRecordHonoured: request.autoRecord,
    };
  }

  async reschedule(
    request: MeetingRequest,
    externalRef: string,
  ): Promise<ProvisionedMeeting> {
    const accessToken = await this.tokenFor(request.hostUserId);
    if (accessToken === null) return UNPROVISIONED;

    const meeting = await this.zoom.updateMeeting(accessToken, externalRef, {
      topic: request.title,
      startsAt: request.startsAt,
      durationMinutes: durationOf(request),
      autoRecord: request.autoRecord,
    });

    return {
      joinUrl: meeting.joinUrl,
      meetingId: meeting.meetingId,
      meetingPasscode: meeting.passcode,
      externalRef: meeting.meetingId,
      autoRecordHonoured: request.autoRecord,
    };
  }

  async cancel(provider: LiveProvider, externalRef: string): Promise<void> {
    if (!this.supports(provider)) return;
    return;
  }

  async cancelFor(hostUserId: string | null, externalRef: string) {
    const accessToken = await this.tokenFor(hostUserId);
    if (accessToken === null) return;
    await this.zoom.deleteMeeting(accessToken, externalRef);
  }

  private async tokenFor(hostUserId: string | null): Promise<string | null> {
    if (hostUserId === null) return null;
    try {
      return await this.connections.accessTokenFor(hostUserId);
    } catch (error) {
      if (error instanceof ZoomNotConfiguredError) {
        this.logger.warn(
          `No Zoom connection for ${hostUserId}; the session stays un-provisioned`,
        );
        return null;
      }
      throw error;
    }
  }
}

function durationOf(request: MeetingRequest): number {
  if (!request.startsAt || !request.endsAt) return DEFAULT_DURATION_MINUTES;
  const minutes = Math.round(
    (request.endsAt.getTime() - request.startsAt.getTime()) / 60000,
  );
  return minutes > 0 ? minutes : DEFAULT_DURATION_MINUTES;
}
