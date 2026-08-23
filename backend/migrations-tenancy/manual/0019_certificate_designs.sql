CREATE TABLE IF NOT EXISTS certificate_designs (
  organization_id text NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001',
  design_id       text PRIMARY KEY,
  name            text NOT NULL,
  description     text NOT NULL DEFAULT '',
  preset_key      text,
  design          jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_default      boolean NOT NULL DEFAULT false,
  is_archived     boolean NOT NULL DEFAULT false,
  created_by      text,
  created_at      timestamp NOT NULL DEFAULT now(),
  updated_at      timestamp NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS certificate_designs_name_key
  ON certificate_designs (organization_id, name);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS certificate_designs_default_idx
  ON certificate_designs (is_default);
--> statement-breakpoint

DO $$
BEGIN
  IF to_regclass(current_schema() || '.batches') IS NULL THEN
    RAISE NOTICE 'skipping 0019: table "batches" is absent';
    RETURN;
  END IF;

  ALTER TABLE batches ADD COLUMN IF NOT EXISTS certificate_design_id text;
END $$;
