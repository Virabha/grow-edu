import { Inject, Injectable } from "@nestjs/common";
import * as crypto from "crypto";

import { AppConfigService } from "../../config";
import { CLOCK, Clock } from "../../common/clock";
import {
  MeetingProvider,
  MeetingRequest,
  ProvisionedMeeting,
  UNPROVISIONED,
  type LiveProvider,
} from "./meeting-provider";

const TOKEN_LIFETIME_SECONDS = 60 * 60 * 4;

export interface JitsiIdentity {
  userId: string;
  name: string;
  email: string;
  moderator: boolean;
}

@Injectable()
export class JitsiMeetingProvider implements MeetingProvider {
  constructor(
    private readonly config: AppConfigService,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  supports(provider: LiveProvider): boolean {
    return provider === "JITSI";
  }

  async provision(request: MeetingRequest): Promise<ProvisionedMeeting> {
    const room = this.roomFor(request.sessionId);
    return {
      joinUrl: `${this.domain()}/${this.tenant()}/${room}`,
      meetingId: room,
      meetingPasscode: null,
      externalRef: room,
      autoRecordHonoured: false,
    };
  }

  async reschedule(request: MeetingRequest): Promise<ProvisionedMeeting> {
    return this.provision(request);
  }

  async cancel(): Promise<void> {
    return;
  }

  canRecord(): boolean {
    return false;
  }

  async tokenFor(room: string, identity: JitsiIdentity): Promise<string> {
    const secret = this.config.jitsiAppSecret;
    const appId = this.config.jitsiAppId;
    if (!secret || !appId) {
      throw new Error("Jitsi is not configured");
    }

    const issuedAt = Math.floor(this.clock.now().getTime() / 1000);

    return signHs256(
      {
        iss: appId,
        aud: "jitsi",
        sub: this.tenant(),
        room,
        iat: issuedAt,
        exp: issuedAt + TOKEN_LIFETIME_SECONDS,
        context: {
          user: {
            id: identity.userId,
            name: identity.name,
            email: identity.email,
            moderator: identity.moderator,
          },
          features: { recording: false, livestreaming: false },
        },
      },
      secret,
    );
  }

  roomFor(sessionId: string): string {
    return `groedu-${sessionId}`;
  }

  private domain(): string {
    return this.config.jitsiDomain ?? "https://8x8.vc";
  }

  private tenant(): string {
    return this.config.jitsiAppId ?? "groedu";
  }
}

export const UNPROVISIONED_MEETING = UNPROVISIONED;

function base64Url(input: Buffer | string): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function signHs256(payload: Record<string, unknown>, secret: string): string {
  const header = base64Url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = base64Url(JSON.stringify(payload));
  const signature = base64Url(
    crypto.createHmac("sha256", secret).update(`${header}.${body}`).digest(),
  );
  return `${header}.${body}.${signature}`;
}
