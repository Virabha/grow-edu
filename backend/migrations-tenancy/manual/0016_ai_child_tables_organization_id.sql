DO $$
DECLARE
  target text;
BEGIN
  FOREACH target IN ARRAY ARRAY['ai_batch_items', 'ai_project_suggested_scores']
  LOOP
    IF to_regclass(current_schema() || '.' || target) IS NULL THEN
      RAISE NOTICE 'skipping 0016: table "%" is absent', target;
      CONTINUE;
    END IF;

    EXECUTE format(
      'ALTER TABLE %I ADD COLUMN IF NOT EXISTS organization_id text NOT NULL DEFAULT %L',
      target,
      '00000000-0000-0000-0000-000000000001'
    );
  END LOOP;
END $$;
