-- Curriculum item types (SPEC-AUTHORING-2, tickets 01, 04, 05).
--
-- ASSIGNMENT becomes a ninth lesson type so project work sits in the curriculum
-- rather than beside it, and lessons gain the id that points at the assignment
-- they own. The assignments module already exists; this is the association it
-- was missing.
--
-- Batch resources already carry lesson_id, but it means "the document lesson
-- this upload became" — every resource mirrors itself into the curriculum. An
-- attachment on an existing item is a different relationship, so it gets its
-- own column rather than overloading that one.

ALTER TYPE "lesson_type" ADD VALUE IF NOT EXISTS 'ASSIGNMENT';
--> statement-breakpoint

ALTER TABLE "lessons" ADD COLUMN IF NOT EXISTS "assignment_id" text;
--> statement-breakpoint

ALTER TABLE "batch_resources" ADD COLUMN IF NOT EXISTS "attached_to_lesson_id" text;
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "batch_resources_attached_idx" ON "batch_resources" ("attached_to_lesson_id");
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
--> statement-breakpoint

-- Rich stems and explanations (SPEC-AUTHORING-2, ticket 03), following the
-- Phase 1 pattern: a rich column beside the text one, which stays as the
-- plain-text projection so existing consumers are untouched.

ALTER TABLE "batch_quiz_questions" ADD COLUMN IF NOT EXISTS "prompt_rich" jsonb;
--> statement-breakpoint

ALTER TABLE "batch_quiz_questions" ADD COLUMN IF NOT EXISTS "explanation_rich" jsonb;
