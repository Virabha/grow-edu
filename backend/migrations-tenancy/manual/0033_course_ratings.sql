-- Course ratings and reviews.
--
-- One review per learner per course, enforced by a unique constraint rather
-- than by checking first — two tabs open would otherwise both pass the check.
--
-- Reviews are published by default and hidden by moderation rather than
-- approved into existence: a queue nobody works means no course ever shows a
-- review, which is worse than the occasional bad one being visible for an hour.
-- hidden_reason records why, so moderation is answerable.

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE t.typname = 'course_rating_status' AND n.nspname = current_schema()
  ) THEN
    CREATE TYPE "course_rating_status" AS ENUM ('PUBLISHED', 'HIDDEN');
  END IF;
END
$$;
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "course_ratings" (
  "organization_id" text DEFAULT '00000000-0000-0000-0000-000000000001' NOT NULL,
  "rating_id" text PRIMARY KEY NOT NULL,
  "batch_id" text NOT NULL,
  "user_id" text NOT NULL,
  "rating" integer NOT NULL,
  "title" text,
  "body" text,
  "status" "course_rating_status" DEFAULT 'PUBLISHED' NOT NULL,
  "hidden_by" text,
  "hidden_reason" text,
  "instructor_reply" text,
  "replied_by" text,
  "replied_at" timestamp,
  "is_deleted" boolean DEFAULT false NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint

CREATE UNIQUE INDEX IF NOT EXISTS "course_ratings_batch_user_unique" ON "course_ratings" ("batch_id", "user_id");
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "course_ratings_batch_idx" ON "course_ratings" ("batch_id", "status", "created_at");
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "course_ratings_rating_idx" ON "course_ratings" ("rating");
