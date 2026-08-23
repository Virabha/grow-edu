-- Meeting provisioning (SPEC-AUTHORING-4, tickets 01-04).
--
-- external_meeting_ref is whatever the provider calls the thing it created —
-- a Jitsi room name, a Zoom meeting id — so rescheduling and cancelling can
-- act on it without guessing.
--
-- auto_record records what was actually honoured, not what was asked for.
-- Jitsi cannot record without dedicated infrastructure, so a session on Jitsi
-- ends up false here even if the instructor ticked the box, and the interface
-- can tell them the truth rather than implying a recording is coming.

ALTER TABLE "batch_sessions" ADD COLUMN IF NOT EXISTS "external_meeting_ref" text;
--> statement-breakpoint

ALTER TABLE "batch_sessions" ADD COLUMN IF NOT EXISTS "auto_record" boolean DEFAULT false NOT NULL;
