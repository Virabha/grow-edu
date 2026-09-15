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

describe('course ratings and reviews', () => {
  let database: TestDatabase;
  let app: INestApplication;
  const clock = new TestClock();

  let admin: TestActor;
  let instructor: TestActor;
  let learner: TestActor;
  let other: TestActor;
  let batchId: string;

  beforeAll(async () => {
    database = await createTestDatabase();
    app = await createTestApp(database, clock);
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
    batchId = await createBatch(database, admin.userId, '0', {
      publishedAt: new Date('2026-08-01T00:00:00.000Z'),
    });
    await assignInstructor(database, batchId, instructor.userId);
    await enrol(database, batchId, learner.userId);
    await enrol(database, batchId, other.userId);
  });

  function rate(actor: TestActor, body: Record<string, unknown>) {
    return request(app.getHttpServer())
      .post(`/batches/${batchId}/ratings`)
      .set(...authHeader(app, actor))
      .send(body);
  }

  function listPublic() {
    return request(app.getHttpServer()).get(`/batches/${batchId}/ratings`);
  }

  function adminList(query: Record<string, string> = {}) {
    return request(app.getHttpServer())
      .get('/admin/course-ratings')
      .query(query)
      .set(...authHeader(app, admin));
  }

  describe('leaving a review', () => {
    it('accepts a rating with a written review', async () => {
      const { body } = await rate(learner, {
        rating: 5,
        title: 'Excellent',
        body: 'The worked examples made it click.',
      }).expect(201);

      expect(body.rating).toBe(5);
      expect(body.status).toBe('PUBLISHED');
    });

    it('accepts a rating on its own', async () => {
      await rate(learner, { rating: 4 }).expect(201);
    });

    it('refuses a rating outside one to five', async () => {
      await rate(learner, { rating: 0 }).expect(400);
      await rate(learner, { rating: 6 }).expect(400);
    });

    it('refuses someone who is not enrolled', async () => {
      const stranger = await createUser(database, 'LEARNER');
      await rate(stranger, { rating: 5 }).expect(404);
    });

    it('keeps one review per learner, updating rather than duplicating', async () => {
      await rate(learner, { rating: 2, body: 'Too fast' }).expect(201);
      await rate(learner, { rating: 4, body: 'Better on a second pass' }).expect(
        201,
      );

      const { body } = await listPublic().expect(200);
      expect(body.items).toHaveLength(1);
      expect(body.items[0].rating).toBe(4);
    });
  });

  describe('what the public sees', () => {
    it('lists published reviews with the average and the count', async () => {
      await rate(learner, { rating: 5 }).expect(201);
      await rate(other, { rating: 3 }).expect(201);

      const { body } = await listPublic().expect(200);

      expect(body.items).toHaveLength(2);
      expect(body.average).toBe(4);
      expect(body.count).toBe(2);
    });

    it('reports no reviews honestly rather than as a zero score', async () => {
      const { body } = await listPublic().expect(200);

      expect(body.count).toBe(0);
      expect(body.average).toBeNull();
    });

    it('breaks the ratings down by star', async () => {
      await rate(learner, { rating: 5 }).expect(201);
      await rate(other, { rating: 5 }).expect(201);

      const { body } = await listPublic().expect(200);
      expect(body.distribution['5']).toBe(2);
      expect(body.distribution['1']).toBe(0);
    });

    it('leaves a hidden review out of the list and the average', async () => {
      const { body: created } = await rate(learner, { rating: 1 }).expect(201);
      await rate(other, { rating: 5 }).expect(201);

      await request(app.getHttpServer())
        .post(`/admin/course-ratings/${created.ratingId}/hide`)
        .set(...authHeader(app, admin))
        .send({ reason: 'Abusive language' })
        .expect(201);

      const { body } = await listPublic().expect(200);
      expect(body.items).toHaveLength(1);
      expect(body.average).toBe(5);
    });
  });

  describe('moderation', () => {
    async function aReview(): Promise<string> {
      const { body } = await rate(learner, {
        rating: 2,
        body: 'Not what I expected',
      }).expect(201);
      return body.ratingId as string;
    }

    it('lists every review for an admin, hidden ones included', async () => {
      const ratingId = await aReview();
      await request(app.getHttpServer())
        .post(`/admin/course-ratings/${ratingId}/hide`)
        .set(...authHeader(app, admin))
        .send({ reason: 'Spam' })
        .expect(201);

      const { body } = await adminList().expect(200);
      expect(body.items).toHaveLength(1);
      expect(body.items[0].status).toBe('HIDDEN');
    });

    it('records why something was hidden', async () => {
      const ratingId = await aReview();
      await request(app.getHttpServer())
        .post(`/admin/course-ratings/${ratingId}/hide`)
        .set(...authHeader(app, admin))
        .send({ reason: 'Contains a phone number' })
        .expect(201);

      const { body } = await adminList().expect(200);
      expect(body.items[0].hiddenReason).toBe('Contains a phone number');
    });

    it('refuses to hide something without saying why', async () => {
      const ratingId = await aReview();
      await request(app.getHttpServer())
        .post(`/admin/course-ratings/${ratingId}/hide`)
        .set(...authHeader(app, admin))
        .send({})
        .expect(400);
    });

    it('can put a hidden review back', async () => {
      const ratingId = await aReview();
      await request(app.getHttpServer())
        .post(`/admin/course-ratings/${ratingId}/hide`)
        .set(...authHeader(app, admin))
        .send({ reason: 'Mistake' })
        .expect(201);

      await request(app.getHttpServer())
        .post(`/admin/course-ratings/${ratingId}/publish`)
        .set(...authHeader(app, admin))
        .send({})
        .expect(201);

      const { body } = await listPublic().expect(200);
      expect(body.items).toHaveLength(1);
    });

    it('filters by rating', async () => {
      await rate(learner, { rating: 1 }).expect(201);
      await rate(other, { rating: 5 }).expect(201);

      const { body } = await adminList({ rating: '1' }).expect(200);
      expect(body.items).toHaveLength(1);
      expect(body.items[0].rating).toBe(1);
    });

    it('searches title, body, author, and course', async () => {
      await rate(learner, {
        rating: 4,
        title: 'Crystal clear teaching',
        body: 'Worked examples landed',
      }).expect(201);
      await rate(other, {
        rating: 2,
        title: 'Unrelated',
        body: 'Something else',
      }).expect(201);

      const { body } = await adminList({ q: 'Crystal' }).expect(200);
      expect(body.items).toHaveLength(1);
      expect(body.items[0].title).toContain('Crystal');
      expect(body.pagination.total).toBe(1);
    });

    it('paginates the moderation list', async () => {
      await rate(learner, { rating: 5, title: 'First' }).expect(201);
      await rate(other, { rating: 3, title: 'Second' }).expect(201);

      const { body } = await adminList({ page: '1', limit: '1' }).expect(200);
      expect(body.items).toHaveLength(1);
      expect(body.pagination).toEqual({
        page: 1,
        limit: 1,
        total: 2,
        totalPages: 2,
      });
      expect(body.count).toBe(2);
    });

    it('lets a platform admin reply without being on the course', async () => {
      const { body: created } = await rate(learner, {
        rating: 3,
        body: 'Needs a reply',
      }).expect(201);

      await request(app.getHttpServer())
        .post(`/admin/course-ratings/${created.ratingId}/reply`)
        .set(...authHeader(app, admin))
        .send({ body: 'Thanks — noted.' })
        .expect(201);

      const { body } = await adminList().expect(200);
      expect(body.items[0].instructorReply).toContain('noted');
      expect(body.items[0].repliedAt).toBeTruthy();
      expect(body.items[0].author.email).toBeTruthy();
    });

    it('refuses a learner the moderation list', async () => {
      await request(app.getHttpServer())
        .get('/admin/course-ratings')
        .set(...authHeader(app, learner))
        .expect(403);
    });
  });

  describe('the instructor answers', () => {
    it('lets the assigned instructor reply to a review', async () => {
      const { body: created } = await rate(learner, {
        rating: 3,
        body: 'The middle section dragged',
      }).expect(201);

      await request(app.getHttpServer())
        .post(`/batches/${batchId}/ratings/${created.ratingId}/reply`)
        .set(...authHeader(app, instructor))
        .send({ body: 'Fair — I have re-cut that section.' })
        .expect(201);

      const { body } = await listPublic().expect(200);
      expect(body.items[0].instructorReply).toContain('re-cut');
    });

    it('refuses a reply from a learner', async () => {
      const { body: created } = await rate(learner, { rating: 3 }).expect(201);

      await request(app.getHttpServer())
        .post(`/batches/${batchId}/ratings/${created.ratingId}/reply`)
        .set(...authHeader(app, other))
        .send({ body: 'I agree' })
        .expect(403);
    });
  });
});
