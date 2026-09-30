CREATE TABLE IF NOT EXISTS "invitations" (
  "organization_id" text DEFAULT '00000000-0000-0000-0000-000000000001' NOT NULL,
  "invitation_id" text PRIMARY KEY NOT NULL,
  "email" text NOT NULL,
  "batch_id" text NOT NULL,
  "invited_by" text NOT NULL,
  "role" "user_role" DEFAULT 'LEARNER' NOT NULL,
  "status" text DEFAULT 'PENDING' NOT NULL,
  "token_hash" text NOT NULL,
  "expires_at" timestamp NOT NULL,
  "last_sent_at" timestamp,
  "accepted_at" timestamp,
  "revoked_at" timestamp,
  "accepted_user_id" text,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "invitations_email_idx" ON "invitations" ("email");
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "invitations_token_hash_idx" ON "invitations" ("token_hash");
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "invitations_batch_idx" ON "invitations" ("batch_id");
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "invitations_status_idx" ON "invitations" ("status");
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "invitations_invited_by_idx" ON "invitations" ("invited_by");
--> statement-breakpoint

CREATE UNIQUE INDEX IF NOT EXISTS "invitations_batch_email_pending_key"
  ON "invitations" ("batch_id", "email")
  WHERE "status" = 'PENDING';
