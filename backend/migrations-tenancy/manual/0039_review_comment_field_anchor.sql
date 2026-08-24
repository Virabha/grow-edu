ALTER TABLE batch_review_comments
  ADD COLUMN IF NOT EXISTS field_name text;

CREATE INDEX IF NOT EXISTS batch_review_comments_field_idx
  ON batch_review_comments (field_name)
  WHERE field_name IS NOT NULL;
