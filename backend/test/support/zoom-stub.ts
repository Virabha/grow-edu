import type {
  ZoomApi,
  ZoomMeeting,
  ZoomMeetingRequest,
  ZoomRecording,
  ZoomTokens,
} from '../../src/batches/scheduling/zoom-api';

export type ZoomCall =
  | { kind: 'exchangeCode'; code: string }
  | { kind: 'refresh'; refreshToken: string }
  | { kind: 'revoke'; accessToken: string }
  | { kind: 'createMeeting'; request: ZoomMeetingRequest }
  | {
      kind: 'updateMeeting';
      meetingId: string;
      request: Omit<ZoomMeetingRequest, 'accessToken'>;
    }
  | { kind: 'deleteMeeting'; meetingId: string }
  | { kind: 'findRecording'; meetingId: string };

export class ZoomStub implements ZoomApi {
  calls: ZoomCall[] = [];
  failNext = false;
  recording: ZoomRecording | null = null;
  expiresInSeconds = 3600;
  private nextMeeting = 1;
  private tokenCounter = 0;

  reset(): void {
    this.calls = [];
    this.failNext = false;
    this.recording = null;
    this.expiresInSeconds = 3600;
    this.nextMeeting = 1;
    this.tokenCounter = 0;
  }

  callsOf(kind: ZoomCall['kind']): ZoomCall[] {
    return this.calls.filter((call) => call.kind === kind);
  }

  async exchangeCode(code: string): Promise<ZoomTokens> {
    this.calls.push({ kind: 'exchangeCode', code });
    return this.tokens();
  }

  async refresh(refreshToken: string): Promise<ZoomTokens> {
    this.calls.push({ kind: 'refresh', refreshToken });
    return this.tokens();
  }

  async revoke(accessToken: string): Promise<void> {
    this.calls.push({ kind: 'revoke', accessToken });
  }

  async createMeeting(request: ZoomMeetingRequest): Promise<ZoomMeeting> {
    this.calls.push({ kind: 'createMeeting', request });
    if (this.failNext) {
      this.failNext = false;
      throw new Error('Zoom is unreachable');
    }
    const id = `zoom-${this.nextMeeting++}`;
    return { meetingId: id, joinUrl: `https://zoom.test/j/${id}`, passcode: '1234' };
  }

  async updateMeeting(
    _accessToken: string,
    meetingId: string,
    request: Omit<ZoomMeetingRequest, 'accessToken'>,
  ): Promise<ZoomMeeting> {
    this.calls.push({ kind: 'updateMeeting', meetingId, request });
    return {
      meetingId,
      joinUrl: `https://zoom.test/j/${meetingId}`,
      passcode: '1234',
    };
  }

  async deleteMeeting(_accessToken: string, meetingId: string): Promise<void> {
    this.calls.push({ kind: 'deleteMeeting', meetingId });
  }

  async findRecording(
    _accessToken: string,
    meetingId: string,
  ): Promise<ZoomRecording | null> {
    this.calls.push({ kind: 'findRecording', meetingId });
    return this.recording;
  }

  private tokens(): ZoomTokens {
    this.tokenCounter += 1;
    return {
      accessToken: `access-${this.tokenCounter}`,
      refreshToken: `refresh-${this.tokenCounter}`,
      expiresInSeconds: this.expiresInSeconds,
      accountId: 'acct-1',
    };
  }
}

export function makeZoomStub(): ZoomStub {
  return new ZoomStub();
}
