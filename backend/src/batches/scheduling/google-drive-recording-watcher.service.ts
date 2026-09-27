import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { DatabaseService } from '../../database/database.service';
import { ComposioService } from '../../common/composio.service';
import { EmailService } from '../../email/email.service';
import { instructorMeetingCredentials } from '../../database/schema';

interface RecordingWatchRecord {
  sessionId: string;
  userId: string;
  batchId: string;
  sessionStartTime: Date;
  sessionEndTime: Date;
  sessionTitle: string;
  userEmail: string;
  attemptCount: number;
}

const MAX_RETRY_ATTEMPTS = 5;
const POLLING_INTERVAL_MINUTES = 5;

@Injectable()
export class GoogleDriveRecordingWatcherService
  implements OnApplicationBootstrap
{
  private readonly logger = new Logger(GoogleDriveRecordingWatcherService.name);
  private isRunning = false;

  constructor(
    private readonly db: DatabaseService,
    private readonly composio: ComposioService,
    private readonly email: EmailService,
  ) {}

  onApplicationBootstrap(): void {
    this.startWatcher();
  }

  /**
   * Start the polling watcher (should be called once at app startup)
   */
  startWatcher(): void {
    if (this.isRunning) return;
    this.isRunning = true;

    this.logger.log('Starting Google Drive recording watcher');
    this.pollForRecordings();

    // Poll every 5 minutes
    setInterval(() => {
      this.pollForRecordings().catch((error) => {
        this.logger.error(`Polling error: ${error}`);
      });
    }, POLLING_INTERVAL_MINUTES * 60 * 1000);
  }

  /**
   * Poll for new recordings and process them
   */
  private async pollForRecordings(): Promise<void> {
    try {
      // TODO: Query database for sessions that:
      // 1. Have provider = "GOOGLE_MEET"
      // 2. Have endTime < now (meeting has ended)
      // 3. Don't have bunnyUrl yet
      // 4. Have attemptCount < 5

      // const sessionsToProcess = await this.db.query(`
      //   SELECT
      //     id as sessionId,
      //     hostUserId as userId,
      //     batchId,
      //     startsAt as sessionStartTime,
      //     endsAt as sessionEndTime,
      //     title as sessionTitle,
      //     COALESCE(recordingRetryAttempts, 0) as attemptCount
      //   FROM sessions
      //   WHERE provider = 'GOOGLE_MEET'
      //     AND endsAt < NOW()
      //     AND bunnyUrl IS NULL
      //     AND COALESCE(recordingRetryAttempts, 0) < $1
      //   ORDER BY endsAt DESC
      //   LIMIT 10
      // `, [MAX_RETRY_ATTEMPTS]);

      // for (const session of sessionsToProcess) {
      //   await this.processSession(session);
      // }

      this.logger.debug('Recording poll completed (DB query needs to be implemented)');
    } catch (error) {
      this.logger.error(
        `Failed to poll for recordings: ${error instanceof Error ? error.message : error}`,
      );
    }
  }

  /**
   * Process a single session - find and upload its recording
   */
  private async processSession(session: RecordingWatchRecord): Promise<void> {
    try {
      this.logger.log(`Processing recording for session ${session.sessionId}`);

      // Get teacher's Composio connection ID
      const [row] = await this.db
        .getDb()
        .select({
          connectionId: instructorMeetingCredentials.composioConnectionId,
        })
        .from(instructorMeetingCredentials)
        .where(eq(instructorMeetingCredentials.userId, session.userId))
        .limit(1);

      if (!row?.connectionId) {
        this.logger.warn(
          `No Composio connection for user ${session.userId}, skipping recording`,
        );
        return;
      }

      const connectionId = row.connectionId;

      // TODO: Implement finding recording in Google Drive
      // Search for files in "My Drive" or a specific folder that match:
      // - Created after session end time
      // - Named something like "{sessionTitle}" or matching session time
      // - In .mp4 or video format

      // const recording = await this.composio.findRecordingInDrive({
      //   connectionId,
      //   sessionTitle: session.sessionTitle,
      //   minCreatedTime: session.sessionEndTime,
      //   maxCreatedTime: new Date(session.sessionEndTime.getTime() + 30 * 60 * 1000), // 30 min window
      // });

      // if (!recording) {
      //   this.logger.log(`No recording found for session ${session.sessionId}`);
      //   return;
      // }

      // Download from Google Drive
      // const buffer = await this.composio.downloadFromDrive({
      //   connectionId,
      //   fileId: recording.id,
      // });

      // Upload to Bunny CDN
      // const bunnyUrl = await this.bunnyUpload.uploadVideo({
      //   buffer,
      //   fileName: `${session.sessionId}-${recording.name}`,
      //   title: session.sessionTitle,
      // });

      // Update database
      // await this.db.query(
      //   `UPDATE sessions
      //    SET bunnyUrl = $1, recordingRetryAttempts = 0
      //    WHERE id = $2`,
      //   [bunnyUrl, session.sessionId]
      // );

      // Delete from Google Drive (optional)
      // await this.composio.deleteFromDrive({
      //   connectionId,
      //   fileId: recording.id,
      // });

      this.logger.log(
        `Successfully processed recording for session ${session.sessionId}`,
      );
    } catch (error) {
      await this.handleProcessingError(session, error);
    }
  }

  /**
   * Handle errors with retry logic
   */
  private async handleProcessingError(
    session: RecordingWatchRecord,
    error: any,
  ): Promise<void> {
    const errorMessage =
      error instanceof Error ? error.message : JSON.stringify(error);
    const newAttemptCount = session.attemptCount + 1;

    this.logger.error(
      `Failed to process recording for session ${session.sessionId} (attempt ${newAttemptCount}/${MAX_RETRY_ATTEMPTS}): ${errorMessage}`,
    );

    // TODO: Update attempt count in database
    // await this.db.query(
    //   `UPDATE sessions
    //    SET recordingRetryAttempts = $1
    //    WHERE id = $2`,
    //   [newAttemptCount, session.sessionId]
    // );

    // If max retries exceeded, send email notification
    if (newAttemptCount >= MAX_RETRY_ATTEMPTS) {
      await this.sendFailureNotification(session, errorMessage, newAttemptCount);
    }
  }

  /**
   * Send email notification when recording upload fails after max retries
   */
  private async sendFailureNotification(
    session: RecordingWatchRecord,
    error: string,
    attemptCount: number,
  ): Promise<void> {
    try {
      await this.email.send({
        to: session.userEmail,
        subject: `Recording Upload Failed: ${session.sessionTitle}`,
        template: 'recording-upload-failed',
        context: {
          sessionTitle: session.sessionTitle,
          sessionDate: session.sessionEndTime.toLocaleDateString(),
          attemptCount,
          error,
          supportEmail: process.env.SUPPORT_EMAIL || 'support@grotutor.com',
        },
      });

      this.logger.log(
        `Sent failure notification to ${session.userEmail} for session ${session.sessionId}`,
      );
    } catch (emailError) {
      this.logger.error(
        `Failed to send failure notification: ${emailError instanceof Error ? emailError.message : emailError}`,
      );
    }
  }
}
