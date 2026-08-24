ALTER TABLE "batches"
  ADD COLUMN IF NOT EXISTS "self_hosted_meetings" boolean DEFAULT false NOT NULL;
