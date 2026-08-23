DO $$
BEGIN
  IF to_regclass(current_schema() || '.lessons') IS NULL THEN
    RAISE NOTICE 'skipping 0009: table "lessons" is absent';
    RETURN;
  END IF;

  IF EXISTS (
    SELECT 1
      FROM information_schema.columns
     WHERE table_schema = current_schema()
       AND table_name = 'lessons'
       AND column_name = 'section_id'
       AND is_nullable = 'NO'
  ) THEN
    ALTER TABLE lessons ALTER COLUMN section_id DROP NOT NULL;
  END IF;
END $$;

DO $$
BEGIN
  IF to_regclass(current_schema() || '.video_encoding_jobs') IS NULL THEN
    RAISE NOTICE 'skipping: table "video_encoding_jobs" is absent';
    RETURN;
  END IF;

  IF EXISTS (
    SELECT 1
      FROM information_schema.columns
     WHERE table_schema = current_schema()
       AND table_name = 'video_encoding_jobs'
       AND column_name = 'course_id'
       AND is_nullable = 'NO'
  ) THEN
    ALTER TABLE video_encoding_jobs ALTER COLUMN course_id DROP NOT NULL;
  END IF;
END $$;
