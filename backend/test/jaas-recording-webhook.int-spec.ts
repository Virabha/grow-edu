import { createHmac, randomUUID } from "crypto";
import { INestApplication } from "@nestjs/common";
import { and, eq } from "drizzle-orm";
import * as request from "supertest";

import {
  batchAttendance,
  batchSessions,
  jaasRecordingImports,
} from "../src/database/schema";
import { BUNNY_CLIENT, BunnyClient } from "../src/video-encoding/bunny-client";
import { createTestApp } from "./support/test-app";
import {
  createTestDatabase,
  TestDatabase,
  truncateAll,
} from "./support/test-database";
import { TestClock } from "./support/test-clock";
import { createBatch, createUser } from "./support/factories";

const APP_ID = process.env.JITSI_APP_ID ?? "";
const WEBHOOK_SECRET = process.env.JITSI_JAAS_WEBHOOK_SECRET ?? "";
const NOW = new Date("2026-08-24T12:00:00.000Z");

function makeFakeBunny(): jest.Mocked<BunnyClient> {
  return {
    createVideo: jest.fn().mockResolvedValue({ guid: "bunny-recording-1" }),
    uploadVideoFromUrl: jest.fn().mockResolvedValue({ bytesUploaded: 1_024 }),
    getVideoStatus: jest.fn().mockResolvedValue({
      status: 4,
      encodeProgress: 100,
      length: 900,
    }),
    deleteVideo: jest.fn().mockResolvedValue(undefined),
  };
}

describe("JaaS recording webhook", () => {
  let database: TestDatabase;
  let app: INestApplication;
  let bunny: jest.Mocked<BunnyClient>;
  const clock = new TestClock(NOW);

  let batchId: string;
  let sessionId: string;
  let room: string;
  let learnerId: string;
  let instructorId: string;

  beforeAll(async () => {
    database = await createTestDatabase();
    bunny = makeFakeBunny();
    app = await createTestApp(database, clock, [
      { token: BUNNY_CLIENT, value: bunny },
    ]);
  });

  afterAll(async () => {
    if (app) await app.close();
    if (database) await database.destroy();
  });

  beforeEach(async () => {
    clock.set(NOW);
    await truncateAll(database);
    jest.clearAllMocks();
    bunny.createVideo.mockResolvedValue({ guid: "bunny-recording-1" });
    bunny.uploadVideoFromUrl.mockResolvedValue({ bytesUploaded: 1_024 });

    const admin = await createUser(database, "PLATFORM_ADMIN");
    const learner = await createUser(database, "LEARNER");
    const instructor = await createUser(database, "INSTRUCTOR");
    learnerId = learner.userId;
    instructorId = instructor.userId;
    batchId = await createBatch(database, admin.userId);
    sessionId = randomUUID();
    room = `groedu-${sessionId}`;
    await database.db.insert(batchSessions).values({
      sessionId,
      batchId,
      teacherId: instructorId,
      title: "Internal physics class",
      type: "LIVE",
      liveProvider: "JITSI",
      scheduledStartAt: new Date("2026-08-24T10:00:00.000Z"),
      scheduledEndAt: new Date("2026-08-24T11:00:00.000Z"),
      status: "LIVE",
      externalMeetingRef: room,
      autoRecord: true,
    });
  });

  function payload(overrides: Record<string, unknown> = {}) {
    return {
      idempotencyKey: "recording-event-1",
      customerId: "customer-1",
      appId: APP_ID,
      eventType: "RECORDING_UPLOADED",
      sessionId: "jaas-conference-session-1",
      timestamp: NOW.getTime(),
      fqn: `${APP_ID}/${room}`,
      data: {
        participants: [
          { id: learnerId, name: "Learner" },
          { id: instructorId, name: "Instructor" },
          { id: learnerId, name: "Duplicate learner connection" },
        ],
        preAuthenticatedLink:
          "https://objectstorage.example/temporary-jaas-recording.mp4?token=short-lived",
        durationSec: 3_601,
        recordingSessionId: "recording-session-1",
      },
      ...overrides,
    };
  }

  function signature(
    rawBody: string,
    timestamp = Math.floor(NOW.getTime() / 1_000),
  ) {
    const digest = createHmac("sha256", WEBHOOK_SECRET)
      .update(`${timestamp}.${rawBody}`)
      .digest("base64");
    return `t=${timestamp},v1=${digest}`;
  }

  function post(body: object, timestamp?: number) {
    const raw = JSON.stringify(body);
    return request(app.getHttpServer())
      .post("/webhooks/jaas")
      .set("Content-Type", "application/json")
      .set("X-Jaas-Signature", signature(raw, timestamp))
      .send(raw);
  }

  it("streams the temporary JaaS recording to Bunny and attaches replay metadata", async () => {
    const response = await post(payload()).expect(200);

    expect(response.body).toEqual({
      accepted: true,
      alreadyProcessed: false,
      sessionId,
      videoId: "bunny-recording-1",
      bytesUploaded: 1_024,
    });
    expect(bunny.createVideo).toHaveBeenCalledWith(
      expect.any(String),
      "Internal physics class - live class recording",
    );
    expect(bunny.uploadVideoFromUrl).toHaveBeenCalledWith(
      expect.any(String),
      "bunny-recording-1",
      "https://objectstorage.example/temporary-jaas-recording.mp4?token=short-lived",
      5_368_709_120,
    );

    const [session] = await database.db
      .select()
      .from(batchSessions)
      .where(eq(batchSessions.sessionId, sessionId));
    expect(session.recordingVideoId).toBe("bunny-recording-1");
    expect(session.recordingDurationSeconds).toBe(3_601);
    expect(session.status).toBe("ENDED");

    const attendance = await database.db
      .select()
      .from(batchAttendance)
      .where(eq(batchAttendance.sessionId, sessionId));
    expect(attendance).toHaveLength(2);
    expect(attendance.map(({ userId }) => userId).sort()).toEqual(
      [instructorId, learnerId].sort(),
    );
    expect(attendance.every(({ source }) => source === "PROVIDER")).toBe(true);
  });

  it("acknowledges a duplicate without allocating or uploading another video", async () => {
    await post(payload()).expect(200);
    const duplicate = await post(payload()).expect(200);

    expect(duplicate.body).toEqual(
      expect.objectContaining({
        accepted: true,
        alreadyProcessed: true,
        videoId: "bunny-recording-1",
      }),
    );
    expect(bunny.createVideo).toHaveBeenCalledTimes(1);
    expect(bunny.uploadVideoFromUrl).toHaveBeenCalledTimes(1);
  });

  it("reuses the reserved Bunny video ID when streaming fails and JaaS retries", async () => {
    bunny.uploadVideoFromUrl.mockRejectedValueOnce(new Error("source reset"));

    await post(payload()).expect(502);

    const [failed] = await database.db
      .select()
      .from(jaasRecordingImports)
      .where(eq(jaasRecordingImports.idempotencyKey, "recording-event-1"));
    expect(failed.status).toBe("FAILED");
    expect(failed.bunnyVideoId).toBe("bunny-recording-1");
    expect(failed.lastError).toBe("source reset");

    await post(payload()).expect(200);
    expect(bunny.createVideo).toHaveBeenCalledTimes(1);
    expect(bunny.uploadVideoFromUrl).toHaveBeenCalledTimes(2);

    const [completed] = await database.db
      .select()
      .from(jaasRecordingImports)
      .where(eq(jaasRecordingImports.idempotencyKey, "recording-event-1"));
    expect(completed.status).toBe("COMPLETED");
    expect(completed.attempts).toBe(2);
  });

  it("asks JaaS to retry while another worker owns a live import lease", async () => {
    await database.db.insert(jaasRecordingImports).values({
      idempotencyKey: "recording-event-1",
      batchSessionId: sessionId,
      fqn: `${APP_ID}/${room}`,
      bunnyVideoId: "bunny-recording-1",
      status: "PROCESSING",
      leaseToken: "active-worker",
      leaseExpiresAt: new Date(NOW.getTime() + 60_000),
      attempts: 1,
    });

    await post(payload({ idempotencyKey: "a-second-delivery-key" })).expect(503);
    expect(bunny.createVideo).not.toHaveBeenCalled();
    expect(bunny.uploadVideoFromUrl).not.toHaveBeenCalled();
  });

  it("recovers a stale worker lease and reuses its known Bunny video", async () => {
    await database.db.insert(jaasRecordingImports).values({
      idempotencyKey: "recording-event-1",
      batchSessionId: sessionId,
      fqn: `${APP_ID}/${room}`,
      bunnyVideoId: "reserved-before-worker-crash",
      status: "PROCESSING",
      leaseToken: "crashed-worker",
      leaseExpiresAt: new Date(NOW.getTime() - 1),
      attempts: 1,
    });

    const response = await post(payload()).expect(200);
    expect(response.body.videoId).toBe("reserved-before-worker-crash");
    expect(bunny.createVideo).not.toHaveBeenCalled();
    expect(bunny.uploadVideoFromUrl).toHaveBeenCalledWith(
      expect.any(String),
      "reserved-before-worker-crash",
      expect.any(String),
      expect.any(Number),
    );

    const [completed] = await database.db
      .select()
      .from(jaasRecordingImports)
      .where(eq(jaasRecordingImports.idempotencyKey, "recording-event-1"));
    expect(completed.status).toBe("COMPLETED");
    expect(completed.attempts).toBe(2);
    expect(completed.leaseToken).toBeNull();
  });

  it("rejects an invalid or expired signature before touching Bunny", async () => {
    const body = payload();
    await request(app.getHttpServer())
      .post("/webhooks/jaas")
      .set("Content-Type", "application/json")
      .set("X-Jaas-Signature", "t=1,v1=invalid")
      .send(JSON.stringify(body))
      .expect(401);

    await post(body, Math.floor(NOW.getTime() / 1_000) - 301).expect(401);
    expect(bunny.createVideo).not.toHaveBeenCalled();
    expect(bunny.uploadVideoFromUrl).not.toHaveBeenCalled();
  });

  it("rejects a validly signed non-HTTPS recording link", async () => {
    const body = payload({
      data: {
        participants: [],
        preAuthenticatedLink: "http://internal.example/recording.mp4",
        durationSec: 10,
      },
    });
    await post(body).expect(400);
    expect(bunny.createVideo).not.toHaveBeenCalled();
  });

  it("does not attach a recording to a different room", async () => {
    await post(payload({ fqn: `${APP_ID}/unknown-room` })).expect(404);

    const [session] = await database.db
      .select({ recordingVideoId: batchSessions.recordingVideoId })
      .from(batchSessions)
      .where(
        and(
          eq(batchSessions.sessionId, sessionId),
          eq(batchSessions.batchId, batchId),
        ),
      );
    expect(session.recordingVideoId).toBeNull();
    expect(bunny.createVideo).not.toHaveBeenCalled();
  });
});
