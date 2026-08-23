DO $$
BEGIN
  IF to_regclass(current_schema() || '.ai_doubt_answers') IS NULL THEN
    RAISE NOTICE 'skipping 0010: table "ai_doubt_answers" is absent';
    RETURN;
  END IF;

  ALTER TABLE ai_doubt_answers
    ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'AI';

  ALTER TABLE ai_doubt_answers
    ADD COLUMN IF NOT EXISTS topic_id text;
END $$;
