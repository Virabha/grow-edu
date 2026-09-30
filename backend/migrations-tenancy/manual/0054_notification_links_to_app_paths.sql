DO $$
BEGIN
  IF to_regclass('public.notifications') IS NOT NULL THEN
    UPDATE "notifications"
    SET "link" = '/instructor/courses/' || substring("link" FROM 13) || '/edit'
    WHERE "link" LIKE 'course-edit:%'
      AND substring("link" FROM 13) ~ '^[A-Za-z0-9._~-]+$';
  END IF;
END $$;
--> statement-breakpoint

DO $$
BEGIN
  IF to_regclass('public.notifications') IS NOT NULL THEN
    UPDATE "notifications"
    SET "link" = NULL
    WHERE "link" IS NOT NULL
      AND "link" !~* '^https://[^/]'
      AND ("link" NOT LIKE '/%' OR "link" LIKE '//%');
  END IF;
END $$;
--> statement-breakpoint

DO $$
BEGIN
  IF to_regclass('public.broadcasts') IS NOT NULL THEN
    UPDATE "broadcasts"
    SET "link" = '/instructor/courses/' || substring("link" FROM 13) || '/edit'
    WHERE "link" LIKE 'course-edit:%'
      AND substring("link" FROM 13) ~ '^[A-Za-z0-9._~-]+$';
  END IF;
END $$;
--> statement-breakpoint

DO $$
BEGIN
  IF to_regclass('public.broadcasts') IS NOT NULL THEN
    UPDATE "broadcasts"
    SET "link" = NULL
    WHERE "link" IS NOT NULL
      AND "link" !~* '^https://[^/]'
      AND ("link" NOT LIKE '/%' OR "link" LIKE '//%');
  END IF;
END $$;
