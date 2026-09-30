DELETE FROM "coding_editor_drafts" AS "d"
USING "coding_problem_languages" AS "l"
WHERE "d"."problem_id" = "l"."problem_id"
  AND "d"."language" = "l"."language"
  AND btrim("d"."source_code") = btrim("l"."starter_code")
  AND "l"."starter_code" ~ 'solve[[:space:]]*\('
  AND "l"."starter_code" !~* '(stdin|readFileSync\(0|readAllBytes|ReadToEnd|Console\.In|cin|getchar|readLine|file_get_contents|readDataToEndOfFile|\$\(cat\))';
--> statement-breakpoint

UPDATE "coding_problem_languages"
SET "starter_code" = '',
    "updated_at" = now()
WHERE "starter_code" ~ 'solve[[:space:]]*\('
  AND "starter_code" !~* '(stdin|readFileSync\(0|readAllBytes|ReadToEnd|Console\.In|cin|getchar|readLine|file_get_contents|readDataToEndOfFile|\$\(cat\))';
