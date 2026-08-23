import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { eq } from 'drizzle-orm';
import { batches, certificateDesigns } from '../src/database/schema';
import { createTestApp, authHeader, TestActor } from './support/test-app';
import { createTestDatabase, truncateAll, TestDatabase } from './support/test-database';
import { TestClock } from './support/test-clock';
import { createUser, createBatch } from './support/factories';

describe('certificate designs', () => {
  let database: TestDatabase;
  let app: INestApplication;
  let clock: TestClock;
  let admin: TestActor;
  let instructor: TestActor;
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
    clock.reset();
    await truncateAll(database);
    admin = await createUser(database, 'PLATFORM_ADMIN');
    instructor = await createUser(database, 'INSTRUCTOR');
    learner = await createUser(database, 'LEARNER');
    batchId = await createBatch(database, admin.userId);
  });

  type DesignResponse = {
    designId: string;
    name: string;
    description: string;
    presetKey: string | null;
    isDefault: boolean;
    isArchived: boolean;
    design: Record<string, unknown>;
  };

  async function postDesign(
    name: string,
    extra: Record<string, unknown> = {},
  ): Promise<DesignResponse> {
    const res = await request(app.getHttpServer())
      .post('/certificate-designs')
      .set(...authHeader(app, admin))
      .send({ name, ...extra })
      .expect(201);
    return res.body as DesignResponse;
  }

  describe('role enforcement', () => {
    it('refuses an INSTRUCTOR with 403', async () => {
      await request(app.getHttpServer())
        .get('/certificate-designs/presets')
        .set(...authHeader(app, instructor))
        .expect(403);
    });

    it('refuses a LEARNER with 403', async () => {
      await request(app.getHttpServer())
        .get('/certificate-designs/presets')
        .set(...authHeader(app, learner))
        .expect(403);
    });
  });

  describe('presets gallery', () => {
    it('returns a non-empty list of preset entries each with key, name, category and design', async () => {
      const res = await request(app.getHttpServer())
        .get('/certificate-designs/presets')
        .set(...authHeader(app, admin))
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);
      expect((res.body as unknown[]).length).toBeGreaterThan(0);

      const first = (res.body as Record<string, unknown>[])[0];
      expect(first).toHaveProperty('key');
      expect(first).toHaveProperty('name');
      expect(first).toHaveProperty('category');
      expect(first).toHaveProperty('design');
    });
  });

  describe('create and read back', () => {
    it('persists name, description and design overrides and returns them on a subsequent GET', async () => {
      const created = await postDesign('My Certificate', {
        description: 'A test template',
        design: { fontFamily: 'SANS' },
      });

      expect(created.designId).toBeDefined();
      expect(created.name).toBe('My Certificate');
      expect(created.description).toBe('A test template');
      expect(created.design.fontFamily).toBe('SANS');
      expect(created.isArchived).toBe(false);

      const res = await request(app.getHttpServer())
        .get(`/certificate-designs/${created.designId}`)
        .set(...authHeader(app, admin))
        .expect(200);

      const body = res.body as DesignResponse;
      expect(body.designId).toBe(created.designId);
      expect(body.name).toBe('My Certificate');
      expect(body.description).toBe('A test template');
      expect(body.design.fontFamily).toBe('SANS');
    });

    it('marks the very first design created as the default', async () => {
      const created = await postDesign('First Design');
      expect(created.isDefault).toBe(true);
    });

    it('creates from a preset key and merges preset fields into the design', async () => {
      const created = await postDesign('Preset-Based', {
        presetKey: 'ivy-collegiate',
      });

      expect(created.presetKey).toBe('ivy-collegiate');
      expect(created.design.fontFamily).toBe('SERIF');
    });
  });

  describe('update', () => {
    it('applies partial updates and the new values are visible on a subsequent GET', async () => {
      const created = await postDesign('Original Name', { description: 'Original desc' });

      const updateRes = await request(app.getHttpServer())
        .put(`/certificate-designs/${created.designId}`)
        .set(...authHeader(app, admin))
        .send({ name: 'Updated Name', description: 'Updated desc' })
        .expect(200);

      const updated = updateRes.body as DesignResponse;
      expect(updated.name).toBe('Updated Name');
      expect(updated.description).toBe('Updated desc');

      const readRes = await request(app.getHttpServer())
        .get(`/certificate-designs/${created.designId}`)
        .set(...authHeader(app, admin))
        .expect(200);

      const read = readRes.body as DesignResponse;
      expect(read.name).toBe('Updated Name');
      expect(read.description).toBe('Updated desc');
    });

    it('merges design fields rather than replacing the whole object', async () => {
      const created = await postDesign('Merge Test', {
        design: { fontFamily: 'SANS', orientation: 'PORTRAIT' },
      });

      await request(app.getHttpServer())
        .put(`/certificate-designs/${created.designId}`)
        .set(...authHeader(app, admin))
        .send({ design: { fontFamily: 'SERIF' } })
        .expect(200);

      const readRes = await request(app.getHttpServer())
        .get(`/certificate-designs/${created.designId}`)
        .set(...authHeader(app, admin))
        .expect(200);

      const body = readRes.body as DesignResponse;
      expect(body.design.fontFamily).toBe('SERIF');
      expect(body.design.orientation).toBe('PORTRAIT');
    });
  });

  describe('duplicate', () => {
    it('produces a second row with a distinct designId', async () => {
      const original = await postDesign('Source Template');

      const dupRes = await request(app.getHttpServer())
        .post(`/certificate-designs/${original.designId}/duplicate`)
        .set(...authHeader(app, admin))
        .expect(201);

      const dup = dupRes.body as DesignResponse;
      expect(dup.designId).toBeDefined();
      expect(dup.designId).not.toBe(original.designId);
    });

    it('editing the original does not alter the duplicate — they are genuinely independent rows', async () => {
      const original = await postDesign('Base Template');

      const dupRes = await request(app.getHttpServer())
        .post(`/certificate-designs/${original.designId}/duplicate`)
        .set(...authHeader(app, admin))
        .expect(201);

      const duplicateId = (dupRes.body as DesignResponse).designId;

      await request(app.getHttpServer())
        .put(`/certificate-designs/${original.designId}`)
        .set(...authHeader(app, admin))
        .send({ name: 'Renamed Original' })
        .expect(200);

      const dupRead = await request(app.getHttpServer())
        .get(`/certificate-designs/${duplicateId}`)
        .set(...authHeader(app, admin))
        .expect(200);

      const dupBody = dupRead.body as DesignResponse;
      expect(dupBody.name).toBe('Base Template copy');
      expect(dupBody.name).not.toBe('Renamed Original');
    });

    it('the duplicate shares the design fields of the original at the time of duplication', async () => {
      const original = await postDesign('With SANS Font', {
        design: { fontFamily: 'SANS' },
      });

      const dupRes = await request(app.getHttpServer())
        .post(`/certificate-designs/${original.designId}/duplicate`)
        .set(...authHeader(app, admin))
        .expect(201);

      const dup = dupRes.body as DesignResponse;
      expect(dup.design.fontFamily).toBe('SANS');
    });
  });

  describe('making a design the default', () => {
    it('un-defaults the previous default so there is exactly one default at all times', async () => {
      const designA = await postDesign('Design A');
      const designB = await postDesign('Design B');

      expect(designA.isDefault).toBe(true);
      expect(designB.isDefault).toBe(false);

      await request(app.getHttpServer())
        .post(`/certificate-designs/${designB.designId}/default`)
        .set(...authHeader(app, admin))
        .expect(201);

      const rows = await database.db
        .select({
          designId: certificateDesigns.designId,
          isDefault: certificateDesigns.isDefault,
        })
        .from(certificateDesigns);

      const defaults = rows.filter((r) => r.isDefault);
      expect(defaults).toHaveLength(1);
      expect(defaults[0].designId).toBe(designB.designId);

      const aRows = rows.filter((r) => r.designId === designA.designId);
      expect(aRows).toHaveLength(1);
      expect(aRows[0].isDefault).toBe(false);
    });

    it('the POST response reflects the new default state', async () => {
      const designA = await postDesign('Old Default');
      const designB = await postDesign('New Default');

      const res = await request(app.getHttpServer())
        .post(`/certificate-designs/${designB.designId}/default`)
        .set(...authHeader(app, admin))
        .expect(201);

      const body = res.body as DesignResponse;
      expect(body.designId).toBe(designB.designId);
      expect(body.isDefault).toBe(true);
      expect(designA.designId).toBeDefined();
    });
  });

  describe('assigning a design to a batch', () => {
    it('returns the batchId and designId in the response body', async () => {
      const design = await postDesign('Batch Design');

      const res = await request(app.getHttpServer())
        .put(`/certificate-designs/assign/${batchId}`)
        .set(...authHeader(app, admin))
        .send({ designId: design.designId })
        .expect(200);

      const body = res.body as { batchId: string; certificateDesignId: string };
      expect(body.batchId).toBe(batchId);
      expect(body.certificateDesignId).toBe(design.designId);
    });

    it('persists the assignment so the batch row reflects the chosen design', async () => {
      const design = await postDesign('Persisted Batch Design');

      await request(app.getHttpServer())
        .put(`/certificate-designs/assign/${batchId}`)
        .set(...authHeader(app, admin))
        .send({ designId: design.designId })
        .expect(200);

      const batchRows = await database.db
        .select({ certificateDesignId: batches.certificateDesignId })
        .from(batches)
        .where(eq(batches.batchId, batchId));

      expect(batchRows).toHaveLength(1);
      expect(batchRows[0].certificateDesignId).toBe(design.designId);
    });

    it('allows clearing the assignment by sending designId: null', async () => {
      const design = await postDesign('Clearable Design');

      await request(app.getHttpServer())
        .put(`/certificate-designs/assign/${batchId}`)
        .set(...authHeader(app, admin))
        .send({ designId: design.designId })
        .expect(200);

      await request(app.getHttpServer())
        .put(`/certificate-designs/assign/${batchId}`)
        .set(...authHeader(app, admin))
        .send({ designId: null })
        .expect(200);

      const batchRows = await database.db
        .select({ certificateDesignId: batches.certificateDesignId })
        .from(batches)
        .where(eq(batches.batchId, batchId));

      expect(batchRows).toHaveLength(1);
      expect(batchRows[0].certificateDesignId).toBeNull();
    });
  });

  describe('delete', () => {
    it('deletes a non-default, unassigned design and returns { success: true }', async () => {
      const defaultDesign = await postDesign('Default Anchor');
      const deletable = await postDesign('Deletable Design');

      expect(defaultDesign.isDefault).toBe(true);
      expect(deletable.isDefault).toBe(false);

      const res = await request(app.getHttpServer())
        .delete(`/certificate-designs/${deletable.designId}`)
        .set(...authHeader(app, admin))
        .expect(200);

      expect((res.body as { success: boolean }).success).toBe(true);

      await request(app.getHttpServer())
        .get(`/certificate-designs/${deletable.designId}`)
        .set(...authHeader(app, admin))
        .expect(404);
    });

    it('refuses to delete the current default design with 400 — caller must set another default first', async () => {
      const defaultDesign = await postDesign('The Only Default');
      expect(defaultDesign.isDefault).toBe(true);

      await request(app.getHttpServer())
        .delete(`/certificate-designs/${defaultDesign.designId}`)
        .set(...authHeader(app, admin))
        .expect(400);

      const rows = await database.db
        .select({ designId: certificateDesigns.designId })
        .from(certificateDesigns)
        .where(eq(certificateDesigns.designId, defaultDesign.designId));

      expect(rows).toHaveLength(1);
    });

    it('refuses to delete a design that is currently assigned to a batch with 400 — prevents orphaning the course', async () => {
      const defaultDesign = await postDesign('Default Anchor');
      const assigned = await postDesign('Assigned To Batch');

      expect(defaultDesign.isDefault).toBe(true);
      expect(assigned.isDefault).toBe(false);

      await request(app.getHttpServer())
        .put(`/certificate-designs/assign/${batchId}`)
        .set(...authHeader(app, admin))
        .send({ designId: assigned.designId })
        .expect(200);

      await request(app.getHttpServer())
        .delete(`/certificate-designs/${assigned.designId}`)
        .set(...authHeader(app, admin))
        .expect(400);

      const rows = await database.db
        .select({ designId: certificateDesigns.designId })
        .from(certificateDesigns)
        .where(eq(certificateDesigns.designId, assigned.designId));

      expect(rows).toHaveLength(1);
    });
  });
});
