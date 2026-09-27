-- Replace Google OAuth columns with Composio connection ID
-- Composio handles all OAuth flows and token management

ALTER TABLE instructor_meeting_credentials
  DROP COLUMN IF EXISTS google_access_token,
  DROP COLUMN IF EXISTS google_refresh_token,
  DROP COLUMN IF EXISTS google_token_expires_at,
  DROP COLUMN IF EXISTS google_account_id,
  ADD COLUMN IF NOT EXISTS composio_connection_id TEXT;

-- Create index for efficient connection lookups
CREATE INDEX IF NOT EXISTS instructor_meeting_credentials_composio_idx
  ON instructor_meeting_credentials(composio_connection_id)
  WHERE composio_connection_id IS NOT NULL;

--> statement-breakpoint
