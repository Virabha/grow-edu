CREATE TABLE IF NOT EXISTS batch_quiz_attempt_grants (
  organization_id text NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001',
  grant_id        text PRIMARY KEY,
  quiz_id         text NOT NULL,
  user_id         text NOT NULL,
  extra_attempts  integer NOT NULL DEFAULT 1,
  granted_by      text NOT NULL,
  created_at      timestamp NOT NULL DEFAULT now(),
  updated_at      timestamp NOT NULL DEFAULT now(),
  CONSTRAINT batch_quiz_attempt_grants_quiz_user_unique UNIQUE (quiz_id, user_id)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS batch_quiz_attempt_grants_quiz_idx ON batch_quiz_attempt_grants (quiz_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS batch_quiz_attempt_grants_user_idx ON batch_quiz_attempt_grants (user_id);
--> statement-breakpoint
SELECT apply_tenant_rls('batch_quiz_attempt_grants');
