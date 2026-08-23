import { INestApplication } from '@nestjs/common';
import { randomUUID } from 'crypto';
import * as request from 'supertest';

import { EXECUTION_PROVIDER } from '../src/coding/execution/execution-provider';
import { codingRuns } from '../src/database/schema';
import { createTestApp, authHeader, TestActor } from './support/test-app';
import { createTestDatabase, truncateAll, TestDatabase } from './support/test-database';
import { TestClock } from './support/test-clock';
import { createUser, createBatch } from './support/factories';
import { makeProvider, RecordingProvider, seedProblem } from './support/coding-factories';

describe('problem sets (Story 41)', () => {
  let database: TestDatabase;
  let app: INestApplication;
  let provider: RecordingProvider;
  const clock = new TestClock();

  let admin: TestActor;
  let instructor: TestActor;
  let learner: TestActor;
  let stranger: TestActor;

  beforeAll(async () => {
    database = await createTestDatabase();
    provider = makeProvider();
    app = await createTestApp(database, clock, [
      { token: EXECUTION_PROVIDER, value: provider },
    ]);
  });

  afterAll(async () => {
    if (app) await app.close();
    if (database) await database.destroy();
  });

  beforeEach(async () => {
    clock.reset();
    await truncateAll(database);
    provider.calls = [];
    provider.failNext = false;
    provider.malformed = false;
    provider.outcomeFor = () => 'OK';
    provider.messageFor = () => '';
    admin = await createUser(database, 'PLATFORM_ADMIN');
    instructor = await createUser(database, 'INSTRUCTOR');
    learner = await createUser(database, 'LEARNER');
    stranger = await createUser(database, 'LEARNER');
  });

  function post(path: string, actor: TestActor, body?: object) {
    return request(app.getHttpServer())
      .post(path)
      .set(...authHeader(app, actor))
      .send(body ?? {});
  }

  function get(path: string, actor: TestActor) {
    return request(app.getHttpServer())
      .get(path)
      .set(...authHeader(app, actor));
  }

  function patch(path: string, actor: TestActor, body?: object) {
    return request(app.getHttpServer())
      .patch(path)
      .set(...authHeader(app, actor))
      .send(body ?? {});
  }

  function put(path: string, actor: TestActor, body?: object) {
    return request(app.getHttpServer())
      .put(path)
      .set(...authHeader(app, actor))
      .send(body ?? {});
  }

  function del(path: string, actor: TestActor) {
    return request(app.getHttpServer())
      .delete(path)
      .set(...authHeader(app, actor));
  }

  async function createProblemSet(actor: TestActor, overrides?: { title?: string }) {
    const { body } = await post('/problem-sets', actor, {
      title: overrides?.title ?? `Set ${randomUUID().slice(0, 8)}`,
    }).expect(201);
    return body as { setId: string; title: string };
  }

  async function createPath(overrides?: { slug?: string }) {
    const { body } = await post('/paths', admin, {
      title: `Path ${randomUUID().slice(0, 8)}`,
      slug: overrides?.slug ?? `path-${randomUUID().slice(0, 8)}`,
    }).expect(201);
    return body as { pathId: string };
  }

  async function addProblemSetStage(
    pathId: string,
    setId: string,
    opts?: { requiredProblems?: number },
  ) {
    const { body } = await post(`/paths/${pathId}/stages`, admin, {
      ordinal: 1,
      kind: 'PROBLEM_SET',
      title: 'Solve problems',
      problemSetId: setId,
      ...(opts?.requiredProblems !== undefined && { requiredProblems: opts.requiredProblems }),
    }).expect(201);
    return body as { stageId: string };
  }

  async function enrollInPath(pathId: string, userId: string) {
    return post(`/paths/${pathId}/enrolments`, admin, { userId }).expect(201);
  }

  async function seedAcceptedRun(problemId: string, userId: string) {
    await database.db.insert(codingRuns).values({
      problemId,
      userId,
      kind: 'JUDGE_SUBMISSION',
      language: 'python',
      sourceCode: 'def solve(): return 1',
      status: 'COMPLETE',
      verdict: 'ACCEPTED',
      queuedAt: clock.now(),
      completedAt: clock.now(),
    });
  }

  describe('problem set CRUD', () => {
    it('staff can create a problem set', async () => {
      const { body } = await post('/problem-sets', admin, {
        title: 'Arrays and Strings',
        description: 'Core array problems',
      }).expect(201);

      expect(body.setId).toBeDefined();
      expect(body.title).toBe('Arrays and Strings');
      expect(body.description).toBe('Core array problems');
      expect(body.isDeleted).toBe(false);
    });

    it('instructor can also create a problem set', async () => {
      const { body } = await post('/problem-sets', instructor, {
        title: 'Graph Basics',
      }).expect(201);
      expect(body.setId).toBeDefined();
    });

    it('learner cannot create a problem set', async () => {
      await post('/problem-sets', learner, { title: 'Nope' }).expect(403);
    });

    it('staff can list problem sets', async () => {
      await createProblemSet(admin, { title: 'Set A' });
      await createProblemSet(admin, { title: 'Set B' });

      const { body } = await get('/problem-sets', admin).expect(200);
      expect(body.length).toBeGreaterThanOrEqual(2);
    });

    it('learner cannot list problem sets', async () => {
      await get('/problem-sets', learner).expect(403);
    });

    it('staff can update a problem set', async () => {
      const set = await createProblemSet(admin, { title: 'Original' });
      const { body } = await patch(`/problem-sets/${set.setId}`, admin, {
        title: 'Updated',
      }).expect(200);
      expect(body.title).toBe('Updated');
    });

    it('soft-deleting a problem set hides it from listing', async () => {
      const set = await createProblemSet(admin);
      await del(`/problem-sets/${set.setId}`, admin).expect(200);

      const { body } = await get('/problem-sets', admin).expect(200);
      const found = body.find((s: { setId: string }) => s.setId === set.setId);
      expect(found).toBeUndefined();
    });
  });

  describe('problem set items', () => {
    it('staff can add and remove problems from a set', async () => {
      const set = await createProblemSet(admin);
      const problemId = await seedProblem(app, instructor);

      const { body: item } = await post(`/problem-sets/${set.setId}/items`, admin, {
        problemId,
        ordinal: 1,
      }).expect(201);

      expect(item.itemId).toBeDefined();
      expect(item.problemId).toBe(problemId);
      expect(item.ordinal).toBe(1);

      const { body: fetched } = await get(`/problem-sets/${set.setId}`, admin).expect(200);
      expect(fetched.items).toHaveLength(1);
      expect(fetched.items[0].problemId).toBe(problemId);

      await del(`/problem-sets/${set.setId}/items/${item.itemId}`, admin).expect(200);

      const { body: after } = await get(`/problem-sets/${set.setId}`, admin).expect(200);
      expect(after.items).toHaveLength(0);
    });

    it('adding a non-existent problem returns 404', async () => {
      const set = await createProblemSet(admin);
      await post(`/problem-sets/${set.setId}/items`, admin, {
        problemId: randomUUID(),
        ordinal: 1,
      }).expect(404);
    });

    it('items are returned in ordinal order', async () => {
      const set = await createProblemSet(admin);
      const p1 = await seedProblem(app, instructor);
      const p2 = await seedProblem(app, instructor);

      await post(`/problem-sets/${set.setId}/items`, admin, { problemId: p2, ordinal: 2 }).expect(201);
      await post(`/problem-sets/${set.setId}/items`, admin, { problemId: p1, ordinal: 1 }).expect(201);

      const { body } = await get(`/problem-sets/${set.setId}`, admin).expect(200);
      expect(body.items[0].problemId).toBe(p1);
      expect(body.items[1].problemId).toBe(p2);
    });

    it('reordering items is stable', async () => {
      const set = await createProblemSet(admin);
      const p1 = await seedProblem(app, instructor);
      const p2 = await seedProblem(app, instructor);

      const { body: i1 } = await post(`/problem-sets/${set.setId}/items`, admin, { problemId: p1, ordinal: 1 }).expect(201);
      const { body: i2 } = await post(`/problem-sets/${set.setId}/items`, admin, { problemId: p2, ordinal: 2 }).expect(201);

      const { body: reordered } = await put(`/problem-sets/${set.setId}/items/reorder`, admin, {
        items: [
          { itemId: i1.itemId, ordinal: 2 },
          { itemId: i2.itemId, ordinal: 1 },
        ],
      }).expect(200);

      expect(reordered[0].problemId).toBe(p2);
      expect(reordered[1].problemId).toBe(p1);
    });
  });

  describe('student access — path enrolment gate', () => {
    it('enrolled student with OPEN stage can read the problem set', async () => {
      const set = await createProblemSet(admin);
      const problemId = await seedProblem(app, instructor);
      await post(`/problem-sets/${set.setId}/items`, admin, { problemId, ordinal: 1 }).expect(201);

      const path = await createPath();
      await addProblemSetStage(path.pathId, set.setId);
      await enrollInPath(path.pathId, learner.userId);

      const { body } = await get(`/problem-sets/${set.setId}`, learner).expect(200);
      expect(body.setId).toBe(set.setId);
      expect(body.items).toHaveLength(1);
    });

    it('unenrolled student gets 404 — indistinguishable from non-existent', async () => {
      const set = await createProblemSet(admin);
      const path = await createPath();
      await addProblemSetStage(path.pathId, set.setId);
      await enrollInPath(path.pathId, learner.userId);

      await get(`/problem-sets/${set.setId}`, stranger).expect(404);
    });

    it('student not enrolled in ANY path returns 404 for a real set', async () => {
      const set = await createProblemSet(admin);
      await get(`/problem-sets/${set.setId}`, learner).expect(404);
    });

    it('path enrolment does not grant access to a set not in its stages', async () => {
      const setA = await createProblemSet(admin);
      const setB = await createProblemSet(admin);
      const problemId = await seedProblem(app, instructor);
      await post(`/problem-sets/${setA.setId}/items`, admin, { problemId, ordinal: 1 }).expect(201);

      const path = await createPath();
      await addProblemSetStage(path.pathId, setA.setId);
      await enrollInPath(path.pathId, learner.userId);

      await get(`/problem-sets/${setA.setId}`, learner).expect(200);
      await get(`/problem-sets/${setB.setId}`, learner).expect(404);
    });

    it('revoking path enrolment withdraws access to the problem set', async () => {
      const set = await createProblemSet(admin);
      const path = await createPath();
      await addProblemSetStage(path.pathId, set.setId);
      await enrollInPath(path.pathId, learner.userId);

      await get(`/problem-sets/${set.setId}`, learner).expect(200);

      await del(`/paths/${path.pathId}/enrolments/${learner.userId}`, admin).expect(200);

      await get(`/problem-sets/${set.setId}`, learner).expect(404);
    });

    it('student whose stage is LOCKED cannot read the set', async () => {
      const set = await createProblemSet(admin);
      const batchId = await createBatch(database, admin.userId);
      const path = await createPath();

      const { body: s1 } = await post(`/paths/${path.pathId}/stages`, admin, {
        ordinal: 1,
        kind: 'BATCH',
        title: 'First stage',
        batchId,
      }).expect(201);

      const { body: s2 } = await post(`/paths/${path.pathId}/stages`, admin, {
        ordinal: 2,
        kind: 'PROBLEM_SET',
        title: 'Second stage',
        problemSetId: set.setId,
      }).expect(201);

      await post(`/paths/${path.pathId}/stages/${s2.stageId}/prerequisites`, admin, {
        requiredStageId: s1.stageId,
      }).expect(201);

      await enrollInPath(path.pathId, learner.userId);

      await get(`/problem-sets/${set.setId}`, learner).expect(404);
    });
  });

  describe('stage completion with threshold', () => {
    it('student cannot complete a PROBLEM_SET stage before solving any problems', async () => {
      const set = await createProblemSet(admin);
      const problemId = await seedProblem(app, instructor);
      await post(`/problem-sets/${set.setId}/items`, admin, { problemId, ordinal: 1 }).expect(201);

      const path = await createPath();
      const stage = await addProblemSetStage(path.pathId, set.setId);
      await enrollInPath(path.pathId, learner.userId);

      const { body } = await post(
        `/paths/${path.pathId}/stages/${stage.stageId}/complete`,
        learner,
      ).expect(403);
      expect(body.code).toBe('PROBLEM_SET_INCOMPLETE');
    });

    it('student can complete the stage after solving all problems (no requiredProblems set)', async () => {
      const set = await createProblemSet(admin);
      const p1 = await seedProblem(app, instructor);
      const p2 = await seedProblem(app, instructor);
      await post(`/problem-sets/${set.setId}/items`, admin, { problemId: p1, ordinal: 1 }).expect(201);
      await post(`/problem-sets/${set.setId}/items`, admin, { problemId: p2, ordinal: 2 }).expect(201);

      const path = await createPath();
      const stage = await addProblemSetStage(path.pathId, set.setId);
      await enrollInPath(path.pathId, learner.userId);

      await seedAcceptedRun(p1, learner.userId);
      await seedAcceptedRun(p2, learner.userId);

      await post(
        `/paths/${path.pathId}/stages/${stage.stageId}/complete`,
        learner,
      ).expect(201);

      const { body: progress } = await get(`/paths/${path.pathId}/my-progress`, learner).expect(200);
      const stageProgress = progress.find((p: { stageId: string }) => p.stageId === stage.stageId);
      expect(stageProgress.state).toBe('COMPLETE');
    });

    it('requiredProblems threshold: student can complete after solving N of M problems', async () => {
      const set = await createProblemSet(admin);
      const p1 = await seedProblem(app, instructor);
      const p2 = await seedProblem(app, instructor);
      const p3 = await seedProblem(app, instructor);
      await post(`/problem-sets/${set.setId}/items`, admin, { problemId: p1, ordinal: 1 }).expect(201);
      await post(`/problem-sets/${set.setId}/items`, admin, { problemId: p2, ordinal: 2 }).expect(201);
      await post(`/problem-sets/${set.setId}/items`, admin, { problemId: p3, ordinal: 3 }).expect(201);

      const path = await createPath();
      const stage = await addProblemSetStage(path.pathId, set.setId, { requiredProblems: 2 });
      await enrollInPath(path.pathId, learner.userId);

      await seedAcceptedRun(p1, learner.userId);

      const { body: tooFew } = await post(
        `/paths/${path.pathId}/stages/${stage.stageId}/complete`,
        learner,
      ).expect(403);
      expect(tooFew.code).toBe('PROBLEM_SET_INCOMPLETE');

      await seedAcceptedRun(p2, learner.userId);

      await post(
        `/paths/${path.pathId}/stages/${stage.stageId}/complete`,
        learner,
      ).expect(201);
    });

    it('completing the stage unlocks a dependent stage', async () => {
      const set = await createProblemSet(admin);
      const problemId = await seedProblem(app, instructor);
      await post(`/problem-sets/${set.setId}/items`, admin, { problemId, ordinal: 1 }).expect(201);

      const batchId = await createBatch(database, admin.userId);
      const path = await createPath();

      const stage1 = await addProblemSetStage(path.pathId, set.setId);

      const { body: stage2 } = await post(`/paths/${path.pathId}/stages`, admin, {
        ordinal: 2,
        kind: 'BATCH',
        title: 'Next stage',
        batchId,
      }).expect(201);

      await post(`/paths/${path.pathId}/stages/${stage2.stageId}/prerequisites`, admin, {
        requiredStageId: stage1.stageId,
      }).expect(201);

      await enrollInPath(path.pathId, learner.userId);

      const { body: before } = await get(`/paths/${path.pathId}/my-progress`, learner).expect(200);
      const s2Before = before.find((p: { stageId: string }) => p.stageId === stage2.stageId);
      expect(s2Before.state).toBe('LOCKED');

      await seedAcceptedRun(problemId, learner.userId);
      await post(`/paths/${path.pathId}/stages/${stage1.stageId}/complete`, learner).expect(201);

      const { body: after } = await get(`/paths/${path.pathId}/my-progress`, learner).expect(200);
      const s2After = after.find((p: { stageId: string }) => p.stageId === stage2.stageId);
      expect(s2After.state).toBe('OPEN');
    });

    it('empty problem set allows completion without solving anything', async () => {
      const set = await createProblemSet(admin);
      const path = await createPath();
      const stage = await addProblemSetStage(path.pathId, set.setId);
      await enrollInPath(path.pathId, learner.userId);

      await post(
        `/paths/${path.pathId}/stages/${stage.stageId}/complete`,
        learner,
      ).expect(201);
    });

    it('solving a problem for a different set does not count toward threshold', async () => {
      const setA = await createProblemSet(admin);
      const setB = await createProblemSet(admin);
      const pA = await seedProblem(app, instructor);
      const pB = await seedProblem(app, instructor);
      await post(`/problem-sets/${setA.setId}/items`, admin, { problemId: pA, ordinal: 1 }).expect(201);
      await post(`/problem-sets/${setB.setId}/items`, admin, { problemId: pB, ordinal: 1 }).expect(201);

      const path = await createPath();
      const stage = await addProblemSetStage(path.pathId, setA.setId);
      await enrollInPath(path.pathId, learner.userId);

      await seedAcceptedRun(pB, learner.userId);

      const { body } = await post(
        `/paths/${path.pathId}/stages/${stage.stageId}/complete`,
        learner,
      ).expect(403);
      expect(body.code).toBe('PROBLEM_SET_INCOMPLETE');
    });
  });
});
