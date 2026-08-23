-- Expand half of the content-format refactor (SPEC-AUTHORING-1, tickets 08-10).
--
-- Adds the rich-document column beside every existing content-block column.
-- Nothing is removed and nothing is rewritten here: both forms coexist so that
-- every existing reader keeps working while the rows are converted in batches.
-- The contract half — dropping the block columns — is Phase 2, once the editors
-- that write them have been replaced.
--
-- Backfill is not expressible in SQL; scripts/migrate-content-blocks.ts runs the
-- same conversion the application uses, and is idempotent.

ALTER TABLE "rich_lesson_content" ADD COLUMN IF NOT EXISTS "blocks_rich" jsonb;
--> statement-breakpoint

ALTER TABLE "coding_problems" ADD COLUMN IF NOT EXISTS "statement_rich" jsonb;
--> statement-breakpoint

ALTER TABLE "coding_problems" ADD COLUMN IF NOT EXISTS "constraints_rich" jsonb;
--> statement-breakpoint

ALTER TABLE "coding_editorials" ADD COLUMN IF NOT EXISTS "body_rich" jsonb;
