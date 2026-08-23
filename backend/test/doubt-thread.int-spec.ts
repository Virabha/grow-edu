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
  });

  describe('the instructor inbox', () => {
    function inbox(actor: TestActor, query: Record<string, string> = {}) {
      return request(app.getHttpServer())
        .get('/instructor/doubts/unanswered-count')
        .query(query)
        .set(...authHeader(app, actor));
    }

    it('counts what is waiting', async () => {
      await ask();
      await ask();

      const { body } = await inbox(instructor).expect(200);
      expect(body.unansweredCount).toBe(2);
    });

    it('stops counting a doubt once it is answered', async () => {
      const doubtId = await ask();
      await reply(doubtId, instructor, 'Answered').expect(201);

      const { body } = await inbox(instructor).expect(200);
      expect(body.unansweredCount).toBe(0);
    });

    it('counts it again when the learner reopens it', async () => {
      const doubtId = await ask();
      await reply(doubtId, instructor, 'Answered').expect(201);
      await reply(doubtId, learner, 'Still stuck').expect(201);

      const { body } = await inbox(instructor).expect(200);
      expect(body.unansweredCount).toBe(1);
    });

    it('shows an instructor only their own batches', async () => {
      await ask();
      const outsider = await createUser(database, 'INSTRUCTOR');

      const { body } = await inbox(outsider).expect(200);
      expect(body.unansweredCount).toBe(0);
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
  });
});
