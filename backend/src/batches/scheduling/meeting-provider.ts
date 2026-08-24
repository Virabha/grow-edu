export const MEETING_PROVIDER = "MEETING_PROVIDER";

export type LiveProvider =
  | "GOOGLE_MEET"
  | "ZOOM"
  | "JITSI"
  | "YOUTUBE_LIVE"
  | "CUSTOM_URL";

export interface MeetingRequest {
  provider: LiveProvider;
  batchId: string | null;
  sessionId: string;
  title: string;
  hostUserId: string | null;
  startsAt: Date | null;
  endsAt: Date | null;
  autoRecord: boolean;
}

export interface ProvisionedMeeting {
  joinUrl: string | null;
  meetingId: string | null;
  meetingPasscode: string | null;
  externalRef: string | null;
  autoRecordHonoured: boolean;
}

export interface MeetingProvider {
  supports(provider: LiveProvider): boolean;
  provision(request: MeetingRequest): Promise<ProvisionedMeeting>;
  reschedule(
    request: MeetingRequest,
    externalRef: string,
  ): Promise<ProvisionedMeeting>;
  cancel(
    provider: LiveProvider,
    externalRef: string,
    hostUserId: string | null,
  ): Promise<void>;
  canRecord(provider: LiveProvider): boolean;
}

export const UNPROVISIONED: ProvisionedMeeting = {
  joinUrl: null,
  meetingId: null,
  meetingPasscode: null,
  externalRef: null,
  autoRecordHonoured: false,
};

export class ManualMeetingProvider implements MeetingProvider {
  supports(): boolean {
    return true;
  }

  async provision(): Promise<ProvisionedMeeting> {
    return UNPROVISIONED;
  }

  async reschedule(): Promise<ProvisionedMeeting> {
    return UNPROVISIONED;
  }

  async cancel(
    _provider: LiveProvider,
    _externalRef: string,
    _hostUserId: string | null,
  ): Promise<void> {
    return;
  }

  canRecord(): boolean {
    return false;
  }
}
