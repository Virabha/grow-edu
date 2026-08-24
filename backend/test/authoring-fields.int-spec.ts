import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';

import {
  createTestDatabase,
  truncateAll,
  TestDatabase,
} from './support/test-database';
import { createTestApp, authHeader, TestActor } from './support/test-app';
import { TestClock } from './support/test-clock';
import {
  createBatch,
  createLesson,
  createSubject,
  createUser,
} from './support/factories';

describe('course authoring fields', () => {
  let database: TestDatabase;
  let app: INestApplication;
  let clock: TestClock;
  let admin: TestActor;
  let batchId: string;

  beforeAll(async () => {
    database = await createTestDatabase();
    clock = new TestClock();
    app = await createTestApp(database, clock);
  });

  afterAll(async () => {
    if (app) await app.close();
    if (database) await database.destroy();
  });

  beforeEach(async () => {
    await truncateAll(database);
    clock.set('2026-08-23T09:00:00.000Z');
    admin = await createUser(database, 'PLATFORM_ADMIN');
    batchId = await createBatch(database, admin.userId, '0', {
      status: 'DRAFT' as never,
      reviewState: 'DRAFT' as never,
    });
  });

  function patch(body: Record<string, unknown>) {
    return request(app.getHttpServer())
      .patch(`/batches/${batchId}`)
      .set(...authHeader(app, admin))
      .send(body);
  }

  async function seedCurriculum(id: string) {
    const subjectId = await createSubject(database, id);
    await createLesson(database, subjectId, { type: 'TEXT', order: 1 });
  }

  function read() {
    return request(app.getHttpServer())
      .get(`/batches/${batchId}`)
      .set(...authHeader(app, admin));
  }

  describe('description projection from descriptionRich', () => {
    it('derives description from descriptionRich when only descriptionRich is patched', async () => {
      const richDoc = [
        { type: 'p', children: [{ text: 'Hello world.' }] },
      ];

      await patch({ descriptionRich: richDoc }).expect(200);

      const { body } = await read().expect(200);

      expect(body.description).toBe('Hello world.');
    });

    it('does not overwrite description when only description is patched', async () => {
      await patch({ description: 'plain text only' }).expect(200);

      const { body } = await read().expect(200);

      expect(body.description).toBe('plain text only');
    });
  });

  describe('scalar fields', () => {
    it('round-trips level, promo video, target exam and estimated duration', async () => {
      await patch({
        level: 'INTERMEDIATE',
        promoVideoId: 'bunny-video-123',
        targetExam: 'NEET 2027',
        estimatedDurationMinutes: 480,
      }).expect(200);

      const { body } = await read().expect(200);

      expect(body.level).toBe('INTERMEDIATE');
      expect(body.promoVideoId).toBe('bunny-video-123');
      expect(body.targetExam).toBe('NEET 2027');
      expect(body.estimatedDurationMinutes).toBe(480);
    });

    it('rejects a level outside the allowed set', async () => {
      await patch({ level: 'IMPOSSIBLE' }).expect(400);
    });

    it('rejects a negative estimated duration', async () => {
      await patch({ estimatedDurationMinutes: -1 }).expect(400);
    });
  });

  describe('ordered list fields', () => {
    const listFields = ['outcomes', 'requirements', 'targetAudience'];

    it.each(listFields)('preserves the order of %s', async (field) => {
      const entries = ['first', 'second', 'third', 'fourth'];

      await patch({ [field]: entries }).expect(200);
      const { body } = await read().expect(200);

      expect(body[field]).toEqual(entries);
    });

    it.each(listFields)('reorders %s without losing entries', async (field) => {
      await patch({ [field]: ['a', 'b', 'c'] }).expect(200);
      await patch({ [field]: ['c', 'a', 'b'] }).expect(200);

      const { body } = await read().expect(200);
      expect(body[field]).toEqual(['c', 'a', 'b']);
    });

    it.each(listFields)('clears %s to an empty list', async (field) => {
      await patch({ [field]: ['a', 'b'] }).expect(200);
      await patch({ [field]: [] }).expect(200);

      const { body } = await read().expect(200);
      expect(body[field]).toEqual([]);
    });

    it('distinguishes never-set from cleared', async () => {
      const fresh = await read().expect(200);
      expect(fresh.body.outcomes).toEqual([]);

      await patch({ outcomes: ['something'] }).expect(200);
      await patch({ outcomes: [] }).expect(200);

      const { body } = await read().expect(200);
      expect(body.outcomes).toEqual([]);
    });

    it('rejects a list field that is not an array of strings', async () => {
      await patch({ outcomes: [{ not: 'a string' }] }).expect(400);
    });
  });

  describe('skills', () => {
    it('round-trips skills as a list of strings', async () => {
      await patch({ skills: ['React', 'TypeScript', 'Testing'] }).expect(200);

      const { body } = await read().expect(200);
      expect(body.skills).toEqual(['React', 'TypeScript', 'Testing']);
    });
  });

  describe('faq', () => {
    it('round-trips question and answer pairs in order', async () => {
      const faq = [
        { question: 'Do I need experience?', answer: 'No.' },
        { question: 'Is there a certificate?', answer: 'Yes.' },
      ];

      await patch({ faq }).expect(200);

      const { body } = await read().expect(200);
      expect(body.faq).toEqual(faq);
    });

    it('rejects a faq entry missing its answer', async () => {
      await patch({ faq: [{ question: 'Incomplete' }] }).expect(400);
    });
  });

  describe('nullable dates', () => {
    it('creates a self-paced course with no start or end date', async () => {
      const response = await request(app.getHttpServer())
        .post('/batches')
        .set(...authHeader(app, admin))
        .send({
          title: 'Self-paced course',
          slug: 'self-paced-course',
          price: 0,
          deliveryMode: 'RECORDED',
        });

      expect(response.status).toBe(201);
      expect(response.body.startDate).toBeNull();
      expect(response.body.endDate).toBeNull();
    });

    it('clears the dates on an existing dated batch', async () => {
      await patch({ startDate: null, endDate: null }).expect(200);

      const { body } = await read().expect(200);
      expect(body.startDate).toBeNull();
      expect(body.endDate).toBeNull();
    });

    it('still rejects an end date before its start date', async () => {
      await patch({
        startDate: '2027-01-01T00:00:00.000Z',
        endDate: '2026-01-01T00:00:00.000Z',
      }).expect(400);
    });
  });

  describe('unlisted visibility', () => {
    it('accepts unlisted as a visibility value', async () => {
      await patch({ visibility: 'UNLISTED' }).expect(200);

      const { body } = await read().expect(200);
      expect(body.visibility).toBe('UNLISTED');
    });
  });

  describe('rich description column', () => {
    it('is present and null until written', async () => {
      const { body } = await read().expect(200);
      expect(body.descriptionRich).toBeNull();
    });
  });

  describe('readers that predate nullable dates', () => {
    it('does not float undated courses to the top of the catalogue', async () => {
      await patch({ startDate: null, endDate: null }).expect(200);
      const dated = await createBatch(database, admin.userId, '0', {
        status: 'DRAFT' as never,
        startDate: new Date('2026-01-01T00:00:00.000Z'),
        endDate: new Date('2026-12-31T00:00:00.000Z'),
      });

      const { body } = await request(app.getHttpServer())
        .get('/batches')
        .set(...authHeader(app, admin))
        .expect(200);

      const ids = body.data.map((b: { batchId: string }) => b.batchId);
      expect(ids).toContain(dated);
      expect(ids.indexOf(dated)).toBeLessThan(ids.indexOf(batchId));
    });

    it('lets a self-paced recorded course be submitted for review without dates', async () => {
      const instructor = await createUser(database, 'INSTRUCTOR');
      const categoryId = '00000000-0000-0000-0000-000000000099';
      const selfPaced = await request(app.getHttpServer())
        .post('/batches')
        .set(...authHeader(app, admin))
        .send({
          title: 'Self-paced with no schedule',
          slug: 'self-paced-no-schedule',
          price: 0,
          deliveryMode: 'RECORDED',
          description: 'A course that runs whenever you like.',
          thumbnail: 'files/thumb.png',
          outcomes: ['Learn at your own pace'],
          categoryId,
        })
        .expect(201);

      await request(app.getHttpServer())
        .post(`/batches/${selfPaced.body.batchId}/instructors`)
        .set(...authHeader(app, admin))
        .send({ instructorId: instructor.userId, role: 'LEAD' })
        .expect(201);

      await seedCurriculum(selfPaced.body.batchId);

      await request(app.getHttpServer())
        .post(`/admin/courses/${selfPaced.body.batchId}/submit-for-review`)
        .set(...authHeader(app, admin))
        .send({})
        .expect(201);
    });

    it('still requires dates for a live batch', async () => {
      const instructor = await createUser(database, 'INSTRUCTOR');
      const live = await request(app.getHttpServer())
        .post('/batches')
        .set(...authHeader(app, admin))
        .send({
          title: 'Live batch with no schedule',
          slug: 'live-no-schedule',
          price: 0,
          deliveryMode: 'LIVE',
          description: 'A live cohort that forgot to say when.',
          thumbnail: 'files/thumb.png',
          outcomes: ['Attend the classes'],
        })
        .expect(201);

      await request(app.getHttpServer())
        .post(`/batches/${live.body.batchId}/instructors`)
        .set(...authHeader(app, admin))
        .send({ instructorId: instructor.userId, role: 'LEAD' })
        .expect(201);

      await seedCurriculum(live.body.batchId);

      const response = await request(app.getHttpServer())
        .post(`/admin/courses/${live.body.batchId}/submit-for-review`)
        .set(...authHeader(app, admin))
        .send({});

      expect(response.status).toBe(400);
      expect(JSON.stringify(response.body.missing)).toContain('date');
    });
  });
});
