import { INestApplication } from "@nestjs/common";
import * as request from "supertest";

import { AppConfigService } from "../src/config";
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

function decodeJwtHeader(token: string): Record<string, unknown> {
  const header = token.split(".")[0] ?? "";
  const padded = header + "=".repeat((4 - (header.length % 4)) % 4);
  return JSON.parse(
    Buffer.from(
      padded.replace(/-/g, "+").replace(/_/g, "/"),
      "base64",
    ).toString("utf-8"),
  ) as Record<string, unknown>;
}

describe("live session provisioning and joining", () => {
  let database: TestDatabase;
  let app: INestApplication;
  const clock = new TestClock();

  let admin: TestActor;
  let instructor: TestActor;
  let learner: TestActor;
  let batchId: string;

  beforeAll(async () => {
    database = await createTestDatabase();
    app = await createTestApp(database, clock, [
      {
        token: "EMAIL_PROVIDER",
        value: { sendEmail: async () => undefined },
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
    admin = await createUser(database, "PLATFORM_ADMIN");
    instructor = await createUser(database, "INSTRUCTOR");
    learner = await createUser(database, "LEARNER");
    batchId = await createBatch(database, admin.userId, "0", {
      deliveryMode: "LIVE" as never,
    });
    await assignInstructor(database, batchId, instructor.userId);
    await enrol(database, batchId, learner.userId);
  });

  function createSession(
    body: Record<string, unknown> = {},
    actor: TestActor = admin,
  ) {
    return request(app.getHttpServer())
      .post(`/batches/${batchId}/sessions`)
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

  function join(sessionId: string, actor: TestActor) {
    return request(app.getHttpServer())
      .get(`/batches/${batchId}/sessions/${sessionId}/join`)
      .set(...authHeader(app, actor));
  }

  describe("provisioning", () => {
    it("fails before inserting when the hosted meeting account is not configured", async () => {
      const config = app.get(AppConfigService);
      const appId = jest
        .spyOn(config, "jitsiAppId", "get")
        .mockReturnValue(undefined);

      try {
        const { body } = await createSession().expect(503);
        expect(body.code).toBe("HOSTED_MEETING_NOT_CONFIGURED");

        const { body: sessions } = await request(app.getHttpServer())
          .get(`/batches/${batchId}/sessions`)
          .set(...authHeader(app, admin))
          .expect(200);
        expect(sessions).toEqual([]);
      } finally {
        appId.mockRestore();
      }
    });

    it("gives a Jitsi session a join url without anyone pasting one", async () => {
      const { body } = await createSession().expect(201);

      expect(body.joinUrl).toBe(
        `https://8x8.vc/vpaas-magic-cookie-test/groedu-${body.sessionId}`,
      );
      expect(body.externalMeetingRef).toBe(`groedu-${body.sessionId}`);
    });

    it("makes the assigned instructor the host when they schedule the class", async () => {
      const { body } = await createSession({}, instructor).expect(201);

      expect(body.teacherId).toBe(instructor.userId);
    });

    it("leaves a pasted link alone", async () => {
      const { body } = await createSession({
        liveProvider: "CUSTOM_URL",
        joinUrl: "https://example.test/my-room",
      }).expect(201);

      expect(body.joinUrl).toBe("https://example.test/my-room");
    });

    it.each([
      "http://example.test/my-room",
      "https://user:password@example.test/my-room",
    ])("rejects an unsafe external meeting link: %s", async (joinUrl) => {
      await createSession({
        liveProvider: "CUSTOM_URL",
        joinUrl,
      }).expect(400);
    });

    it("always enables recording preservation for an internal hosted class", async () => {
      const { body } = await createSession({ autoRecord: false }).expect(201);

      expect(body.autoRecord).toBe(true);
    });

    it("provisions nothing for a recording entry", async () => {
      const { body } = await createSession({
        type: "RECORDING",
        liveProvider: undefined,
        recordingVideoId: "bunny-123",
      }).expect(201);

      expect(body.externalMeetingRef).toBeNull();
    });
  });

  describe("class management", () => {
    it("validates an updated meeting link while still allowing it to be cleared", async () => {
      const { body: session } = await createSession({
        liveProvider: "CUSTOM_URL",
        joinUrl: "https://example.test/original-room",
      }).expect(201);

      await request(app.getHttpServer())
        .patch(`/batches/${batchId}/sessions/${session.sessionId}`)
        .set(...authHeader(app, admin))
        .send({ joinUrl: "https://user:password@example.test/unsafe-room" })
        .expect(400);

      const { body: cleared } = await request(app.getHttpServer())
        .patch(`/batches/${batchId}/sessions/${session.sessionId}`)
        .set(...authHeader(app, admin))
        .send({ joinUrl: "" })
        .expect(200);

      expect(cleared.joinUrl).toBe("");
    });

    it("lets the assigned instructor cancel their scheduled class", async () => {
      const { body: session } = await createSession({}, instructor).expect(201);

      const { body: result } = await request(app.getHttpServer())
        .post(`/batches/${batchId}/sessions/${session.sessionId}/cancel`)
        .set(...authHeader(app, instructor))
        .expect(201);

      expect(result.success).toBe(true);

      const { body: cancelled } = await request(app.getHttpServer())
        .get(`/batches/${batchId}/sessions/${session.sessionId}`)
        .set(...authHeader(app, instructor))
        .expect(200);

      expect(cancelled.status).toBe("CANCELLED");

      const { body: denied } = await join(
        session.sessionId as string,
        instructor,
      ).expect(409);
      expect(denied.code).toBe("LIVE_SESSION_CANCELLED");
    });
  });

  describe("join tokens", () => {
    async function sessionId(): Promise<string> {
      const { body } = await createSession().expect(201);
      return body.sessionId as string;
    }

    it("mints a token for an enrolled learner", async () => {
      const { body } = await join(await sessionId(), learner).expect(200);

      expect(typeof body.token).toBe("string");
      expect(body.token.length).toBeGreaterThan(0);
    });

    it("never stores the token on the session row", async () => {
      const id = await sessionId();
      await join(id, learner).expect(200);

      const { body } = await request(app.getHttpServer())
        .get(`/batches/${batchId}/sessions`)
        .set(...authHeader(app, admin))
        .expect(200);

      expect(JSON.stringify(body)).not.toContain("eyJ");
    });

    it("makes the assigned instructor and platform admin moderators, but not the learner", async () => {
      const id = await sessionId();

      const staff = await join(id, instructor).expect(200);
      const platformAdmin = await join(id, admin).expect(200);
      const student = await join(id, learner).expect(200);

      expect(staff.body.moderator).toBe(true);
      expect(platformAdmin.body.moderator).toBe(true);
      expect(student.body.moderator).toBe(false);
    });

    it("returns the exact iframe inputs needed to authenticate with JaaS", async () => {
      const id = await sessionId();
      const { body } = await join(id, instructor).expect(200);

      expect(body.jitsi).toEqual({
        domain: "8x8.vc",
        roomName: `vpaas-magic-cookie-test/groedu-${id}`,
        externalApiUrl:
          "https://8x8.vc/vpaas-magic-cookie-test/external_api.js",
      });
      expect(body.autoRecord).toBe(true);
    });

    it("says so inside the token, not just in the response", async () => {
      const id = await sessionId();

      const staff = await join(id, instructor).expect(200);
      const claims = decodeJwt(staff.body.token as string);
      const context = claims.context as { user: { moderator: string } };

      expect(context.user.moderator).toBe("true");
      expect(claims.iss).toBe("chat");
      expect(claims.aud).toBe("jitsi");
      expect(claims.sub).toBe("vpaas-magic-cookie-test");
      expect(claims.room).toBe(`groedu-${id}`);
      expect(Number(claims.nbf)).toBeLessThanOrEqual(Number(claims.iat));
    });

    it("signs JaaS tokens with the configured RSA key id", async () => {
      const id = await sessionId();
      const { body } = await join(id, instructor).expect(200);

      expect(decodeJwtHeader(body.token as string)).toMatchObject({
        alg: "RS256",
        kid: "vpaas-magic-cookie-test/test-key",
        typ: "JWT",
      });
    });

    it("issues a token that expires", async () => {
      const id = await sessionId();
      const { body } = await join(id, learner).expect(200);

      const claims = decodeJwt(body.token as string);
      expect(typeof claims.exp).toBe("number");
      expect(Number(claims.exp)).toBeGreaterThan(Number(claims.iat ?? 0));
    });

    it("grants recording only to a staff moderator", async () => {
      const id = await sessionId();
      const staff = await join(id, instructor).expect(200);
      const student = await join(id, learner).expect(200);

      const staffClaims = decodeJwt(staff.body.token as string);
      const studentClaims = decodeJwt(student.body.token as string);
      const staffContext = staffClaims.context as {
        features: { recording: string };
      };
      const studentContext = studentClaims.context as {
        features: { recording: string };
      };
      expect(staffContext.features.recording).toBe("true");
      expect(studentContext.features.recording).toBe("false");
    });

    it("hides the session from someone outside the batch", async () => {
      const id = await sessionId();
      const stranger = await createUser(database, "LEARNER");

      await join(id, stranger).expect(404);
    });

    it("returns no token for a provider it does not mint for", async () => {
      const { body: created } = await createSession({
        liveProvider: "CUSTOM_URL",
        joinUrl: "https://example.test/room",
      }).expect(201);

      const { body } = await join(created.sessionId, learner).expect(200);
      expect(body.token).toBeNull();
      expect(body.joinUrl).toBe("https://example.test/room");
      expect(body.jitsi).toBeNull();
    });
  });
});
