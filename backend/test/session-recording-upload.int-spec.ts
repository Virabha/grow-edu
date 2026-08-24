import { INestApplication } from "@nestjs/common";
import * as request from "supertest";
import { eq } from "drizzle-orm";

import { BUNNY_CLIENT, BunnyClient } from "../src/video-encoding/bunny-client";
import { createTestApp, authHeader, TestActor } from "./support/test-app";
import {
  createTestDatabase,
  truncateAll,
  TestDatabase,
} from "./support/test-database";
import { TestClock } from "./support/test-clock";
import { createUser, createBatch, enrol } from "./support/factories";
import { batchSessions } from "../src/database/schema";

let guidCounter = 0;
function nextGuid(): string {
  guidCounter += 1;
  return `fake-session-guid-${guidCounter}`;
}

function makeFakeBunny(): jest.Mocked<BunnyClient> {
  return {
    createVideo: jest
      .fn()
      .mockImplementation(async () => ({ guid: nextGuid() })),
    uploadVideoFromUrl: jest.fn().mockResolvedValue({ bytesUploaded: 0 }),
    getVideoStatus: jest
      .fn()
      .mockResolvedValue({ status: 4, encodeProgress: 100, length: 0 }),
    deleteVideo: jest.fn().mockResolvedValue(undefined),
  };
}

describe("session recording upload", () => {
  let database: TestDatabase;
  let app: INestApplication;
  const clock = new TestClock();
  let fakeBunny: jest.Mocked<BunnyClient>;

  let admin: TestActor;
  let student: TestActor;
  let batchId: string;

  beforeAll(async () => {
    database = await createTestDatabase();
    fakeBunny = makeFakeBunny();
    app = await createTestApp(database, clock, [
      { token: BUNNY_CLIENT, value: fakeBunny },
    ]);
  });

  afterAll(async () => {
    if (app) await app.close();
    if (database) await database.destroy();
  });

  beforeEach(async () => {
    clock.reset();
    await truncateAll(database);
    guidCounter = 0;
    fakeBunny.createVideo.mockClear();
    fakeBunny.createVideo.mockImplementation(async () => ({
      guid: nextGuid(),
    }));

    admin = await createUser(database, "PLATFORM_ADMIN");
    student = await createUser(database, "LEARNER");
    batchId = await createBatch(database, admin.userId);
    await enrol(database, batchId, student.userId);
  });

  async function createSession(): Promise<string> {
    const { body } = await request(app.getHttpServer())
      .post(`/batches/${batchId}/sessions`)
      .set(...authHeader(app, admin))
      .send({
        title: "Physics lecture 1",
        type: "LIVE",
        liveProvider: "ZOOM",
        joinUrl: "https://zoom.example/phys",
        scheduledStartAt: "2026-09-01T09:00:00.000Z",
        scheduledEndAt: "2026-09-01T10:00:00.000Z",
      })
      .expect(201);
    return (body as { sessionId: string }).sessionId;
  }

  it("returns videoId and TUS auth when admin initiates a recording upload", async () => {
    const sessionId = await createSession();

    const res = await request(app.getHttpServer())
      .post(`/batches/${batchId}/sessions/${sessionId}/recording-upload`)
      .set(...authHeader(app, admin))
      .send({ title: "Class 1 recording" })
      .expect(201);

    const body = res.body as {
      videoId: string;
      tusUploadUrl: string;
      tusAuth: {
        AuthorizationSignature: string;
        AuthorizationExpire: number;
        VideoId: string;
        LibraryId: string;
      };
    };

    expect(body.videoId).toBeTruthy();
    expect(body.tusUploadUrl).toBe("https://video.bunnycdn.com/tusupload");
    expect(body.tusAuth.VideoId).toBe(body.videoId);
    expect(body.tusAuth.AuthorizationSignature).toMatch(/^[0-9a-f]{64}$/);
    expect(body.tusAuth.AuthorizationExpire).toBeGreaterThan(
      Math.floor(Date.now() / 1000),
    );
    expect(fakeBunny.createVideo).toHaveBeenCalledTimes(1);
  });

  it("immediately persists the recording video ID and sets status to ENDED", async () => {
    const sessionId = await createSession();

    const res = await request(app.getHttpServer())
      .post(`/batches/${batchId}/sessions/${sessionId}/recording-upload`)
      .set(...authHeader(app, admin))
      .send({})
      .expect(201);

    const { videoId } = res.body as { videoId: string };

    const [row] = await database.db
      .select({
        recordingVideoId: batchSessions.recordingVideoId,
        status: batchSessions.status,
      })
      .from(batchSessions)
      .where(eq(batchSessions.sessionId, sessionId));

    expect(row.recordingVideoId).toBe(videoId);
    expect(row.status).toBe("ENDED");
  });

  it("uses the session title when no title is supplied", async () => {
    const sessionId = await createSession();

    await request(app.getHttpServer())
      .post(`/batches/${batchId}/sessions/${sessionId}/recording-upload`)
      .set(...authHeader(app, admin))
      .send({})
      .expect(201);

    expect(fakeBunny.createVideo).toHaveBeenCalledWith(
      expect.any(String),
      "Physics lecture 1",
    );
  });

  it("enrolled student can retrieve a playback URL after recording is attached", async () => {
    const sessionId = await createSession();

    await request(app.getHttpServer())
      .post(`/batches/${batchId}/sessions/${sessionId}/recording-upload`)
      .set(...authHeader(app, admin))
      .send({})
      .expect(201);

    const { body } = await request(app.getHttpServer())
      .get(`/batches/${batchId}/sessions/${sessionId}`)
      .set(...authHeader(app, student))
      .expect(200);

    const session = body as { recordingVideoId: string; playbackUrl: string };
    expect(session.recordingVideoId).toBeTruthy();
    expect(session.playbackUrl).toMatch(/iframe\.mediadelivery\.net/);
  });

  it("rejects an unauthenticated request with 401", async () => {
    const sessionId = await createSession();
    await request(app.getHttpServer())
      .post(`/batches/${batchId}/sessions/${sessionId}/recording-upload`)
      .send({})
      .expect(401);
  });

  it("rejects a learner (READ-only) with 403 or 404", async () => {
    const sessionId = await createSession();
    const res = await request(app.getHttpServer())
      .post(`/batches/${batchId}/sessions/${sessionId}/recording-upload`)
      .set(...authHeader(app, student))
      .send({});
    expect([403, 404]).toContain(res.status);
  });

  it("returns 404 for a session that does not exist", async () => {
    await request(app.getHttpServer())
      .post(`/batches/${batchId}/sessions/no-such-session/recording-upload`)
      .set(...authHeader(app, admin))
      .send({})
      .expect(404);
  });
});
