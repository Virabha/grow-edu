DO $$
BEGIN
  IF to_regclass(current_schema() || '.assignments') IS NOT NULL
     AND EXISTS (
       SELECT 1 FROM information_schema.columns
        WHERE table_schema = current_schema()
          AND table_name = 'assignments'
          AND column_name = 'course_id'
          AND is_nullable = 'NO'
     ) THEN
    ALTER TABLE assignments ALTER COLUMN course_id DROP NOT NULL;
  END IF;
END $$;
--> statement-breakpoint

DO $$
BEGIN
  IF to_regclass(current_schema() || '.retention_cohort_rows') IS NOT NULL THEN
    ALTER TABLE retention_cohort_rows ADD COLUMN IF NOT EXISTS company_id text;
  END IF;
END $$;
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS mentor_session_links (
  organization_id text NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001',
  link_id         text PRIMARY KEY,
  session_id      text NOT NULL,
  assignment_id   text NOT NULL,
  mentor_id       text NOT NULL,
  student_id      text NOT NULL,
  path_id         text NOT NULL,
  created_at      timestamp NOT NULL,
  CONSTRAINT mentor_session_links_session_unique UNIQUE (session_id)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS mentor_session_links_assignment_idx ON mentor_session_links (assignment_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS mentor_session_links_student_idx ON mentor_session_links (student_id);
