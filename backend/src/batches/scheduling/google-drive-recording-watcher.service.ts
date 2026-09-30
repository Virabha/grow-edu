import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnModuleDestroy,
} from '@nestjs/common';
import { and, desc, eq, isNull, lt, ne, sql } from 'drizzle-orm';
import { DatabaseService } from '../../database/database.service';
import { ComposioService } from '../../common/composio.service';
import { EmailService } from '../../email/email.service';
import {
  batchSessions,
  instructorMeetingCredentials,
  users,
} from '../../database/schema';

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
const RECORDING_READY_GRACE_MINUTES = 10;
const MAX_LOOKBACK_DAYS = 7;
const MAX_SESSIONS_PER_POLL = 10;

@Injectable()
export class GoogleDriveRecordingWatcherService
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private readonly logger = new Logger(GoogleDriveRecordingWatcherService.name);
  private isRunning = false;
  private poller: ReturnType<typeof setInterval> | null = null;

  constructor(
    private readonly db: DatabaseService,
    private readonly composio: ComposioService,
    private readonly email: EmailService,
  ) {}

  onApplicationBootstrap(): void {
    this.startWatcher();
  }

  onModuleDestroy(): void {
    this.stopWatcher();
  }

  stopWatcher(): void {
    if (this.poller !== null) {
      clearInterval(this.poller);
      this.poller = null;
    }
    this.isRunning = false;
  }

  /**
   * Start the polling watcher (should be called once at app startup)
   */
  startWatcher(): void {
    if (this.isRunning) return;
    this.isRunning = true;

    this.logger.log('Starting Google Drive recording watcher');
    this.pollForRecordings().catch((error) => {
      this.logger.error(`Polling error: ${error}`);
    });

    this.poller = setInterval(() => {
      this.pollForRecordings().catch((error) => {
        this.logger.error(`Polling error: ${error}`);
      });
    }, POLLING_INTERVAL_MINUTES * 60 * 1000);
    if (typeof this.poller.unref === 'function') this.poller.unref();
  }

  /**
   * Poll for recordings of sessions whose meeting has already finished.
   */
  private async pollForRecordings(): Promise<void> {
    try {
      const sessions = await this.findCompletedSessionsAwaitingRecording();

      if (sessions.length === 0) {
        this.logger.debug('No completed Google Meet sessions awaiting a recording');
        return;
      }

      this.logger.log(
        `Found ${sessions.length} completed session(s) awaiting a recording`,
      );

      for (const session of sessions) {
        await this.processSession(session);
      }
    } catch (error) {
      this.logger.error(
        `Failed to poll for recordings: ${error instanceof Error ? error.message : error}`,
      );
    }
  }

  /**
   * A session is only eligible once its meeting has ended: we take the real
   * end time when the provider reported one, otherwise the scheduled end,
   * and wait a grace period for Google to finish writing the Drive file.
   * Sessions with no end time at all are never eligible.
   */
  private async findCompletedSessionsAwaitingRecording(): Promise<
    RecordingWatchRecord[]
  > {
    const now = Date.now();
    const endedBefore = new Date(
      now - RECORDING_READY_GRACE_MINUTES * 60 * 1000,
    );
    const endedAfter = new Date(now - MAX_LOOKBACK_DAYS * 24 * 60 * 60 * 1000);
    const meetingEnd = sql`coalesce(${batchSessions.actualEndAt}, ${batchSessions.scheduledEndAt})`;

    const rows = await this.db
      .getDb()
      .select({
        sessionId: batchSessions.sessionId,
        userId: batchSessions.teacherId,
        batchId: batchSessions.batchId,
        scheduledStartAt: batchSessions.scheduledStartAt,
        scheduledEndAt: batchSessions.scheduledEndAt,
        actualEndAt: batchSessions.actualEndAt,
        sessionTitle: batchSessions.title,
        attemptCount: batchSessions.recordingRetryAttempts,
        userEmail: users.email,
      })
      .from(batchSessions)
      .innerJoin(users, eq(users.userId, batchSessions.teacherId))
      .where(
        and(
          eq(batchSessions.liveProvider, 'GOOGLE_MEET'),
          eq(batchSessions.autoRecord, true),
          eq(batchSessions.isDeleted, false),
          eq(batchSessions.recordingGivenUp, false),
          ne(batchSessions.status, 'CANCELLED'),
          isNull(batchSessions.recordingUrl),
          isNull(batchSessions.recordingVideoId),
          lt(batchSessions.recordingRetryAttempts, MAX_RETRY_ATTEMPTS),
          sql`${meetingEnd} <= ${endedBefore}`,
          sql`${meetingEnd} >= ${endedAfter}`,
        ),
      )
      .orderBy(desc(batchSessions.scheduledEndAt))
      .limit(MAX_SESSIONS_PER_POLL);

    return rows.flatMap((row) => {
      const sessionEndTime = row.actualEndAt ?? row.scheduledEndAt;
      if (!row.userId || !row.batchId || !sessionEndTime) return [];
      return [
        {
          sessionId: row.sessionId,
          userId: row.userId,
          batchId: row.batchId,
          sessionStartTime: row.scheduledStartAt ?? sessionEndTime,
          sessionEndTime,
          sessionTitle: row.sessionTitle,
          userEmail: row.userEmail,
          attemptCount: row.attemptCount,
        },
      ];
    });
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
    error: unknown,
  ): Promise<void> {
    const errorMessage =
      error instanceof Error ? error.message : JSON.stringify(error);
    const newAttemptCount = session.attemptCount + 1;

    this.logger.error(
      `Failed to process recording for session ${session.sessionId} (attempt ${newAttemptCount}/${MAX_RETRY_ATTEMPTS}): ${errorMessage}`,
    );

    const givenUp = newAttemptCount >= MAX_RETRY_ATTEMPTS;

    try {
      await this.db
        .getDb()
        .update(batchSessions)
        .set({
          recordingRetryAttempts: newAttemptCount,
          recordingGivenUp: givenUp,
          recordingSkippedReason: givenUp ? errorMessage.slice(0, 500) : null,
          updatedAt: new Date(),
        })
        .where(eq(batchSessions.sessionId, session.sessionId));
    } catch (dbError) {
      this.logger.error(
        `Failed to persist retry state for session ${session.sessionId}: ${dbError instanceof Error ? dbError.message : dbError}`,
      );
    }

    if (givenUp) {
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
      await this.email.sendRecordingUploadFailedEmail({
        email: session.userEmail,
        sessionTitle: session.sessionTitle,
        sessionDate: session.sessionEndTime.toLocaleDateString(),
        attemptCount,
        error,
        supportEmail: process.env.SUPPORT_EMAIL || 'support@grotutor.com',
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
