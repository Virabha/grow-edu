import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';

import { createTestDatabase, truncateAll, TestDatabase } from './support/test-database';
import { createTestApp, TestActor, authHeader } from './support/test-app';
import { createUser } from './support/factories';
import { CacheService } from '../src/cache/cache.service';
import { SettingsService } from '../src/settings/settings.service';

const TEST_MAINTENANCE_MESSAGE = 'Integration test maintenance message.';
const TEST_MAINTENANCE_TITLE = 'Down for maintenance';

describe('maintenance mode', () => {
  let database: TestDatabase;
  let app: INestApplication;
  let admin: TestActor;
  let learner: TestActor;
  let settingsService: SettingsService;

  beforeAll(async () => {
    database = await createTestDatabase();
    app = await createTestApp(database);
    settingsService = app.get(SettingsService, { strict: false });
  });

  afterAll(async () => {
    if (app) await app.close();
    if (database) await database.destroy();
  });

  beforeEach(async () => {
    await truncateAll(database);
    const cache = app.get(CacheService, { strict: false });
    await cache.delByPrefix('settings:');
    admin = await createUser(database, 'PLATFORM_ADMIN');
    learner = await createUser(database, 'LEARNER');
  });

  it('passes normal requests through when maintenance is off', async () => {
    const res = await request(app.getHttpServer())
      .get('/categories')
      .set(...authHeader(app, learner));

    expect(res.status).not.toBe(503);
  });

  it('returns 503 MAINTENANCE_MODE for a learner request when maintenance is on', async () => {
    await settingsService.putGroup('maintenance', {
      enabled: true,
      title: TEST_MAINTENANCE_TITLE,
      message: TEST_MAINTENANCE_MESSAGE,
      expectedBack: '',
    });

    const res = await request(app.getHttpServer())
      .get('/categories')
      .set(...authHeader(app, learner));

    expect(res.status).toBe(503);
    expect(res.body.code).toBe('MAINTENANCE_MODE');
    expect(res.body.message).toBe(TEST_MAINTENANCE_MESSAGE);
  });

  it('lets a PLATFORM_ADMIN through even when maintenance is on', async () => {
    await settingsService.putGroup('maintenance', {
      enabled: true,
      title: TEST_MAINTENANCE_TITLE,
      message: TEST_MAINTENANCE_MESSAGE,
      expectedBack: '',
    });

    const res = await request(app.getHttpServer())
      .get('/categories')
      .set(...authHeader(app, admin));

    expect(res.status).not.toBe(503);
  });

  it('allows a PLATFORM_ADMIN to turn maintenance back off — no lockout', async () => {
    await settingsService.putGroup('maintenance', {
      enabled: true,
      title: TEST_MAINTENANCE_TITLE,
      message: TEST_MAINTENANCE_MESSAGE,
      expectedBack: '',
    });

    const disableRes = await request(app.getHttpServer())
      .put('/settings/maintenance')
      .set(...authHeader(app, admin))
      .send({ enabled: false, title: TEST_MAINTENANCE_TITLE, message: TEST_MAINTENANCE_MESSAGE, expectedBack: '' });

    expect(disableRes.status).toBe(200);

    const afterRes = await request(app.getHttpServer())
      .get('/categories')
      .set(...authHeader(app, learner));

    expect(afterRes.status).not.toBe(503);
  });

  it('allows sign-in via POST /auth/login when maintenance is on', async () => {
    await settingsService.putGroup('maintenance', {
      enabled: true,
      title: TEST_MAINTENANCE_TITLE,
      message: TEST_MAINTENANCE_MESSAGE,
      expectedBack: '',
    });

    const res = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'nobody@example.test', password: 'wrong' });

    expect(res.status).not.toBe(503);
  });

  it('exposes maintenance status at GET /public/maintenance regardless of mode', async () => {
    await settingsService.putGroup('maintenance', {
      enabled: true,
      title: TEST_MAINTENANCE_TITLE,
      message: TEST_MAINTENANCE_MESSAGE,
      expectedBack: '',
    });

    const res = await request(app.getHttpServer()).get('/public/maintenance');

    expect(res.status).toBe(200);
    expect(res.body.enabled).toBe(true);
    expect(res.body.message).toBe(TEST_MAINTENANCE_MESSAGE);
  });
});
