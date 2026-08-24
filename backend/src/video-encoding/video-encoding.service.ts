import {
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { JOB_QUEUE, JobQueue, registerAndRepeat } from '../jobs/job-queue';
import { and, eq } from 'drizzle-orm';
import { CLOCK, Clock } from '../common/clock';
import { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import * as crypto from 'crypto';
import { DATABASE_CONNECTION } from '../database/database.module';
import * as schema from '../database/schema';
import { AppConfigService } from '../config';
import { EmailService } from '../email/email.service';
import {
  ABANDONED_UPLOAD_MESSAGE,
  BUNNY_CLIENT,
  BUNNY_STATUS_CREATED,
  BunnyClient,
  BunnyVideoMissingError,
  bunnyOutcome,
  MISSING_VIDEO_MESSAGE,
} from './bunny-client';

type RenditionKind = 'VIDEO' | 'AUDIO';

export const ENCODING_RECONCILE_JOB = 'video-encoding.reconcile';
const RECONCILE_INTERVAL_MS = 60_000;
const ABANDON_UPLOAD_AFTER_MS = 6 * 60 * 60 * 1000;

@Injectable()
export class VideoEncodingService implements OnModuleInit {
  private readonly logger = new Logger(VideoEncodingService.name);

  constructor(
    @Inject(DATABASE_CONNECTION)
    private readonly db: PostgresJsDatabase<typeof schema>,
    @Inject(BUNNY_CLIENT) private readonly bunny: BunnyClient,
    private readonly config: AppConfigService,
    private readonly emailService: EmailService,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(JOB_QUEUE) private readonly jobs: JobQueue,
  ) {}

  onModuleInit(): void {
    registerAndRepeat(
      this.jobs,
      ENCODING_RECONCILE_JOB,
      async () => {
        await this.reconcileProcessingJobs();
      },
      RECONCILE_INTERVAL_MS,
      (err) =>
        this.logger.error('Could not schedule encoding reconciliation', err),
    );
  }

  private get libraryId(): string {
    const id = this.config.bunnyStreamLibraryId;
    if (!id) throw new Error('BUNNY_STREAM_LIBRARY_ID is not configured');
    return id;
  }

  private get apiKey(): string {
    const key = this.config.bunnyStreamApiKey;
    if (!key) throw new Error('BUNNY_STREAM_API_KEY is not configured');
    return key;
  }

  async createVideo(
    lessonId: string,
    batchId: string,
    title: string,
    renditionKind: RenditionKind = 'VIDEO',
  ): Promise<{
    videoId: string;
    tusUploadUrl: string;
    tusAuth: {
      AuthorizationSignature: string;
      AuthorizationExpire: number;
      VideoId: string;
      LibraryId: string;
    };
  }> {
    const lesson = await this.db.query.lessons.findFirst({
      where: eq(schema.lessons.lessonId, lessonId),
    });
    if (!lesson) {
      throw new NotFoundException(`Lesson with ID ${lessonId} not found`);
    }

    const [existing] = await this.db
      .select({ jobId: schema.videoEncodingJobs.jobId })
      .from(schema.videoEncodingJobs)
      .where(
        and(
          eq(schema.videoEncodingJobs.lessonId, lessonId),
          eq(schema.videoEncodingJobs.renditionKind, renditionKind),
        ),
      )
      .limit(1);
    if (existing) {
      await this.discardRendition(lessonId, renditionKind, existing.jobId);
    }

    const videoData = await this.bunny.createVideo(this.libraryId, title);
    const videoId = videoData.guid;

    const expirationTime = Math.floor(this.clock.now().getTime() / 1000) + 3600;
    const signaturePayload = this.libraryId + this.apiKey + expirationTime + videoId;
    const signature = crypto
      .createHash('sha256')
      .update(signaturePayload)
      .digest('hex');

    await this.db.insert(schema.videoEncodingJobs).values({
      jobId: videoId,
      lessonId,
      batchId,
      renditionKind,
      status: 'PROCESSING',
      inputPath: `tus://${videoId}`,
      outputPath: videoId,
      createdAt: this.clock.now(),
      updatedAt: this.clock.now(),
    });

    if (renditionKind === 'VIDEO') {
      await this.db
        .update(schema.lessons)
        .set({ status: 'PROCESSING', updatedAt: this.clock.now() })
        .where(eq(schema.lessons.lessonId, lessonId));
    }

    this.logger.log(
      `Created Bunny Stream ${renditionKind} video ${videoId} for lesson ${lessonId}`,
    );

    return {
      videoId,
      tusUploadUrl: 'https://video.bunnycdn.com/tusupload',
      tusAuth: {
        AuthorizationSignature: signature,
        AuthorizationExpire: expirationTime,
        VideoId: videoId,
        LibraryId: this.libraryId,
      },
    };
  }

  async createSessionVideo(
    batchId: string,
    sessionId: string,
    title: string,
  ): Promise<{
    videoId: string;
    tusUploadUrl: string;
    tusAuth: {
      AuthorizationSignature: string;
      AuthorizationExpire: number;
      VideoId: string;
      LibraryId: string;
    };
  }> {
    const [session] = await this.db
      .select()
      .from(schema.batchSessions)
      .where(
        and(
          eq(schema.batchSessions.sessionId, sessionId),
          eq(schema.batchSessions.batchId, batchId),
          eq(schema.batchSessions.isDeleted, false),
        ),
      )
      .limit(1);

    if (!session) {
      throw new NotFoundException(`Session ${sessionId} not found in batch ${batchId}`);
    }

    const effectiveTitle = title || session.title;
    const videoData = await this.bunny.createVideo(this.libraryId, effectiveTitle);
    const videoId = videoData.guid;

    const expirationTime = Math.floor(this.clock.now().getTime() / 1000) + 3600;
    const signaturePayload = this.libraryId + this.apiKey + expirationTime + videoId;
    const signature = crypto
      .createHash('sha256')
      .update(signaturePayload)
      .digest('hex');

    await this.db
      .update(schema.batchSessions)
      .set({
        recordingVideoId: videoId,
        status: 'ENDED',
        updatedAt: this.clock.now(),
      })
      .where(eq(schema.batchSessions.sessionId, sessionId));

    this.logger.log(
      `Created Bunny Stream video ${videoId} for session ${sessionId} (batch ${batchId})`,
    );

    return {
      videoId,
      tusUploadUrl: 'https://video.bunnycdn.com/tusupload',
      tusAuth: {
        AuthorizationSignature: signature,
        AuthorizationExpire: expirationTime,
        VideoId: videoId,
        LibraryId: this.libraryId,
      },
    };
  }

  async createPromoVideo(
    batchId: string,
    title: string,
  ): Promise<{
    videoId: string;
    tusUploadUrl: string;
    tusAuth: {
      AuthorizationSignature: string;
      AuthorizationExpire: number;
      VideoId: string;
      LibraryId: string;
    };
  }> {
    const [batch] = await this.db
      .select({ batchId: schema.batches.batchId, title: schema.batches.title })
      .from(schema.batches)
      .where(
        and(
          eq(schema.batches.batchId, batchId),
          eq(schema.batches.isDeleted, false),
        ),
      )
      .limit(1);

    if (!batch) {
      throw new NotFoundException(`Batch ${batchId} not found`);
    }

    const effectiveTitle = title || `${batch.title} — promotional video`;
    const videoData = await this.bunny.createVideo(
      this.libraryId,
      effectiveTitle,
    );
    const videoId = videoData.guid;

    const expirationTime = Math.floor(this.clock.now().getTime() / 1000) + 3600;
    const signaturePayload =
      this.libraryId + this.apiKey + expirationTime + videoId;
    const signature = crypto
      .createHash('sha256')
      .update(signaturePayload)
      .digest('hex');

    this.logger.log(
      `Created Bunny Stream promo video ${videoId} for batch ${batchId}`,
    );

    return {
      videoId,
      tusUploadUrl: 'https://video.bunnycdn.com/tusupload',
      tusAuth: {
        AuthorizationSignature: signature,
        AuthorizationExpire: expirationTime,
        VideoId: videoId,
        LibraryId: this.libraryId,
      },
    };
  }

  async getJobStatus(videoId: string): Promise<{
    status: string;
    progress?: number;
    errorMessage?: string;
  }> {
    const data = await this.bunny.getVideoStatus(this.libraryId, videoId);
    const outcome = bunnyOutcome(data.status);

    return {
      status: outcome.settled ? outcome.status : 'PROCESSING',
      progress: data.encodeProgress,
      errorMessage:
        outcome.settled && outcome.status === 'FAILED'
          ? outcome.errorMessage
          : undefined,
    };
  }

  private uploadAbandoned(bunnyStatus: number, createdAt: Date): boolean {
    if (bunnyStatus !== BUNNY_STATUS_CREATED) return false;
    const age = this.clock.now().getTime() - new Date(createdAt).getTime();
    return age >= ABANDON_UPLOAD_AFTER_MS;
  }

  private embedUrl(outputPath: string | null): string | null {
    return outputPath
      ? `https://iframe.mediadelivery.net/embed/${this.libraryId}/${outputPath}`
      : null;
  }

  private async discardRendition(
    lessonId: string,
    renditionKind: RenditionKind,
    jobId: string,
  ): Promise<void> {
    try {
      await this.bunny.deleteVideo(this.libraryId, jobId);
    } catch (error) {
      this.logger.warn(
        `Could not delete Bunny video ${jobId} while replacing the ${renditionKind} rendition of lesson ${lessonId}: ${String(error)}`,
      );
    }

    await this.db
      .delete(schema.videoEncodingJobs)
      .where(eq(schema.videoEncodingJobs.jobId, jobId));

    if (renditionKind === 'AUDIO') {
      await this.db
        .update(schema.lessons)
        .set({
          audioUrl: null,
          audioDuration: null,
          updatedAt: this.clock.now(),
        })
        .where(eq(schema.lessons.lessonId, lessonId));
    } else {
      await this.db
        .update(schema.lessons)
        .set({
          videoUrl: null,
          duration: null,
          status: 'DRAFT',
          updatedAt: this.clock.now(),
        })
        .where(eq(schema.lessons.lessonId, lessonId));
    }

    this.logger.log(
      `Replaced the ${renditionKind} rendition of lesson ${lessonId} (discarded job ${jobId})`,
    );
  }

  async getLessonWithBatch(lessonId: string) {
    const lesson = await this.db.query.lessons.findFirst({
      where: eq(schema.lessons.lessonId, lessonId),
      with: {
        subject: {
          with: { batch: true },
        },
      },
    });
    return lesson ?? null;
  }

  async isBatchInstructor(batchId: string, userId: string): Promise<boolean> {
    const [row] = await this.db
      .select({ batchId: schema.batchInstructors.batchId })
      .from(schema.batchInstructors)
      .where(
        and(
          eq(schema.batchInstructors.batchId, batchId),
          eq(schema.batchInstructors.instructorId, userId),
        ),
      )
      .limit(1);
    return row !== undefined;
  }

  private async notifyOwner(
    batchId: string,
    lesson: { lessonId: string; title: string },
    outcome: 'COMPLETED' | 'FAILED',
  ): Promise<void> {
    const [batch] = await this.db
      .select()
      .from(schema.batches)
      .where(eq(schema.batches.batchId, batchId))
      .limit(1);
    if (!batch) return;

    const [lead] = await this.db
      .select({ instructorId: schema.batchInstructors.instructorId })
      .from(schema.batchInstructors)
      .where(eq(schema.batchInstructors.batchId, batchId))
      .orderBy(schema.batchInstructors.role)
      .limit(1);

    const [recipient] = await this.db
      .select()
      .from(schema.users)
      .where(eq(schema.users.userId, lead?.instructorId ?? batch.createdBy))
      .limit(1);
    if (!recipient) return;

    try {
      if (outcome === 'COMPLETED') {
        await this.emailService.sendVideoEncodingCompleteEmail({
          firstName: recipient.firstName,
          email: recipient.email,
          lessonTitle: lesson.title,
          courseTitle: batch.title,
          courseSlug: batch.slug,
          lessonId: lesson.lessonId,
        });
      } else {
        await this.emailService.sendVideoEncodingFailedEmail({
          firstName: recipient.firstName,
          email: recipient.email,
          lessonTitle: lesson.title,
          courseTitle: batch.title,
          courseSlug: batch.slug,
          lessonId: lesson.lessonId,
          errorMessage: 'Encoding failed',
        });
      }
    } catch (error) {
      this.logger.error(`Failed to send encoding ${outcome} email: ${error}`);
    }
  }

  async listProcessingJobs(batchId: string) {
    return this.db
      .select({
        jobId: schema.videoEncodingJobs.jobId,
        lessonId: schema.videoEncodingJobs.lessonId,
        renditionKind: schema.videoEncodingJobs.renditionKind,
      })
      .from(schema.videoEncodingJobs)
      .where(
        and(
          eq(schema.videoEncodingJobs.batchId, batchId),
          eq(schema.videoEncodingJobs.status, 'PROCESSING'),
        ),
      );
  }

  async reconcileProcessingJobs(): Promise<number> {
    const stalled = await this.db
      .select({
        jobId: schema.videoEncodingJobs.jobId,
        createdAt: schema.videoEncodingJobs.createdAt,
      })
      .from(schema.videoEncodingJobs)
      .where(eq(schema.videoEncodingJobs.status, 'PROCESSING'));

    let settled = 0;
    for (const { jobId, createdAt } of stalled) {
      try {
        const data = await this.bunny.getVideoStatus(this.libraryId, jobId);
        const outcome = bunnyOutcome(data.status);

        if (outcome.settled) {
          await this.handleJobCompletion(
            jobId,
            outcome.status,
            outcome.status === 'FAILED' ? outcome.errorMessage : undefined,
          );
          settled += 1;
          continue;
        }

        if (this.uploadAbandoned(data.status, createdAt)) {
          await this.handleJobCompletion(
            jobId,
            'FAILED',
            ABANDONED_UPLOAD_MESSAGE,
          );
          settled += 1;
        }
      } catch (error) {
        if (error instanceof BunnyVideoMissingError) {
          await this.handleJobCompletion(jobId, 'FAILED', MISSING_VIDEO_MESSAGE);
          settled += 1;
          continue;
        }
        this.logger.warn(
          `Could not reconcile encoding job ${jobId}: ${String(error)}`,
        );
      }
    }

    if (settled > 0) {
      this.logger.log(`Reconciled ${settled} stalled encoding job(s)`);
    }
    return settled;
  }

  async getEncodingJobByJobId(jobId: string) {
    const [job] = await this.db
      .select()
      .from(schema.videoEncodingJobs)
      .where(eq(schema.videoEncodingJobs.jobId, jobId))
      .limit(1);
    return job ?? null;
  }

  async getAllVideoLessonsDebugInfo() {
    const allLessons = await this.db.query.lessons.findMany({
      where: eq(schema.lessons.type, 'VIDEO'),
      with: {
        subject: {
          with: { batch: true },
        },
      },
    });

    const allJobs = await this.db.select().from(schema.videoEncodingJobs);
    const jobsByLessonId = new Map(allJobs.map((j) => [j.lessonId, j]));

    const results = allLessons.map((lesson) => {
      const encodingJob = jobsByLessonId.get(lesson.lessonId);

      let status: string;
      if (!encodingJob) {
        status = 'NO_ENCODING_JOB';
      } else if (encodingJob.status === 'PROCESSING') {
        status = 'ENCODING_IN_PROGRESS';
      } else if (encodingJob.status === 'FAILED') {
        status = 'ENCODING_FAILED';
      } else if (encodingJob.status === 'COMPLETED') {
        status = 'READY';
      } else {
        status = 'UNKNOWN';
      }

      return {
        lessonId: lesson.lessonId,
        lessonTitle: lesson.title,
        batchTitle: lesson.subject.batch.title,
        lessonStatus: lesson.status,
        encodingStatus: status,
        videoId: encodingJob?.outputPath ?? null,
        needsReEncoding:
          status === 'NO_ENCODING_JOB' || status === 'ENCODING_FAILED',
      };
    });

    const needsReEncoding = results.filter((r) => r.needsReEncoding);
    const ready = results.filter((r) => r.encodingStatus === 'READY');
    const inProgress = results.filter(
      (r) => r.encodingStatus === 'ENCODING_IN_PROGRESS',
    );

    return {
      summary: {
        total: results.length,
        ready: ready.length,
        needsReEncoding: needsReEncoding.length,
        inProgress: inProgress.length,
      },
      lessonsNeedingReEncoding: needsReEncoding,
      allLessons: results,
    };
  }

  async getLessonEncodingInfo(lessonId: string) {
    const [encodingJob] = await this.db
      .select()
      .from(schema.videoEncodingJobs)
      .where(
        and(
          eq(schema.videoEncodingJobs.lessonId, lessonId),
          eq(schema.videoEncodingJobs.renditionKind, 'VIDEO'),
        ),
      )
      .limit(1);

    let bunnyStatus: Awaited<ReturnType<typeof this.getJobStatus>> | null = null;
    if (encodingJob) {
      try {
        bunnyStatus = await this.getJobStatus(encodingJob.jobId);
      } catch (_err) {
        this.logger.warn(`Could not fetch Bunny status for job ${encodingJob.jobId}`);
      }
    }

    const diagnosis = !encodingJob
      ? 'No encoding job found - video may not have been uploaded'
      : encodingJob.status === 'PROCESSING'
        ? 'Encoding is still in progress - wait for it to complete'
        : encodingJob.status === 'FAILED'
          ? `Encoding failed: ${encodingJob.errorMessage}`
          : encodingJob.status === 'COMPLETED'
            ? 'Encoding completed - video should be playable via Bunny Stream'
            : 'Unknown state';

    return {
      encodingJob: encodingJob
        ? {
            jobId: encodingJob.jobId,
            status: encodingJob.status,
            inputPath: encodingJob.inputPath,
            outputPath: encodingJob.outputPath,
            errorMessage: encodingJob.errorMessage,
            createdAt: encodingJob.createdAt,
            completedAt: encodingJob.completedAt,
          }
        : null,
      bunnyStreamStatus: bunnyStatus,
      diagnosis,
    };
  }

  async handleJobCompletion(
    jobId: string,
    status: 'COMPLETED' | 'FAILED',
    errorMessage?: string,
  ): Promise<void> {
    const [job] = await this.db
      .select()
      .from(schema.videoEncodingJobs)
      .where(eq(schema.videoEncodingJobs.jobId, jobId))
      .limit(1);

    if (!job) {
      this.logger.warn(`Job ${jobId} not found in database`);
      return;
    }

    const updateData: Partial<typeof schema.videoEncodingJobs.$inferInsert> = {
      status,
      updatedAt: this.clock.now(),
      completedAt: this.clock.now(),
    };

    if (status === 'COMPLETED') {
      let duration: number | undefined;
      try {
        const data = await this.bunny.getVideoStatus(this.libraryId, jobId);
        if (data.length) {
          duration = Math.floor(data.length);
          updateData.duration = duration;
        }
      } catch (_err) {
        this.logger.warn(`Could not fetch duration from Bunny for job ${jobId}`);
      }

      const [lesson] = await this.db
        .select()
        .from(schema.lessons)
        .where(eq(schema.lessons.lessonId, job.lessonId))
        .limit(1);

      if (lesson) {
        if (job.renditionKind === 'AUDIO') {
          await this.db
            .update(schema.lessons)
            .set({
              audioUrl: this.embedUrl(job.outputPath),
              audioDuration: duration ?? null,
              updatedAt: this.clock.now(),
            })
            .where(eq(schema.lessons.lessonId, job.lessonId));
        } else {
          await this.db
            .update(schema.lessons)
            .set({
              status: 'READY',
              videoUrl: this.embedUrl(job.outputPath),
              duration: duration ?? null,
              updatedAt: this.clock.now(),
            })
            .where(eq(schema.lessons.lessonId, job.lessonId));
          await this.notifyOwner(job.batchId, lesson, 'COMPLETED');
        }
      }
    } else if (status === 'FAILED') {
      updateData.errorMessage = errorMessage ?? 'Encoding failed';

      if (job.renditionKind === 'VIDEO') {
        const [lesson] = await this.db
          .select()
          .from(schema.lessons)
          .where(eq(schema.lessons.lessonId, job.lessonId))
          .limit(1);

        if (lesson) {
          await this.db
            .update(schema.lessons)
            .set({ status: 'DRAFT', updatedAt: this.clock.now() })
            .where(eq(schema.lessons.lessonId, job.lessonId));
          await this.notifyOwner(job.batchId, lesson, 'FAILED');
        }
      }
    }

    await this.db
      .update(schema.videoEncodingJobs)
      .set(updateData)
      .where(eq(schema.videoEncodingJobs.jobId, jobId));

    this.logger.log(`Job ${jobId} completed with status: ${status}`);
  }
}
