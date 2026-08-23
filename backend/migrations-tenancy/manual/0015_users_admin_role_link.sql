DO $$
BEGIN
  IF to_regclass(current_schema() || '.users') IS NULL THEN
    RAISE NOTICE 'skipping 0015: table "users" is absent';
    RETURN;
  END IF;

  ALTER TABLE users ADD COLUMN IF NOT EXISTS admin_role_id text;

  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
     WHERE schemaname = current_schema() AND indexname = 'users_admin_role_idx'
  ) THEN
    CREATE INDEX users_admin_role_idx ON users (admin_role_id);
  END IF;
END $$;
