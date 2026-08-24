import { INestApplication } from "@nestjs/common";
import { eq } from "drizzle-orm";
import * as request from "supertest";

import { AppConfigService } from "../src/config";
import { batchSessions, batches, jibriWorkers } from "../src/database/schema";
import { HETZNER_CLIENT } from "../src/batches/scheduling/hetzner-client";
import { JibriWorkerService } from "../src/batches/scheduling/jibri-worker.service";
import { createTestApp, authHeader, TestActor } from "./support/test-app";
import {
  createTestDatabase,
  truncateAll,
  TestDatabase,
} from "./support/test-database";
import { TestClock } from "./support/test-clock";
import {
  assignInstructor,
  createBatch,
  createUser,
  enrol,
} from "./support/factories";

const SELF_HOSTED_DOMAIN = "https://meet.grotutor.test";

function decodeJwt(token: string): Record<string, unknown> {
  const payload = token.split(".")[1] ?? "";
  const padded = payload + "=".repeat((4 - (payload.length % 4)) % 4);
  return JSON.parse(
    Buffer.from(
      padded.replace(/-/g, "+").replace(/_/g, "/"),
      "base64",
    ).toString("utf-8"),
  ) as Record<string, unknown>;
}

function userContext(token: string): Record<string, unknown> {
  const context = decodeJwt(token).context as { user: Record<string, unknown> };
  return context.user;
}

function featureContext(token: string): Record<string, unknown> {
  const context = decodeJwt(token).context as {
    features: Record<string, unknown>;
  };
  return context.features;
}

describe("self-hosted live classes: consent, join tokens and archive", () => {
  let database: TestDatabase;
  let app: INestApplication;
  const clock = new TestClock();
  const deleteServer = jest.fn().mockResolvedValue(undefined);
  const listServers = jest.fn().mockResolvedValue([]);

  let admin: TestActor;
  let instructor: TestActor;
  let learner: TestActor;
  let outsider: TestActor;
  let batchId: string;

  beforeAll(async () => {
    database = await createTestDatabase();
    app = await createTestApp(database, clock, [
      { token: "EMAIL_PROVIDER", value: { sendEmail: async () => undefined } },
      {
        token: HETZNER_CLIENT,
        value: {
          createServer: jest
            .fn()
            .mockResolvedValue({ id: "srv-1", ipAddress: "1.2.3.4" }),
          deleteServer,
          listServers,
        },
      },
    ]);
  });

  afterAll(async () => {
    if (app) await app.close();
    if (database) await database.destroy();
  });

  beforeEach(async () => {
    await truncateAll(database);
    clock.set("2026-08-24T09:00:00.000Z");
    deleteServer.mockClear();
    listServers.mockClear();

    admin = await createUser(database, "PLATFORM_ADMIN");
    instructor = await createUser(database, "INSTRUCTOR");
    learner = await createUser(database, "LEARNER");
    outsider = await createUser(database, "LEARNER");

    batchId = await createBatch(database, admin.userId, "0", {
      deliveryMode: "LIVE" as never,
      selfHostedMeetings: true,
    });
    await assignInstructor(database, batchId, instructor.userId);
    await enrol(database, batchId, learner.userId);

    const config = app.get(AppConfigService);
    jest.spyOn(config, "jitsiDomain", "get").mockReturnValue(SELF_HOSTED_DOMAIN);
    jest.spyOn(config, "jitsiAppId", "get").mockReturnValue("groedu");
    jest.spyOn(config, "jibriEnabled", "get").mockReturnValue(true);
    jest
      .spyOn(config, "jibriBootstrapSecret", "get")
      .mockReturnValue("z".repeat(32));
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  function createSession(
    body: Record<string, unknown> = {},
    actor: TestActor = admin,
    targetBatchId: string = batchId,
  ) {
    return request(app.getHttpServer())
      .post(`/batches/${targetBatchId}/sessions`)
      .set(...authHeader(app, actor))
      .send({
        title: "Week one live class",
        type: "LIVE",
        liveProvider: "JITSI",
        scheduledStartAt: "2026-09-01T10:00:00.000Z",
        scheduledEndAt: "2026-09-01T11:00:00.000Z",
        ...body,
      });
  }

  function join(
    sessionId: string,
    actor: TestActor,
    targetBatchId: string = batchId,
  ) {
    return request(app.getHttpServer())
      .get(`/batches/${targetBatchId}/sessions/${sessionId}/join`)
      .set(...authHeader(app, actor));
  }

  function acknowledge(actor: TestActor, targetBatchId: string = batchId) {
    return request(app.getHttpServer())
      .post(`/batches/${targetBatchId}/recording-consent`)
      .set(...authHeader(app, actor));
  }

  describe("recording consent gate", () => {
    it("refuses a learner before minting any token", async () => {
      const { body: session } = await createSession().expect(201);
      expect(session.autoRecord).toBe(true);

      const { body } = await join(session.sessionId, learner).expect(403);

      expect(body.code).toBe("RECORDING_CONSENT_REQUIRED");
      expect(body.token).toBeUndefined();
    });

    it("lets the same learner in once they acknowledge", async () => {
      const { body: session } = await createSession().expect(201);
      await join(session.sessionId, learner).expect(403);

      await acknowledge(learner).expect(201);

      const { body } = await join(session.sessionId, learner).expect(200);
      expect(typeof body.token).toBe("string");
      expect(body.moderator).toBe(false);
    });

    it("does not gate staff", async () => {
      const { body: session } = await createSession().expect(201);

      await join(session.sessionId, instructor).expect(200);
      await join(session.sessionId, admin).expect(200);
    });

    it("is idempotent", async () => {
      await acknowledge(learner).expect(201);
      await acknowledge(learner).expect(201);

      const { body } = await request(app.getHttpServer())
        .get(`/batches/${batchId}/recording-consent`)
        .set(...authHeader(app, learner))
        .expect(200);
      expect(body.acknowledged).toBe(true);
    });

    it("is remembered per batch, not per session", async () => {
      const { body: first } = await createSession().expect(201);
      await acknowledge(learner).expect(201);
      await join(first.sessionId, learner).expect(200);

      const { body: second } = await createSession({
        title: "Week two live class",
        scheduledStartAt: "2026-09-08T10:00:00.000Z",
        scheduledEndAt: "2026-09-08T11:00:00.000Z",
      }).expect(201);

      await join(second.sessionId, learner).expect(200);
    });

    it("never gates a batch that is not self-hosted", async () => {
      const plainBatchId = await createBatch(database, admin.userId, "0", {
        deliveryMode: "LIVE" as never,
        selfHostedMeetings: false,
      });
      await enrol(database, plainBatchId, learner.userId);

      const { body: session } = await createSession(
        {},
        admin,
        plainBatchId,
      ).expect(201);

      await join(session.sessionId, learner, plainBatchId).expect(200);
    });
  });

  describe("self-hosted join tokens", () => {
    it("gives a learner a non-moderator token that cannot record", async () => {
      const { body: session } = await createSession().expect(201);
      await acknowledge(learner).expect(201);

      const { body } = await join(session.sessionId, learner).expect(200);

      expect(userContext(body.token)).toMatchObject({
        id: learner.userId,
        moderator: false,
      });
      expect(featureContext(body.token)).toMatchObject({ recording: false });
      expect(body.jitsi.domain).toBe("meet.grotutor.test");
      expect(body.jitsi.roomName).toBe(`groedu-${session.sessionId}`);
    });

    it("gives staff a moderator token that may record", async () => {
      const { body: session } = await createSession().expect(201);

      const { body } = await join(session.sessionId, instructor).expect(200);

      expect(userContext(body.token)).toMatchObject({ moderator: true });
      expect(featureContext(body.token)).toMatchObject({ recording: true });
    });

    it("differs between learner and staff only in the claims that should differ", async () => {
      const { body: session } = await createSession().expect(201);
      await acknowledge(learner).expect(201);

      const learnerToken = (await join(session.sessionId, learner).expect(200))
        .body.token as string;
      const staffToken = (await join(session.sessionId, instructor).expect(200))
        .body.token as string;

      const learnerClaims = decodeJwt(learnerToken);
      const staffClaims = decodeJwt(staffToken);

      expect(learnerClaims.room).toBe(staffClaims.room);
      expect(learnerClaims.iss).toBe(staffClaims.iss);
      expect(learnerClaims.aud).toBe(staffClaims.aud);
      expect(learnerClaims.sub).toBe(staffClaims.sub);
      expect(userContext(learnerToken).moderator).not.toBe(
        userContext(staffToken).moderator,
      );
    });
  });

  describe("course archive entitlement at the route", () => {
    async function recordedSessionIn(target: string): Promise<string> {
      const { body: session } = await createSession({}, admin, target).expect(
        201,
      );
      await database.db
        .update(batchSessions)
        .set({ recordingVideoId: "video-abc", status: "ENDED" as never })
        .where(eq(batchSessions.sessionId, session.sessionId));
      return session.sessionId as string;
    }

    it("gives an entitled learner a signed playback url", async () => {
      const sessionId = await recordedSessionIn(batchId);

      const { body } = await request(app.getHttpServer())
        .get(`/batches/recordings/${sessionId}/playback`)
        .set(...authHeader(app, learner))
        .expect(200);

      expect(body.playbackUrl).toContain("video-abc");
    });

    it("refuses a learner enrolled in nothing", async () => {
      const sessionId = await recordedSessionIn(batchId);

      const { body } = await request(app.getHttpServer())
        .get(`/batches/recordings/${sessionId}/playback`)
        .set(...authHeader(app, outsider))
        .expect(403);

      expect(body.code).toBe("RECORDING_NOT_ENTITLED");
    });

    it("lets a learner in a sibling cohort watch an earlier batch's class", async () => {
      const siblingBatchId = await createBatch(database, admin.userId, "0", {
        deliveryMode: "LIVE" as never,
        selfHostedMeetings: true,
        courseFamilyId: "family-1",
      });
      await database.db
        .update(batches)
        .set({ courseFamilyId: "family-1" })
        .where(eq(batches.batchId, batchId));
      await enrol(database, siblingBatchId, outsider.userId);

      const sessionId = await recordedSessionIn(batchId);

      await request(app.getHttpServer())
        .get(`/batches/recordings/${sessionId}/playback`)
        .set(...authHeader(app, outsider))
        .expect(200);
    });

    it("keeps two null-family batches apart", async () => {
      const unrelatedBatchId = await createBatch(database, admin.userId, "0", {
        deliveryMode: "LIVE" as never,
      });
      await enrol(database, unrelatedBatchId, outsider.userId);

      const sessionId = await recordedSessionIn(batchId);

      await request(app.getHttpServer())
        .get(`/batches/recordings/${sessionId}/playback`)
        .set(...authHeader(app, outsider))
        .expect(403);
    });
  });

  describe("query predicates a stubbed database cannot prove", () => {
    it("never destroys a recorder that already has destroyed_at set", async () => {
      await database.db.insert(jibriWorkers).values({
        workerId: "worker-done",
        batchSessionId: "session-done",
        batchId,
        roomName: "groedu-session-done",
        status: "COMPLETED",
        providerServerId: "srv-gone",
        bootstrapTokenHash: "hash",
        destroyedAt: new Date("2026-08-24T08:00:00.000Z"),
        idleDeadlineAt: new Date("2026-08-24T08:00:00.000Z"),
        reapAt: new Date("2026-08-24T08:30:00.000Z"),
      });

      await app.get(JibriWorkerService).reap();

      expect(deleteServer).not.toHaveBeenCalledWith("srv-gone");
    });

    it("excludes a session that already carries a skip reason from the due list", async () => {
      const { body: session } = await createSession({
        scheduledStartAt: "2026-08-24T09:02:00.000Z",
        scheduledEndAt: "2026-08-24T10:00:00.000Z",
      }).expect(201);

      await database.db
        .update(batchSessions)
        .set({ recordingSkippedReason: "NO_SHOW" })
        .where(eq(batchSessions.sessionId, session.sessionId));

      const result = await app.get(JibriWorkerService).provisionDue();

      expect(result.booted).toBe(0);

      const workers = await database.db.select().from(jibriWorkers);
      expect(workers).toHaveLength(0);
    });
  });
});
