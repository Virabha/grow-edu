import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';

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
  enrol,
} from './support/factories';
import { JOB_QUEUE } from '../src/jobs/job-queue';
import { InlineJobQueue } from '../src/jobs/inline-job-queue';
import { CLOSE_STALE_DOUBTS_JOB } from '../src/batches/engagement/batch-engagement.service';

describe('doubts as conversations', () => {
  let database: TestDatabase;
  let app: INestApplication;
  const clock = new TestClock();
  let queue: InlineJobQueue;

  let admin: TestActor;
  let instructor: TestActor;
  let learner: TestActor;
  let other: TestActor;
  let batchId: string;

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
    learner = await createUser(database, 'LEARNER');
    other = await createUser(database, 'LEARNER');
    batchId = await createBatch(database, admin.userId);
    await assignInstructor(database, batchId, instructor.userId);
    await enrol(database, batchId, learner.userId);
    await enrol(database, batchId, other.userId);
  });

  async function ask(actor: TestActor = learner): Promise<string> {
    const { body } = await request(app.getHttpServer())
      .post(`/batches/${batchId}/doubts`)
      .set(...authHeader(app, actor))
      .send({ title: 'Why does this happen?', body: 'I do not follow step 3.' })
      .expect(201);
    return body.doubtId as string;
  }

  function reply(doubtId: string, actor: TestActor, body: string) {
    return request(app.getHttpServer())
      .post(`/batches/${batchId}/doubts/${doubtId}/replies`)
      .set(...authHeader(app, actor))
      .send({ body });
  }

  async function statusOf(doubtId: string, actor: TestActor = instructor) {
    const { body } = await request(app.getHttpServer())
      .get(`/batches/${batchId}/doubts/${doubtId}`)
      .set(...authHeader(app, actor))
      .expect(200);
    return body.status as string;
  }

  function resolve(doubtId: string, actor: TestActor) {
    return request(app.getHttpServer())
      .post(`/batches/${batchId}/doubts/${doubtId}/resolve`)
      .set(...authHeader(app, actor))
      .send({});
  }

  function reopen(doubtId: string, actor: TestActor) {
    return request(app.getHttpServer())
      .post(`/batches/${batchId}/doubts/${doubtId}/reopen`)
      .set(...authHeader(app, actor))
      .send({});
  }

  describe('the loop', () => {
    it('starts open', async () => {
      expect(await statusOf(await ask())).toBe('OPEN');
    });

    it('becomes answered when the instructor replies', async () => {
      const doubtId = await ask();
      await reply(doubtId, instructor, 'Because of the order of operations.').expect(
        201,
      );

      expect(await statusOf(doubtId)).toBe('ANSWERED');
    });

    it('reopens when the learner replies again', async () => {
      const doubtId = await ask();
      await reply(doubtId, instructor, 'Because of X.').expect(201);
      await reply(doubtId, learner, 'That still does not explain it.').expect(
        201,
      );

      expect(await statusOf(doubtId)).toBe('OPEN');
    });

    it('closes when the learner says it resolved their question', async () => {
      const doubtId = await ask();
      await reply(doubtId, instructor, 'Because of X.').expect(201);
      await resolve(doubtId, learner).expect(201);

      expect(await statusOf(doubtId)).toBe('CLOSED');
    });

    it('lets the author reopen their own closed doubt', async () => {
      const doubtId = await ask();
      await reply(doubtId, instructor, 'Because of X.').expect(201);
      await resolve(doubtId, learner).expect(201);
      await reopen(doubtId, learner).expect(201);

      expect(await statusOf(doubtId)).toBe('OPEN');
    });

    it('refuses to let another learner resolve it', async () => {
      const doubtId = await ask();
      await reply(doubtId, instructor, 'Because of X.').expect(201);

      await resolve(doubtId, other).expect(404);
    });

    it('lets the instructor close an unproductive thread', async () => {
      const doubtId = await ask();
      await resolve(doubtId, instructor).expect(201);

      expect(await statusOf(doubtId)).toBe('CLOSED');
    });

    it('keeps the whole thread readable', async () => {
      const doubtId = await ask();
      await reply(doubtId, instructor, 'First answer').expect(201);
      await reply(doubtId, learner, 'Follow-up').expect(201);
      await reply(doubtId, instructor, 'Second answer').expect(201);

      const { body } = await request(app.getHttpServer())
        .get(`/batches/${batchId}/doubts/${doubtId}`)
        .set(...authHeader(app, learner))
        .expect(200);

      expect(body.replies).toHaveLength(3);
    });
  });

  describe('who can see what', () => {
    it('hides a doubt from someone outside the batch', async () => {
      const doubtId = await ask();
      const stranger = await createUser(database, 'LEARNER');

      await request(app.getHttpServer())
        .get(`/batches/${batchId}/doubts/${doubtId}`)
        .set(...authHeader(app, stranger))
        .expect(404);
    });

    it('lets the instructor see it', async () => {
      const doubtId = await ask();
      expect(await statusOf(doubtId, instructor)).toBe('OPEN');
    });

    it('hides a doubt from an enrolled peer who did not ask it', async () => {
      const doubtId = await ask(learner);

      await request(app.getHttpServer())
        .get(`/batches/${batchId}/doubts/${doubtId}`)
        .set(...authHeader(app, other))
        .expect(404);
    });

    it('lets the author see their own doubt', async () => {
      const doubtId = await ask(learner);
      expect(await statusOf(doubtId, learner)).toBe('OPEN');
    });

    it('hides another learner doubt from the list returned to a peer', async () => {
      await ask(learner);
      await ask(other);

      const { body } = await request(app.getHttpServer())
        .get(`/batches/${batchId}/doubts`)
        .set(...authHeader(app, learner))
        .expect(200);

      expect(body).toHaveLength(1);
      expect(body[0].askedBy).toBe(learner.userId);
    });

    it('lets the instructor see all doubts in the batch', async () => {
      await ask(learner);
      await ask(other);

      const { body } = await request(app.getHttpServer())
        .get(`/batches/${batchId}/doubts`)
        .set(...authHeader(app, instructor))
        .expect(200);

      expect(body).toHaveLength(2);
    });

    it('lets admin see all doubts in the batch', async () => {
      await ask(learner);
      await ask(other);

      const { body } = await request(app.getHttpServer())
        .get(`/batches/${batchId}/doubts`)
        .set(...authHeader(app, admin))
        .expect(200);

      expect(body).toHaveLength(2);
    });
  });

  describe('the instructor inbox', () => {
    function inboxCount(actor: TestActor, query: Record<string, string> = {}) {
      return request(app.getHttpServer())
        .get('/instructor/doubts/unanswered-count')
        .query(query)
        .set(...authHeader(app, actor));
    }

    function inboxList(actor: TestActor, query: Record<string, string> = {}) {
      return request(app.getHttpServer())
        .get('/instructor/doubts')
        .query(query)
        .set(...authHeader(app, actor));
    }

    it('counts what is waiting', async () => {
      await ask();
      await ask();

      const { body } = await inboxCount(instructor).expect(200);
      expect(body.unansweredCount).toBe(2);
    });

    it('stops counting a doubt once it is answered', async () => {
      const doubtId = await ask();
      await reply(doubtId, instructor, 'Answered').expect(201);

      const { body } = await inboxCount(instructor).expect(200);
      expect(body.unansweredCount).toBe(0);
    });

    it('counts it again when the learner reopens it', async () => {
      const doubtId = await ask();
      await reply(doubtId, instructor, 'Answered').expect(201);
      await reply(doubtId, learner, 'Still stuck').expect(201);

      const { body } = await inboxCount(instructor).expect(200);
      expect(body.unansweredCount).toBe(1);
    });

    it('shows an instructor only their own batches', async () => {
      await ask();
      const outsider = await createUser(database, 'INSTRUCTOR');

      const { body } = await inboxCount(outsider).expect(200);
      expect(body.unansweredCount).toBe(0);
    });

    it('filters inbox by batchId', async () => {
      await ask(learner);

      const otherBatch = await createBatch(database, admin.userId);
      const otherInstructor = await createUser(database, 'INSTRUCTOR');
      await assignInstructor(database, otherBatch, otherInstructor.userId);
      const otherLearner = await createUser(database, 'LEARNER');
      await enrol(database, otherBatch, otherLearner.userId);

      await request(app.getHttpServer())
        .post(`/batches/${otherBatch}/doubts`)
        .set(...authHeader(app, otherLearner))
        .send({ title: 'Other batch doubt', body: 'Details.' })
        .expect(201);

      const { body: mine } = await inboxList(instructor, { batchId }).expect(200);
      expect(mine).toHaveLength(1);
      expect(mine[0].batchId).toBe(batchId);
    });

    it('returns empty when filtering to a batch the instructor does not teach', async () => {
      await ask(learner);

      const { body } = await inboxList(instructor, { batchId: 'non-existent-batch' }).expect(200);
      expect(body).toHaveLength(0);
    });

    it('filters inbox by lessonId', async () => {
      const subjectId = await createSubject(database, batchId);
      const lessonId = await createLesson(database, subjectId, { title: 'Lesson 1', status: 'READY' });

      await request(app.getHttpServer())
        .post(`/batches/${batchId}/doubts`)
        .set(...authHeader(app, learner))
        .send({ title: 'Lesson doubt', body: 'Stuck.', anchorType: 'LESSON', anchorId: lessonId })
        .expect(201);

      await ask(other);

      const { body: filtered } = await inboxList(instructor, { lessonId }).expect(200);
      expect(filtered).toHaveLength(1);
      expect(filtered[0].anchorId).toBe(lessonId);
    });
  });

  describe('answered doubts close themselves', () => {
    async function answered(): Promise<string> {
      const doubtId = await ask();
      await reply(doubtId, instructor, 'Here is the answer.').expect(201);
      return doubtId;
    }

    it('closes after seven days of silence', async () => {
      const doubtId = await answered();

      clock.set('2026-09-01T09:00:00.000Z');
      await queue.enqueue(CLOSE_STALE_DOUBTS_JOB, undefined);

      expect(await statusOf(doubtId)).toBe('CLOSED');
    });

    it('leaves one answered six days ago alone', async () => {
      const doubtId = await answered();

      clock.set('2026-08-30T09:00:00.000Z');
      await queue.enqueue(CLOSE_STALE_DOUBTS_JOB, undefined);

      expect(await statusOf(doubtId)).toBe('ANSWERED');
    });

    it('resets the clock when the learner replies', async () => {
      const doubtId = await answered();

      clock.set('2026-08-29T09:00:00.000Z');
      await reply(doubtId, learner, 'One more thing').expect(201);

      clock.set('2026-09-01T09:00:00.000Z');
      await queue.enqueue(CLOSE_STALE_DOUBTS_JOB, undefined);

      expect(await statusOf(doubtId)).toBe('OPEN');
    });

    it('never closes one that was never answered', async () => {
      const doubtId = await ask();

      clock.set('2026-09-30T09:00:00.000Z');
      await queue.enqueue(CLOSE_STALE_DOUBTS_JOB, undefined);

      expect(await statusOf(doubtId)).toBe('OPEN');
    });

    it('sends the learner a warning before closing', async () => {
      await answered();

      clock.set('2026-08-30T09:00:00.000Z');
      await queue.enqueue(CLOSE_STALE_DOUBTS_JOB, undefined);

      const { body: notifications } = await request(app.getHttpServer())
        .get('/notifications')
        .set(...authHeader(app, learner))
        .expect(200);

      const warning = (notifications.data as Array<{ type: string; title: string }>).find(
        (n) => n.type === 'BATCH_DOUBT_REPLY' && n.title.includes('will close soon'),
      );
      expect(warning).toBeDefined();
    });

    it('does not send duplicate warnings on subsequent job runs', async () => {
      await answered();

      clock.set('2026-08-30T09:00:00.000Z');
      await queue.enqueue(CLOSE_STALE_DOUBTS_JOB, undefined);
      await queue.enqueue(CLOSE_STALE_DOUBTS_JOB, undefined);

      const { body: notifications } = await request(app.getHttpServer())
        .get('/notifications')
        .set(...authHeader(app, learner))
        .expect(200);

      const warnings = (notifications.data as Array<{ type: string; title: string }>).filter(
        (n) => n.type === 'BATCH_DOUBT_REPLY' && n.title.includes('will close soon'),
      );
      expect(warnings).toHaveLength(1);
    });
  });
});
