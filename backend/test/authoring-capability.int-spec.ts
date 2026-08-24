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
  assignInstructor,
  createBatch,
  createUser,
  enrol,
} from './support/factories';

describe('authoring capability and instructor batch scope', () => {
  let database: TestDatabase;
  let app: INestApplication;
  let clock: TestClock;
  let admin: TestActor;
  let assigned: TestActor;
  let unassigned: TestActor;
  let learner: TestActor;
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
    assigned = await createUser(database, 'INSTRUCTOR');
    unassigned = await createUser(database, 'INSTRUCTOR');
    learner = await createUser(database, 'LEARNER');
    batchId = await createBatch(database, admin.userId, '0', {
      status: 'DRAFT' as never,
      reviewState: 'DRAFT' as never,
    });
    await assignInstructor(database, batchId, assigned.userId);
  });

  describe('reading a batch', () => {
    it('lets an admin read any batch', async () => {
      const response = await request(app.getHttpServer())
        .get(`/batches/${batchId}`)
        .set(...authHeader(app, admin));

      expect(response.status).toBe(200);
      expect(response.body.batchId).toBe(batchId);
    });

    it('lets an assigned instructor read the batch', async () => {
      const response = await request(app.getHttpServer())
        .get(`/batches/${batchId}`)
        .set(...authHeader(app, assigned));

      expect(response.status).toBe(200);
      expect(response.body.batchId).toBe(batchId);
    });

    it('returns 404 for an unassigned instructor even on a published batch', async () => {
      const publishedId = await createBatch(database, admin.userId, '0', {
        status: 'ONGOING' as never,
        isActive: true,
        publishedAt: new Date('2026-08-01T00:00:00.000Z'),
        visibility: 'PUBLIC' as never,
      });

      const response = await request(app.getHttpServer())
        .get(`/batches/${publishedId}`)
        .set(...authHeader(app, unassigned));

      expect(response.status).toBe(404);
    });
  });

  describe('updating a batch', () => {
    it('lets an admin update any batch', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/batches/${batchId}`)
        .set(...authHeader(app, admin))
        .send({ title: 'Renamed by admin' });

      expect(response.status).toBe(200);
      expect(response.body.title).toBe('Renamed by admin');
    });

    it('lets an assigned instructor update authoring fields', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/batches/${batchId}`)
        .set(...authHeader(app, assigned))
        .send({ title: 'Renamed by instructor' });

      expect(response.status).toBe(200);
      expect(response.body.title).toBe('Renamed by instructor');
    });

    it('hides the batch from an unassigned instructor with 404, not 403', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/batches/${batchId}`)
        .set(...authHeader(app, unassigned))
        .send({ title: 'Renamed by a stranger' });

      expect(response.status).toBe(404);
    });

    it('hides the batch from an enrolled learner with 404, not 403', async () => {
      await enrol(database, batchId, learner.userId);

      const response = await request(app.getHttpServer())
        .patch(`/batches/${batchId}`)
        .set(...authHeader(app, learner))
        .send({ title: 'Renamed by a learner' });

      expect(response.status).toBe(404);
    });

    it('refuses an unauthenticated update', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/batches/${batchId}`)
        .send({ title: 'Renamed by nobody' });

      expect(response.status).toBe(401);
    });
  });

  describe('admin-only fields', () => {
    const adminOnly: Array<[string, unknown]> = [
      ['price', 4999],
      ['compareAtPrice', 9999],
      ['currency', 'USD'],
      ['visibility', 'CORPORATE_ONLY'],
      ['status', 'ONGOING'],
      ['certificateDesignId', 'some-design'],
    ];

    it.each(adminOnly)(
      'refuses %s for an assigned instructor and names the field',
      async (field, value) => {
        const response = await request(app.getHttpServer())
          .patch(`/batches/${batchId}`)
          .set(...authHeader(app, assigned))
          .send({ [field as string]: value });

        expect(response.status).toBe(403);
        expect(JSON.stringify(response.body)).toContain(field as string);
      },
    );

    it.each(adminOnly)('allows %s for an admin', async (field, value) => {
      const response = await request(app.getHttpServer())
        .patch(`/batches/${batchId}`)
        .set(...authHeader(app, admin))
        .send({ [field as string]: value });

      expect(response.status).toBe(200);
    });

    it('does not write any field when one admin-only field is refused', async () => {
      await request(app.getHttpServer())
        .patch(`/batches/${batchId}`)
        .set(...authHeader(app, assigned))
        .send({ title: 'Should not persist', price: 4999 })
        .expect(403);

      const after = await request(app.getHttpServer())
        .get(`/batches/${batchId}`)
        .set(...authHeader(app, admin))
        .expect(200);

      expect(after.body.title).not.toBe('Should not persist');
    });
  });

  describe('creating a batch', () => {
    const payload = {
      title: 'A new course',
      slug: 'a-new-course',
      price: 0,
      startDate: '2026-09-01T00:00:00.000Z',
      endDate: '2027-06-30T00:00:00.000Z',
    };

    it('lets an admin create a batch', async () => {
      const response = await request(app.getHttpServer())
        .post('/batches')
        .set(...authHeader(app, admin))
        .send(payload);

      expect(response.status).toBe(201);
    });

    it('lets an instructor create a batch for a reviewer to look at', async () => {
      const response = await request(app.getHttpServer())
        .post('/batches')
        .set(...authHeader(app, assigned))
        .send({ ...payload, slug: 'instructor-course' });

      expect(response.status).toBe(201);
      expect(response.body.reviewState).toBe('DRAFT');
    });

    it('refuses batch creation by a learner', async () => {
      const response = await request(app.getHttpServer())
        .post('/batches')
        .set(...authHeader(app, learner))
        .send({ ...payload, slug: 'learner-course' });

      expect(response.status).toBe(403);
    });
  });

  describe('the capability decision exposed to clients', () => {
    it('tells an admin they may edit everything', async () => {
      const response = await request(app.getHttpServer())
        .get(`/batches/${batchId}/capabilities`)
        .set(...authHeader(app, admin));

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        canEditContent: true,
        canEditCommercials: true,
        canReview: true,
        canPublish: true,
        canAssignInstructors: true,
      });
    });

    it('tells an assigned instructor they may edit content but not commercials', async () => {
      const response = await request(app.getHttpServer())
        .get(`/batches/${batchId}/capabilities`)
        .set(...authHeader(app, assigned));

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        canEditContent: true,
        canEditCommercials: false,
        canReview: false,
        canPublish: false,
        canAssignInstructors: false,
      });
    });

    it('hides capabilities for an unassigned instructor with 404', async () => {
      const response = await request(app.getHttpServer())
        .get(`/batches/${batchId}/capabilities`)
        .set(...authHeader(app, unassigned));

      expect(response.status).toBe(404);
    });
  });
});
