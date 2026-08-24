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
import { makeZoomStub, ZoomStub } from './support/zoom-stub';
import { ZOOM_API } from '../src/batches/scheduling/zoom-api';
import { RECORDING_RECONCILE_JOB } from '../src/batches/scheduling/recording.service';
import { JOB_QUEUE } from '../src/jobs/job-queue';
import { InlineJobQueue } from '../src/jobs/inline-job-queue';
import { batchSessions } from '../src/database/schema';
import { and, eq } from 'drizzle-orm';

describe('Zoom connections, meetings and recordings', () => {
  let database: TestDatabase;
  let app: INestApplication;
  const clock = new TestClock();
  let zoom: ZoomStub;
  let queue: InlineJobQueue;

  let admin: TestActor;
  let instructor: TestActor;
  let learner: TestActor;
  let batchId: string;

  beforeAll(async () => {
    database = await createTestDatabase();
    zoom = makeZoomStub();
    app = await createTestApp(database, clock, [
      { token: ZOOM_API, value: zoom },
    ]);
    queue = app.get<InlineJobQueue>(JOB_QUEUE);
  });

  afterAll(async () => {
    if (app) await app.close();
    if (database) await database.destroy();
  });

  beforeEach(async () => {
    await truncateAll(database);
    zoom.reset();
    clock.set('2026-08-24T09:00:00.000Z');
    admin = await createUser(database, 'PLATFORM_ADMIN');
    instructor = await createUser(database, 'INSTRUCTOR');
    learner = await createUser(database, 'LEARNER');
    batchId = await createBatch(database, admin.userId, '0', {
      deliveryMode: 'LIVE' as never,
    });
    await assignInstructor(database, batchId, instructor.userId);
    await enrol(database, batchId, learner.userId);
  });

  function connect(actor: TestActor = instructor) {
    return request(app.getHttpServer())
      .post('/instructor/zoom/connection')
      .set(...authHeader(app, actor))
      .send({ code: 'an-authorisation-code' });
  }

  function connectionStatus(actor: TestActor = instructor) {
    return request(app.getHttpServer())
      .get('/instructor/zoom/connection')
      .set(...authHeader(app, actor));
  }

  function createZoomSession(body: Record<string, unknown> = {}) {
    return request(app.getHttpServer())
      .post(`/batches/${batchId}/sessions`)
      .set(...authHeader(app, admin))
      .send({
        title: 'A Zoom class',
        type: 'LIVE',
        liveProvider: 'ZOOM',
        teacherId: instructor.userId,
        scheduledStartAt: '2026-09-01T10:00:00.000Z',
        scheduledEndAt: '2026-09-01T11:00:00.000Z',
        ...body,
      });
  }

  describe('connecting an account', () => {
    it('reports not connected to begin with', async () => {
      const { body } = await connectionStatus().expect(200);
      expect(body.connected).toBe(false);
    });

    it('connects by exchanging the authorisation code', async () => {
      await connect().expect(201);

      expect(zoom.callsOf('exchangeCode')).toHaveLength(1);
      const { body } = await connectionStatus().expect(200);
      expect(body.connected).toBe(true);
    });

    it('never returns the tokens themselves', async () => {
      await connect().expect(201);
      const { body } = await connectionStatus().expect(200);

      const serialised = JSON.stringify(body);
      expect(serialised).not.toContain('access-');
      expect(serialised).not.toContain('refresh-');
    });

    it('disconnects and revokes', async () => {
      await connect().expect(201);

      const { body } = await request(app.getHttpServer())
        .delete('/instructor/zoom/connection')
        .set(...authHeader(app, instructor))
        .expect(200);

      expect(zoom.callsOf('revoke')).toHaveLength(1);
      expect(body.connected).toBe(false);
    });

    it('keeps one instructor’s connection out of another’s', async () => {
      await connect(instructor).expect(201);

      const other = await createUser(database, 'INSTRUCTOR');
      const { body } = await connectionStatus(other).expect(200);
      expect(body.connected).toBe(false);
    });

    it('refuses a learner entirely', async () => {
      await request(app.getHttpServer())
        .get('/instructor/zoom/connection')
        .set(...authHeader(app, learner))
        .expect(403);
    });
  });

  describe('meetings follow the session', () => {
    beforeEach(async () => {
      await connect().expect(201);
    });

    it('creates a Zoom meeting when the session is scheduled', async () => {
      const { body } = await createZoomSession().expect(201);

      expect(zoom.callsOf('createMeeting')).toHaveLength(1);
      expect(body.joinUrl).toContain('zoom.test');
      expect(body.externalMeetingRef).toBeTruthy();
    });

    it('asks for cloud recording only when told to', async () => {
      await createZoomSession({ autoRecord: true }).expect(201);

      const [call] = zoom.callsOf('createMeeting');
      expect(call).toMatchObject({ request: { autoRecord: true } });
    });

    it('honours auto record on Zoom, unlike Jitsi', async () => {
      const { body } = await createZoomSession({ autoRecord: true }).expect(201);
      expect(body.autoRecord).toBe(true);
    });

    it('keeps the session when Zoom is unreachable, marked un-provisioned', async () => {
      zoom.failNext = true;

      const { body } = await createZoomSession().expect(201);

      expect(body.sessionId).toBeTruthy();
      expect(body.joinUrl).toBeNull();
      expect(body.externalMeetingRef).toBeNull();
    });

    it('leaves the session un-provisioned when the instructor has not connected', async () => {
      const unconnected = await createUser(database, 'INSTRUCTOR');
      await assignInstructor(database, batchId, unconnected.userId);

      const { body } = await createZoomSession({
        teacherId: unconnected.userId,
      }).expect(201);

      expect(body.joinUrl).toBeNull();
      expect(zoom.callsOf('createMeeting')).toHaveLength(0);
    });
  });

  describe('tokens refresh before they are used', () => {
    it('refreshes an expired token rather than failing', async () => {
      await connect().expect(201);

      clock.set('2026-08-24T11:00:00.000Z');
      await createZoomSession().expect(201);

      expect(zoom.callsOf('refresh')).toHaveLength(1);
      expect(zoom.callsOf('createMeeting')).toHaveLength(1);
    });

    it('does not refresh one that is still good', async () => {
      await connect().expect(201);

      clock.set('2026-08-24T09:10:00.000Z');
      await createZoomSession().expect(201);

      expect(zoom.callsOf('refresh')).toHaveLength(0);
    });
  });

  describe('recordings attach themselves', () => {
    beforeEach(async () => {
      await connect().expect(201);
    });

    async function endedZoomSession(): Promise<string> {
      const { body } = await createZoomSession({ autoRecord: true }).expect(201);

      await database.db
        .update(batchSessions)
        .set({ status: 'ENDED' })
        .where(eq(batchSessions.sessionId, body.sessionId as string));

      return body.sessionId as string;
    }

    async function recordingIdOf(sessionId: string): Promise<string | null> {
      const [row] = await database.db
        .select({ recordingVideoId: batchSessions.recordingVideoId })
        .from(batchSessions)
        .where(eq(batchSessions.sessionId, sessionId));
      return row?.recordingVideoId ?? null;
    }

    it('attaches a recording that exists', async () => {
      const sessionId = await endedZoomSession();
      zoom.recording = {
        videoId: 'zoom-recording-1',
        downloadUrl: 'https://zoom.test/rec/1',
        durationSeconds: 3600,
      };

      clock.set('2026-09-01T12:00:00.000Z');
      await queue.enqueue(RECORDING_RECONCILE_JOB, undefined);

      expect(await recordingIdOf(sessionId)).toBe('zoom-recording-1');
    });

    it('leaves the session alone when nothing is ready yet', async () => {
      const sessionId = await endedZoomSession();
      zoom.recording = null;

      clock.set('2026-09-01T12:00:00.000Z');
      await queue.enqueue(RECORDING_RECONCILE_JOB, undefined);

      expect(await recordingIdOf(sessionId)).toBeNull();
    });

    it('does not overwrite a recording someone uploaded by hand', async () => {
      const sessionId = await endedZoomSession();
      await database.db
        .update(batchSessions)
        .set({ recordingVideoId: 'hand-uploaded' })
        .where(eq(batchSessions.sessionId, sessionId));

      zoom.recording = {
        videoId: 'zoom-recording-2',
        downloadUrl: 'https://zoom.test/rec/2',
        durationSeconds: 60,
      };

      clock.set('2026-09-01T12:00:00.000Z');
      await queue.enqueue(RECORDING_RECONCILE_JOB, undefined);

      expect(await recordingIdOf(sessionId)).toBe('hand-uploaded');
    });

    it('does not look for a recording on a provider that cannot make one', async () => {
      const { body } = await request(app.getHttpServer())
        .post(`/batches/${batchId}/sessions`)
        .set(...authHeader(app, admin))
        .send({
          title: 'A Jitsi class',
          type: 'LIVE',
          liveProvider: 'JITSI',
          teacherId: instructor.userId,
          scheduledStartAt: '2026-09-01T10:00:00.000Z',
          scheduledEndAt: '2026-09-01T11:00:00.000Z',
        })
        .expect(201);

      await database.db
        .update(batchSessions)
        .set({ status: 'ENDED' })
        .where(eq(batchSessions.sessionId, body.sessionId as string));

      clock.set('2026-09-01T12:00:00.000Z');
      await queue.enqueue(RECORDING_RECONCILE_JOB, undefined);

      expect(zoom.callsOf('findRecording')).toHaveLength(0);
    });

    it('gives up after MAX_RECON_ATTEMPTS failed polls and leaves the session uncorrupted', async () => {
      const sessionId = await endedZoomSession();
      zoom.recording = null;

      clock.set('2026-09-01T12:00:00.000Z');

      for (let i = 0; i < 5; i++) {
        await queue.enqueue(RECORDING_RECONCILE_JOB, undefined);
      }

      const [row] = await database.db
        .select({
          recordingVideoId: batchSessions.recordingVideoId,
          recordingGivenUp: batchSessions.recordingGivenUp,
          recordingReconAttempts: batchSessions.recordingReconAttempts,
          status: batchSessions.status,
        })
        .from(batchSessions)
        .where(eq(batchSessions.sessionId, sessionId));

      expect(row).toBeDefined();
      expect(row?.recordingVideoId).toBeNull();
      expect(row?.recordingGivenUp).toBe(true);
      expect(row?.recordingReconAttempts).toBeGreaterThanOrEqual(5);
      expect(row?.status).toBe('ENDED');
    });

    it('does not give up before the attempt limit is reached', async () => {
      const sessionId = await endedZoomSession();
      zoom.recording = null;

      clock.set('2026-09-01T12:00:00.000Z');

      for (let i = 0; i < 3; i++) {
        await queue.enqueue(RECORDING_RECONCILE_JOB, undefined);
      }

      const [row] = await database.db
        .select({ recordingGivenUp: batchSessions.recordingGivenUp })
        .from(batchSessions)
        .where(eq(batchSessions.sessionId, sessionId));

      expect(row?.recordingGivenUp).toBe(false);
    });

    it('does not poll a session that was given up on', async () => {
      const sessionId = await endedZoomSession();
      zoom.recording = null;

      clock.set('2026-09-01T12:00:00.000Z');

      for (let i = 0; i < 5; i++) {
        await queue.enqueue(RECORDING_RECONCILE_JOB, undefined);
      }

      const callsAfterGiveUp = zoom.callsOf('findRecording').length;

      zoom.recording = {
        videoId: 'late-recording',
        downloadUrl: 'https://zoom.test/rec/late',
        durationSeconds: 60,
      };

      await queue.enqueue(RECORDING_RECONCILE_JOB, undefined);

      expect(zoom.callsOf('findRecording').length).toBe(callsAfterGiveUp);
    });

    it('does not auto-overwrite a manually uploaded recording even after give-up', async () => {
      const sessionId = await endedZoomSession();
      await database.db
        .update(batchSessions)
        .set({ recordingVideoId: 'manual-upload', recordingGivenUp: true })
        .where(eq(batchSessions.sessionId, sessionId));

      zoom.recording = {
        videoId: 'auto-recording',
        downloadUrl: 'https://zoom.test/rec/auto',
        durationSeconds: 60,
      };

      clock.set('2026-09-01T12:00:00.000Z');
      await queue.enqueue(RECORDING_RECONCILE_JOB, undefined);

      const [row] = await database.db
        .select({ recordingVideoId: batchSessions.recordingVideoId })
        .from(batchSessions)
        .where(eq(batchSessions.sessionId, sessionId));

      expect(row?.recordingVideoId).toBe('manual-upload');
    });
  });

  describe('reschedule and cancel update the Zoom meeting', () => {
    beforeEach(async () => {
      await connect().expect(201);
    });

    it('updating a Zoom meeting when a session is rescheduled', async () => {
      const { body } = await createZoomSession().expect(201);
      const sessionId = body.sessionId as string;

      zoom.reset();
      await connect().expect(201);

      await request(app.getHttpServer())
        .post(`/batches/${batchId}/sessions/${sessionId}/reschedule`)
        .set(...authHeader(app, admin))
        .send({
          scheduledStartAt: '2026-09-01T11:00:00.000Z',
          scheduledEndAt: '2026-09-01T12:00:00.000Z',
        })
        .expect(201);

      expect(zoom.callsOf('updateMeeting')).toHaveLength(1);
      const [call] = zoom.callsOf('updateMeeting');
      const updateCall = call as { kind: 'updateMeeting'; request: { startsAt: Date } };
      expect(updateCall.request.startsAt).toEqual(
        new Date('2026-09-01T11:00:00.000Z'),
      );
    });

    it('does not issue an updateMeeting call when a session has no external ref', async () => {
      const { body } = await request(app.getHttpServer())
        .post(`/batches/${batchId}/sessions`)
        .set(...authHeader(app, admin))
        .send({
          title: 'Manual Zoom class',
          type: 'LIVE',
          liveProvider: 'ZOOM',
          teacherId: instructor.userId,
          joinUrl: 'https://zoom.example/manual',
          scheduledStartAt: '2026-09-01T10:00:00.000Z',
          scheduledEndAt: '2026-09-01T11:00:00.000Z',
        })
        .expect(201);

      zoom.reset();
      await connect().expect(201);

      await request(app.getHttpServer())
        .post(`/batches/${batchId}/sessions/${body.sessionId as string}/reschedule`)
        .set(...authHeader(app, admin))
        .send({
          scheduledStartAt: '2026-09-01T11:00:00.000Z',
          scheduledEndAt: '2026-09-01T12:00:00.000Z',
        })
        .expect(201);

      expect(zoom.callsOf('updateMeeting')).toHaveLength(0);
    });

    it('deletes the Zoom meeting when a session is cancelled', async () => {
      const { body } = await createZoomSession().expect(201);
      const sessionId = body.sessionId as string;

      zoom.reset();
      await connect().expect(201);

      await request(app.getHttpServer())
        .post(`/batches/${batchId}/sessions/${sessionId}/cancel`)
        .set(...authHeader(app, admin))
        .send({})
        .expect(201);

      expect(zoom.callsOf('deleteMeeting')).toHaveLength(1);
    });

    it('does not cancel the rest of a recurring series when one occurrence is cancelled', async () => {
      const { body: series } = await request(app.getHttpServer())
        .post(`/batches/${batchId}/recurrence`)
        .set(...authHeader(app, admin))
        .send({
          title: 'Weekly Zoom class',
          liveProvider: 'ZOOM',
          teacherId: instructor.userId,
          daysOfWeek: [1],
          startTimeUtc: '10:00',
          durationMinutes: 60,
          windowStartAt: '2026-09-07T00:00:00.000Z',
          lookAheadDays: 28,
        })
        .expect(201);

      const sessionsRes = await request(app.getHttpServer())
        .get(`/batches/${batchId}/sessions`)
        .set(...authHeader(app, admin))
        .expect(200);

      const seriesSessions = (
        sessionsRes.body as { sessionId: string; seriesId: string | null }[]
      ).filter((s) => s.seriesId === (series as { seriesId: string }).seriesId);

      expect(seriesSessions.length).toBeGreaterThanOrEqual(2);

      zoom.reset();
      await connect().expect(201);

      await request(app.getHttpServer())
        .post(`/batches/${batchId}/sessions/${seriesSessions[0].sessionId}/cancel`)
        .set(...authHeader(app, admin))
        .send({})
        .expect(201);

      const afterRes = await request(app.getHttpServer())
        .get(`/batches/${batchId}/sessions`)
        .set(...authHeader(app, admin))
        .expect(200);

      const remaining = (
        afterRes.body as { sessionId: string; seriesId: string | null; status: string }[]
      ).filter(
        (s) =>
          s.seriesId === (series as { seriesId: string }).seriesId &&
          s.sessionId !== seriesSessions[0].sessionId,
      );

      expect(remaining.every((s) => s.status !== 'CANCELLED')).toBe(true);
    });
  });

  describe('delete recording', () => {
    beforeEach(async () => {
      await connect().expect(201);
    });

    it('removes the recording from a session', async () => {
      const { body } = await createZoomSession({ autoRecord: true }).expect(201);
      const sessionId = body.sessionId as string;

      await database.db
        .update(batchSessions)
        .set({ recordingVideoId: 'to-delete', status: 'ENDED' })
        .where(eq(batchSessions.sessionId, sessionId));

      await request(app.getHttpServer())
        .delete(`/batches/${batchId}/sessions/${sessionId}/recording`)
        .set(...authHeader(app, admin))
        .expect(200);

      const [row] = await database.db
        .select({ recordingVideoId: batchSessions.recordingVideoId })
        .from(batchSessions)
        .where(eq(batchSessions.sessionId, sessionId));

      expect(row?.recordingVideoId).toBeNull();
    });

    it('returns 404 when the session does not belong to the batch', async () => {
      const otherBatch = await createBatch(database, admin.userId);
      const { body } = await createZoomSession({ autoRecord: true }).expect(201);

      await request(app.getHttpServer())
        .delete(`/batches/${otherBatch}/sessions/${body.sessionId as string}/recording`)
        .set(...authHeader(app, admin))
        .expect(404);
    });

    it('returns 404 for a learner who cannot manage', async () => {
      const { body } = await createZoomSession({ autoRecord: true }).expect(201);

      await request(app.getHttpServer())
        .delete(`/batches/${batchId}/sessions/${body.sessionId as string}/recording`)
        .set(...authHeader(app, learner))
        .expect(404);
    });
  });

  describe('connection health status', () => {
    it('reports NOT_CONNECTED when no account is linked', async () => {
      const { body } = await connectionStatus().expect(200);
      expect(body.healthStatus).toBe('NOT_CONNECTED');
    });

    it('reports HEALTHY right after connecting', async () => {
      zoom.expiresInSeconds = 48 * 3600;
      await connect().expect(201);
      const { body } = await connectionStatus().expect(200);
      expect(body.healthStatus).toBe('HEALTHY');
    });

    it('reports EXPIRING_SOON when less than 24 hours remain', async () => {
      zoom.expiresInSeconds = 25 * 3600;
      await connect().expect(201);

      clock.advance(3 * 3600 * 1000);

      const { body } = await connectionStatus().expect(200);
      expect(body.healthStatus).toBe('EXPIRING_SOON');
    });

    it('reports EXPIRED when the token has passed its expiry', async () => {
      zoom.expiresInSeconds = 600;
      await connect().expect(201);

      clock.advance(20 * 60 * 1000);

      const { body } = await connectionStatus().expect(200);
      expect(body.healthStatus).toBe('EXPIRED');
    });
  });
});
