-- The doubt loop (SPEC-AUTHORING-4, tickets 07-08).
--
-- answered_at records when an instructor last answered, which is what the
-- seven-day auto-close measures from. It is cleared whenever the thread
-- reopens, so a learner replying resets the clock rather than the doubt
-- closing under them while they are still waiting.

ALTER TABLE "batch_doubts" ADD COLUMN IF NOT EXISTS "answered_at" timestamp;
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "batch_doubts_answered_idx" ON "batch_doubts" ("status", "answered_at");
