-- Course authoring fields (SPEC-AUTHORING-1, ticket 02).
--
-- Adds the marketplace-listing fields a batch needs, makes the schedule
-- optional so a self-paced course is not forced to invent one, and adds the
-- UNLISTED visibility value ahead of the Publish step that surfaces it.
--
-- The list columns are NOT NULL with an empty-array default so that "never set"
-- and "cleared" are the same observable state, and no reader has to handle null.

ALTER TYPE "batch_visibility" ADD VALUE IF NOT EXISTS 'UNLISTED';
--> statement-breakpoint

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE t.typname = 'course_level'
      AND n.nspname = current_schema()
  ) THEN
    CREATE TYPE "course_level" AS ENUM ('BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'ALL_LEVELS');
  END IF;
END
$$;
--> statement-breakpoint

ALTER TABLE "batches" ADD COLUMN IF NOT EXISTS "description_rich" jsonb;
--> statement-breakpoint

ALTER TABLE "batches" ADD COLUMN IF NOT EXISTS "level" "course_level";
--> statement-breakpoint

ALTER TABLE "batches" ADD COLUMN IF NOT EXISTS "promo_video_id" text;
--> statement-breakpoint

ALTER TABLE "batches" ADD COLUMN IF NOT EXISTS "outcomes" jsonb DEFAULT '[]'::jsonb NOT NULL;
--> statement-breakpoint

ALTER TABLE "batches" ADD COLUMN IF NOT EXISTS "requirements" jsonb DEFAULT '[]'::jsonb NOT NULL;
--> statement-breakpoint

ALTER TABLE "batches" ADD COLUMN IF NOT EXISTS "target_audience" jsonb DEFAULT '[]'::jsonb NOT NULL;
--> statement-breakpoint

ALTER TABLE "batches" ADD COLUMN IF NOT EXISTS "skills" jsonb DEFAULT '[]'::jsonb NOT NULL;
--> statement-breakpoint

ALTER TABLE "batches" ADD COLUMN IF NOT EXISTS "faq" jsonb DEFAULT '[]'::jsonb NOT NULL;
--> statement-breakpoint

ALTER TABLE "batches" ADD COLUMN IF NOT EXISTS "estimated_duration_minutes" integer;
--> statement-breakpoint

ALTER TABLE "batches" ALTER COLUMN "start_date" DROP NOT NULL;
--> statement-breakpoint

ALTER TABLE "batches" ALTER COLUMN "end_date" DROP NOT NULL;
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "batches_level_idx" ON "batches" ("level");
