# Google Meet Integration Implementation Summary

## ✅ What's Been Implemented

### 1. GoogleMeetProvider (`src/batches/scheduling/google-meet.provider.ts`)
- Implements the `MeetingProvider` interface
- Methods: `provision()`, `reschedule()`, `cancel()`, `canRecord()`
- Integrates with Composio API for Google Calendar operations
- Supports automatic recording via Google Meet's built-in feature

### 2. ComposioService (`src/common/composio.service.ts`)
- REST client for Composio API
- Methods:
  - `createCalendarEventWithMeet()` - Creates calendar event with Meet link
  - `updateCalendarEventWithMeet()` - Reschedules meeting
  - `deleteCalendarEvent()` - Cancels meeting
- Error handling and logging

### 3. UserGoogleConnectionService (`src/users/google-connection.service.ts`)
- Manages Google OAuth tokens for users
- Methods:
  - `storeTokens()` - Save access + refresh tokens
  - `getAccessToken()` - Retrieve token with auto-refresh
  - `refreshAccessToken()` - OAuth token refresh logic
- Handles token expiration and refresh

### 4. GoogleDriveRecordingWatcherService (`src/batches/scheduling/google-drive-recording-watcher.service.ts`)
- Background polling service for recordings
- Monitors for Google Meet recordings in Google Drive
- Implements retry logic (5 attempts max)
- Sends email notifications on failures
- Polls every 5 minutes (configurable)

### 5. Recording Upload Endpoint
- Route: `PATCH /api/batches/{batchId}/sessions/{sessionId}/recording`
- DTO: `RecordingUploadDto`
- Receives Bunny CDN URL from Composio workflow
- Updates database with recording metadata

### 6. CompositeMeetingProvider Update
- Added GoogleMeetProvider to provider delegation
- Automatically routes GOOGLE_MEET provider requests

### 7. Documentation
- `COMPOSIO_WORKFLOW_SETUP.md` - Complete setup guide with workflow JSON

---

## ⚠️ What Still Needs Implementation

### Database Schema Changes

You need to add/update the `batchSessions` table:

```sql
-- Add these columns if they don't exist
ALTER TABLE batch_sessions ADD COLUMN IF NOT EXISTS
  recording_url TEXT;

ALTER TABLE batch_sessions ADD COLUMN IF NOT EXISTS
  recording_storage_size BIGINT;

ALTER TABLE batch_sessions ADD COLUMN IF NOT EXISTS
  recording_duration TEXT;

ALTER TABLE batch_sessions ADD COLUMN IF NOT EXISTS
  recording_retry_attempts INT DEFAULT 0;

-- Create table for storing Google OAuth tokens
CREATE TABLE IF NOT EXISTS user_google_oauth (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  access_token TEXT NOT NULL,
  refresh_token TEXT NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_user_google_oauth_user_id ON user_google_oauth(user_id);
```

### BunnyUploadService

Create `src/storage/bunny-upload.service.ts`:

```typescript
@Injectable()
export class BunnyUploadService {
  async uploadVideo(options: {
    buffer: Buffer;
    fileName: string;
    title: string;
  }): Promise<{ videoId: string; videoUrl: string }> {
    // TODO: Implement Bunny Stream upload
    // Use Bunny API to upload video
    // Return video ID and public streaming URL
  }

  async deleteVideo(videoId: string): Promise<void> {
    // TODO: Delete video from Bunny
  }
}
```

### Module Wiring

Update `src/batches/batches.module.ts` to include:

```typescript
import { ComposioService } from '../common/composio.service';
import { UserGoogleConnectionService } from '../users/google-connection.service';
import { GoogleMeetProvider } from './scheduling/google-meet.provider';
import { GoogleDriveRecordingWatcherService } from './scheduling/google-drive-recording-watcher.service';

@Module({
  providers: [
    // ... existing providers
    ComposioService,
    UserGoogleConnectionService,
    GoogleMeetProvider,
    GoogleDriveRecordingWatcherService,
    // other providers
  ],
  controllers: [
    // ... existing controllers
  ],
})
export class BatchesModule {}
```

### UserGoogleConnectionService Database Queries

The service has TODOs for database queries. Implement:

1. `storeTokens()` - INSERT into `user_google_oauth`
2. `getAccessToken()` - SELECT and validate token expiration
3. `updateAccessToken()` - UPDATE token after refresh

### Email Template

Create `backend/src/email/templates/recording-upload-failed.hbs`:

```handlebars
<h1>Recording Upload Failed</h1>
<p>We couldn't upload the recording for your session "{{sessionTitle}}" ({{sessionDate}}).</p>

<p>Error: {{error}}</p>
<p>Attempts: {{attemptCount}}/5</p>

<p>Please contact us at <a href="mailto:{{supportEmail}}">{{supportEmail}}</a> for assistance.</p>
```

### Environment Variables

Add to `.env`:

```env
# Composio
COMPOSIO_API_KEY=your_api_key
COMPOSIO_API_URL=https://api.composio.dev/api/v1

# Google OAuth
GOOGLE_CLIENT_ID=your_client_id
GOOGLE_CLIENT_SECRET=your_client_secret
GOOGLE_SCOPES=https://www.googleapis.com/auth/calendar,https://www.googleapis.com/auth/drive.readonly

# Bunny CDN
BUNNY_API_KEY=your_bunny_api_key
BUNNY_API_URL=https://api.bunnycdn.com
BUNNY_STORAGE_ZONE=your_storage_zone

# Notifications
SUPPORT_EMAIL=support@grotutor.com
```

### Google OAuth Flow (Frontend)

Teachers need to:
1. Sign up/login with Google
2. Grant permissions for:
   - Google Calendar (create events)
   - Google Drive (read recordings)
3. OAuth flow saves tokens via `UserGoogleConnectionService.storeTokens()`

You may need to add a settings page for teachers to manage Google connection.

---

## 🚀 Setup Checklist

- [ ] Run database migrations (schema changes above)
- [ ] Implement `BunnyUploadService` 
- [ ] Implement database queries in `UserGoogleConnectionService`
- [ ] Wire providers into `BatchesModule`
- [ ] Create email template for failure notifications
- [ ] Set environment variables
- [ ] Set up Composio account and create workflow
- [ ] Add Google OAuth scopes to frontend Google Sign-In
- [ ] Test end-to-end:
  - [ ] Create Google Meet session
  - [ ] End session (set endTime to past)
  - [ ] Wait for Composio workflow
  - [ ] Verify Bunny URL in database
- [ ] Deploy Composio workflow to production

---

## 🔄 Data Flow

```
1. Teacher creates session → GOOGLE_MEET selected
2. GoogleMeetProvider.provision() called
   ↓
3. Composio creates Google Calendar event with Meet
   ↓
4. Teacher + Students join via Google Meet link
   ↓
5. Google Meet auto-records to teacher's Drive
   ↓
6. Composio workflow polls every 5 min
   ↓
7. Finds recording in Google Drive
   ↓
8. Downloads from Drive → Uploads to Bunny CDN
   ↓
9. Composio webhooks PATCH /api/batches/{batchId}/sessions/{sessionId}/recording
   ↓
10. groEdu updates DB with bunnyUrl
   ↓
11. Recording available in lesson player via Bunny CDN
   ↓
12. File deleted from Google Drive (optional)
```

---

## 📝 Integration Tests Needed

```typescript
// Test GoogleMeetProvider
- provision() returns joinUrl + meetingId
- reschedule() updates calendar event
- cancel() deletes calendar event

// Test Composio webhook
- PATCH endpoint validates input
- Updates session with bunnyUrl
- Audit log recorded

// Test retry logic
- Failed uploads retry 5 times
- Email sent after max retries
- Attempt count incremented
```

---

## 🔐 Security Notes

1. **API Keys**: All stored in env vars, never committed
2. **OAuth Tokens**: Encrypt refresh tokens in database
3. **Webhook Validation**: Verify Composio signature before processing
4. **File Permissions**: Only delete from Drive after Bunny success
5. **Rate Limiting**: Add to recording endpoint

---

## 💬 Support

For questions on Composio setup, see: `COMPOSIO_WORKFLOW_SETUP.md`

For implementation questions, check the TODO comments in:
- `google-connection.service.ts`
- `google-drive-recording-watcher.service.ts`
