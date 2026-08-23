-- Curriculum item types (SPEC-AUTHORING-2, tickets 01, 04, 05).
--
-- ASSIGNMENT becomes a ninth lesson type so project work sits in the curriculum
-- rather than beside it, and lessons gain the id that points at the assignment
-- they own. The assignments module already exists; this is the association it
-- was missing.
--
-- Batch resources already carry a lesson association; only the index it needs
-- to be filtered by is missing.

ALTER TYPE "lesson_type" ADD VALUE IF NOT EXISTS 'ASSIGNMENT';
--> statement-breakpoint

ALTER TABLE "lessons" ADD COLUMN IF NOT EXISTS "assignment_id" text;
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "batch_resources_lesson_idx" ON "batch_resources" ("lesson_id");
--> statement-breakpoint

-- Three further auto-graded question types (SPEC-AUTHORING-2, ticket 02), and
-- the flag that decides whether a partly-correct multi-answer selection scores.
-- Essay, matching and ordering are deliberately absent: they need a manual
-- grading queue, which is a feature in its own right.

ALTER TYPE "batch_quiz_question_type" ADD VALUE IF NOT EXISTS 'TRUE_FALSE';
--> statement-breakpoint

ALTER TYPE "batch_quiz_question_type" ADD VALUE IF NOT EXISTS 'SHORT_ANSWER';
--> statement-breakpoint

ALTER TYPE "batch_quiz_question_type" ADD VALUE IF NOT EXISTS 'FILL_BLANK';
--> statement-breakpoint

ALTER TABLE "batch_quiz_questions" ADD COLUMN IF NOT EXISTS "allow_partial_credit" boolean DEFAULT false NOT NULL;
