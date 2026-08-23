ALTER TYPE "notification_type" ADD VALUE IF NOT EXISTS 'COURSE_REVIEW_REQUESTED';
--> statement-breakpoint
ALTER TYPE "notification_type" ADD VALUE IF NOT EXISTS 'COURSE_APPROVED';
--> statement-breakpoint
ALTER TYPE "notification_type" ADD VALUE IF NOT EXISTS 'COURSE_CHANGES_REQUESTED';
--> statement-breakpoint

DO $$ BEGIN
  CREATE TYPE "batch_review_state" AS ENUM('DRAFT', 'PENDING_REVIEW', 'CHANGES_REQUESTED', 'APPROVED');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
  CREATE TYPE "batch_review_event" AS ENUM('SUBMITTED', 'APPROVED', 'CHANGES_REQUESTED', 'WITHDRAWN', 'PUBLISHED', 'UNPUBLISHED', 'ACTIVATED', 'DEACTIVATED');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint

DO $$
BEGIN
  IF to_regclass(current_schema() || '.batches') IS NULL THEN
    RAISE NOTICE 'skipping 0018: table "batches" is absent';
    RETURN;
  END IF;

  ALTER TABLE batches ADD COLUMN IF NOT EXISTS review_state "batch_review_state" NOT NULL DEFAULT 'DRAFT';
  ALTER TABLE batches ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;
  ALTER TABLE batches ADD COLUMN IF NOT EXISTS submitted_by text;
  ALTER TABLE batches ADD COLUMN IF NOT EXISTS submitted_at timestamp;
  ALTER TABLE batches ADD COLUMN IF NOT EXISTS reviewed_by text;
  ALTER TABLE batches ADD COLUMN IF NOT EXISTS reviewed_at timestamp;
  ALTER TABLE batches ADD COLUMN IF NOT EXISTS review_notes text;

  UPDATE batches
     SET review_state = 'APPROVED'
   WHERE published_at IS NOT NULL
     AND review_state = 'DRAFT';

  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
     WHERE schemaname = current_schema() AND indexname = 'batches_review_state_idx'
  ) THEN
    CREATE INDEX batches_review_state_idx ON batches (review_state);
  END IF;
END $$;
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS batch_reviewers (
  organization_id    text NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001',
  batch_reviewer_id  text PRIMARY KEY,
  batch_id           text NOT NULL,
  reviewer_id        text NOT NULL,
  assigned_by        text NOT NULL,
  created_at         timestamp NOT NULL DEFAULT now(),
  CONSTRAINT batch_reviewers_batch_reviewer_unique UNIQUE (batch_id, reviewer_id)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS batch_reviewers_batch_idx ON batch_reviewers (batch_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS batch_reviewers_reviewer_idx ON batch_reviewers (reviewer_id);
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS batch_review_events (
  organization_id  text NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001',
  review_event_id  text PRIMARY KEY,
  batch_id         text NOT NULL,
  event            "batch_review_event" NOT NULL,
  actor_id         text NOT NULL,
  notes            text,
  created_at       timestamp NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS batch_review_events_batch_idx ON batch_review_events (batch_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS batch_review_events_created_idx ON batch_review_events (created_at);
