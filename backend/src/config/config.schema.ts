import { z } from "zod";

import { durationToMs } from "./duration";

function isDuration(value: string): boolean {
  try {
    return durationToMs(value) > 0;
  } catch {
    return false;
  }
}

export const configSchema = z
  .object({
    NODE_ENV: z
      .enum(["development", "production", "test"])
      .default("development"),
    PORT: z
      .string()
      .transform(Number)
      .pipe(z.number().int().min(1).max(65535))
      .default("6000"),
    FRONTEND_URL: z.string().url().default("http://localhost:6002"),
    LEARNER_URL: z.string().url().optional(),
    ADMIN_URL: z.string().url().optional(),
    BACKEND_URL: z.string().url().default("http://localhost:6000"),
    CORS_ORIGINS: z
      .string()
      .optional()
      .refine(
        (val) =>
          !val ||
          val
            .split(",")
            .map((o) => o.trim())
            .every((o) => o.length === 0 || (o !== "*" && !o.includes("*"))),
        "CORS_ORIGINS must not contain wildcard entries; list explicit origins",
      ),

    DATABASE_URL: z
      .string({ required_error: "DATABASE_URL is required" })
      .min(1, "DATABASE_URL cannot be empty")
      .refine(
        (val) => !/^['"]|['"]$/.test(val.trim()),
        "DATABASE_URL must not be wrapped in quotes; paste the bare connection string",
      )
      .refine((val) => {
        try {
          const { protocol } = new URL(val.trim());
          return protocol === "postgres:" || protocol === "postgresql:";
        } catch {
          return false;
        }
      }, "DATABASE_URL must be a postgres:// or postgresql:// connection string"),

    JWT_SECRET: z
      .string({ required_error: "JWT_SECRET is required" })
      .min(8, "JWT_SECRET must be at least 8 characters"),
    JWT_EXPIRES_IN: z
      .string()
      .default("7d")
      .refine(isDuration, "JWT_EXPIRES_IN must look like 7d, 12h, 30m or 3600"),

    AUTH_MAX_DEVICES_PER_USER: z
      .string()
      .transform(Number)
      .pipe(z.number().int().min(1))
      .default("3"),

    // Bunny.net Storage
    ZOOM_CLIENT_ID: z.string().min(1).optional(),
    ZOOM_CLIENT_SECRET: z.string().min(1).optional(),
    JITSI_DOMAIN: z.string().min(1).optional(),
    JITSI_APP_ID: z.string().min(1).optional(),
    JITSI_API_KEY_ID: z.string().min(1).optional(),
    JITSI_PRIVATE_KEY: z.string().min(1).optional(),
    JITSI_APP_SECRET: z.string().min(1).optional(),
    JITSI_JAAS_WEBHOOK_SECRET: z.string().min(1).optional(),
    JITSI_JAAS_RECORDING_MAX_BYTES: z
      .string()
      .transform(Number)
      .pipe(z.number().int().positive().max(Number.MAX_SAFE_INTEGER))
      .default("5368709120"),
    JAAS_ENABLED: z
      .string()
      .transform((value) => value === "true" || value === "1")
      .default("false"),

    JITSI_PROSODY_WEBHOOK_SECRET: z.string().min(16).optional(),

    JIBRI_ENABLED: z
      .string()
      .transform((value) => value === "true" || value === "1")
      .default("false"),
    JIBRI_BOOTSTRAP_SECRET: z.string().min(32).optional(),
    JIBRI_MAX_CONCURRENT: z
      .string()
      .transform(Number)
      .pipe(z.number().int().min(1).max(100))
      .default("3"),
    JIBRI_BOOT_LEAD_MINUTES: z
      .string()
      .transform(Number)
      .pipe(z.number().int().min(1).max(60))
      .default("5"),
    JIBRI_IDLE_TIMEOUT_MINUTES: z
      .string()
      .transform(Number)
      .pipe(z.number().int().min(1).max(120))
      .default("15"),
    JIBRI_LIFETIME_GRACE_MINUTES: z
      .string()
      .transform(Number)
      .pipe(z.number().int().min(5).max(360))
      .default("60"),

    JIBRI_XMPP_USER: z.string().min(1).default("jibri"),
    JIBRI_XMPP_PASSWORD: z.string().min(1).optional(),
    JIBRI_RECORDER_USER: z.string().min(1).default("recorder"),
    JIBRI_RECORDER_PASSWORD: z.string().min(1).optional(),
    JIBRI_BREWERY_MUC: z.string().min(1).default("jibribrewery"),

    HETZNER_API_TOKEN: z.string().min(1).optional(),
    HETZNER_SNAPSHOT_ID: z.string().min(1).optional(),
    HETZNER_SERVER_TYPE: z.string().min(1).default("cpx31"),
    HETZNER_LOCATION: z.string().min(1).default("nbg1"),
    HETZNER_SSH_KEY_IDS: z.string().optional(),
    BUNNY_STORAGE_ZONE_NAME: z.string().min(1).optional(),
    BUNNY_STORAGE_API_KEY: z.string().min(1).optional(),
    BUNNY_STORAGE_REGION: z.string().optional(),
    BUNNY_STORAGE_BASE_URL: z.string().min(1).optional(),
    BUNNY_CDN_HOSTNAME: z.string().min(1).optional(),

    // Bunny Stream
    BUNNY_STREAM_LIBRARY_ID: z.string().min(1).optional(),
    BUNNY_STREAM_API_KEY: z.string().min(1).optional(),
    BUNNY_STREAM_CDN_HOSTNAME: z.string().min(1).optional(),
    BUNNY_STREAM_TOKEN_KEY: z.string().min(1).optional(),

    WEBHOOK_SECRET: z.string().optional(),

    RAZORPAY_KEY_ID: z.string().optional(),
    RAZORPAY_KEY_SECRET: z.string().optional(),

    ZEPTOMAIL_API_URL: z.string().url().default("https://api.zeptomail.in/v1.1/email"),
    ZEPTOMAIL_TOKEN: z.string().min(1),
    EMAIL_FROM_NAME: z.string().default("grotutor"),
    EMAIL_FROM_ADDRESS: z.string().email().optional(),

    REDIS_URL: z.string().url().optional(),
    PEXELS_API_KEY: z.string().optional(),
    VAPID_PUBLIC_KEY: z.string().optional(),
    VAPID_PRIVATE_KEY: z.string().optional(),
    VAPID_SUBJECT: z.string().optional(),

    CODE_EXECUTION_URL: z.string().url().optional(),
    CODE_EXECUTION_TOKEN: z.string().optional(),
    CODE_EXECUTION_PROVIDER: z.enum(["judge0", "http"]).default("judge0"),

    // Google Meet + Composio Integration
    COMPOSIO_API_KEY: z.string().min(1).optional(),
    COMPOSIO_API_URL: z
      .string()
      .url()
      .default("https://api.composio.dev/api/v1"),
    SUPPORT_EMAIL: z
      .string()
      .email()
      .default("support@example.com"),
  })
  .superRefine((data, ctx) => {
    if (data.NODE_ENV === "production") {
      if (!data.JWT_SECRET || data.JWT_SECRET.length < 32) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "JWT_SECRET must be at least 32 characters in production",
          path: ["JWT_SECRET"],
        });
      }
    }

    if (data.JIBRI_ENABLED) {
      const required = [
        ["HETZNER_API_TOKEN", data.HETZNER_API_TOKEN],
        ["HETZNER_SNAPSHOT_ID", data.HETZNER_SNAPSHOT_ID],
        ["JIBRI_BOOTSTRAP_SECRET", data.JIBRI_BOOTSTRAP_SECRET],
        ["JIBRI_XMPP_PASSWORD", data.JIBRI_XMPP_PASSWORD],
        ["JIBRI_RECORDER_PASSWORD", data.JIBRI_RECORDER_PASSWORD],
        ["BUNNY_STREAM_LIBRARY_ID", data.BUNNY_STREAM_LIBRARY_ID],
        ["BUNNY_STREAM_API_KEY", data.BUNNY_STREAM_API_KEY],
      ] as const;
      for (const [key, value] of required) {
        if (!value) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `${key} is required when JIBRI_ENABLED=true, or recordings cannot be provisioned or preserved`,
            path: [key],
          });
        }
      }
    }

    if (data.JITSI_DOMAIN && !data.JAAS_ENABLED && !data.JITSI_APP_SECRET) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          "JITSI_APP_SECRET is required for a self-hosted Jitsi deployment. It is a secret you generate and paste into Prosody, not an 8x8 credential.",
        path: ["JITSI_APP_SECRET"],
      });
    }

    if (data.CODE_EXECUTION_URL && !data.CODE_EXECUTION_TOKEN) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          "CODE_EXECUTION_TOKEN is required when CODE_EXECUTION_URL is set, or the executor will run untrusted code unauthenticated",
        path: ["CODE_EXECUTION_TOKEN"],
      });
    }
  });

export type ConfigSchema = z.infer<typeof configSchema>;
