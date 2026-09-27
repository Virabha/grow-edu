-- Add columns to batch_sessions for Google Meet recording tracking
ALTER TABLE batch_sessions
  ADD COLUMN IF NOT EXISTS recording_url TEXT,
  ADD COLUMN IF NOT EXISTS recording_storage_size BIGINT,
  ADD COLUMN IF NOT EXISTS recording_duration TEXT,
  ADD COLUMN IF NOT EXISTS recording_retry_attempts INTEGER NOT NULL DEFAULT 0;

-- Add Google OAuth columns to instructor_meeting_credentials for Google Meet support
ALTER TABLE instructor_meeting_credentials
  ADD COLUMN IF NOT EXISTS google_access_token TEXT,
  ADD COLUMN IF NOT EXISTS google_refresh_token TEXT,
  ADD COLUMN IF NOT EXISTS google_token_expires_at TIMESTAMP,
  ADD COLUMN IF NOT EXISTS google_account_id TEXT;

-- Create index for recording retry attempts (used in polling queries)
CREATE INDEX IF NOT EXISTS batch_sessions_recording_retry_attempts_idx
  ON batch_sessions(recording_retry_attempts)
  WHERE recording_url IS NULL;

-- Create index for recording polling (find sessions needing recording upload)
CREATE INDEX IF NOT EXISTS batch_sessions_recording_poll_idx
  ON batch_sessions(updated_at)
  WHERE recording_url IS NULL
    AND live_provider = 'GOOGLE_MEET'
    AND status = 'ENDED';

--> statement-breakpoint
