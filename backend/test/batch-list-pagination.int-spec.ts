import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';

import { createTestApp, authHeader, TestActor } from './support/test-app';
import {
  createTestDatabase,
  truncateAll,
  TestDatabase,
} from './support/test-database';
import { TestClock } from './support/test-clock';
import { createBatch, createUser } from './support/factories';

describe('GET /batches — pagination, filtering, sorting', () => {
  let database: TestDatabase;
  let app: INestApplication;
  const clock = new TestClock();
  let admin: TestActor;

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
    clock.set('2026-08-24T10:00:00.000Z');
    admin = await createUser(database, 'PLATFORM_ADMIN');
  });

  describe('pagination', () => {
    it('returns page 1 and page 2 with different rows and correct total', async () => {
      for (let i = 0; i < 7; i++) {
        await createBatch(database, admin.userId);
      }

      const page1 = await request(app.getHttpServer())
        .get('/batches')
        .query({ page: 1, limit: 3 })
        .set(...authHeader(app, admin))
        .expect(200);

      expect(page1.body.data).toHaveLength(3);
      expect(page1.body.pagination.total).toBe(7);
      expect(page1.body.pagination.totalPages).toBe(3);

      const page2 = await request(app.getHttpServer())
        .get('/batches')
        .query({ page: 2, limit: 3 })
        .set(...authHeader(app, admin))
        .expect(200);

      expect(page2.body.data).toHaveLength(3);

      const page1Ids = page1.body.data.map((b: { batchId: string }) => b.batchId);
      const page2Ids = page2.body.data.map((b: { batchId: string }) => b.batchId);
      const overlap = page1Ids.filter((id: string) => page2Ids.includes(id));
      expect(overlap).toHaveLength(0);
    });

    it('returns the last partial page correctly', async () => {
      for (let i = 0; i < 5; i++) {
        await createBatch(database, admin.userId);
      }

      const page3 = await request(app.getHttpServer())
        .get('/batches')
        .query({ page: 3, limit: 2 })
        .set(...authHeader(app, admin))
        .expect(200);

      expect(page3.body.data).toHaveLength(1);
      expect(page3.body.pagination.total).toBe(5);
      expect(page3.body.pagination.totalPages).toBe(3);
    });
  });

  describe('deliveryMode filter', () => {
    it('returns only batches matching the deliveryMode', async () => {
      await createBatch(database, admin.userId, '0', { deliveryMode: 'LIVE' });
      await createBatch(database, admin.userId, '0', { deliveryMode: 'LIVE' });
      await createBatch(database, admin.userId, '0', { deliveryMode: 'RECORDED' });
      await createBatch(database, admin.userId, '0', { deliveryMode: 'HYBRID' });

      const res = await request(app.getHttpServer())
        .get('/batches')
        .query({ deliveryMode: 'LIVE' })
        .set(...authHeader(app, admin))
        .expect(200);

      expect(res.body.pagination.total).toBe(2);
      res.body.data.forEach((b: { deliveryMode: string }) => {
        expect(b.deliveryMode).toBe('LIVE');
      });
    });
  });

  describe('createdFrom / createdTo filter', () => {
    it('narrows results to batches created within the date range', async () => {
      await createBatch(database, admin.userId, '0', {
        createdAt: new Date('2025-03-01T08:00:00.000Z'),
      });
      await createBatch(database, admin.userId, '0', {
        createdAt: new Date('2025-06-15T08:00:00.000Z'),
      });
      await createBatch(database, admin.userId, '0', {
        createdAt: new Date('2025-09-20T08:00:00.000Z'),
      });

      const res = await request(app.getHttpServer())
        .get('/batches')
        .query({ createdFrom: '2025-06-01', createdTo: '2025-08-31' })
        .set(...authHeader(app, admin))
        .expect(200);

      expect(res.body.pagination.total).toBe(1);
      expect(res.body.data[0].createdAt).toContain('2025-06-15');
    });

    it('includes batches created exactly on the boundary dates', async () => {
      await createBatch(database, admin.userId, '0', {
        createdAt: new Date('2025-07-01T00:00:00.000Z'),
      });
      await createBatch(database, admin.userId, '0', {
        createdAt: new Date('2025-07-31T23:00:00.000Z'),
      });
      await createBatch(database, admin.userId, '0', {
        createdAt: new Date('2025-08-01T00:00:00.000Z'),
      });

      const res = await request(app.getHttpServer())
        .get('/batches')
        .query({ createdFrom: '2025-07-01', createdTo: '2025-07-31' })
        .set(...authHeader(app, admin))
        .expect(200);

      expect(res.body.pagination.total).toBe(2);
    });
  });

  describe('orderBy', () => {
    it('newest returns batches in descending createdAt order', async () => {
      await createBatch(database, admin.userId, '0', {
        createdAt: new Date('2025-01-01T00:00:00.000Z'),
      });
      await createBatch(database, admin.userId, '0', {
        createdAt: new Date('2025-06-01T00:00:00.000Z'),
      });
      await createBatch(database, admin.userId, '0', {
        createdAt: new Date('2025-12-01T00:00:00.000Z'),
      });

      const res = await request(app.getHttpServer())
        .get('/batches')
        .query({ orderBy: 'newest' })
        .set(...authHeader(app, admin))
        .expect(200);

      const dates = res.body.data.map(
        (b: { createdAt: string }) => new Date(b.createdAt).getTime(),
      );
      for (let i = 1; i < dates.length; i++) {
        expect(dates[i - 1]).toBeGreaterThanOrEqual(dates[i]);
      }
    });

    it('oldest returns batches in ascending createdAt order', async () => {
      await createBatch(database, admin.userId, '0', {
        createdAt: new Date('2025-12-01T00:00:00.000Z'),
      });
      await createBatch(database, admin.userId, '0', {
        createdAt: new Date('2025-01-01T00:00:00.000Z'),
      });
      await createBatch(database, admin.userId, '0', {
        createdAt: new Date('2025-06-01T00:00:00.000Z'),
      });

      const res = await request(app.getHttpServer())
        .get('/batches')
        .query({ orderBy: 'oldest' })
        .set(...authHeader(app, admin))
        .expect(200);

      const dates = res.body.data.map(
        (b: { createdAt: string }) => new Date(b.createdAt).getTime(),
      );
      for (let i = 1; i < dates.length; i++) {
        expect(dates[i - 1]).toBeLessThanOrEqual(dates[i]);
      }
    });

    it('title_asc returns batches in ascending title order', async () => {
      await createBatch(database, admin.userId, '0', { title: 'Zebra course', slug: 'zebra-course' });
      await createBatch(database, admin.userId, '0', { title: 'Aardvark course', slug: 'aardvark-course' });
      await createBatch(database, admin.userId, '0', { title: 'Meerkat course', slug: 'meerkat-course' });

      const res = await request(app.getHttpServer())
        .get('/batches')
        .query({ orderBy: 'title_asc' })
        .set(...authHeader(app, admin))
        .expect(200);

      const titles = res.body.data.map((b: { title: string }) => b.title);
      for (let i = 1; i < titles.length; i++) {
        expect(titles[i - 1].localeCompare(titles[i])).toBeLessThanOrEqual(0);
      }
    });

    it('title_desc returns batches in descending title order', async () => {
      await createBatch(database, admin.userId, '0', { title: 'Zebra course', slug: 'zebra-course-d' });
      await createBatch(database, admin.userId, '0', { title: 'Aardvark course', slug: 'aardvark-course-d' });
      await createBatch(database, admin.userId, '0', { title: 'Meerkat course', slug: 'meerkat-course-d' });

      const res = await request(app.getHttpServer())
        .get('/batches')
        .query({ orderBy: 'title_desc' })
        .set(...authHeader(app, admin))
        .expect(200);

      const titles = res.body.data.map((b: { title: string }) => b.title);
      for (let i = 1; i < titles.length; i++) {
        expect(titles[i - 1].localeCompare(titles[i])).toBeGreaterThanOrEqual(0);
      }
    });
  });
});
