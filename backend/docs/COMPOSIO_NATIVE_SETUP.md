# Composio-Native Google Meet Integration

This guide explains how the Google Meet integration works with Composio handling all OAuth and API operations.

## Architecture Overview

### Before (Removed)
```
Frontend Google OAuth → Backend stores tokens → Composio uses backend tokens
```

### After (Current - Simpler)
```
Teacher: "Connect Google" button in admin
  ↓
Composio's OAuth modal opens (Composio handles scopes + auth)
  ↓
Teacher authorizes → Composio stores connection
  ↓
Frontend gets connection ID from Composio
  ↓
Backend stores connection ID in instructor_meeting_credentials.composio_connection_id
  ↓
All Composio API calls use connection ID (Composio handles tokens internally)
```

## Benefits

| Aspect | Before | After |
|--------|--------|-------|
| **Frontend OAuth** | ❌ Must handle scopes | ✅ Composio modal (built-in) |
| **Token Storage** | ❌ Encrypt in DB | ✅ Composio servers (secure) |
| **Token Refresh** | ❌ Implement refresh | ✅ Composio auto-refreshes |
| **Code Complexity** | ❌ ~200 lines | ✅ ~50 lines |
| **Security** | ⚠️ Your responsibility | ✅ Composio's responsibility |

## Database Schema

### instructorMeetingCredentials table

```sql
-- Old (removed)
google_access_token TEXT
google_refresh_token TEXT
google_token_expires_at TIMESTAMP
google_account_id TEXT

-- New (added)
composio_connection_id TEXT
```

The `composio_connection_id` is a unique identifier Composio returns after the teacher authorizes. It's all we need to make API calls.

## Backend Flow

### 1. GoogleMeetProvider.provision()

```typescript
// Old approach (removed)
const accessToken = await userGoogleConnectionService.getAccessToken(userId);
const event = await composio.createCalendarEventWithMeet({ accessToken, ... });

// New approach (current)
const connectionId = await db.query(
  'SELECT composio_connection_id FROM instructor_meeting_credentials WHERE userId = ?',
  [userId]
);
const event = await composio.createCalendarEventWithMeet({ connectionId, ... });
```

### 2. GoogleDriveRecordingWatcherService.processSession()

```typescript
// Get teacher's Composio connection
const [row] = await db
  .select({ connectionId: instructorMeetingCredentials.composioConnectionId })
  .from(instructorMeetingCredentials)
  .where(eq(instructorMeetingCredentials.userId, userId));

// Use connectionId for all Composio operations
const recording = await composio.findRecordingInDrive({ connectionId, ... });
const buffer = await composio.downloadFromDrive({ connectionId, ... });
```

### 3. ComposioService

All methods now accept `connectionId` instead of `accessToken`:

```typescript
async createCalendarEventWithMeet(dto: {
  connectionId: string;  // Changed from accessToken
  title: string;
  startsAt?: Date;
  // ...
}): Promise<ComposioCalendarEvent>
```

## Frontend Implementation

### Add "Connect Google" Button

In the teacher/admin settings page:

```tsx
import { useEffect } from 'react';

export function GoogleConnectionSettings() {
  const handleConnectGoogle = async () => {
    // Open Composio's connection modal
    // Composio provides a component/SDK for this
    const composioConnection = await window.Composio.connectUser({
      integrations: ['google-calendar', 'google-drive'],
      userId: currentTeacherId,
      onSuccess: (connection) => {
        // Connection ID is returned
        // Send to backend to store
        fetch('/api/teachers/me/composio-connection', {
          method: 'POST',
          body: JSON.stringify({ connectionId: connection.id }),
        });
      },
    });
  };

  return (
    <button onClick={handleConnectGoogle}>
      Connect Google Account
    </button>
  );
}
```

### No OAuth Scope Handling Needed!

You **do NOT** need to:
- ❌ Add Google Client ID to frontend
- ❌ Handle Google OAuth scope prompting
- ❌ Store access tokens on frontend
- ❌ Manage token refresh
- ❌ Handle OAuth redirect URIs

Composio handles all of this.

## Backend API Endpoint (Optional)

If you want to add an endpoint for storing the connection ID:

```typescript
@Post('teachers/:teacherId/composio-connection')
async storeComposioConnection(
  @Param('teacherId') teacherId: string,
  @Body() dto: { connectionId: string }
) {
  await this.db
    .update(instructorMeetingCredentials)
    .set({
      composioConnectionId: dto.connectionId,
      updatedAt: new Date(),
    })
    .where(eq(instructorMeetingCredentials.userId, teacherId));

  return { success: true };
}
```

But if Composio's SDK handles this, you might not need it.

## Composio Setup

### 1. Create Composio Account
- Go to https://composio.dev
- Sign up for free

### 2. Connect Integrations in Composio Dashboard
- Go to Integrations
- Connect: Google Calendar
- Connect: Google Drive
- Connect: Bunny Stream (for recording upload)

### 3. Generate API Key
- Settings → API Keys
- Create new key
- Copy to `COMPOSIO_API_KEY` in .env

### 4. Create Workflow (Optional but Recommended)
See `COMPOSIO_WORKFLOW_SETUP.md` for the complete workflow JSON configuration.

### 5. Deploy Workflow
- Create workflow in Composio Dashboard
- Set trigger: Schedule (every 5 minutes)
- Enable scheduling
- This handles the automatic recording polling + Bunny upload

## Testing Flow

1. **Teacher connects Google**
   ```
   Admin panel → Settings → Connect Google
   → Composio modal opens
   → Teacher authorizes
   → Connection ID saved to DB
   ```

2. **Teacher creates Google Meet session**
   ```
   Create batch → Add session → Provider: GOOGLE_MEET
   → GoogleMeetProvider.provision() called
   → Composio creates calendar event with Meet link
   → Teachers/students join and Google Meet records
   ```

3. **Recording automatically migrates to Bunny**
   ```
   Session ends
   → Composio workflow polls Google Drive (every 5 min)
   → Finds recording
   → Downloads from Drive
   → Uploads to Bunny CDN
   → Updates DB with bunnyUrl
   → Recording available in lesson player
   ```

4. **On failure after 5 retries**
   ```
   Email sent to teacher
   → Subject: "Recording Upload Failed: {sessionTitle}"
   → Includes error details + support contact
   ```

## Environment Variables

```env
# Required for Composio API calls
COMPOSIO_API_KEY=comp_xxxxxxxxxxxxxxxxxxxxxxxxxxxx

# Required for email notifications on failure
SUPPORT_EMAIL=support@example.com

# Optional: Bunny configuration (for direct uploads if not using workflow)
BUNNY_STREAM_API_KEY=...
BUNNY_STREAM_LIBRARY_ID=...
```

## Troubleshooting

### "No Composio connection for user"
- Teacher hasn't clicked "Connect Google" yet
- Guide them to admin settings → Connect Google Account

### "Failed to create calendar event"
- Composio connection might be revoked
- Ask teacher to re-authorize via "Connect Google"
- Check Composio Dashboard for connection status

### Recording not uploading after session ends
- Check if Composio workflow is deployed and enabled
- Verify polling interval (should be every 5 minutes)
- Check Composio Dashboard workflow logs for errors
- Verify Bunny API key is correct

### Email notification not received
- Check SUPPORT_EMAIL is set correctly
- Verify email service is configured (ZeptoMail)
- Check logs for sendFailureNotification() errors

## Files Changed

### Removed
- `src/users/google-connection.service.ts` (OAuth token management - no longer needed)
- `src/users/errors/google-oauth.error.ts`

### Modified
- `src/batches/scheduling/google-meet.provider.ts` - Uses connectionId
- `src/batches/scheduling/google-drive-recording-watcher.service.ts` - Uses connectionId
- `src/common/composio.service.ts` - Parameter changed to connectionId
- `src/batches/batches.module.ts` - Removed UserGoogleConnectionService
- `src/database/schema/users.ts` - Replaced OAuth columns with composio_connection_id
- `.env.example` - Simplified Google Meet section

### Added
- `migrations-tenancy/manual/0048_composio_connection_id.sql` - Schema migration

## Next Steps

1. ✅ Backend is ready
2. 📋 Create "Connect Google" button in frontend admin settings
3. 📋 Set up Composio account + generate API key
4. 📋 Deploy Composio workflow
5. 📋 Test end-to-end with a sample session

That's it! No OAuth complexity needed. 🎉
