CREATE TABLE IF NOT EXISTS "batch_quiz_attempt_grants" (
	"organization_id" text DEFAULT '00000000-0000-0000-0000-000000000001' NOT NULL,
	"grant_id" text PRIMARY KEY NOT NULL,
	"quiz_id" text NOT NULL,
	"user_id" text NOT NULL,
	"extra_attempts" integer DEFAULT 1 NOT NULL,
	"granted_by" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "batch_quiz_attempt_grants_quiz_user_unique" UNIQUE("quiz_id","user_id")
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "batch_quiz_attempt_grants_quiz_idx" ON "batch_quiz_attempt_grants" ("quiz_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "batch_quiz_attempt_grants_user_idx" ON "batch_quiz_attempt_grants" ("user_id");
