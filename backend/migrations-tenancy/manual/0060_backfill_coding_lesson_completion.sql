INSERT INTO "lesson_progress" (
  "lesson_progress_id",
  "user_id",
  "lesson_id",
  "batch_id",
  "completed",
  "completed_at",
  "last_accessed",
  "updated_at"
)
SELECT
  gen_random_uuid()::text,
  solved."user_id",
  solved."lesson_id",
  solved."batch_id",
  true,
  solved."solved_at",
  solved."solved_at",
  now()
FROM (
  SELECT DISTINCT ON (r."user_id", l."lesson_id")
    r."user_id",
    l."lesson_id",
    bs."batch_id",
    coalesce(r."completed_at", r."queued_at") AS "solved_at"
  FROM "coding_runs" r
  JOIN "lessons" l
    ON l."problem_id" = r."problem_id"
   AND l."type" = 'CODING'
   AND l."is_deleted" = false
  JOIN "batch_subjects" bs
    ON bs."subject_id" = l."subject_id"
  JOIN "batch_enrollments" e
    ON e."batch_id" = bs."batch_id"
   AND e."user_id" = r."user_id"
  WHERE r."kind" = 'JUDGE_SUBMISSION'
    AND r."verdict" = 'ACCEPTED'
  ORDER BY r."user_id", l."lesson_id", coalesce(r."completed_at", r."queued_at") ASC
) AS solved
ON CONFLICT ("user_id", "lesson_id") DO UPDATE
SET "completed" = true,
    "completed_at" = coalesce("lesson_progress"."completed_at", EXCLUDED."completed_at"),
    "updated_at" = now()
WHERE "lesson_progress"."completed" = false;
--> statement-breakpoint

INSERT INTO "lesson_progress" (
  "lesson_progress_id",
  "user_id",
  "lesson_id",
  "batch_id",
  "completed",
  "completed_at",
  "last_accessed",
  "updated_at"
)
SELECT
  gen_random_uuid()::text,
  solved."user_id",
  solved."lesson_id",
  solved."batch_id",
  true,
  solved."solved_at",
  solved."solved_at",
  now()
FROM (
  SELECT DISTINCT ON (f."user_id", l."lesson_id")
    f."user_id",
    l."lesson_id",
    bs."batch_id",
    f."created_at" AS "solved_at"
  FROM "coding_frontend_results" f
  JOIN "lessons" l
    ON l."problem_id" = f."problem_id"
   AND l."type" = 'CODING'
   AND l."is_deleted" = false
  JOIN "batch_subjects" bs
    ON bs."subject_id" = l."subject_id"
  JOIN "batch_enrollments" e
    ON e."batch_id" = bs."batch_id"
   AND e."user_id" = f."user_id"
  WHERE f."passed" = true
  ORDER BY f."user_id", l."lesson_id", f."created_at" ASC
) AS solved
ON CONFLICT ("user_id", "lesson_id") DO UPDATE
SET "completed" = true,
    "completed_at" = coalesce("lesson_progress"."completed_at", EXCLUDED."completed_at"),
    "updated_at" = now()
WHERE "lesson_progress"."completed" = false;
