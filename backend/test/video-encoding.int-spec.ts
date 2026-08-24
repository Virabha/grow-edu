import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { eq } from 'drizzle-orm';

import { createTestApp, authHeader, TestActor } from './support/test-app';
import {
  createTestDatabase,
  truncateAll,
  TestDatabase,
} from './support/test-database';
import { TestClock } from './support/test-clock';
import {
  assignInstructor,
  createBatch,
  createLesson,
  createSubject,
  createUser,
} from './support/factories';
import { makeBunnyStub, BunnyStub } from './support/bunny-stub';
import {
  TEST_BUNNY_LIBRARY_ID,
  TEST_WEBHOOK_SECRET,
} from './support/test-env';
import { BUNNY_CLIENT } from '../src/video-encoding/bunny-client';
import { ENCODING_RECONCILE_JOB } from '../src/video-encoding/video-encoding.service';
import { JOB_QUEUE } from '../src/jobs/job-queue';
import { InlineJobQueue } from '../src/jobs/inline-job-queue';
import { lessons, videoEncodingJobs } from '../src/database/schema';

const BUNNY_CREATED = 0;
const BUNNY_TRANSCODING = 3;
const BUNNY_FINISHED = 4;
const BUNNY_ENCODE_FAILED = 5;
const SIX_HOURS_MS = 6 * 60 * 60 * 1000;

describe('Video encoding lifecycle', () => {
  let database: TestDatabase;
  let app: INestApplication;
  const clock = new TestClock();
  let bunny: BunnyStub;
  let queue: InlineJobQueue;

  let admin: TestActor;
  let instructor: TestActor;
  let outsider: TestActor;
  let batchId: string;
  let subjectId: string;

  beforeAll(async () => {
    database = await createTestDatabase();
    bunny = makeBunnyStub();
    app = await createTestApp(database, clock, [
      { token: BUNNY_CLIENT, value: bunny },
    ]);
    queue = app.get<InlineJobQueue>(JOB_QUEUE);
  });

  afterAll(async () => {
    if (app) await app.close();
    if (database) await database.destroy();
  });

  beforeEach(async () => {
    await truncateAll(database);
    bunny.reset();
    clock.set('2026-08-24T09:00:00.000Z');
    admin = await createUser(database, 'PLATFORM_ADMIN');
    instructor = await createUser(database, 'INSTRUCTOR');
    outsider = await createUser(database, 'INSTRUCTOR');
    batchId = await createBatch(database, admin.userId, '0');
    await assignInstructor(database, batchId, instructor.userId);
    subjectId = await createSubject(database, batchId);
  });

  async function startUpload(lessonId: string): Promise<string> {
    const response = await request(app.getHttpServer())
      .post('/video-encoding/create-upload')
      .set(...authHeader(app, instructor))
      .send({ lessonId, batchId, title: 'A lesson video' })
      .expect(201);
    return response.body.videoId;
  }

  function readLesson(lessonId: string) {
    return database.db.query.lessons.findFirst({
      where: eq(lessons.lessonId, lessonId),
    });
  }

  function readJob(jobId: string) {
    return database.db.query.videoEncodingJobs.findFirst({
      where: eq(videoEncodingJobs.jobId, jobId),
    });
  }

  function webhook(videoGuid: string, status: number) {
    return request(app.getHttpServer())
      .post('/video-encoding/webhook')
      .set('x-webhook-secret', TEST_WEBHOOK_SECRET)
      .send({ VideoGuid: videoGuid, Status: status });
  }

  describe('a video that finishes encoding', () => {
    it('gives the lesson a playable video url, not just a READY status', async () => {
      const lessonId = await createLesson(database, subjectId, {
        type: 'VIDEO',
        status: 'DRAFT',
      });
      const videoId = await startUpload(lessonId);
      bunny.setStatus(videoId, BUNNY_FINISHED, 91);

      await webhook(videoId, BUNNY_FINISHED).expect(200);

      const lesson = await readLesson(lessonId);
      expect(lesson?.status).toBe('READY');
      expect(lesson?.videoUrl).toBe(
        `https://iframe.mediadelivery.net/embed/${TEST_BUNNY_LIBRARY_ID}/${videoId}`,
      );
      expect(lesson?.duration).toBe(91);
    });

    it('reports the lesson as complete once encoding lands', async () => {
      const lessonId = await createLesson(database, subjectId, {
        type: 'VIDEO',
        status: 'DRAFT',
      });
      const videoId = await startUpload(lessonId);

      const before = await readLesson(lessonId);
      expect(before?.videoUrl).toBeNull();

      bunny.setStatus(videoId, BUNNY_FINISHED, 12);
      await webhook(videoId, BUNNY_FINISHED).expect(200);

      const after = await readLesson(lessonId);
      expect(after?.videoUrl).not.toBeNull();
    });
  });

  describe('a video still transcoding', () => {
    it('does not mark the lesson ready while Bunny is still transcoding', async () => {
      const lessonId = await createLesson(database, subjectId, {
        type: 'VIDEO',
        status: 'DRAFT',
      });
      const videoId = await startUpload(lessonId);
      bunny.setStatus(videoId, BUNNY_TRANSCODING);

      const response = await webhook(videoId, BUNNY_TRANSCODING).expect(200);

      expect(response.body.processed).toBe(false);
      const lesson = await readLesson(lessonId);
      expect(lesson?.status).toBe('PROCESSING');
      expect(lesson?.videoUrl).toBeNull();
    });

    it('completes only when Bunny reports finished, after transcoding', async () => {
      const lessonId = await createLesson(database, subjectId, {
        type: 'VIDEO',
        status: 'DRAFT',
      });
      const videoId = await startUpload(lessonId);

      bunny.setStatus(videoId, BUNNY_TRANSCODING);
      await webhook(videoId, BUNNY_TRANSCODING).expect(200);
      expect((await readLesson(lessonId))?.videoUrl).toBeNull();

      bunny.setStatus(videoId, BUNNY_FINISHED, 30);
      await webhook(videoId, BUNNY_FINISHED).expect(200);
      expect((await readLesson(lessonId))?.videoUrl).not.toBeNull();
    });
  });

  describe('a job the webhook never reached', () => {
    it('settles the job and fills the video url when reconciliation runs', async () => {
      const lessonId = await createLesson(database, subjectId, {
        type: 'VIDEO',
        status: 'DRAFT',
      });
      const videoId = await startUpload(lessonId);

      bunny.setStatus(videoId, BUNNY_FINISHED, 45);

      expect((await readJob(videoId))?.status).toBe('PROCESSING');
      expect((await readLesson(lessonId))?.videoUrl).toBeNull();

      await queue.enqueue(ENCODING_RECONCILE_JOB, undefined);

      expect((await readJob(videoId))?.status).toBe('COMPLETED');
      const lesson = await readLesson(lessonId);
      expect(lesson?.status).toBe('READY');
      expect(lesson?.videoUrl).toBe(
        `https://iframe.mediadelivery.net/embed/${TEST_BUNNY_LIBRARY_ID}/${videoId}`,
      );
    });

    it('leaves a job alone while it is genuinely still encoding', async () => {
      const lessonId = await createLesson(database, subjectId, {
        type: 'VIDEO',
        status: 'DRAFT',
      });
      const videoId = await startUpload(lessonId);
      bunny.setStatus(videoId, BUNNY_TRANSCODING);

      await queue.enqueue(ENCODING_RECONCILE_JOB, undefined);

      expect((await readJob(videoId))?.status).toBe('PROCESSING');
      expect((await readLesson(lessonId))?.videoUrl).toBeNull();
    });

    it('records a failure rather than leaving the job pending forever', async () => {
      const lessonId = await createLesson(database, subjectId, {
        type: 'VIDEO',
        status: 'DRAFT',
      });
      const videoId = await startUpload(lessonId);
      bunny.setStatus(videoId, BUNNY_ENCODE_FAILED);

      await queue.enqueue(ENCODING_RECONCILE_JOB, undefined);

      const job = await readJob(videoId);
      expect(job?.status).toBe('FAILED');
      expect(job?.errorMessage).toBe('Video encoding failed');
      expect((await readLesson(lessonId))?.status).toBe('DRAFT');
    });

    it('waits before giving up on an upload that has not landed yet', async () => {
      const lessonId = await createLesson(database, subjectId, {
        type: 'VIDEO',
        status: 'DRAFT',
      });
      const videoId = await startUpload(lessonId);
      bunny.setStatus(videoId, BUNNY_CREATED);

      await queue.enqueue(ENCODING_RECONCILE_JOB, undefined);

      expect((await readJob(videoId))?.status).toBe('PROCESSING');
    });

    it('gives up visibly on an upload that never reached Bunny', async () => {
      const lessonId = await createLesson(database, subjectId, {
        type: 'VIDEO',
        status: 'DRAFT',
      });
      const videoId = await startUpload(lessonId);
      bunny.setStatus(videoId, BUNNY_CREATED);

      clock.advance(SIX_HOURS_MS);
      await queue.enqueue(ENCODING_RECONCILE_JOB, undefined);

      const job = await readJob(videoId);
      expect(job?.status).toBe('FAILED');
      expect(job?.errorMessage).toBe(
        'The upload never reached the video service. Upload the video again.',
      );
    });

    it('stops waiting on a video the service no longer holds', async () => {
      const lessonId = await createLesson(database, subjectId, {
        type: 'VIDEO',
        status: 'DRAFT',
      });
      const videoId = await startUpload(lessonId);
      bunny.forget(videoId);

      await queue.enqueue(ENCODING_RECONCILE_JOB, undefined);

      const job = await readJob(videoId);
      expect(job?.status).toBe('FAILED');
      expect(job?.errorMessage).toBe(
        'The video is no longer held by the video service. Upload the video again.',
      );
    });

    it('does not fail a job because the video service was briefly unreachable', async () => {
      const lessonId = await createLesson(database, subjectId, {
        type: 'VIDEO',
        status: 'DRAFT',
      });
      const videoId = await startUpload(lessonId);
      bunny.failStatusWith(videoId, new Error('socket hang up'));

      clock.advance(SIX_HOURS_MS);
      await queue.enqueue(ENCODING_RECONCILE_JOB, undefined);

      expect((await readJob(videoId))?.status).toBe('PROCESSING');
    });

    it('keeps waiting on a long encode however old the job is', async () => {
      const lessonId = await createLesson(database, subjectId, {
        type: 'VIDEO',
        status: 'DRAFT',
      });
      const videoId = await startUpload(lessonId);
      bunny.setStatus(videoId, BUNNY_TRANSCODING);

      clock.advance(SIX_HOURS_MS * 4);
      await queue.enqueue(ENCODING_RECONCILE_JOB, undefined);

      expect((await readJob(videoId))?.status).toBe('PROCESSING');
    });
  });

  describe('pending jobs for a batch', () => {
    it('lists a job that is still encoding so the editor can resume polling', async () => {
      const lessonId = await createLesson(database, subjectId, {
        type: 'VIDEO',
        status: 'DRAFT',
      });
      const videoId = await startUpload(lessonId);

      const response = await request(app.getHttpServer())
        .get(`/video-encoding/pending/${batchId}`)
        .set(...authHeader(app, instructor))
        .expect(200);

      expect(response.body).toEqual([
        { jobId: videoId, lessonId, renditionKind: 'VIDEO' },
      ]);
    });

    it('drops the job from the pending list once it completes', async () => {
      const lessonId = await createLesson(database, subjectId, {
        type: 'VIDEO',
        status: 'DRAFT',
      });
      const videoId = await startUpload(lessonId);
      bunny.setStatus(videoId, BUNNY_FINISHED, 10);
      await webhook(videoId, BUNNY_FINISHED).expect(200);

      const response = await request(app.getHttpServer())
        .get(`/video-encoding/pending/${batchId}`)
        .set(...authHeader(app, instructor))
        .expect(200);

      expect(response.body).toEqual([]);
    });

    it('refuses an instructor who does not teach the batch', async () => {
      await request(app.getHttpServer())
        .get(`/video-encoding/pending/${batchId}`)
        .set(...authHeader(app, outsider))
        .expect(403);
    });
  });
});
