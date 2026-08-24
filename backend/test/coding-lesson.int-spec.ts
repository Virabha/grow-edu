import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { randomUUID } from 'crypto';

import { EXECUTION_PROVIDER } from '../src/coding/execution/execution-provider';
import { createTestApp, authHeader, TestActor } from './support/test-app';
import { createTestDatabase, truncateAll, TestDatabase } from './support/test-database';
import { TestClock } from './support/test-clock';
import {
  createBatch,
  createLesson,
  createSubject,
  createUser,
  enrol,
} from './support/factories';
import { makeProvider, RecordingProvider } from './support/coding-factories';

describe('CODING lesson type', () => {
  let database: TestDatabase;
  let app: INestApplication;
  let provider: RecordingProvider;
  const clock = new TestClock();

  let admin: TestActor;
  let instructor: TestActor;
  let student: TestActor;
  let batchId: string;
  let subjectId: string;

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
    admin = await createUser(database, 'PLATFORM_ADMIN');
    instructor = await createUser(database, 'INSTRUCTOR');
    student = await createUser(database, 'LEARNER');
    batchId = await createBatch(database, admin.userId);
    subjectId = await createSubject(database, batchId);
    await enrol(database, batchId, student.userId);
  });

  async function seedPublishedFrontendProblem(): Promise<string> {
    const created = await request(app.getHttpServer())
      .post('/coding/problems')
      .set(...authHeader(app, instructor))
      .send({
        title: 'Style a button',
        slug: `style-a-button-${Math.floor(Math.random() * 1e9)}`,
        kind: 'FRONTEND',
        statement: [{ type: 'TEXT', text: 'Add a primary button.' }],
      })
      .expect(201);

    const problemId = created.body.problemId as string;

    await request(app.getHttpServer())
      .put(`/coding/problems/${problemId}/assertions`)
      .set(...authHeader(app, instructor))
      .send({
        ordinal: 1,
        visibility: 'VISIBLE',
        description: 'Button exists',
        script: 'assert(document.querySelector("button"))',
      })
      .expect(200);

    await request(app.getHttpServer())
      .put(`/coding/problems/${problemId}/editorial`)
      .set(...authHeader(app, instructor))
      .send({
        body: [{ type: 'TEXT', text: 'Use a button element.' }],
        modelSolution: '<button>Click</button>',
        modelSolutionLanguage: 'html',
        timeComplexity: 'n/a',
        spaceComplexity: 'n/a',
      })
      .expect(200);

    await request(app.getHttpServer())
      .post(`/coding/problems/${problemId}/publish`)
      .set(...authHeader(app, instructor))
      .expect(201);

    return problemId;
  }

  it('accepts a CODING lesson with no problemId yet but refuses to let the course be submitted', async () => {
    await request(app.getHttpServer())
      .post(`/batches/${batchId}/lessons`)
      .set(...authHeader(app, admin))
      .send({ subjectId, title: 'Coding exercise', type: 'CODING', order: 1 })
      .expect(201);

    const { body } = await request(app.getHttpServer())
      .get(`/admin/courses/${batchId}/readiness`)
      .set(...authHeader(app, admin))
      .expect(200);

    expect(body.ready).toBe(false);
    expect(body.submittable).toBe(false);
    expect(
      body.missing.some(
        (entry: { message: string; blocksSubmission: boolean }) =>
          entry.message.includes('is not linked to a problem') &&
          entry.blocksSubmission,
      ),
    ).toBe(true);
  });

  it('refuses a CODING lesson whose problemId does not exist', async () => {
    await request(app.getHttpServer())
      .post(`/batches/${batchId}/lessons`)
      .set(...authHeader(app, admin))
      .send({
        subjectId,
        title: 'Coding exercise',
        type: 'CODING',
        order: 1,
        problemId: randomUUID(),
      })
      .expect(404);
  });

  it('refuses a CODING lesson whose problem exists but is not published', async () => {
    const draft = await request(app.getHttpServer())
      .post('/coding/problems')
      .set(...authHeader(app, instructor))
      .send({
        title: 'Unpublished problem',
        slug: `unpublished-${Math.floor(Math.random() * 1e9)}`,
        kind: 'FRONTEND',
        statement: [{ type: 'TEXT', text: 'Not ready yet.' }],
      })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/batches/${batchId}/lessons`)
      .set(...authHeader(app, admin))
      .send({
        subjectId,
        title: 'Coding exercise',
        type: 'CODING',
        order: 1,
        problemId: draft.body.problemId as string,
      })
      .expect(400);
  });

  it('creates a CODING lesson with a published problem and round-trips problemId through the lesson response', async () => {
    const problemId = await seedPublishedFrontendProblem();

    const created = await request(app.getHttpServer())
      .post(`/batches/${batchId}/lessons`)
      .set(...authHeader(app, admin))
      .send({
        subjectId,
        title: 'Build a button',
        type: 'CODING',
        order: 1,
        problemId,
        status: 'READY',
      })
      .expect(201);

    expect(created.body.type).toBe('CODING');
    expect(created.body.problemId).toBe(problemId);

    const lessonId = created.body.lessonId as string;

    const read = await request(app.getHttpServer())
      .get(`/batches/${batchId}/lessons/${lessonId}`)
      .set(...authHeader(app, admin))
      .expect(200);

    expect(read.body.type).toBe('CODING');
    expect(read.body.problemId).toBe(problemId);
  });

  it('ignores client-claimed completion for a CODING lesson', async () => {
    const problemId = await seedPublishedFrontendProblem();

    const lessonId = await createLesson(database, subjectId, {
      type: 'CODING',
      status: 'READY',
      problemId,
      order: 1,
    });

    const progress = await request(app.getHttpServer())
      .put(`/batches/${batchId}/lessons/${lessonId}/progress`)
      .set(...authHeader(app, student))
      .send({ completed: true })
      .expect(200);

    expect(progress.body.completed).toBe(false);
  });

  it('marks a CODING lesson complete once the learner has a passing frontend result for the attached problem', async () => {
    const problemId = await seedPublishedFrontendProblem();

    const lessonId = await createLesson(database, subjectId, {
      type: 'CODING',
      status: 'READY',
      problemId,
      order: 1,
    });

    const notYet = await request(app.getHttpServer())
      .put(`/batches/${batchId}/lessons/${lessonId}/progress`)
      .set(...authHeader(app, student))
      .send({})
      .expect(200);

    expect(notYet.body.completed).toBe(false);

    await request(app.getHttpServer())
      .post(`/coding/problems/${problemId}/frontend-result`)
      .set(...authHeader(app, student))
      .send({ passedOrdinals: [1] })
      .expect(201);

    const afterSolve = await request(app.getHttpServer())
      .put(`/batches/${batchId}/lessons/${lessonId}/progress`)
      .set(...authHeader(app, student))
      .send({})
      .expect(200);

    expect(afterSolve.body.completed).toBe(true);
  });
});
