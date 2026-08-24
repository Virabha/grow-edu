import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';

import {
  createTestDatabase,
  truncateAll,
  TestDatabase,
} from './support/test-database';
import { createTestApp, TestActor } from './support/test-app';
import { createSignInUser } from './support/factories';
import { TEST_MAX_DEVICES } from './support/test-env';
import { AppConfigService } from '../src/config';
import { and, eq } from 'drizzle-orm';
import { userDevices } from '../src/database/schema';

const MAX_DEVICES = TEST_MAX_DEVICES;
const PASSWORD = 'correct-horse-battery-staple';

type Device = { userAgent: string; ip: string };

describe('device limit at sign-in', () => {
  let database: TestDatabase;
  let app: INestApplication;
  let student: TestActor;
  let run = 0;

  function device(n: number): Device {
    return { userAgent: `groEdu-test-device-${n}`, ip: `10.${run}.0.${n}` };
  }

  beforeAll(async () => {
    database = await createTestDatabase();
    app = await createTestApp(database);

    const configured = app
      .get(AppConfigService, { strict: false })
      .maxDevicesPerUser;
    expect(configured).toBe(MAX_DEVICES);
  });

  afterAll(async () => {
    if (app) await app.close();
    if (database) await database.destroy();
  });

  beforeEach(async () => {
    run += 1;
    await truncateAll(database);
    student = await createSignInUser(database, 'LEARNER', PASSWORD);
  });

  function signIn(from: Device) {
    return request(app.getHttpServer())
      .post('/auth/login')
      .set('User-Agent', from.userAgent)
      .set('X-Forwarded-For', from.ip)
      .send({ email: student.email, password: PASSWORD });
  }

  async function fillEveryDeviceSlot(): Promise<string> {
    let token = '';
    for (let n = 0; n < MAX_DEVICES; n++) {
      const response = await signIn(device(n)).expect(200);
      token ||= response.body.access_token;
    }
    return token;
  }

  it('admits sign-ins up to the configured limit', async () => {
    for (let n = 0; n < MAX_DEVICES; n++) {
      const response = await signIn(device(n));
      expect(response.status).toBe(200);
      expect(response.body.access_token).toEqual(expect.any(String));
    }
  });

  it('refuses a sign-in from one device past the limit', async () => {
    await fillEveryDeviceSlot();

    const refused = await signIn(device(MAX_DEVICES));

    expect(refused.status).toBe(403);
    expect(refused.body.access_token).toBeUndefined();
  });

  it('names the device limit as the reason so the student can act on it', async () => {
    await fillEveryDeviceSlot();

    const refused = await signIn(device(MAX_DEVICES));

    expect(refused.body.code).toBe('DEVICE_LIMIT_REACHED');
    expect(refused.body.limit).toBe(MAX_DEVICES);
    expect(refused.body.message).toMatch(/sign out/i);
  });

  it('describes the devices already signed in so one can be chosen', async () => {
    await fillEveryDeviceSlot();

    const refused = await signIn(device(MAX_DEVICES));

    expect(refused.body.devices).toHaveLength(MAX_DEVICES);
    expect(refused.body.devices[0]).toEqual(
      expect.objectContaining({
        deviceId: expect.any(String),
        browser: expect.any(String),
        os: expect.any(String),
        deviceType: expect.any(String),
        lastActiveAt: expect.any(String),
      }),
    );
    expect(refused.body.evictionToken).toEqual(expect.any(String));
  });

  it('signs out a chosen device and completes the sign-in in one go', async () => {
    await fillEveryDeviceSlot();
    const refused = await signIn(device(MAX_DEVICES)).expect(403);
    const chosen = refused.body.devices[0].deviceId;

    const admitted = await request(app.getHttpServer())
      .post('/auth/devices/evict')
      .set('User-Agent', device(MAX_DEVICES).userAgent)
      .set('X-Forwarded-For', device(MAX_DEVICES).ip)
      .send({
        evictionToken: refused.body.evictionToken,
        deviceIds: [chosen],
      })
      .expect(200);

    expect(admitted.body.access_token).toEqual(expect.any(String));
    expect(admitted.body.user.email).toBe(student.email);
  });

  it('stops the evicted device from using its token', async () => {
    const evictedToken = (await signIn(device(0)).expect(200)).body
      .access_token as string;
    for (let n = 1; n < MAX_DEVICES; n++) {
      await signIn(device(n)).expect(200);
    }

    const refused = await signIn(device(MAX_DEVICES)).expect(403);
    const [target] = await database.db
      .select({ deviceId: userDevices.deviceId })
      .from(userDevices)
      .where(
        and(
          eq(userDevices.userId, student.userId),
          eq(userDevices.userAgent, device(0).userAgent),
        ),
      );

    await request(app.getHttpServer())
      .post('/auth/devices/evict')
      .set('User-Agent', device(MAX_DEVICES).userAgent)
      .set('X-Forwarded-For', device(MAX_DEVICES).ip)
      .send({
        evictionToken: refused.body.evictionToken,
        deviceIds: [target.deviceId],
      })
      .expect(200);

    await request(app.getHttpServer())
      .get('/users/me')
      .set('Authorization', `Bearer ${evictedToken}`)
      .expect(401);
  });

  it('refuses to evict a device that is not on the account', async () => {
    await fillEveryDeviceSlot();
    const refused = await signIn(device(MAX_DEVICES)).expect(403);

    await request(app.getHttpServer())
      .post('/auth/devices/evict')
      .set('User-Agent', device(MAX_DEVICES).userAgent)
      .set('X-Forwarded-For', device(MAX_DEVICES).ip)
      .send({
        evictionToken: refused.body.evictionToken,
        deviceIds: ['a-device-belonging-to-nobody'],
      })
      .expect(404);
  });

  it('will not let an eviction token stand in for a session', async () => {
    await fillEveryDeviceSlot();
    const refused = await signIn(device(MAX_DEVICES)).expect(403);

    await request(app.getHttpServer())
      .get('/users/me')
      .set('Authorization', `Bearer ${refused.body.evictionToken}`)
      .expect(401);
  });

  it('frees a slot once the session behind it has expired', async () => {
    await fillEveryDeviceSlot();
    await signIn(device(MAX_DEVICES)).expect(403);

    await database.db
      .update(userDevices)
      .set({ expiresAt: new Date(Date.now() - 1000) })
      .where(
        and(
          eq(userDevices.userId, student.userId),
          eq(userDevices.userAgent, device(0).userAgent),
        ),
      );

    await signIn(device(MAX_DEVICES)).expect(200);
  });

  it('leaves an expired device out of the list the student sees', async () => {
    const token = await fillEveryDeviceSlot();

    await database.db
      .update(userDevices)
      .set({ expiresAt: new Date(Date.now() - 1000) })
      .where(
        and(
          eq(userDevices.userId, student.userId),
          eq(userDevices.userAgent, device(1).userAgent),
        ),
      );

    const { body } = await request(app.getHttpServer())
      .get('/users/me/devices')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(body).toHaveLength(MAX_DEVICES - 1);
  });

  it('does not spend a slot on a device that has signed in before', async () => {
    await fillEveryDeviceSlot();

    await signIn(device(0)).expect(200);
  });

  it('frees a slot when the student signs a device out', async () => {
    const token = await fillEveryDeviceSlot();
    await signIn(device(MAX_DEVICES)).expect(403);

    const devices = await request(app.getHttpServer())
      .get('/users/me/devices')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    const other = devices.body.find(
      (entry: { current: boolean }) => !entry.current,
    );

    await request(app.getHttpServer())
      .delete(`/users/me/devices/${other.deviceId}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    await signIn(device(MAX_DEVICES)).expect(200);
  });

  it('frees the signed-in slot when that device logs out', async () => {
    let lastToken = '';
    for (let n = 0; n < MAX_DEVICES; n++) {
      const response = await signIn(device(n)).expect(200);
      lastToken = response.body.access_token;
    }

    await signIn(device(MAX_DEVICES)).expect(403);

    await request(app.getHttpServer())
      .post('/auth/logout')
      .set('Authorization', `Bearer ${lastToken}`)
      .set('User-Agent', device(MAX_DEVICES - 1).userAgent)
      .expect(200);

    await signIn(device(MAX_DEVICES)).expect(200);
  });

  it('lets the same device sign back in after logging out', async () => {
    const response = await signIn(device(0)).expect(200);

    await request(app.getHttpServer())
      .post('/auth/logout')
      .set('Authorization', `Bearer ${response.body.access_token}`)
      .set('User-Agent', device(0).userAgent)
      .expect(200);

    await signIn(device(0)).expect(200);
  });

  it('refuses to log out without a token', async () => {
    await request(app.getHttpServer()).post('/auth/logout').expect(401);
  });
});

describe('device session management', () => {
  let database: TestDatabase;
  let app: INestApplication;
  let student: TestActor;
  let run = 0;

  function device(n: number): Device {
    return { userAgent: `groEdu-session-test-device-${n}`, ip: `10.${run}.1.${n}` };
  }

  beforeAll(async () => {
    database = await createTestDatabase();
    app = await createTestApp(database);
  });

  afterAll(async () => {
    if (app) await app.close();
    if (database) await database.destroy();
  });

  beforeEach(async () => {
    run += 1;
    await truncateAll(database);
    student = await createSignInUser(database, 'LEARNER', PASSWORD);
  });

  function signIn(from: Device) {
    return request(app.getHttpServer())
      .post('/auth/login')
      .set('User-Agent', from.userAgent)
      .set('X-Forwarded-For', from.ip)
      .send({ email: student.email, password: PASSWORD });
  }

  it('POST /users/me/devices/logout-others revokes every other device, leaves the caller live, and returns an accurate count', async () => {
    const { body: { access_token: callerToken } } = await signIn(device(0)).expect(200);
    const { body: { access_token: otherToken } } = await signIn(device(1)).expect(200);

    const { body } = await request(app.getHttpServer())
      .post('/users/me/devices/logout-others')
      .set('Authorization', `Bearer ${callerToken}`)
      .expect(200);

    expect(body.removed).toBe(1);

    await request(app.getHttpServer())
      .get('/users/me')
      .set('Authorization', `Bearer ${callerToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .get('/users/me')
      .set('Authorization', `Bearer ${otherToken}`)
      .expect(401);
  });

  it('a revoked device token is rejected on every subsequent authenticated request', async () => {
    const { body: { access_token: callerToken } } = await signIn(device(0)).expect(200);
    const { body: { access_token: revokedToken } } = await signIn(device(1)).expect(200);

    await request(app.getHttpServer())
      .post('/users/me/devices/logout-others')
      .set('Authorization', `Bearer ${callerToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .get('/users/me')
      .set('Authorization', `Bearer ${revokedToken}`)
      .expect(401);

    await request(app.getHttpServer())
      .get('/users/me/devices')
      .set('Authorization', `Bearer ${revokedToken}`)
      .expect(401);
  });

  it('changing password ends other sessions while the caller stays signed in', async () => {
    const { body: { access_token: callerToken } } = await signIn(device(0)).expect(200);
    const { body: { access_token: otherToken } } = await signIn(device(1)).expect(200);

    const { body } = await request(app.getHttpServer())
      .post('/users/me/password')
      .set('Authorization', `Bearer ${callerToken}`)
      .send({ currentPassword: PASSWORD, newPassword: 'new-correct-horse-battery-staple' })
      .expect(200);

    expect(body.otherSessionsEnded).toBe(1);

    await request(app.getHttpServer())
      .get('/users/me')
      .set('Authorization', `Bearer ${callerToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .get('/users/me')
      .set('Authorization', `Bearer ${otherToken}`)
      .expect(401);
  });
});
