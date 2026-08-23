-- Restores NOT NULL constraints that the Drizzle schema declares but the
-- database had lost. Columns added by the dev-schema sync script arrive
-- nullable, because an existing table cannot gain a NOT NULL column without a
-- default. This migration backfills where a value can be derived and then
-- reinstates the constraint.
--
-- Each ALTER is guarded so the migration is idempotent and so a column that
-- still holds NULLs fails loudly here rather than silently diverging from the
-- schema.

UPDATE "batch_certificates"
SET "verification_code" = replace(gen_random_uuid()::text, '-', '')
WHERE "verification_code" IS NULL;
--> statement-breakpoint

UPDATE "lessons" SET "is_free_preview" = false WHERE "is_free_preview" IS NULL;
--> statement-breakpoint

UPDATE "lessons" SET "status" = 'DRAFT' WHERE "status" IS NULL;
--> statement-breakpoint

ALTER TABLE "lessons" ALTER COLUMN "is_free_preview" SET NOT NULL;
--> statement-breakpoint

ALTER TABLE "lessons" ALTER COLUMN "status" SET NOT NULL;
--> statement-breakpoint

ALTER TABLE "lesson_progress" ALTER COLUMN "user_id" SET NOT NULL;
--> statement-breakpoint

ALTER TABLE "lesson_progress" ALTER COLUMN "batch_id" SET NOT NULL;
--> statement-breakpoint

ALTER TABLE "assignments" ALTER COLUMN "batch_id" SET NOT NULL;
--> statement-breakpoint

ALTER TABLE "batch_certificates" ALTER COLUMN "verification_code" SET NOT NULL;
--> statement-breakpoint

-- Deliberately NOT reinstated here:
--
--   lessons.subject_id
--   video_encoding_jobs.batch_id
--
-- subject_id is a lesson's only parent link, so a NULL means the lesson hangs
-- off no subject and is unreachable through batch -> subject -> lesson. There
-- is nothing to derive it from. On the development database the affected rows
-- were leftover test fixtures with no progress, notes or enrolment referencing
-- them, and video_encoding_jobs rows with a NULL batch_id pointed at exactly
-- those lessons.
--
-- Reinstating these two constraints requires deciding what happens to orphaned
-- lessons, which is a data decision rather than a schema one. Resolve the
-- orphans first, then run 0022.
