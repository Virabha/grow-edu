export const ZOOM_API = "ZOOM_API";

export interface ZoomTokens {
  accessToken: string;
  refreshToken: string;
  expiresInSeconds: number;
  accountId: string | null;
}

export interface ZoomMeetingRequest {
  accessToken: string;
  topic: string;
  startsAt: Date | null;
  durationMinutes: number;
  autoRecord: boolean;
}

export interface ZoomMeeting {
  meetingId: string;
  joinUrl: string;
  passcode: string | null;
}

export interface ZoomRecording {
  videoId: string;
  downloadUrl: string;
  durationSeconds: number | null;
}

export interface ZoomApi {
  exchangeCode(code: string, redirectUri: string): Promise<ZoomTokens>;
  refresh(refreshToken: string): Promise<ZoomTokens>;
  revoke(accessToken: string): Promise<void>;
  createMeeting(request: ZoomMeetingRequest): Promise<ZoomMeeting>;
  updateMeeting(
    accessToken: string,
    meetingId: string,
    request: Omit<ZoomMeetingRequest, "accessToken">,
  ): Promise<ZoomMeeting>;
  deleteMeeting(accessToken: string, meetingId: string): Promise<void>;
  findRecording(
    accessToken: string,
    meetingId: string,
  ): Promise<ZoomRecording | null>;
}

export class ZoomNotConfiguredError extends Error {
  constructor() {
    super("Zoom is not connected for this instructor");
  }
}
