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
} from './support/factories';
import { eq } from 'drizzle-orm';
import { batches } from '../src/database/schema';

type ReviewState = 'DRAFT' | 'PENDING_REVIEW' | 'CHANGES_REQUESTED' | 'APPROVED';
type BatchStatus = 'DRAFT' | 'UPCOMING' | 'ONGOING' | 'COMPLETED' | 'ARCHIVED';

async function setReviewState(
  database: TestDatabase,
  batchId: string,
  reviewState: ReviewState,
  status?: BatchStatus,
): Promise<void> {
  await database.db
    .update(batches)
    .set({ reviewState, ...(status ? { status } : {}) })
    .where(eq(batches.batchId, batchId));
}

describe('course autosave write contract', () => {
  let database: TestDatabase;
  let app: INestApplication;
  let clock: TestClock;
  let admin: TestActor;
  let instructor: TestActor;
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
    instructor = await createUser(database, 'INSTRUCTOR');
    batchId = await createBatch(database, admin.userId, '0', {
      status: 'DRAFT' as never,
      reviewState: 'DRAFT' as never,
    });
    await assignInstructor(database, batchId, instructor.userId);
  });

  function read(actor: TestActor = admin) {
    return request(app.getHttpServer())
      .get(`/batches/${batchId}`)
      .set(...authHeader(app, actor));
  }

  function patch(body: Record<string, unknown>, actor: TestActor = admin) {
    return request(app.getHttpServer())
      .patch(`/batches/${batchId}`)
      .set(...authHeader(app, actor))
      .send(body);
  }

  async function currentVersion(): Promise<string> {
    const { body } = await read().expect(200);
    return body.version;
  }

  describe('partial writes', () => {
    it('writes only the fields it was sent', async () => {
      await patch({ title: 'Original', shortDescription: 'Kept' }).expect(200);
      await patch({ title: 'Changed' }).expect(200);

      const { body } = await read().expect(200);
      expect(body.title).toBe('Changed');
      expect(body.shortDescription).toBe('Kept');
    });
  });

  describe('rich documents', () => {
    const document = [
      {
        type: 'p',
        children: [{ text: 'Plain ' }, { text: 'bold', bold: true }],
      },
      {
        type: 'img',
        url: 'https://cdn.example.test/diagram.png',
        children: [{ text: '' }],
      },
    ];

    it('stores every node of a rich description rather than emptying them', async () => {
      await patch({
        descriptionRich: document,
        description: 'Plain bold',
      }).expect(200);

      const { body } = await read().expect(200);
      expect(body.descriptionRich).toEqual(document);
      expect(body.description).toBe('Plain bold');
    });

    it('keeps nested marks and attributes on each node', async () => {
      await patch({ descriptionRich: document }).expect(200);

      const { body } = await read().expect(200);
      expect(body.descriptionRich[0].children[1]).toEqual({
        text: 'bold',
        bold: true,
      });
      expect(body.descriptionRich[1].url).toBe(
        'https://cdn.example.test/diagram.png',
      );
    });

    it('leaves the rich description alone when a write does not mention it', async () => {
      await patch({ descriptionRich: document }).expect(200);
      await patch({ title: 'Renamed' }).expect(200);

      const { body } = await read().expect(200);
      expect(body.descriptionRich).toEqual(document);
    });
  });

  describe('optimistic concurrency', () => {
    it('exposes a version token on read', async () => {
      const { body } = await read().expect(200);
      expect(typeof body.version).toBe('string');
      expect(body.version.length).toBeGreaterThan(0);
    });

    it('accepts a write carrying the current version and returns the new one', async () => {
      const version = await currentVersion();

      clock.set('2026-08-23T09:05:00.000Z');
      const response = await patch({ title: 'With token', version }).expect(200);

      expect(response.body.version).toBeDefined();
      expect(response.body.version).not.toBe(version);
    });

    it('refuses a write carrying a stale version with 409', async () => {
      const stale = await currentVersion();

      clock.set('2026-08-23T09:05:00.000Z');
      await patch({ title: 'First writer wins', version: stale }).expect(200);

      clock.set('2026-08-23T09:10:00.000Z');
      const response = await patch({ title: 'Second writer', version: stale });

      expect(response.status).toBe(409);
    });

    it('writes nothing when the version is stale', async () => {
      const stale = await currentVersion();

      clock.set('2026-08-23T09:05:00.000Z');
      await patch({ title: 'First writer wins', version: stale }).expect(200);

      clock.set('2026-08-23T09:10:00.000Z');
      await patch({ title: 'Should not persist', version: stale }).expect(409);

      const { body } = await read().expect(200);
      expect(body.title).toBe('First writer wins');
    });

    it('succeeds after reloading the current version', async () => {
      const stale = await currentVersion();
      clock.set('2026-08-23T09:05:00.000Z');
      await patch({ title: 'First', version: stale }).expect(200);

      clock.set('2026-08-23T09:10:00.000Z');
      await patch({ title: 'Rejected', version: stale }).expect(409);

      const fresh = await currentVersion();
      clock.set('2026-08-23T09:15:00.000Z');
      await patch({ title: 'Accepted', version: fresh }).expect(200);

      const { body } = await read().expect(200);
      expect(body.title).toBe('Accepted');
    });

    it('still accepts a write with no version token at all', async () => {
      await patch({ title: 'Unversioned' }).expect(200);

      const { body } = await read().expect(200);
      expect(body.title).toBe('Unversioned');
    });
  });

  describe('review-state gating', () => {
    it('accepts writes while in draft', async () => {
      await patch({ title: 'Draft edit' }).expect(200);
    });

    it('accepts writes while changes are requested', async () => {
      await setReviewState(database, batchId, 'CHANGES_REQUESTED');
      await patch({ title: 'Post-feedback edit' }).expect(200);
    });

    it('refuses writes while under review', async () => {
      await setReviewState(database, batchId, 'PENDING_REVIEW');

      const response = await patch({ title: 'Sneaky edit' });

      expect(response.status).toBe(409);
      expect(JSON.stringify(response.body)).toContain('review');
    });

    it('refuses writes while approved', async () => {
      await setReviewState(database, batchId, 'APPROVED');

      const response = await patch({ title: 'Edit a live course' });

      expect(response.status).toBe(409);
    });

    it('distinguishes locked-for-review from published in its reason', async () => {
      await setReviewState(database, batchId, 'PENDING_REVIEW');
      const underReview = await patch({ title: 'a' });

      await setReviewState(database, batchId, 'APPROVED');
      const approved = await patch({ title: 'b' });

      expect(underReview.body.code).not.toBe(approved.body.code);
    });
  });

  describe('reopening an approved course for editing', () => {
    beforeEach(async () => {
      await setReviewState(database, batchId, 'APPROVED', 'ONGOING');
    });

    function reopen(actor: TestActor = admin) {
      return request(app.getHttpServer())
        .post(`/batches/${batchId}/reopen-for-editing`)
        .set(...authHeader(app, actor))
        .send({});
    }

    it('moves the course to changes requested', async () => {
      await reopen().expect(201);

      const { body } = await read().expect(200);
      expect(body.reviewState).toBe('CHANGES_REQUESTED');
    });

    it('removes the course from the catalogue in the same operation', async () => {
      await reopen().expect(201);

      const { body } = await request(app.getHttpServer())
        .get('/batches')
        .expect(200);

      const ids = body.data.map((b: { batchId: string }) => b.batchId);
      expect(ids).not.toContain(batchId);
    });

    it('makes the course editable again', async () => {
      await reopen().expect(201);
      await patch({ title: 'Now editable' }).expect(200);
    });

    it('lets an assigned instructor reopen their own course', async () => {
      await reopen(instructor).expect(201);
    });

    it('records the reopening in the review history', async () => {
      await reopen().expect(201);

      const { body } = await request(app.getHttpServer())
        .get(`/admin/courses/${batchId}/review-history`)
        .set(...authHeader(app, admin))
        .expect(200);

      expect(JSON.stringify(body)).toContain('CHANGES_REQUESTED');
    });

    it('refuses to reopen a course that is only a draft', async () => {
      await setReviewState(database, batchId, 'DRAFT');

      await reopen().expect(409);
    });
  });
});
