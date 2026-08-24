-- Columns and tables that reached the Drizzle schema without a migration, so
-- every query against batches failed on a database built from migrations.
ALTER TABLE "batches"
  ADD COLUMN IF NOT EXISTS "course_family_id" text;
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "batches_course_family_idx"
  ON "batches" ("course_family_id");
--> statement-breakpoint

ALTER TABLE "batch_sessions"
  ADD COLUMN IF NOT EXISTS "recording_skipped_reason" text;
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "jibri_workers" (
  "organization_id" text DEFAULT '00000000-0000-0000-0000-000000000001' NOT NULL,
  "worker_id" text PRIMARY KEY NOT NULL,
  "batch_session_id" text NOT NULL,
  "batch_id" text NOT NULL,
  "room_name" text NOT NULL,
  "status" text DEFAULT 'PENDING' NOT NULL,
  "provider_server_id" text,
  "ip_address" text,
  "bootstrap_token_hash" text NOT NULL,
  "bootstrap_used_at" timestamp,
  "bunny_video_id" text,
  "first_participant_at" timestamp,
  "recording_started_at" timestamp,
  "uploaded_at" timestamp,
  "destroyed_at" timestamp,
  "idle_deadline_at" timestamp NOT NULL,
  "reap_at" timestamp NOT NULL,
  "attempts" integer DEFAULT 0 NOT NULL,
  "last_error" text,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint

CREATE UNIQUE INDEX IF NOT EXISTS "jibri_workers_session_unique"
  ON "jibri_workers" ("batch_session_id");
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "jibri_workers_status_idx"
  ON "jibri_workers" ("status");
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "jibri_workers_reap_idx"
  ON "jibri_workers" ("status", "reap_at");
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "batch_recording_consents" (
  "organization_id" text DEFAULT '00000000-0000-0000-0000-000000000001' NOT NULL,
  "consent_id" text PRIMARY KEY NOT NULL,
  "batch_id" text NOT NULL,
  "user_id" text NOT NULL,
  "acknowledged_at" timestamp DEFAULT now() NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint

CREATE UNIQUE INDEX IF NOT EXISTS "batch_recording_consents_batch_user_unique"
  ON "batch_recording_consents" ("batch_id", "user_id");
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "batch_recording_consents_user_idx"
  ON "batch_recording_consents" ("user_id");
