ALTER TABLE "user_devices" ADD COLUMN IF NOT EXISTS "expires_at" timestamp;
--> statement-breakpoint

UPDATE "user_devices"
   SET "expires_at" = "last_seen_at" + interval '7 days'
 WHERE "expires_at" IS NULL;
--> statement-breakpoint

ALTER TABLE "user_devices" ALTER COLUMN "expires_at" SET NOT NULL;
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "user_devices_user_live_idx"
  ON "user_devices" ("user_id", "expires_at");
--> statement-breakpoint

ALTER TABLE "user_second_factors" ADD COLUMN IF NOT EXISTS "pending_secret" text;
--> statement-breakpoint

ALTER TABLE "user_second_factors" ADD COLUMN IF NOT EXISTS "pending_recovery_codes" jsonb;
--> statement-breakpoint

ALTER TABLE "user_second_factors" ADD COLUMN IF NOT EXISTS "pending_started_at" timestamp;
--> statement-breakpoint
