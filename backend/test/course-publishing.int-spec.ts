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
  createCategory,
  createLesson,
  createSubject,
  createUser,
} from './support/factories';
import { batches, lessons, notifications } from '../src/database/schema';
import { JOB_QUEUE } from '../src/jobs/job-queue';
import { InlineJobQueue } from '../src/jobs/inline-job-queue';
import { PUBLISH_DUE_COURSES_JOB } from '../src/batches/lifecycle/course-review.service';

describe('course publishing, review decisions and certificates', () => {
  let database: TestDatabase;
  let app: INestApplication;
  const clock = new TestClock();

  let queue: InlineJobQueue;
  let admin: TestActor;
  let instructor: TestActor;
  let batchId: string;
  let subjectId: string;

  beforeAll(async () => {
    database = await createTestDatabase();
    app = await createTestApp(database, clock);
    queue = app.get<InlineJobQueue>(JOB_QUEUE);
  });

  afterAll(async () => {
    if (app) await app.close();
    if (database) await database.destroy();
  });

  beforeEach(async () => {
    await truncateAll(database);
    clock.set('2026-08-24T09:00:00.000Z');
    admin = await createUser(database, 'PLATFORM_ADMIN');
    instructor = await createUser(database, 'INSTRUCTOR');
    batchId = await createBatch(database, admin.userId, '0', {
      status: 'DRAFT' as never,
      reviewState: 'DRAFT' as never,
      deliveryMode: 'RECORDED' as never,
      startDate: null,
      endDate: null,
    });
    subjectId = await createSubject(database, batchId);
    await assignInstructor(database, batchId, instructor.userId);
  });

  async function makePublishable() {
    const categoryId = await createCategory(database);
    await request(app.getHttpServer())
      .patch(`/batches/${batchId}`)
      .set(...authHeader(app, admin))
      .send({
        description: 'A course about something worth learning.',
        thumbnail: 'files/thumb.png',
        outcomes: ['Build a thing'],
        categoryId,
      })
      .expect(200);

    await createLesson(database, subjectId, {
      type: 'TEXT',
      order: 1,
      status: 'DRAFT',
    });
  }

  function submit(actor: TestActor = admin) {
    return request(app.getHttpServer())
      .post(`/admin/courses/${batchId}/submit-for-review`)
      .set(...authHeader(app, actor))
      .send({});
  }

  function decide(decision: 'APPROVE' | 'REQUEST_CHANGES', notes?: string) {
    return request(app.getHttpServer())
      .post(`/admin/courses/${batchId}/review-decision`)
      .set(...authHeader(app, admin))
      .send({ decision, ...(notes ? { notes } : {}) });
  }

  function publish() {
    return request(app.getHttpServer())
      .post(`/admin/courses/${batchId}/publish`)
      .set(...authHeader(app, admin))
      .send({});
  }

  async function reviewStateOf(): Promise<string> {
    const [row] = await database.db
      .select({ reviewState: batches.reviewState })
      .from(batches)
      .where(eq(batches.batchId, batchId));
    return row?.reviewState ?? '';
  }

  describe('the submission gate', () => {
    it('names every missing requirement rather than one of them', async () => {
      const response = await submit();

      expect(response.status).toBe(400);
      const missing = JSON.stringify(response.body);
      expect(missing).toContain('description');
      expect(missing).toContain('thumbnail');
      expect(missing).toContain('outcome');
    });

    it('returns the missing requirements as a list a client can act on', async () => {
      const response = await submit();

      expect(Array.isArray(response.body.missing)).toBe(true);
      expect(response.body.missing.length).toBeGreaterThan(1);
    });

    it('refuses a course with no items even when everything else is filled in', async () => {
      await request(app.getHttpServer())
        .patch(`/batches/${batchId}`)
        .set(...authHeader(app, admin))
        .send({
          description: 'Complete enough.',
          thumbnail: 'files/thumb.png',
          outcomes: ['Build a thing'],
        })
        .expect(200);

      const response = await submit();
      expect(response.status).toBe(400);
      expect(JSON.stringify(response.body)).toContain('item');
    });

    it('accepts a complete course and moves it to pending review', async () => {
      await makePublishable();

      await submit().expect(201);
      expect(await reviewStateOf()).toBe('PENDING_REVIEW');
    });

    it('exposes the same requirements as a checklist before submitting', async () => {
      const response = await request(app.getHttpServer())
        .get(`/admin/courses/${batchId}/readiness`)
        .set(...authHeader(app, admin));

      expect(response.status).toBe(200);
      expect(response.body.ready).toBe(false);
      expect(Array.isArray(response.body.missing)).toBe(true);
    });

    it('says the course is ready once it is', async () => {
      await makePublishable();

      const { body } = await request(app.getHttpServer())
        .get(`/admin/courses/${batchId}/readiness`)
        .set(...authHeader(app, admin))
        .expect(200);

      expect(body.ready).toBe(true);
      expect(body.missing).toEqual([]);
    });
  });

  describe('the state machine', () => {
    beforeEach(makePublishable);

    it('refuses to submit a course that is already pending', async () => {
      await submit().expect(201);
      await submit().expect(400);
    });

    it('refuses to approve a course that was never submitted', async () => {
      await decide('APPROVE').expect(400);
    });

    it('refuses to publish a course that is not approved', async () => {
      await submit().expect(201);
      await publish().expect(400);
    });

    it('refuses to request changes without saying what', async () => {
      await submit().expect(201);
      await decide('REQUEST_CHANGES').expect(400);
    });

    it('lets an author withdraw a pending submission', async () => {
      await submit().expect(201);

      await request(app.getHttpServer())
        .post(`/admin/courses/${batchId}/withdraw-review`)
        .set(...authHeader(app, admin))
        .send({})
        .expect(201);

      expect(await reviewStateOf()).toBe('DRAFT');
    });

    it('refuses to withdraw after approval', async () => {
      await submit().expect(201);
      await decide('APPROVE').expect(201);

      await request(app.getHttpServer())
        .post(`/admin/courses/${batchId}/withdraw-review`)
        .set(...authHeader(app, admin))
        .send({})
        .expect(400);
    });

    it('refuses a review decision from an instructor', async () => {
      await submit().expect(201);

      await request(app.getHttpServer())
        .post(`/admin/courses/${batchId}/review-decision`)
        .set(...authHeader(app, instructor))
        .send({ decision: 'APPROVE' })
        .expect(403);
    });

    it('records every transition in the review history', async () => {
      await submit().expect(201);
      await decide('REQUEST_CHANGES', 'Needs more detail').expect(201);
      await submit().expect(201);
      await decide('APPROVE').expect(201);

      const { body } = await request(app.getHttpServer())
        .get(`/admin/courses/${batchId}/review-history`)
        .set(...authHeader(app, admin))
        .expect(200);

      const events = JSON.stringify(body);
      expect(events).toContain('SUBMITTED');
      expect(events).toContain('CHANGES_REQUESTED');
      expect(events).toContain('APPROVED');
    });
  });

  describe('course approval is the only gate', () => {
    beforeEach(makePublishable);

    async function lessonStatuses(): Promise<string[]> {
      const rows = await database.db
        .select({ status: lessons.status, subjectId: lessons.subjectId })
        .from(lessons);
      return rows
        .filter((row) => row.subjectId === subjectId)
        .map((row) => row.status);
    }

    it('readies every lesson when the course is approved', async () => {
      await createLesson(database, subjectId, {
        type: 'TEXT',
        order: 2,
        status: 'DRAFT',
      });

      await submit().expect(201);
      await decide('APPROVE').expect(201);

      const statuses = await lessonStatuses();
      expect(statuses.length).toBeGreaterThan(1);
      expect(statuses.every((status) => status === 'READY')).toBe(true);
    });

    it('readies a lesson added after submission too', async () => {
      await submit().expect(201);
      await createLesson(database, subjectId, {
        type: 'TEXT',
        order: 3,
        status: 'DRAFT',
      });
      await decide('APPROVE').expect(201);

      const statuses = await lessonStatuses();
      expect(statuses.every((status) => status === 'READY')).toBe(true);
    });

    it('does not ready lessons when changes are requested', async () => {
      await submit().expect(201);
      await decide('REQUEST_CHANGES', 'Not yet').expect(201);

      const statuses = await lessonStatuses();
      expect(statuses.some((status) => status === 'READY')).toBe(false);
    });
  });

  describe('certificates gate approval when claimed', () => {
    beforeEach(makePublishable);

    async function claimCertificate(designId?: string) {
      await request(app.getHttpServer())
        .patch(`/batches/${batchId}`)
        .set(...authHeader(app, admin))
        .send({
          awardsCertificate: true,
          ...(designId ? { certificateDesignId: designId } : {}),
        })
        .expect(200);
    }

    it('refuses approval when a certificate is claimed but none is chosen', async () => {
      await claimCertificate();
      await submit().expect(201);

      const response = await decide('APPROVE');

      expect(response.status).toBe(400);
      expect(JSON.stringify(response.body)).toContain('certificate');
    });

    it('approves once a template is chosen', async () => {
      await claimCertificate('design-abc');
      await submit().expect(201);

      await decide('APPROVE').expect(201);
      expect(await reviewStateOf()).toBe('APPROVED');
    });

    it('approves a course that claims no certificate', async () => {
      await submit().expect(201);
      await decide('APPROVE').expect(201);
      expect(await reviewStateOf()).toBe('APPROVED');
    });

    it('lets the template change after approval without reopening review', async () => {
      await claimCertificate('design-abc');
      await submit().expect(201);
      await decide('APPROVE').expect(201);

      await request(app.getHttpServer())
        .patch(`/batches/${batchId}`)
        .set(...authHeader(app, admin))
        .send({ certificateDesignId: 'design-xyz' })
        .expect(200);

      expect(await reviewStateOf()).toBe('APPROVED');
    });
  });

  describe('scheduled publishing', () => {
    beforeEach(async () => {
      await makePublishable();
      await submit().expect(201);
      await decide('APPROVE').expect(201);
    });

    function schedule(publishAt: string) {
      return request(app.getHttpServer())
        .post(`/admin/courses/${batchId}/schedule-publication`)
        .set(...authHeader(app, admin))
        .send({ publishAt });
    }

    function catalogueIds() {
      return request(app.getHttpServer())
        .get('/batches')
        .expect(200)
        .then((response) =>
          response.body.data.map((row: { batchId: string }) => row.batchId),
        );
    }

    it('publishes immediately when asked to', async () => {
      await publish().expect(201);
      expect(await catalogueIds()).toContain(batchId);
    });

    it('keeps a scheduled course out of the catalogue until its time', async () => {
      await schedule('2026-09-01T09:00:00.000Z').expect(201);

      expect(await catalogueIds()).not.toContain(batchId);
    });

    it('publishes it once that time arrives', async () => {
      await schedule('2026-09-01T09:00:00.000Z').expect(201);

      clock.set('2026-09-01T09:00:01.000Z');
      await queue.enqueue(PUBLISH_DUE_COURSES_JOB, undefined);

      expect(await catalogueIds()).toContain(batchId);
    });

    it('does not publish before that time', async () => {
      await schedule('2026-09-01T09:00:00.000Z').expect(201);

      clock.set('2026-08-30T09:00:00.000Z');
      await queue.enqueue(PUBLISH_DUE_COURSES_JOB, undefined);

      expect(await catalogueIds()).not.toContain(batchId);
    });

    it('cancels a scheduled publication', async () => {
      await schedule('2026-09-01T09:00:00.000Z').expect(201);

      await request(app.getHttpServer())
        .delete(`/admin/courses/${batchId}/schedule-publication`)
        .set(...authHeader(app, admin))
        .expect(200);

      clock.set('2026-09-02T09:00:00.000Z');
      await queue.enqueue(PUBLISH_DUE_COURSES_JOB, undefined);

      expect(await catalogueIds()).not.toContain(batchId);
    });
  });

  describe('the review loop notifies the people waiting on it', () => {
    beforeEach(makePublishable);

    async function notificationTypesFor(userId: string): Promise<string[]> {
      const rows = await database.db
        .select({ type: notifications.type, userId: notifications.userId })
        .from(notifications);
      return rows.filter((row) => row.userId === userId).map((row) => row.type);
    }

    it('tells the reviewers a course is waiting', async () => {
      await submit(instructor).expect(201);

      expect(await notificationTypesFor(admin.userId)).toContain(
        'COURSE_REVIEW_REQUESTED',
      );
    });

    it('tells the instructor when it is approved', async () => {
      await submit(instructor).expect(201);
      await decide('APPROVE').expect(201);

      expect(await notificationTypesFor(instructor.userId)).toContain(
        'COURSE_APPROVED',
      );
    });

    it('tells the instructor what needs changing, with the notes', async () => {
      await submit(instructor).expect(201);
      await decide('REQUEST_CHANGES', 'Add worked examples').expect(201);

      const rows = await database.db
        .select({
          userId: notifications.userId,
          body: notifications.body,
          type: notifications.type,
        })
        .from(notifications);

      const forInstructor = rows.filter(
        (row) =>
          row.userId === instructor.userId &&
          row.type === 'COURSE_CHANGES_REQUESTED',
      );
      expect(forInstructor.length).toBeGreaterThan(0);
      expect(JSON.stringify(forInstructor)).toContain('Add worked examples');
    });

    it('does not notify someone with nothing to do with the course', async () => {
      const stranger = await createUser(database, 'INSTRUCTOR');

      await submit(instructor).expect(201);
      await decide('APPROVE').expect(201);

      expect(await notificationTypesFor(stranger.userId)).toEqual([]);
    });
  });
});
