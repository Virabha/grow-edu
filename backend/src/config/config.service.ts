import { Injectable } from "@nestjs/common";
import { ConfigService as NestConfigService } from "@nestjs/config";
import { ConfigSchema } from "./config.schema";
import { durationToMs } from "./duration";
import { normaliseOrigin, parseOriginList, type CorsPolicy } from "./cors";

@Injectable()
export class AppConfigService {
  constructor(private configService: NestConfigService<ConfigSchema, true>) {}

  get nodeEnv(): string {
    return this.configService.get("NODE_ENV", { infer: true });
  }

  get port(): number {
    return this.configService.get("PORT", { infer: true });
  }

  get frontendUrl(): string {
    return this.configService.get("FRONTEND_URL", { infer: true });
  }

  get learnerUrl(): string | undefined {
    return this.configService.get("LEARNER_URL", { infer: true });
  }

  get adminUrl(): string | undefined {
    return this.configService.get("ADMIN_URL", { infer: true });
  }

  get backendUrl(): string {
    return this.configService.get("BACKEND_URL", { infer: true });
  }

  get corsOrigins(): string[] {
    const origins = parseOriginList(
      this.configService.get("CORS_ORIGINS", { infer: true }),
    );
    const derived = [
      this.frontendUrl,
      this.learnerUrl,
      this.adminUrl,
      this.backendUrl,
    ];
    for (const candidate of derived) {
      if (candidate === undefined || candidate === null) continue;
      const normalised = normaliseOrigin(candidate);
      if (normalised !== null && !origins.includes(normalised)) {
        origins.push(normalised);
      }
    }
    return origins;
  }

  get corsPolicy(): CorsPolicy {
    const allowedOrigins = this.corsOrigins;
    if (allowedOrigins.length === 0 && this.isProduction()) {
      throw new Error(
        "CORS is misconfigured: no allowed origins resolved. Set CORS_ORIGINS (comma-separated absolute origins) or FRONTEND_URL / LEARNER_URL / ADMIN_URL before starting in production.",
      );
    }
    return {
      allowedOrigins,
      allowAnyOrigin: allowedOrigins.length === 0 && !this.isProduction(),
    };
  }

  get databaseUrl(): string {
    return this.configService.get("DATABASE_URL", { infer: true });
  }

  get jwtSecret(): string {
    return this.configService.get("JWT_SECRET", { infer: true });
  }

  get jwtExpiresIn(): string {
    return this.configService.get("JWT_EXPIRES_IN", { infer: true });
  }

  get sessionLifetimeMs(): number {
    return durationToMs(this.jwtExpiresIn);
  }

  get maxDevicesPerUser(): number {
    return this.configService.get("AUTH_MAX_DEVICES_PER_USER", { infer: true });
  }

  // Bunny Storage
  get zoomClientId(): string | undefined {
    return this.configService.get("ZOOM_CLIENT_ID", { infer: true });
  }

  get zoomClientSecret(): string | undefined {
    return this.configService.get("ZOOM_CLIENT_SECRET", { infer: true });
  }

  get jitsiDomain(): string | undefined {
    return this.configService.get("JITSI_DOMAIN", { infer: true });
  }

  get jitsiAppId(): string | undefined {
    return this.configService.get("JITSI_APP_ID", { infer: true });
  }

  get jitsiApiKeyId(): string | undefined {
    return this.configService.get("JITSI_API_KEY_ID", { infer: true });
  }

  get jitsiPrivateKey(): string | undefined {
    return this.configService.get("JITSI_PRIVATE_KEY", { infer: true });
  }

  get jitsiAppSecret(): string | undefined {
    return this.configService.get("JITSI_APP_SECRET", { infer: true });
  }

  get jitsiJaasWebhookSecret(): string | undefined {
    return this.configService.get("JITSI_JAAS_WEBHOOK_SECRET", { infer: true });
  }

  get jitsiJaasRecordingMaxBytes(): number {
    return this.configService.get("JITSI_JAAS_RECORDING_MAX_BYTES", {
      infer: true,
    });
  }

  get jaasEnabled(): boolean {
    return this.configService.get("JAAS_ENABLED", { infer: true });
  }

  get jitsiProsodyWebhookSecret(): string | undefined {
    return this.configService.get("JITSI_PROSODY_WEBHOOK_SECRET", {
      infer: true,
    });
  }

  get jibriEnabled(): boolean {
    return this.configService.get("JIBRI_ENABLED", { infer: true });
  }

  get jibriBootstrapSecret(): string | undefined {
    return this.configService.get("JIBRI_BOOTSTRAP_SECRET", { infer: true });
  }

  get jibriMaxConcurrent(): number {
    return this.configService.get("JIBRI_MAX_CONCURRENT", { infer: true });
  }

  get jibriBootLeadMinutes(): number {
    return this.configService.get("JIBRI_BOOT_LEAD_MINUTES", { infer: true });
  }

  get jibriIdleTimeoutMinutes(): number {
    return this.configService.get("JIBRI_IDLE_TIMEOUT_MINUTES", {
      infer: true,
    });
  }

  get jibriLifetimeGraceMinutes(): number {
    return this.configService.get("JIBRI_LIFETIME_GRACE_MINUTES", {
      infer: true,
    });
  }

  get jibriXmppUser(): string {
    return this.configService.get("JIBRI_XMPP_USER", { infer: true });
  }

  get jibriXmppPassword(): string | undefined {
    return this.configService.get("JIBRI_XMPP_PASSWORD", { infer: true });
  }

  get jibriRecorderUser(): string {
    return this.configService.get("JIBRI_RECORDER_USER", { infer: true });
  }

  get jibriRecorderPassword(): string | undefined {
    return this.configService.get("JIBRI_RECORDER_PASSWORD", { infer: true });
  }

  get jibriBreweryMuc(): string {
    return this.configService.get("JIBRI_BREWERY_MUC", { infer: true });
  }

  get hetznerApiToken(): string | undefined {
    return this.configService.get("HETZNER_API_TOKEN", { infer: true });
  }

  get hetznerSnapshotId(): string | undefined {
    return this.configService.get("HETZNER_SNAPSHOT_ID", { infer: true });
  }

  get hetznerServerType(): string {
    return this.configService.get("HETZNER_SERVER_TYPE", { infer: true });
  }

  get hetznerLocation(): string {
    return this.configService.get("HETZNER_LOCATION", { infer: true });
  }

  get hetznerSshKeyIds(): string[] {
    const raw = this.configService.get("HETZNER_SSH_KEY_IDS", { infer: true });
    if (!raw) return [];
    return raw
      .split(",")
      .map((value) => value.trim())
      .filter((value) => value.length > 0);
  }

  get bunnyStorageZoneName(): string | undefined {
    return this.configService.get("BUNNY_STORAGE_ZONE_NAME", { infer: true });
  }

  get bunnyStorageApiKey(): string | undefined {
    return this.configService.get("BUNNY_STORAGE_API_KEY", { infer: true });
  }

  get bunnyStorageRegion(): string | undefined {
    return this.configService.get("BUNNY_STORAGE_REGION", { infer: true });
  }

  get bunnyStorageBaseUrl(): string | undefined {
    return this.configService.get("BUNNY_STORAGE_BASE_URL", { infer: true });
  }

  get bunnyCdnHostname(): string | undefined {
    return this.configService.get("BUNNY_CDN_HOSTNAME", { infer: true });
  }

  // Bunny Stream
  get bunnyStreamLibraryId(): string | undefined {
    return this.configService.get("BUNNY_STREAM_LIBRARY_ID", { infer: true });
  }

  get bunnyStreamApiKey(): string | undefined {
    return this.configService.get("BUNNY_STREAM_API_KEY", { infer: true });
  }

  get bunnyStreamCdnHostname(): string | undefined {
    return this.configService.get("BUNNY_STREAM_CDN_HOSTNAME", { infer: true });
  }

  get bunnyStreamTokenKey(): string | undefined {
    return this.configService.get("BUNNY_STREAM_TOKEN_KEY", { infer: true });
  }

  get webhookSecret(): string | undefined {
    return this.configService.get("WEBHOOK_SECRET", { infer: true });
  }

  get vapidPublicKey(): string | undefined {
    return this.configService.get("VAPID_PUBLIC_KEY", { infer: true });
  }

  get vapidPrivateKey(): string | undefined {
    return this.configService.get("VAPID_PRIVATE_KEY", { infer: true });
  }

  get vapidSubject(): string | undefined {
    return this.configService.get("VAPID_SUBJECT", { infer: true });
  }

  get razorpayKeyId(): string | undefined {
    return this.configService.get("RAZORPAY_KEY_ID", { infer: true });
  }

  get razorpayKeySecret(): string | undefined {
    return this.configService.get("RAZORPAY_KEY_SECRET", { infer: true });
  }

  get zeptomailApiUrl(): string {
    return this.configService.get("ZEPTOMAIL_API_URL", { infer: true });
  }

  get zeptomailToken(): string {
    return this.configService.get("ZEPTOMAIL_TOKEN", { infer: true });
  }

  get emailFromName(): string {
    return this.configService.get("EMAIL_FROM_NAME", { infer: true });
  }

  get emailFromAddress(): string | undefined {
    return this.configService.get("EMAIL_FROM_ADDRESS", { infer: true });
  }

  get redisUrl(): string | undefined {
    return this.configService.get("REDIS_URL", { infer: true });
  }

  get pexelsApiKey(): string | undefined {
    return this.configService.get("PEXELS_API_KEY", { infer: true });
  }

  get codeExecutionUrl(): string | undefined {
    return this.configService.get("CODE_EXECUTION_URL", { infer: true });
  }

  get codeExecutionToken(): string | undefined {
    return this.configService.get("CODE_EXECUTION_TOKEN", { infer: true });
  }

  get codeExecutionProvider(): "judge0" | "http" {
    return (
      this.configService.get("CODE_EXECUTION_PROVIDER", { infer: true }) ??
      "judge0"
    );
  }

  get composioApiKey(): string | undefined {
    return this.configService.get("COMPOSIO_API_KEY", { infer: true });
  }

  get composioApiUrl(): string {
    return this.configService.get("COMPOSIO_API_URL", { infer: true });
  }

  get supportEmail(): string {
    return this.configService.get("SUPPORT_EMAIL", { infer: true });
  }

  isDevelopment(): boolean {
    return this.nodeEnv === "development";
  }

  isProduction(): boolean {
    return this.nodeEnv === "production";
  }

  isTest(): boolean {
    return this.nodeEnv === "test";
  }
}
