-- Admin-managed course taxonomy: languages and levels.
--
-- course_languages already exists in some databases but is in no migration,
-- so it is created here with a guard to make it reproducible from scratch.
--
-- Levels become rows rather than an enum so an admin can add one without a
-- deploy. batches.level_id points at the chosen row; batches.level_key is left
-- alone because the recommendation service matches it against a learner's
-- profile level and repurposing it would silently change who gets recommended
-- what.
--
-- Both tables are seeded, because an empty dropdown reads as a broken form
-- rather than as an invitation to add something.

CREATE TABLE IF NOT EXISTS "course_languages" (
  "organization_id" text DEFAULT '00000000-0000-0000-0000-000000000001' NOT NULL,
  "id" text PRIMARY KEY NOT NULL,
  "name" text NOT NULL,
  "code" text NOT NULL,
  "display_order" integer DEFAULT 0 NOT NULL,
  "is_active" boolean DEFAULT true NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint

CREATE UNIQUE INDEX IF NOT EXISTS "course_languages_code_unique" ON "course_languages" ("code");
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "course_levels" (
  "organization_id" text DEFAULT '00000000-0000-0000-0000-000000000001' NOT NULL,
  "id" text PRIMARY KEY NOT NULL,
  "name" text NOT NULL,
  "code" text NOT NULL,
  "description" text,
  "display_order" integer DEFAULT 0 NOT NULL,
  "is_active" boolean DEFAULT true NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint

CREATE UNIQUE INDEX IF NOT EXISTS "course_levels_code_unique" ON "course_levels" ("code");
--> statement-breakpoint

ALTER TABLE "batches" ADD COLUMN IF NOT EXISTS "level_id" text;
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "batches_level_id_idx" ON "batches" ("level_id");
--> statement-breakpoint

INSERT INTO "course_languages" ("id", "name", "code", "display_order")
VALUES
  (gen_random_uuid()::text, 'English', 'en', 1),
  (gen_random_uuid()::text, 'Hindi', 'hi', 2),
  (gen_random_uuid()::text, 'Telugu', 'te', 3),
  (gen_random_uuid()::text, 'Tamil', 'ta', 4),
  (gen_random_uuid()::text, 'Kannada', 'kn', 5),
  (gen_random_uuid()::text, 'Malayalam', 'ml', 6),
  (gen_random_uuid()::text, 'Bengali', 'bn', 7),
  (gen_random_uuid()::text, 'Marathi', 'mr', 8)
ON CONFLICT ("code") DO NOTHING;
--> statement-breakpoint

INSERT INTO "course_levels" ("id", "name", "code", "description", "display_order")
VALUES
  (gen_random_uuid()::text, 'Beginner', 'BEGINNER', 'No prior knowledge assumed', 1),
  (gen_random_uuid()::text, 'Intermediate', 'INTERMEDIATE', 'Assumes the basics', 2),
  (gen_random_uuid()::text, 'Advanced', 'ADVANCED', 'For people already working in the area', 3),
  (gen_random_uuid()::text, 'All levels', 'ALL_LEVELS', 'Useful whatever you already know', 4)
ON CONFLICT ("code") DO NOTHING;
