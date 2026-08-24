-- Zoom OAuth (SPEC-AUTHORING-4, ticket 03).
--
-- An instructor connects their own Zoom account, so the tokens live against
-- the user rather than the platform. They are never returned in a response —
-- the connection is reported as connected-or-not, the same pattern the
-- existing client id and secret already use.

ALTER TABLE "instructor_meeting_credentials" ADD COLUMN IF NOT EXISTS "zoom_access_token" text;
--> statement-breakpoint

ALTER TABLE "instructor_meeting_credentials" ADD COLUMN IF NOT EXISTS "zoom_refresh_token" text;
--> statement-breakpoint

ALTER TABLE "instructor_meeting_credentials" ADD COLUMN IF NOT EXISTS "zoom_token_expires_at" timestamp;
--> statement-breakpoint

ALTER TABLE "instructor_meeting_credentials" ADD COLUMN IF NOT EXISTS "zoom_account_id" text;
