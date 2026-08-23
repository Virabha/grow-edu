CREATE TABLE IF NOT EXISTS batch_review_comments (
  organization_id text NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001',
  comment_id      text PRIMARY KEY,
  batch_id        text NOT NULL,
  subject_id      text,
  lesson_id       text,
  body            text NOT NULL,
  author_id       text NOT NULL,
  resolved_at     timestamp,
  resolved_by     text,
  created_at      timestamp NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS batch_review_comments_batch_idx
  ON batch_review_comments (batch_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS batch_review_comments_subject_idx
  ON batch_review_comments (subject_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS batch_review_comments_lesson_idx
  ON batch_review_comments (lesson_id);
