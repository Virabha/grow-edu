import {
  Inject,
  Injectable,
  ServiceUnavailableException,
} from "@nestjs/common";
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

export interface JitsiClientConfig {
  domain: string;
  roomName: string;
  externalApiUrl: string;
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
    this.assertConfigured();
    const room = this.roomFor(request.sessionId);
    return {
      joinUrl: this.joinUrlFor(room),
      meetingId: room,
      meetingPasscode: null,
      externalRef: room,
      autoRecordHonoured: request.autoRecord && this.canRecord(),
    };
  }

  async reschedule(request: MeetingRequest): Promise<ProvisionedMeeting> {
    return this.provision(request);
  }

  async cancel(
    _provider: LiveProvider,
    _externalRef: string,
    _hostUserId: string | null,
  ): Promise<void> {
    return;
  }

  canRecord(): boolean {
    return this.isJaas();
  }

  async tokenFor(
    room: string,
    identity: JitsiIdentity,
  ): Promise<string | null> {
    this.assertConfigured();

    const issuedAt = Math.floor(this.clock.now().getTime() / 1000);
    const appId = this.tenant();

    if (this.isJaas()) {
      return signRs256(
        {
          aud: "jitsi",
          iss: "chat",
          sub: appId,
          room,
          iat: issuedAt,
          nbf: issuedAt - 10,
          exp: issuedAt + TOKEN_LIFETIME_SECONDS,
          context: {
            user: {
              id: identity.userId,
              name: identity.name,
              email: identity.email,
              moderator: identity.moderator ? "true" : "false",
            },
            features: {
              recording: identity.moderator ? "true" : "false",
              livestreaming: "false",
              transcription: "false",
              "outbound-call": "false",
            },
            room: { regex: false },
          },
        },
        this.privateKey(),
        this.apiKeyId(),
      );
    }

    // docker-jitsi-meet's stock JWT authentication promotes authenticated
    // users to room owners. Learners therefore join through its guest domain,
    // while staff receive the authenticated moderator token below.
    if (!identity.moderator) return null;

    return signHs256(
      {
        iss: appId,
        aud: appId,
        sub: this.baseUrl().hostname,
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
      this.appSecret(),
    );
  }

  clientConfigFor(room: string): JitsiClientConfig {
    this.assertConfigured();
    const base = this.baseUrl();
    const tenant = this.tenant();
    const externalApiUrl = new URL(
      this.isJaas() ? `${tenant}/external_api.js` : "external_api.js",
      `${base.origin}/`,
    );

    return {
      domain: base.host,
      roomName: this.isJaas() ? `${tenant}/${room}` : room,
      externalApiUrl: externalApiUrl.toString(),
    };
  }

  assertConfigured(): void {
    const appId = this.config.jitsiAppId;
    if (!appId) {
      throw this.configurationError(
        "JITSI_APP_ID is missing. Configure the platform meeting account before scheduling hosted meetings.",
      );
    }

    if (this.isJaas()) {
      const keyId = this.config.jitsiApiKeyId;
      const privateKey = this.config.jitsiPrivateKey;
      if (!keyId || !privateKey) {
        throw this.configurationError(
          "JITSI_API_KEY_ID and JITSI_PRIVATE_KEY are required for 8x8 hosted meetings.",
        );
      }
      if (!this.config.jitsiJaasWebhookSecret) {
        throw this.configurationError(
          "JITSI_JAAS_WEBHOOK_SECRET is required so hosted class recordings can be preserved.",
        );
      }
      if (!this.config.bunnyStreamLibraryId || !this.config.bunnyStreamApiKey) {
        throw this.configurationError(
          "BUNNY_STREAM_LIBRARY_ID and BUNNY_STREAM_API_KEY are required to preserve hosted class recordings.",
        );
      }
      if (!appId.startsWith("vpaas-magic-cookie-")) {
        throw this.configurationError(
          "JITSI_APP_ID must be the vpaas-magic-cookie AppID from the 8x8 JaaS console.",
        );
      }
      if (!keyId.startsWith(`${appId}/`)) {
        throw this.configurationError(
          "JITSI_API_KEY_ID must belong to the configured JITSI_APP_ID.",
        );
      }
      try {
        const key = crypto.createPrivateKey(this.privateKey());
        if (key.asymmetricKeyType !== "rsa") {
          throw new Error("not RSA");
        }
      } catch {
        throw this.configurationError(
          "JITSI_PRIVATE_KEY must be the RSA private key matching the public key uploaded to 8x8 JaaS.",
        );
      }
      return;
    }

    if (!this.config.jitsiAppSecret) {
      throw this.configurationError(
        "JITSI_APP_SECRET is required for a self-hosted Jitsi deployment.",
      );
    }
  }

  roomFor(sessionId: string): string {
    return `groedu-${sessionId}`;
  }

  private joinUrlFor(room: string): string {
    const base = this.baseUrl();
    base.pathname = this.isJaas() ? `${this.tenant()}/${room}` : room;
    return base.toString();
  }

  private tenant(): string {
    const appId = this.config.jitsiAppId;
    if (!appId) {
      throw this.configurationError("JITSI_APP_ID is missing.");
    }
    return appId;
  }

  private isJaas(): boolean {
    const hostname = this.baseUrl().hostname.toLowerCase();
    return hostname === "8x8.vc" || hostname.endsWith(".8x8.vc");
  }

  private baseUrl(): URL {
    const configured = this.config.jitsiDomain ?? "https://8x8.vc";
    try {
      const url = new URL(
        configured.includes("://") ? configured : `https://${configured}`,
      );
      if (url.protocol !== "https:" && url.protocol !== "http:") {
        throw new Error("unsupported protocol");
      }
      url.pathname = "/";
      url.search = "";
      url.hash = "";
      return url;
    } catch {
      throw this.configurationError(
        "JITSI_DOMAIN must be a valid HTTP or HTTPS meeting origin.",
      );
    }
  }

  private privateKey(): string {
    const privateKey = this.config.jitsiPrivateKey;
    if (!privateKey) {
      throw this.configurationError("JITSI_PRIVATE_KEY is missing.");
    }
    return privateKey.replace(/\\n/g, "\n");
  }

  private apiKeyId(): string {
    const keyId = this.config.jitsiApiKeyId;
    if (!keyId) {
      throw this.configurationError("JITSI_API_KEY_ID is missing.");
    }
    return keyId;
  }

  private appSecret(): string {
    const secret = this.config.jitsiAppSecret;
    if (!secret) {
      throw this.configurationError("JITSI_APP_SECRET is missing.");
    }
    return secret;
  }

  private configurationError(message: string): ServiceUnavailableException {
    return new ServiceUnavailableException({
      code: "HOSTED_MEETING_NOT_CONFIGURED",
      message,
    });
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

function signRs256(
  payload: Record<string, unknown>,
  privateKey: string,
  keyId: string,
): string {
  const header = base64Url(
    JSON.stringify({ alg: "RS256", kid: keyId, typ: "JWT" }),
  );
  const body = base64Url(JSON.stringify(payload));
  const signature = base64Url(
    crypto
      .createSign("RSA-SHA256")
      .update(`${header}.${body}`)
      .end()
      .sign(privateKey),
  );
  return `${header}.${body}.${signature}`;
}
