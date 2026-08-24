import { Inject, Injectable, Logger } from "@nestjs/common";

import {
  EndedSession,
  ProviderRecording,
  RecordingProvider,
} from "./recording-provider";
import { ZOOM_API, ZoomApi, ZoomNotConfiguredError } from "./zoom-api";
import { ZoomConnectionService } from "./zoom-connection.service";

@Injectable()
export class ZoomRecordingProvider implements RecordingProvider {
  private readonly logger = new Logger(ZoomRecordingProvider.name);

  constructor(
    @Inject(ZOOM_API) private readonly zoom: ZoomApi,
    private readonly connections: ZoomConnectionService,
  ) {}

  async findRecording(session: EndedSession): Promise<ProviderRecording | null> {
    if (session.liveProvider !== "ZOOM") return null;

    const meetingId = session.externalMeetingRef;
    const hostUserId = session.hostUserId;
    if (!meetingId || !hostUserId) return null;

    let accessToken: string;
    try {
      accessToken = await this.connections.accessTokenFor(hostUserId);
    } catch (error) {
      if (error instanceof ZoomNotConfiguredError) return null;
      throw error;
    }

    const recording = await this.zoom.findRecording(accessToken, meetingId);
    if (!recording) return null;

    return {
      videoId: recording.videoId,
      durationSeconds: recording.durationSeconds,
    };
  }
}
