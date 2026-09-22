# Composio Google Meet Recording Automation Setup

This document explains how to set up the Composio workflow for automating Google Drive to Bunny CDN recording migration.

## Prerequisites

1. **Composio Account** - https://composio.dev
2. **Bunny CDN Account** - https://bunny.net with API key
3. **Google Workspace Account** - For teachers/instructors
4. **groEdu Backend Running** - With `COMPOSIO_API_KEY` and `BUNNY_API_KEY` environment variables set

## Environment Variables

Add these to your `.env` file:

```env
COMPOSIO_API_KEY=your_composio_api_key
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
BUNNY_API_KEY=your_bunny_api_key
BUNNY_API_URL=https://api.bunnycdn.com
SUPPORT_EMAIL=support@grotutor.com
```

## Workflow Architecture

### Trigger
**Polling Schedule**: Every 5 minutes (configurable)

### Input
The workflow monitors groEdu database for:
- Sessions with `provider = "GOOGLE_MEET"`
- Sessions where `endTime < NOW()`
- Sessions without a `bunnyUrl` yet
- Sessions with `recordingRetryAttempts < 5`

### Workflow Steps

#### 1. Search Google Drive for Recording
**Action**: Google Drive - Search Files
- **Query**: Search in teacher's Drive for files matching:
  - Created time: `session.endTime` to `session.endTime + 30 minutes`
  - Name contains: session title or meeting ID
  - MIME type: video files (mp4, mov, etc.)

**Output**: `{ fileId, fileName, size, mimeType }`

#### 2. Download from Google Drive
**Action**: Google Drive - Download File
- **Input**: `fileId` from step 1
- **Output**: Binary video file stream

#### 3. Upload to Bunny CDN
**Action**: Bunny Stream - Upload Video
- **Input**: Video file stream
- **Parameters**:
  - `title`: `{session.title}`
  - `description`: `Batch: {batch.id}, Date: {session.date}`
  - `auto-publish`: `true`
- **Output**: `{ videoId, videoUrl, duration }`

#### 4. Webhook Callback to groEdu
**Action**: HTTP POST
- **URL**: `https://your-backend.com/api/batches/{batchId}/sessions/{sessionId}/recording`
- **Method**: `PATCH`
- **Headers**: 
  - `Content-Type: application/json`
  - `Authorization: Bearer {COMPOSIO_API_KEY}` (for security, optional)
- **Body**:
```json
{
  "bunnyUrl": "{from_step_3.videoUrl}",
  "bunnyVideoId": "{from_step_3.videoId}",
  "recordingSize": "{from_step_1.size}",
  "recordingDuration": "{from_step_3.duration}"
}
```

#### 5. Delete from Google Drive (Optional)
**Action**: Google Drive - Delete File
- **Input**: `fileId` from step 1
- **Note**: Only execute if step 4 succeeds

### Error Handling

**Retry Logic** (built into Composio):
- Max retries: 5 attempts per recording
- Retry delay: Exponential backoff (1 min, 2 min, 4 min, 8 min, 16 min)
- On final failure: Trigger email notification to teacher

**Email Notification** (handled by groEdu backend):
- Sent by `RecordingService.sendFailureNotification()`
- Template: `recording-upload-failed.hbs`
- To: Teacher's email address
- Subject: "Recording Upload Failed: {sessionTitle}"

## Composio Workflow JSON Configuration

You can import this as a workflow template in Composio:

```json
{
  "name": "groEdu-Recording-Automation",
  "description": "Automatically migrate Google Meet recordings to Bunny CDN",
  "trigger": {
    "type": "schedule",
    "interval": "5m"
  },
  "actions": [
    {
      "id": "google_drive_search",
      "name": "Search Google Drive",
      "integration": "google_drive",
      "action": "search_files",
      "input": {
        "q": "mimeType contains 'video' and createdTime > '{{START_TIME}}' and createdTime < '{{END_TIME}}'",
        "orderBy": "createdTime desc",
        "pageSize": 1
      }
    },
    {
      "id": "google_drive_download",
      "name": "Download Recording",
      "integration": "google_drive",
      "action": "download_file",
      "input": {
        "fileId": "{{google_drive_search.results[0].id}}"
      }
    },
    {
      "id": "bunny_upload",
      "name": "Upload to Bunny CDN",
      "integration": "bunny_stream",
      "action": "upload_video",
      "input": {
        "file": "{{google_drive_download.file}}",
        "title": "{{SESSION_TITLE}}",
        "description": "groEdu Recording - Batch: {{BATCH_ID}}",
        "autoPublish": true
      }
    },
    {
      "id": "webhook_callback",
      "name": "Notify groEdu Backend",
      "integration": "http",
      "action": "post",
      "input": {
        "url": "https://{{BACKEND_HOST}}/api/batches/{{BATCH_ID}}/sessions/{{SESSION_ID}}/recording",
        "method": "PATCH",
        "headers": {
          "Content-Type": "application/json",
          "X-Composio-Key": "{{COMPOSIO_API_KEY}}"
        },
        "body": {
          "bunnyUrl": "{{bunny_upload.result.videoUrl}}",
          "bunnyVideoId": "{{bunny_upload.result.videoId}}",
          "recordingSize": "{{google_drive_search.results[0].size}}",
          "recordingDuration": "{{bunny_upload.result.duration}}"
        }
      }
    },
    {
      "id": "google_drive_delete",
      "name": "Clean Up Drive",
      "integration": "google_drive",
      "action": "delete_file",
      "input": {
        "fileId": "{{google_drive_search.results[0].id}}"
      },
      "condition": "{{webhook_callback.statusCode == 200}}"
    }
  ],
  "errorHandling": {
    "retryPolicy": {
      "maxRetries": 5,
      "backoffStrategy": "exponential",
      "initialDelay": "1m"
    },
    "onFailure": {
      "action": "email",
      "to": "{{TEACHER_EMAIL}}",
      "subject": "Recording Upload Failed",
      "template": "recording-upload-failed"
    }
  }
}
```

## Setup Instructions

### Step 1: Connect Integrations in Composio
1. Go to Composio Dashboard → Integrations
2. Connect **Google Drive** (select teacher scopes)
3. Connect **Bunny Stream**
4. Connect **HTTP** (for webhook)

### Step 2: Create Environment Variables
In Composio Workflow settings, create:
- `BACKEND_HOST`: Your groEdu backend domain
- `BATCH_ID`: From database query parameter
- `SESSION_ID`: From database query parameter
- `SESSION_TITLE`: From database query parameter
- `TEACHER_EMAIL`: From database query parameter
- `START_TIME`: `{session.endTime}` formatted as ISO string
- `END_TIME`: `{session.endTime + 30 minutes}` formatted as ISO string

### Step 3: Deploy Workflow
1. Copy the JSON configuration above
2. Create new workflow in Composio Dashboard
3. Import the JSON
4. Test with a sample session
5. Enable scheduling

### Step 4: Test End-to-End
1. Create a test session in groEdu with `provider: "GOOGLE_MEET"`
2. End the session (set `endTime` to past)
3. Upload a test video to teacher's Google Drive in a "Meet Recordings" folder
4. Wait for next polling cycle (max 5 minutes)
5. Verify:
   - Video appears in Bunny CDN
   - `bunnyUrl` is populated in groEdu database
   - Video is deleted from Google Drive (if configured)

## Monitoring

### Logs
- **Composio Dashboard**: View workflow execution logs and errors
- **groEdu Logs**: Check for recording-related audit logs
- **Email Alerts**: Teachers receive notifications for failed uploads

### Metrics to Track
- Recording upload success rate
- Average upload time
- Failed recordings count
- Retry attempts

## Troubleshooting

### Recording Not Found
- Check Google Drive folder structure
- Verify file naming conventions match search query
- Extend search time window (currently 30 min after session end)

### Upload to Bunny Fails
- Verify Bunny API key is valid
- Check file size limits (Bunny may have max file size)
- Ensure storage quotas aren't exceeded

### Webhook Callback Fails
- Check groEdu backend is accessible from Composio
- Verify `COMPOSIO_API_KEY` is correct
- Check logs in RecordingService for validation errors

### Database Connection Issues
- Ensure `user_google_oauth` table exists with OAuth tokens
- Verify teacher has granted Drive permissions
- Check token refresh logic in `UserGoogleConnectionService`

## Security Considerations

1. **API Keys**: Store all API keys in environment variables, never commit
2. **Token Storage**: Encrypt Google OAuth refresh tokens in database
3. **Webhook Security**: Validate webhook origin in backend before processing
4. **File Deletion**: Only delete after successful Bunny upload + webhook confirmation
5. **Rate Limiting**: Implement rate limiting on recording upload endpoint

## Future Improvements

- [ ] Support for batch recording uploads (multiple videos in single workflow)
- [ ] Custom Bunny folder organization by course/batch
- [ ] Integration with lesson player for auto-linking recordings
- [ ] WebRTC recording fallback if Google Meet recording unavailable
- [ ] Support for other providers (Zoom, Jitsi) integration
