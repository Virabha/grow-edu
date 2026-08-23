DO $$
BEGIN
  IF to_regclass(current_schema() || '.coding_runs') IS NULL THEN
    RAISE NOTICE 'skipping 0021: table "coding_runs" is absent';
    RETURN;
  END IF;

  ALTER TABLE coding_runs ADD COLUMN IF NOT EXISTS attempts integer NOT NULL DEFAULT 0;
  ALTER TABLE coding_runs ADD COLUMN IF NOT EXISTS next_attempt_at timestamp;

  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
     WHERE schemaname = current_schema()
       AND indexname = 'coding_runs_next_attempt_idx'
  ) THEN
    CREATE INDEX coding_runs_next_attempt_idx
      ON coding_runs (status, next_attempt_at, queued_at);
  END IF;
END $$;
