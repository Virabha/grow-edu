-- Blog posts gain a Plate rich-text body alongside the legacy plain-text
-- `content` column, which is kept so existing rows stay readable until they are
-- converted by scripts/migrate-blog-rich.ts.
ALTER TABLE "blog_posts"
  ADD COLUMN IF NOT EXISTS "content_rich" jsonb;
--> statement-breakpoint

-- Many-to-many categories. `blog_posts.category_id` is retained as the primary
-- category (first attached), which keeps breadcrumbs and canonical URLs
-- unambiguous and every existing query working.
CREATE TABLE IF NOT EXISTS "blog_post_categories" (
  "organization_id" text DEFAULT '00000000-0000-0000-0000-000000000001' NOT NULL,
  "post_id" text NOT NULL,
  "category_id" text NOT NULL,
  "display_order" integer DEFAULT 0 NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL,
  CONSTRAINT "blog_post_categories_pkey" PRIMARY KEY ("post_id", "category_id")
);
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "blog_post_categories_category_idx"
  ON "blog_post_categories" ("category_id");
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "blog_post_categories_post_idx"
  ON "blog_post_categories" ("post_id", "display_order");
--> statement-breakpoint

-- Carry every existing single-category assignment into the join table.
INSERT INTO "blog_post_categories" ("organization_id", "post_id", "category_id", "display_order")
SELECT "organization_id", "id", "category_id", 0
FROM "blog_posts"
WHERE "category_id" IS NOT NULL
ON CONFLICT DO NOTHING;
