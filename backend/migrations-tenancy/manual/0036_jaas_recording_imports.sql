-- Durable idempotency and retry state for JaaS RECORDING_UPLOADED webhooks.
CREATE TABLE IF NOT EXISTS "jaas_recording_imports" (
  "organization_id" text DEFAULT '00000000-0000-0000-0000-000000000001' NOT NULL,
  "idempotency_key" text PRIMARY KEY NOT NULL,
  "batch_session_id" text NOT NULL,
  "fqn" text NOT NULL,
  "bunny_video_id" text,
  "status" text DEFAULT 'PROCESSING' NOT NULL,
  "lease_token" text,
  "lease_expires_at" timestamp,
  "attempts" integer DEFAULT 0 NOT NULL,
  "last_error" text,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL,
  CONSTRAINT "jaas_recording_imports_status_check"
    CHECK ("status" IN ('PROCESSING', 'FAILED', 'COMPLETED'))
);
--> statement-breakpoint

CREATE UNIQUE INDEX IF NOT EXISTS "jaas_recording_imports_session_unique"
  ON "jaas_recording_imports" ("batch_session_id");
