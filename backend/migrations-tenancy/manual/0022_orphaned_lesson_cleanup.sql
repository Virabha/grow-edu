-- Resolves the two constraints 0021 deliberately left alone.
--
-- lessons.subject_id is a lesson's only parent link. A NULL there means the
-- lesson hangs off no subject and cannot be reached through
-- batch -> subject -> lesson, so it is invisible in every surface. Nothing in
-- the row can derive the missing subject, so the orphan has to be resolved as
-- data before the constraint can return.
--
-- video_encoding_jobs.batch_id is derivable in principle via the job's lesson,
-- but every affected job pointed at one of those orphaned lessons, so it is
-- resolved by the same cleanup.
--
-- Rows are copied to backup tables before deletion so this is reversible. Drop
-- the backups once you are satisfied:
--   DROP TABLE orphaned_lessons_backup;
--   DROP TABLE orphaned_video_jobs_backup;

CREATE TABLE IF NOT EXISTS "orphaned_lessons_backup" AS
SELECT * FROM "lessons" WHERE "subject_id" IS NULL;
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "orphaned_video_jobs_backup" AS
SELECT * FROM "video_encoding_jobs" WHERE "batch_id" IS NULL;
--> statement-breakpoint

DELETE FROM "video_encoding_jobs" WHERE "batch_id" IS NULL;
--> statement-breakpoint

DELETE FROM "lessons" WHERE "subject_id" IS NULL;
--> statement-breakpoint

ALTER TABLE "lessons" ALTER COLUMN "subject_id" SET NOT NULL;
--> statement-breakpoint

ALTER TABLE "video_encoding_jobs" ALTER COLUMN "batch_id" SET NOT NULL;
