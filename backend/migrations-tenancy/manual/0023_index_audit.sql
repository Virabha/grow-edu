-- Index audit: adds the four indexes that were genuinely absent after scanning
-- every eq() / inArray() lookup in src/**/*.service.ts against the existing
-- index and unique-constraint declarations in src/database/schema/*.ts.
--
-- Each index is justified by a concrete query path noted in the comment above
-- it. Columns already covered as a primary key, the first column of a composite
-- index, or a unique constraint are omitted — they were already served.
--
-- Every statement uses CREATE INDEX IF NOT EXISTS so this migration is safe to
-- re-run.

-- batch_attendance.batch_id
--
-- batch-reporting.service.ts issues  WHERE batch_id = $1  (no user_id filter)
-- to aggregate attendance counts per session for an entire batch. The existing
-- session_idx and user_idx do not serve a batch_id-only predicate, so the
-- planner falls back to a sequential scan of batch_attendance.
CREATE INDEX IF NOT EXISTS "batch_attendance_batch_idx"
    ON "batch_attendance" ("batch_id");
--> statement-breakpoint

-- users.company_id
--
-- companies.service.ts, broadcast.service.ts, funnel.service.ts,
-- report-builder.service.ts, and users.service.ts all filter the users table
-- with  WHERE company_id = $1  as the sole selective predicate. The table grows
-- with every new user; without this index those queries are full scans.
CREATE INDEX IF NOT EXISTS "users_company_id_idx"
    ON "users" ("company_id");
--> statement-breakpoint

-- path_stage_progress.path_id
--
-- path-progress.service.ts: allStudentsProgress(pathId) fetches every row for
-- a path without a user_id filter. The existing user_path_idx covers
-- (user_id, path_id) so path_id as a standalone predicate requires a seq scan.
-- path-certificate-issuance.service.ts issues the same pattern per issuance.
CREATE INDEX IF NOT EXISTS "path_stage_progress_path_idx"
    ON "path_stage_progress" ("path_id");
--> statement-breakpoint

-- path_stage_prerequisites.path_id
--
-- path-enrolment.service.ts, path-progress.service.ts, and path-stages.service.ts
-- all query  WHERE path_id = $1  (sometimes also filtering stageId) to resolve
-- prerequisite chains on every stage unlock and enrolment check. The existing
-- stage_idx covers stageId only; pathId has no index.
CREATE INDEX IF NOT EXISTS "path_stage_prerequisites_path_idx"
    ON "path_stage_prerequisites" ("path_id");
