-- Schema-driven landing page blocks. The field definitions live in code
-- (content-blocks.definitions.ts) exactly like settings groups do; only the
-- edited payload is persisted here, so adding a new block type is a schema
-- definition rather than a table plus controller plus admin page.
CREATE TABLE IF NOT EXISTS "content_blocks" (
  "organization_id" text DEFAULT '00000000-0000-0000-0000-000000000001' NOT NULL,
  "block_id" text PRIMARY KEY NOT NULL,
  "key" text NOT NULL,
  "payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint

CREATE UNIQUE INDEX IF NOT EXISTS "content_blocks_key_key"
  ON "content_blocks" ("organization_id", "key");
