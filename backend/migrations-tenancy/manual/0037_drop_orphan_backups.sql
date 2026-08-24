-- Retires the backup tables 0022 created, as that migration instructed once the
-- cleanup was confirmed. They were produced by CREATE TABLE AS SELECT, which
-- copies column types but not their NOT NULL constraints, so both carried a
-- nullable organization_id and were the only two tables in the schema violating
-- the platform-wide scoping invariant asserted by organization-scoping.int-spec.
--
-- The orphan cleanup they guarded has been applied and verified, so the copies
-- no longer protect anything. In a freshly created schema they are always empty,
-- because 0022 selects them out of tables that are themselves empty.

DROP TABLE IF EXISTS "orphaned_lessons_backup";
--> statement-breakpoint

DROP TABLE IF EXISTS "orphaned_video_jobs_backup";
