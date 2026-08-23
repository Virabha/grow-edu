-- Publishing, certificates and scheduling (SPEC-AUTHORING-3).
--
-- A course states whether it awards a certificate. When it does, approval is
-- refused until a template is chosen, so nobody discovers the omission after
-- learners have finished. The flag is separate from the design id because
-- "awards nothing" and "awards something, not chosen yet" are different states.
--
-- scheduled_publish_at holds a launch time for an approved course. Publication
-- itself runs as a job; this is only the intent.

ALTER TABLE "batches" ADD COLUMN IF NOT EXISTS "awards_certificate" boolean DEFAULT false NOT NULL;
--> statement-breakpoint

ALTER TABLE "batches" ADD COLUMN IF NOT EXISTS "scheduled_publish_at" timestamp;
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "batches_scheduled_publish_idx" ON "batches" ("scheduled_publish_at");
