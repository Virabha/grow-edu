ALTER TABLE "batch_sessions"
  ADD COLUMN IF NOT EXISTS "recording_recon_attempts" integer DEFAULT 0 NOT NULL,
  ADD COLUMN IF NOT EXISTS "recording_given_up" boolean DEFAULT false NOT NULL;
