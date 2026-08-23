ALTER TYPE "lesson_type" ADD VALUE IF NOT EXISTS 'CODING';
--> statement-breakpoint

DO $$
BEGIN
  IF to_regclass(current_schema() || '.lessons') IS NULL THEN
    RAISE NOTICE 'skipping 0017: table "lessons" is absent';
    RETURN;
  END IF;

  ALTER TABLE lessons ADD COLUMN IF NOT EXISTS problem_id text;

  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
     WHERE schemaname = current_schema() AND indexname = 'lessons_problem_idx'
  ) THEN
    CREATE INDEX lessons_problem_idx ON lessons (problem_id);
  END IF;
END $$;
