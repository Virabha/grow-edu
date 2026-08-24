ALTER TABLE "batch_doubts" ADD COLUMN IF NOT EXISTS "stale_warned_at" timestamp;
--> statement-breakpoint

ALTER TABLE "batch_doubt_replies" ADD COLUMN IF NOT EXISTS "body_rich" jsonb;
