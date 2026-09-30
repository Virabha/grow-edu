CREATE TABLE IF NOT EXISTS "corporate_seat_batch_grants" (
  "organization_id" text DEFAULT '00000000-0000-0000-0000-000000000001' NOT NULL,
  "grant_id" text PRIMARY KEY NOT NULL,
  "contract_id" text NOT NULL,
  "batch_id" text NOT NULL,
  "user_id" text NOT NULL,
  "is_baseline" boolean DEFAULT false NOT NULL,
  "prior_status" "batch_enrollment_status",
  "prior_source" "batch_enrollment_source",
  "prior_access_ends_at" timestamp,
  "granted_at" timestamp DEFAULT now() NOT NULL,
  "revoked_at" timestamp
);
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "corporate_seat_batch_grants_contract_user_idx"
  ON "corporate_seat_batch_grants" ("contract_id", "user_id");
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "corporate_seat_batch_grants_user_batch_idx"
  ON "corporate_seat_batch_grants" ("user_id", "batch_id");
--> statement-breakpoint

CREATE UNIQUE INDEX IF NOT EXISTS "corporate_seat_batch_grants_live_key"
  ON "corporate_seat_batch_grants" ("contract_id", "batch_id", "user_id")
  WHERE "revoked_at" IS NULL;
--> statement-breakpoint

INSERT INTO "corporate_seat_batch_grants" (
  "organization_id",
  "grant_id",
  "contract_id",
  "batch_id",
  "user_id",
  "is_baseline",
  "prior_status",
  "prior_source",
  "prior_access_ends_at",
  "granted_at"
)
SELECT
  g."organization_id",
  gen_random_uuid()::text,
  g."contract_id",
  g."batch_id",
  g."user_id",
  g."rn" = 1,
  CASE WHEN g."rn" = 1 AND g."source" <> 'CORPORATE_SEAT' THEN g."status" END,
  CASE WHEN g."rn" = 1 AND g."source" <> 'CORPORATE_SEAT' THEN g."source" END,
  CASE WHEN g."rn" = 1 AND g."source" <> 'CORPORATE_SEAT' THEN g."access_ends_at" END,
  g."claimed_at"
FROM (
  SELECT
    s."organization_id",
    s."contract_id",
    s."user_id",
    s."claimed_at",
    ccb."batch_id",
    be."status",
    be."source",
    be."access_ends_at",
    row_number() OVER (
      PARTITION BY s."user_id", ccb."batch_id"
      ORDER BY s."claimed_at", s."seat_id"
    ) AS "rn"
  FROM "corporate_seats" s
  JOIN "corporate_contract_batches" ccb
    ON ccb."contract_id" = s."contract_id"
  JOIN "batch_enrollments" be
    ON be."user_id" = s."user_id"
   AND be."batch_id" = ccb."batch_id"
  WHERE s."released_at" IS NULL
) g
ON CONFLICT DO NOTHING;
