DO $$
BEGIN
  IF to_regclass(current_schema() || '.lesson_progress') IS NULL THEN
    RAISE NOTICE 'skipping 0012: table "lesson_progress" is absent';
    RETURN;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
     WHERE table_schema = current_schema()
       AND table_name = 'lesson_progress'
       AND column_name = 'course_progress_id'
       AND is_nullable = 'NO'
  ) THEN
    ALTER TABLE lesson_progress ALTER COLUMN course_progress_id DROP NOT NULL;
  END IF;

  IF EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = (current_schema() || '.lesson_progress')::regclass
       AND conname = 'lesson_progress_progress_lesson_unique'
  ) THEN
    ALTER TABLE lesson_progress
      DROP CONSTRAINT lesson_progress_progress_lesson_unique;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = (current_schema() || '.lesson_progress')::regclass
       AND conname = 'lesson_progress_user_lesson_unique'
  ) THEN
    ALTER TABLE lesson_progress
      ADD CONSTRAINT lesson_progress_user_lesson_unique UNIQUE (user_id, lesson_id);
  END IF;
END $$;
