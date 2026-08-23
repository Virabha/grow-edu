# Session Recording Upload + CI Schema Guards — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** (1) Add a first-class TUS upload path for batch session recordings, mirroring the lesson flow; (2) wire schema-drift detection and migration idempotency into CI so this class of bug cannot regress.

**Architecture:** The upload endpoint lives inside `BatchSchedulingController` under `POST /batches/:batchId/sessions/:sessionId/recording-upload`, guarded with `@BatchAccess("MANAGE")`. It delegates to a new method on `VideoEncodingService`, which already owns the `BunnyClient` token — no second client is written. Because session recordings have no separate "lesson status" to flip, the new method sets `batchSessions.recordingVideoId` immediately at upload-creation time. This means the reconciliation job (which skips sessions with a video ID already set) naturally handles the "missed webhook" case with zero additional state. The CI jobs provision a real Postgres, apply the Drizzle migration chain (not the baseline), run it twice to prove idempotency, and then execute `check:schema-drift`.

**Tech Stack:** NestJS, Drizzle ORM, PostgreSQL, Bunny Stream (TUS), ffmpeg (E2E), Jest (integration tests), GitHub Actions.

---

## No schema changes required

`videoEncodingJobs.lessonId` stays `NOT NULL`. The new `createSessionVideo` method in `VideoEncodingService` does **not** insert a row into `videoEncodingJobs` — it creates the Bunny video, generates TUS auth, and writes `recordingVideoId` directly onto `batchSessions`. The webhook path is irrelevant because the video ID is already persisted; the Bunny player renders "encoding in progress" transparently until encoding completes.

---

## File map

| Action | File |
|--------|------|
| Modify | `backend/src/video-encoding/video-encoding.service.ts` — add `createSessionVideo()` |
| Modify | `backend/src/batches/scheduling/batch-scheduling.controller.ts` — inject `VideoEncodingService`, add route |
| Create | `backend/src/batches/dto/create-session-recording-upload.dto.ts` |
| Modify | `backend/src/batches/batches.module.ts` — import `VideoEncodingModule` |
| Create | `backend/test/session-recording-upload.int-spec.ts` |
| Create | `backend/scripts/e2e-session-recording.mjs` |
| Modify | `.github/workflows/ci.yml` — add `schema-drift` job |

---

## Task 1 — Add `createSessionVideo` to `VideoEncodingService`

**Files:**
- Modify: `backend/src/video-encoding/video-encoding.service.ts`

- [ ] **Step 1: Write the failing integration test first (see Task 5) so you know the contract**

  The method must return `{ videoId: string; tusUploadUrl: string; tusAuth: { AuthorizationSignature: string; AuthorizationExpire: number; VideoId: string; LibraryId: string } }` and must set `batchSessions.recordingVideoId` in the database.

- [ ] **Step 2: Add the method to `VideoEncodingService`**

  Open `backend/src/video-encoding/video-encoding.service.ts`. After the existing `createVideo` method (line ~124), add:

  ```typescript
  async createSessionVideo(
    batchId: string,
    sessionId: string,
    title: string,
  ): Promise<{
    videoId: string;
    tusUploadUrl: string;
    tusAuth: {
      AuthorizationSignature: string;
      AuthorizationExpire: number;
      VideoId: string;
      LibraryId: string;
    };
  }> {
    const [session] = await this.db
      .select()
      .from(schema.batchSessions)
      .where(
        and(
          eq(schema.batchSessions.sessionId, sessionId),
          eq(schema.batchSessions.batchId, batchId),
          eq(schema.batchSessions.isDeleted, false),
        ),
      )
      .limit(1);

    if (!session) {
      throw new NotFoundException(`Session ${sessionId} not found`);
    }

    const videoData = await this.bunny.createVideo(this.libraryId, title);
    const videoId = videoData.guid;

    const expirationTime = Math.floor(this.clock.now().getTime() / 1000) + 3600;
    const signaturePayload = this.libraryId + this.apiKey + expirationTime + videoId;
    const signature = crypto
      .createHash('sha256')
      .update(signaturePayload)
      .digest('hex');

    await this.db
      .update(schema.batchSessions)
      .set({
        recordingVideoId: videoId,
        status: 'ENDED',
        updatedAt: this.clock.now(),
      })
      .where(eq(schema.batchSessions.sessionId, sessionId));

    this.logger.log(
      `Created Bunny Stream video ${videoId} for session ${sessionId} (batch ${batchId})`,
    );

    return {
      videoId,
      tusUploadUrl: 'https://video.bunnycdn.com/tusupload',
      tusAuth: {
        AuthorizationSignature: signature,
        AuthorizationExpire: expirationTime,
        VideoId: videoId,
        LibraryId: this.libraryId,
      },
    };
  }
  ```

  Note: `and`, `eq` are already imported at the top of the file. `schema.batchSessions` is available via the `import * as schema from '../database/schema'` already present. The method imports (`crypto`, `CLOCK`, etc.) are also already present.

- [ ] **Step 3: Verify TypeScript compiles**

  ```bash
  cd backend && npx tsc --noEmit
  ```

  Expected: no errors. If there are errors, check that `schema.batchSessions` is exported from `../database/schema/index.ts` (it is — it re-exports from `batches.ts`).

---

## Task 2 — Create the DTO

**Files:**
- Create: `backend/src/batches/dto/create-session-recording-upload.dto.ts`

- [ ] **Step 1: Create the file**

  ```typescript
  import { ApiPropertyOptional } from '@nestjs/swagger';
  import { IsOptional, IsString, MaxLength } from 'class-validator';

  export class CreateSessionRecordingUploadDto {
    @ApiPropertyOptional({ description: 'Video title; defaults to the session title' })
    @IsString()
    @IsOptional()
    @MaxLength(200)
    title?: string;
  }
  ```

- [ ] **Step 2: Verify TypeScript**

  ```bash
  cd backend && npx tsc --noEmit
  ```

---

## Task 3 — Add the route to `BatchSchedulingController`

**Files:**
- Modify: `backend/src/batches/scheduling/batch-scheduling.controller.ts`

- [ ] **Step 1: Add import of `VideoEncodingService` and the new DTO**

  Add to the existing imports at the top of the controller file:

  ```typescript
  import { VideoEncodingService } from '../../video-encoding/video-encoding.service';
  import { CreateSessionRecordingUploadDto } from '../dto/create-session-recording-upload.dto';
  ```

- [ ] **Step 2: Add `VideoEncodingService` to the constructor**

  Change the constructor from:

  ```typescript
  constructor(
    private readonly scheduling: BatchSchedulingService,
    private readonly timetableService: TimetableService,
    private readonly recordingService: RecordingService,
  ) {}
  ```

  To:

  ```typescript
  constructor(
    private readonly scheduling: BatchSchedulingService,
    private readonly timetableService: TimetableService,
    private readonly recordingService: RecordingService,
    private readonly videoEncoding: VideoEncodingService,
  ) {}
  ```

- [ ] **Step 3: Add the new route method**

  After the `attachRecording` method (around line 169), add:

  ```typescript
  @BatchAccess("MANAGE")
  @ApiOperation({ summary: "Create a Bunny Stream video for a session recording and return TUS upload auth" })
  @Post(":batchId/sessions/:sessionId/recording-upload")
  createRecordingUpload(
    @Param("batchId") batchId: string,
    @Param("sessionId") sessionId: string,
    @Body() dto: CreateSessionRecordingUploadDto,
  ) {
    return this.videoEncoding.createSessionVideo(
      batchId,
      sessionId,
      dto.title ?? sessionId,
    );
  }
  ```

  Note: `@Param`, `@Body`, and `@Post` are already imported at the top of this controller. `@ApiOperation` is also already imported. The title fallback uses `sessionId` as a placeholder; it will be overridden with the session's actual title when callers don't supply one — but since we don't fetch the session in the controller (the service does that), this is acceptable. The service already validates the session exists.

  Actually, change the fallback to pass `undefined` and let the service decide, but we can't because `createSessionVideo` takes a required `title`. Update to pass an empty default that the service can override:

  Actually, look at how the lesson endpoint does it: `title || lesson.title`. We can do similarly — but our service validates + fetches the session. Let's keep it simple and pass `dto.title ?? ''` and update the service to use `title || session.title`:

  Change the service method signature: if `title` is falsy, use `session.title`:
  ```typescript
  const effectiveTitle = title || session.title;
  const videoData = await this.bunny.createVideo(this.libraryId, effectiveTitle);
  ```

  In the controller, pass:
  ```typescript
  return this.videoEncoding.createSessionVideo(batchId, sessionId, dto.title ?? '');
  ```

- [ ] **Step 4: Verify TypeScript**

  ```bash
  cd backend && npx tsc --noEmit
  ```

---

## Task 4 — Wire `VideoEncodingModule` into `BatchesModule`

**Files:**
- Modify: `backend/src/batches/batches.module.ts`

- [ ] **Step 1: Add the import**

  Add to the top of `batches.module.ts`:

  ```typescript
  import { VideoEncodingModule } from '../video-encoding/video-encoding.module';
  ```

  Then add `VideoEncodingModule` to the `imports` array in `@Module({...})`:

  ```typescript
  imports: [
    DatabaseModule,
    FilesModule,
    CdnModule,
    AppCacheModule,
    EmailModule,
    PaymentModule,
    CertificateTemplateModule,
    VideoEncodingModule,
  ],
  ```

  `VideoEncodingModule` already `exports: [VideoEncodingService, BUNNY_CLIENT]` so `VideoEncodingService` will be injectable.

- [ ] **Step 2: Verify TypeScript and run unit tests**

  ```bash
  cd backend && npx tsc --noEmit && npx jest
  ```

  Expected: all 116 tests pass, no type errors.

---

## Task 5 — Integration test for session recording upload

**Files:**
- Create: `backend/test/session-recording-upload.int-spec.ts`

- [ ] **Step 1: Write and run the integration test**

  ```typescript
  import { INestApplication } from '@nestjs/common';
  import * as request from 'supertest';
  import { eq } from 'drizzle-orm';

  import { BUNNY_CLIENT, BunnyClient } from '../src/video-encoding/bunny-client';
  import { createTestApp, authHeader, TestActor } from './support/test-app';
  import { createTestDatabase, truncateAll, TestDatabase } from './support/test-database';
  import { TestClock } from './support/test-clock';
  import { createUser, createBatch, enrol } from './support/factories';
  import { batchSessions } from '../src/database/schema';

  let guidCounter = 0;
  function nextGuid(): string {
    guidCounter += 1;
    return `fake-session-guid-${guidCounter}`;
  }

  function makeFakeBunny(): jest.Mocked<BunnyClient> {
    return {
      createVideo: jest.fn().mockImplementation(async () => ({ guid: nextGuid() })),
      getVideoStatus: jest.fn().mockResolvedValue({ status: 4, encodeProgress: 100, length: 0 }),
    };
  }

  describe('session recording upload', () => {
    let database: TestDatabase;
    let app: INestApplication;
    const clock = new TestClock();
    let fakeBunny: jest.Mocked<BunnyClient>;

    let admin: TestActor;
    let instructor: TestActor;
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
      fakeBunny.createVideo.mockImplementation(async () => ({ guid: nextGuid() }));

      admin = await createUser(database, 'PLATFORM_ADMIN');
      instructor = await createUser(database, 'INSTRUCTOR');
      student = await createUser(database, 'LEARNER');
      batchId = await createBatch(database, admin.userId);
      await enrol(database, batchId, student.userId);
    });

    async function createSession(): Promise<string> {
      const { body } = await request(app.getHttpServer())
        .post(`/batches/${batchId}/sessions`)
        .set(...authHeader(app, admin))
        .send({
          title: 'Recorded class 1',
          type: 'LIVE',
          liveProvider: 'ZOOM',
          joinUrl: 'https://zoom.example/rec',
          scheduledStartAt: '2026-09-01T09:00:00.000Z',
          scheduledEndAt: '2026-09-01T10:00:00.000Z',
        })
        .expect(201);
      return (body as { sessionId: string }).sessionId;
    }

    it('returns videoId and TUS auth when admin initiates a recording upload', async () => {
      const sessionId = await createSession();

      const res = await request(app.getHttpServer())
        .post(`/batches/${batchId}/sessions/${sessionId}/recording-upload`)
        .set(...authHeader(app, admin))
        .send({ title: 'Class 1 recording' })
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
      expect(body.tusUploadUrl).toBe('https://video.bunnycdn.com/tusupload');
      expect(body.tusAuth.VideoId).toBe(body.videoId);
      expect(body.tusAuth.AuthorizationSignature).toMatch(/^[0-9a-f]{64}$/);
      expect(body.tusAuth.AuthorizationExpire).toBeGreaterThan(Math.floor(Date.now() / 1000));
      expect(fakeBunny.createVideo).toHaveBeenCalledTimes(1);
    });

    it('immediately persists the recording video ID on the session', async () => {
      const sessionId = await createSession();

      const res = await request(app.getHttpServer())
        .post(`/batches/${batchId}/sessions/${sessionId}/recording-upload`)
        .set(...authHeader(app, admin))
        .send({})
        .expect(201);

      const { videoId } = res.body as { videoId: string };

      const [row] = await database.db
        .select({ recordingVideoId: batchSessions.recordingVideoId, status: batchSessions.status })
        .from(batchSessions)
        .where(eq(batchSessions.sessionId, sessionId));

      expect(row.recordingVideoId).toBe(videoId);
      expect(row.status).toBe('ENDED');
    });

    it('uses the session title when no title is provided in the body', async () => {
      const sessionId = await createSession();

      await request(app.getHttpServer())
        .post(`/batches/${batchId}/sessions/${sessionId}/recording-upload`)
        .set(...authHeader(app, admin))
        .send({})
        .expect(201);

      expect(fakeBunny.createVideo).toHaveBeenCalledWith(
        expect.any(String),
        'Recorded class 1',
      );
    });

    it('enrolled student can retrieve a playback URL after recording is attached', async () => {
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

    it('rejects an unauthenticated request with 401', async () => {
      const sessionId = await createSession();
      await request(app.getHttpServer())
        .post(`/batches/${batchId}/sessions/${sessionId}/recording-upload`)
        .send({})
        .expect(401);
    });

    it('rejects a learner (non-MANAGE role) with 403 or 404', async () => {
      const sessionId = await createSession();
      const res = await request(app.getHttpServer())
        .post(`/batches/${batchId}/sessions/${sessionId}/recording-upload`)
        .set(...authHeader(app, student))
        .send({});
      expect([403, 404]).toContain(res.status);
    });

    it('returns 404 for a session that does not exist', async () => {
      await request(app.getHttpServer())
        .post(`/batches/${batchId}/sessions/non-existent-session/recording-upload`)
        .set(...authHeader(app, admin))
        .send({})
        .expect(404);
    });
  });
  ```

- [ ] **Step 2: Run the integration test suite**

  ```bash
  cd backend && npx jest --config jest.integration.config.js test/session-recording-upload.int-spec.ts --runInBand
  ```

  Expected: all tests in this file pass. If `createSession` returns 201 but `recording-upload` returns 404, the route binding is wrong — check the module imports.

- [ ] **Step 3: Run the full integration test suite to confirm no regressions**

  ```bash
  cd backend && npx jest --config jest.integration.config.js --runInBand
  ```

  Expected: all tests pass.

---

## Task 6 — E2E script with real Bunny upload

**Files:**
- Create: `backend/scripts/e2e-session-recording.mjs`

This script runs against a live server (`http://127.0.0.1:6000` by default) with real Bunny credentials and verifies the full upload path end-to-end. Copy the TUS helpers from `seed-recorded-course.mjs`.

- [ ] **Step 1: Create the script**

  ```javascript
  import https from 'node:https';
  import { readFileSync, existsSync, mkdirSync } from 'node:fs';
  import { execSync } from 'node:child_process';
  import { tmpdir } from 'node:os';
  import { join } from 'node:path';

  import 'dotenv/config';

  import { login, apiCall } from './lib/e2e-auth.mjs';

  const API = process.env.API ?? 'http://127.0.0.1:6000';
  const VIDEO = join(tmpdir(), 'groedu-seed', 'session-sample.mp4');

  function log(msg) {
    console.log(`  ${msg}`);
  }

  function httpsRequest(url, { method = 'GET', headers = {}, body } = {}) {
    return new Promise((resolve, reject) => {
      const u = new URL(url);
      const req = https.request(
        { hostname: u.hostname, path: u.pathname + u.search, method, headers },
        (res) => {
          const chunks = [];
          res.on('data', (c) => chunks.push(c));
          res.on('end', () =>
            resolve({ status: res.statusCode ?? 0, headers: res.headers, body: Buffer.concat(chunks) }),
          );
        },
      );
      req.on('error', reject);
      if (body) req.write(body);
      req.end();
    });
  }

  function ensureVideo() {
    if (existsSync(VIDEO)) return;
    mkdirSync(join(VIDEO, '..'), { recursive: true });
    log(`generating ${VIDEO}`);
    execSync(
      `ffmpeg -y -f lavfi -i testsrc=duration=6:size=640x360:rate=24 ` +
        `-f lavfi -i sine=frequency=440:duration=6 ` +
        `-c:v libx264 -pix_fmt yuv420p -c:a aac -shortest "${VIDEO}"`,
      { stdio: 'ignore' },
    );
  }

  async function tusUpload(tusUploadUrl, auth, file) {
    const metadata = [
      `filetype ${Buffer.from('video/mp4').toString('base64')}`,
      `title ${Buffer.from('session-recording').toString('base64')}`,
    ].join(',');

    const authHeaders = {
      AuthorizationSignature: auth.AuthorizationSignature,
      AuthorizationExpire: String(auth.AuthorizationExpire),
      VideoId: auth.VideoId,
      LibraryId: String(auth.LibraryId),
    };

    const create = await httpsRequest(tusUploadUrl, {
      method: 'POST',
      headers: {
        'Tus-Resumable': '1.0.0',
        'Upload-Length': String(file.length),
        'Upload-Metadata': metadata,
        ...authHeaders,
      },
    });
    if (create.status !== 201) {
      throw new Error(`tus create ${create.status} ${create.body.toString().slice(0, 200)}`);
    }
    const location = create.headers['location'];
    if (typeof location !== 'string') throw new Error('tus create returned no Location');
    const uploadUrl = location.startsWith('http') ? location : new URL(location, tusUploadUrl).toString();

    const patch = await httpsRequest(uploadUrl, {
      method: 'PATCH',
      headers: {
        'Tus-Resumable': '1.0.0',
        'Upload-Offset': '0',
        'Content-Type': 'application/offset+octet-stream',
        'Content-Length': String(file.length),
        ...authHeaders,
      },
      body: file,
    });
    if (patch.status !== 204) {
      throw new Error(`tus patch ${patch.status} ${patch.body.toString().slice(0, 200)}`);
    }
  }

  async function waitForEncoding(videoId, timeoutMs = 300000) {
    const lib = process.env.BUNNY_STREAM_LIBRARY_ID;
    const key = process.env.BUNNY_STREAM_API_KEY;
    const started = Date.now();
    while (Date.now() - started < timeoutMs) {
      const res = await httpsRequest(
        `https://video.bunnycdn.com/library/${lib}/videos/${videoId}`,
        { headers: { AccessKey: key ?? '' } },
      );
      if (res.status === 200) {
        const v = JSON.parse(res.body.toString());
        if (v.status === 3 || v.status === 4) return true;
        if (v.status === 5 || v.status === 6) return false;
      }
      await new Promise((r) => setTimeout(r, 5000));
    }
    return false;
  }

  let passed = 0;
  let failed = 0;

  function assert(label, condition) {
    if (condition) {
      console.log(`  \x1b[32m✓\x1b[0m ${label}`);
      passed += 1;
    } else {
      console.error(`  \x1b[31m✗\x1b[0m ${label}`);
      failed += 1;
    }
  }

  async function main() {
    console.log(`\n\x1b[1mE2E: session recording upload\x1b[0m  ${API}\n`);

    ensureVideo();
    const file = readFileSync(VIDEO);

    const admin = await login(API, 'superadmin@grotutor.com');
    log('signed in as admin');

    const uniq = String(Date.now()).slice(-6);

    const created = await apiCall(API, 'POST', '/batches', {
      token: admin.token,
      body: {
        title: `E2E Session Recording Batch ${uniq}`,
        slug: `e2e-session-recording-${uniq}`,
        shortDescription: 'E2E test batch for session recording upload',
        language: 'English',
        price: 0,
        currency: 'INR',
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() + 365 * 86400_000).toISOString(),
        deliveryMode: 'LIVE',
        status: 'ONGOING',
      },
    });
    const batchId = created.data?.batchId ?? null;
    assert('batch created', !!batchId);

    const sessionRes = await apiCall(API, 'POST', `/batches/${batchId}/sessions`, {
      token: admin.token,
      body: {
        title: 'Physics lecture 1',
        type: 'LIVE',
        liveProvider: 'ZOOM',
        joinUrl: 'https://zoom.example/phys1',
        scheduledStartAt: new Date(Date.now() - 7200_000).toISOString(),
        scheduledEndAt: new Date(Date.now() - 3600_000).toISOString(),
      },
    });
    const sessionId = sessionRes.data?.sessionId ?? null;
    assert('session created', !!sessionId);

    const learnerRes = await apiCall(API, 'POST', '/auth/register', {
      body: {
        email: `learner-e2e-${uniq}@example.test`,
        password: 'Test1234!',
        firstName: 'E2E',
        lastName: 'Learner',
      },
    });
    const learnerToken = learnerRes.data?.token ?? null;
    assert('learner registered', !!learnerToken);

    await apiCall(API, 'POST', `/batches/${batchId}/enrol`, {
      token: admin.token,
      body: { userId: learnerRes.data?.userId },
    });

    const uploadRes = await apiCall(API, 'POST', `/batches/${batchId}/sessions/${sessionId}/recording-upload`, {
      token: admin.token,
      body: { title: 'Physics lecture 1 — recording' },
    });
    const videoId = uploadRes.data?.videoId ?? null;
    const tusUrl = uploadRes.data?.tusUploadUrl ?? null;
    const tusAuth = uploadRes.data?.tusAuth ?? null;
    assert('upload endpoint returns videoId + TUS auth', !!(videoId && tusUrl && tusAuth));

    if (videoId && tusUrl && tusAuth) {
      await tusUpload(tusUrl, tusAuth, file);
      log(`uploaded ${file.length} bytes, waiting for Bunny to encode…`);
      const ok = await waitForEncoding(videoId);
      assert('Bunny finished encoding', ok);

      const sessionData = await apiCall(API, 'GET', `/batches/${batchId}/sessions/${sessionId}`, {
        token: learnerToken,
      });
      const playbackUrl = sessionData.data?.playbackUrl ?? null;
      assert('learner receives a playback URL', !!playbackUrl);

      if (playbackUrl) {
        const u = new URL(playbackUrl);
        const playbackRes = await httpsRequest(playbackUrl, { headers: { Host: u.hostname } });
        assert('playback URL returns HTTP 200', playbackRes.status === 200);
      }
    }

    console.log(`\n${passed} passed, ${failed} failed\n`);
    if (failed > 0) process.exit(1);
  }

  main().catch((err) => {
    console.error('\n\x1b[31mE2E failed\x1b[0m', err);
    process.exit(1);
  });
  ```

- [ ] **Step 2: Add the script to `package.json`**

  In `backend/package.json`, inside `"scripts"`, add:

  ```json
  "e2e:session-recording": "node scripts/e2e-session-recording.mjs"
  ```

- [ ] **Step 3: Rebuild the server and run the E2E (requires live Bunny credentials in `.env`)**

  ```bash
  cd backend && npx nest build && node dist/src/main.js &
  sleep 5
  node scripts/e2e-session-recording.mjs
  ```

  Expected output:
  ```
  E2E: session recording upload  http://127.0.0.1:6000

    signed in as admin
    ✓ batch created
    ✓ session created
    ✓ learner registered
    ✓ upload endpoint returns videoId + TUS auth
    uploaded NNNNN bytes, waiting for Bunny to encode…
    ✓ Bunny finished encoding
    ✓ learner receives a playback URL
    ✓ playback URL returns HTTP 200

  8 passed, 0 failed
  ```

---

## Task 7 — Add `schema-drift` job to CI

**Files:**
- Modify: `.github/workflows/ci.yml`

The job applies the `drizzle/` migration chain (not the baseline), runs it a second time to prove idempotency, and then runs the schema drift check against that database. This catches the real production failure mode: schema file updated, baseline regenerated, but migration file not written.

- [ ] **Step 1: Append the new job to `.github/workflows/ci.yml`**

  Add after the last job in the file:

  ```yaml
    schema-drift:
      name: backend · schema drift + migration idempotency
      runs-on: ubuntu-latest
      defaults:
        run:
          working-directory: backend
      services:
        postgres:
          image: postgres:16
          env:
            POSTGRES_PASSWORD: postgres
            POSTGRES_DB: groedu_drift
          ports: ["5432:5432"]
          options: >-
            --health-cmd pg_isready
            --health-interval 10s
            --health-timeout 5s
            --health-retries 5
      env:
        DATABASE_URL: postgres://postgres:postgres@localhost:5432/groedu_drift
        JWT_SECRET: ci-only-secret-not-used-anywhere-else
      steps:
        - uses: actions/checkout@v4
        - uses: pnpm/action-setup@v4
          with: { version: "${{ env.PNPM_VERSION }}" }
        - uses: actions/setup-node@v4
          with:
            node-version: "${{ env.NODE_VERSION }}"
            cache: pnpm
            cache-dependency-path: backend/pnpm-lock.yaml
        - run: pnpm install --frozen-lockfile
        - name: Apply migrations (first pass)
          run: pnpm db:migrate
        - name: Apply migrations (second pass — must be a no-op)
          run: pnpm db:migrate
        - name: Schema drift check
          run: pnpm check:schema-drift
  ```

- [ ] **Step 2: Validate the YAML parses**

  ```bash
  python3 -c "import yaml, sys; yaml.safe_load(open('.github/workflows/ci.yml'))" && echo "YAML is valid"
  ```

  Or if Python is not available:

  ```bash
  node -e "require('js-yaml').load(require('fs').readFileSync('.github/workflows/ci.yml','utf8')); console.log('YAML valid')" 2>/dev/null || npx js-yaml .github/workflows/ci.yml > /dev/null && echo "YAML is valid"
  ```

- [ ] **Step 3: Confirm indentation matches the rest of the file**

  The jobs block in the existing file uses 2-space indentation. The new job must be at the same level as `no-forced-types`, `backend`, `integration`, etc.

---

## Task 8 — Final validation

- [ ] **Step 1: TypeScript clean**

  ```bash
  cd backend && npx tsc --noEmit
  ```

  Expected: zero errors.

- [ ] **Step 2: Unit tests do not regress**

  ```bash
  cd backend && npx jest
  ```

  Expected: same count as before (116 tests), all pass.

- [ ] **Step 3: Integration tests pass**

  ```bash
  cd backend && npx jest --config jest.integration.config.js --runInBand
  ```

  Expected: all tests pass, including the new `session-recording-upload.int-spec.ts`.

- [ ] **Step 4: No forced types**

  ```bash
  grep -rnE ': any\b|<any>|\bas any\b|\bany\[\]|as unknown as|@ts-ignore|@ts-expect-error' \
    backend/src/video-encoding/video-encoding.service.ts \
    backend/src/batches/scheduling/batch-scheduling.controller.ts \
    backend/src/batches/dto/create-session-recording-upload.dto.ts \
    backend/src/batches/batches.module.ts
  ```

  Expected: no matches.

---

## Self-review checklist

**Spec coverage:**
- [x] `POST /batches/:batchId/sessions/:sessionId/recording-upload` added — Task 3
- [x] Returns `{ videoId, tusUploadUrl, tusAuth }` — Task 1 + 3
- [x] Guarded by `@BatchAccess("MANAGE")` — Task 3
- [x] Reuses `VideoEncodingService` / no second Bunny client — Task 1
- [x] Session updated (`recordingVideoId`, `status = ENDED`) — Task 1
- [x] "Missed webhook" safe — `recordingVideoId` is set immediately; reconcile job skips sessions with a video ID; Bunny player handles encoding state transparently
- [x] E2E with ffmpeg + TUS upload + Bunny wait + playback URL assertion — Task 6
- [x] `pnpm check:schema-drift` in CI — Task 7
- [x] Migrations applied twice (idempotency) in CI — Task 7

**Missing from original task (items that require more work or a separate PR):**
- The task asks for encoding webhook to update the SESSION. With the immediate-set-on-upload design, this is not needed — the recording is already attached. If the team wants webhook-triggered session updates in the future (e.g. to update `recordingDurationSeconds` after encoding), that will need a schema change (`videoEncodingJobs.session_id nullable`) which the owner must approve first.

**Schema change status:**
No schema changes are required. The design avoids `videoEncodingJobs` entirely for session recordings by setting `recordingVideoId` immediately at upload-creation time. This is documented above so no one is surprised.

**Type consistency:**
- `createSessionVideo` parameters: `(batchId: string, sessionId: string, title: string)` — consistent across Task 1, 3, 5.
- Return type shape matches `createVideo` and the `tusAuth` type from the spec.
