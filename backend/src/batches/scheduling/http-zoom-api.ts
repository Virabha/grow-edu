import { Injectable, Logger } from "@nestjs/common";

import { AppConfigService } from "../../config";
import {
  ZoomApi,
  ZoomMeeting,
  ZoomMeetingRequest,
  ZoomRecording,
  ZoomTokens,
} from "./zoom-api";

const OAUTH_BASE = "https://zoom.us/oauth";
const API_BASE = "https://api.zoom.us/v2";

const AUTO_RECORD_CLOUD = "cloud";

@Injectable()
export class HttpZoomApi implements ZoomApi {
  private readonly logger = new Logger(HttpZoomApi.name);

  constructor(private readonly config: AppConfigService) {}

  async exchangeCode(code: string, redirectUri: string): Promise<ZoomTokens> {
    const body = new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: redirectUri,
    });
    return this.token(body);
  }

  async refresh(refreshToken: string): Promise<ZoomTokens> {
    const body = new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
    });
    return this.token(body);
  }

  async revoke(accessToken: string): Promise<void> {
    await fetch(`${OAUTH_BASE}/revoke`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${this.basicAuth()}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({ token: accessToken }),
    });
  }

  async createMeeting(request: ZoomMeetingRequest): Promise<ZoomMeeting> {
    const response = await fetch(`${API_BASE}/users/me/meetings`, {
      method: "POST",
      headers: this.authed(request.accessToken),
      body: JSON.stringify(this.meetingBody(request)),
    });
    return this.readMeeting(response);
  }

  async updateMeeting(
    accessToken: string,
    meetingId: string,
    request: Omit<ZoomMeetingRequest, "accessToken">,
  ): Promise<ZoomMeeting> {
    const response = await fetch(`${API_BASE}/meetings/${meetingId}`, {
      method: "PATCH",
      headers: this.authed(accessToken),
      body: JSON.stringify(
        this.meetingBody({ ...request, accessToken }),
      ),
    });
    if (!response.ok) {
      throw new Error(`Zoom refused the update (${response.status})`);
    }

    const current = await fetch(`${API_BASE}/meetings/${meetingId}`, {
      headers: this.authed(accessToken),
    });
    return this.readMeeting(current);
  }

  async deleteMeeting(accessToken: string, meetingId: string): Promise<void> {
    const response = await fetch(`${API_BASE}/meetings/${meetingId}`, {
      method: "DELETE",
      headers: this.authed(accessToken),
    });
    if (!response.ok && response.status !== 404) {
      throw new Error(`Zoom refused the delete (${response.status})`);
    }
  }

  async findRecording(
    accessToken: string,
    meetingId: string,
  ): Promise<ZoomRecording | null> {
    const response = await fetch(
      `${API_BASE}/meetings/${meetingId}/recordings`,
      { headers: this.authed(accessToken) },
    );
    if (response.status === 404) return null;
    if (!response.ok) {
      throw new Error(`Zoom refused the recording lookup (${response.status})`);
    }

    const payload = (await response.json()) as {
      recording_files?: Array<{
        id?: string;
        file_type?: string;
        download_url?: string;
      }>;
      duration?: number;
    };

    const file = (payload.recording_files ?? []).find(
      (candidate) => candidate.file_type === "MP4" && candidate.download_url,
    );
    if (!file?.id || !file.download_url) return null;

    return {
      videoId: file.id,
      downloadUrl: file.download_url,
      durationSeconds:
        typeof payload.duration === "number" ? payload.duration * 60 : null,
    };
  }

  private meetingBody(request: ZoomMeetingRequest) {
    return {
      topic: request.topic,
      type: request.startsAt ? 2 : 1,
      ...(request.startsAt
        ? { start_time: request.startsAt.toISOString() }
        : {}),
      duration: request.durationMinutes,
      settings: {
        auto_recording: request.autoRecord ? AUTO_RECORD_CLOUD : "none",
      },
    };
  }

  private async readMeeting(response: Response): Promise<ZoomMeeting> {
    if (!response.ok) {
      throw new Error(`Zoom refused the request (${response.status})`);
    }
    const payload = (await response.json()) as {
      id?: number | string;
      join_url?: string;
      password?: string;
    };
    if (!payload.id || !payload.join_url) {
      throw new Error("Zoom returned a meeting with no id or join url");
    }
    return {
      meetingId: String(payload.id),
      joinUrl: payload.join_url,
      passcode: payload.password ?? null,
    };
  }

  private async token(body: URLSearchParams): Promise<ZoomTokens> {
    const response = await fetch(`${OAUTH_BASE}/token`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${this.basicAuth()}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body,
    });
    if (!response.ok) {
      throw new Error(`Zoom refused the token request (${response.status})`);
    }
    const payload = (await response.json()) as {
      access_token?: string;
      refresh_token?: string;
      expires_in?: number;
      account_id?: string;
    };
    if (!payload.access_token || !payload.refresh_token) {
      throw new Error("Zoom returned no tokens");
    }
    return {
      accessToken: payload.access_token,
      refreshToken: payload.refresh_token,
      expiresInSeconds: payload.expires_in ?? 3600,
      accountId: payload.account_id ?? null,
    };
  }

  private authed(accessToken: string): Record<string, string> {
    return {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    };
  }

  private basicAuth(): string {
    const id = this.config.zoomClientId ?? "";
    const secret = this.config.zoomClientSecret ?? "";
    return Buffer.from(`${id}:${secret}`).toString("base64");
  }
}
