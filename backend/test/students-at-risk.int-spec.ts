import { INestApplication } from '@nestjs/common';
import { randomUUID } from 'crypto';
import * as request from 'supertest';

import {
  createTestDatabase,
  truncateAll,
  TestDatabase,
} from './support/test-database';
import { createTestApp, authHeader, TestActor } from './support/test-app';
import { TestClock } from './support/test-clock';
import {
  createUser,
  createBatch,
  enrol,
} from './support/factories';
import {
  batchSessions,
  batchAttendance,
  batchQuizzes,
  batchQuizAttempts,
} from '../src/database/schema';

async function createLiveSession(
  database: TestDatabase,
  batchId: string,
): Promise<string> {
  const sessionId = randomUUID();
  await database.db.insert(batchSessions).values({
    sessionId,
    batchId,
    title: `Session ${sessionId.slice(0, 8)}`,
    type: 'LIVE',
    isDeleted: false,
  });
  return sessionId;
}

async function markAttended(
  database: TestDatabase,
  batchId: string,
  sessionId: string,
  userId: string,
): Promise<void> {
  await database.db.insert(batchAttendance).values({ batchId, sessionId, userId });
}

async function createQuiz(
  database: TestDatabase,
  batchId: string,
): Promise<string> {
  const quizId = randomUUID();
  await database.db.insert(batchQuizzes).values({
    quizId,
    batchId,
    title: `Quiz ${quizId.slice(0, 8)}`,
    durationMinutes: 30,
    maxAttempts: 1,
    negativeMarkPercent: '0',
    passingPercent: '40',
    isDeleted: false,
    createdBy: 'system',
  });
  return quizId;
}

async function submitAttempt(
  database: TestDatabase,
  quizId: string,
  userId: string,
  score: string,
  maxScore: string,
): Promise<void> {
  await database.db.insert(batchQuizAttempts).values({
    quizId,
    userId,
    attemptNo: 1,
    status: 'SUBMITTED',
    score,
    maxScore,
    startedAt: new Date(),
    expiresAt: new Date(Date.now() + 3_600_000),
  });
}

describe('students at risk', () => {
  let database: TestDatabase;
  let app: INestApplication;
  const clock = new TestClock();

  let admin: TestActor;
  let learner: TestActor;
  let batchId: string;

  beforeAll(async () => {
    database = await createTestDatabase();
    app = await createTestApp(database, clock);
  });

  afterAll(async () => {
    if (app) await app.close();
    if (database) await database.destroy();
  });

  beforeEach(async () => {
    clock.reset();
    await truncateAll(database);
    admin = await createUser(database, 'PLATFORM_ADMIN');
    learner = await createUser(database, 'LEARNER');
    batchId = await createBatch(database, admin.userId);
    await enrol(database, batchId, learner.userId);
  });

  function get(path: string, actor: TestActor) {
    return request(app.getHttpServer())
      .get(path)
      .set(...authHeader(app, actor));
  }

  it('returns every enrolled student with their risk status', async () => {
    const { body } = await get(`/batches/${batchId}/students-at-risk`, admin).expect(200);

    expect(Array.isArray(body)).toBe(true);
    expect(body).toHaveLength(1);

    const row = body[0];
    expect(row.userId).toBe(learner.userId);
    expect(row.email).toBe(learner.email);
    expect(row.atRisk).toBe(false);
    expect(Array.isArray(row.reasons)).toBe(true);
    expect(row.attendancePercent).toBeNull();
    expect(row.averageScorePercent).toBeNull();
  });

  it('flags a student below the 60% attendance threshold and clears one above it', async () => {
    const atRiskLearner = await createUser(database, 'LEARNER');
    const safeLearner = await createUser(database, 'LEARNER');
    await enrol(database, batchId, atRiskLearner.userId);
    await enrol(database, batchId, safeLearner.userId);

    const sessionIds: string[] = [];
    for (let i = 0; i < 10; i++) {
      sessionIds.push(await createLiveSession(database, batchId));
    }

    for (let i = 0; i < 5; i++) {
      await markAttended(database, batchId, sessionIds[i], atRiskLearner.userId);
    }

    for (let i = 0; i < 7; i++) {
      await markAttended(database, batchId, sessionIds[i], safeLearner.userId);
    }

    const { body } = await get(`/batches/${batchId}/students-at-risk`, admin).expect(200);

    const atRiskRow = body.find((r: { userId: string }) => r.userId === atRiskLearner.userId);
    const safeRow = body.find((r: { userId: string }) => r.userId === safeLearner.userId);

    expect(atRiskRow).toBeDefined();
    expect(atRiskRow.attendancePercent).toBe(50);
    expect(atRiskRow.atRisk).toBe(true);
    expect(atRiskRow.reasons).toContain('attendance below 60%');

    expect(safeRow).toBeDefined();
    expect(safeRow.attendancePercent).toBe(70);
    expect(safeRow.atRisk).toBe(false);
    expect(safeRow.reasons).not.toContain('attendance below 60%');
  });

  it('flags a student below the 40% average quiz score threshold and clears one above it', async () => {
    const atRiskLearner = await createUser(database, 'LEARNER');
    const safeLearner = await createUser(database, 'LEARNER');
    await enrol(database, batchId, atRiskLearner.userId);
    await enrol(database, batchId, safeLearner.userId);

    const quizId = await createQuiz(database, batchId);

    await submitAttempt(database, quizId, atRiskLearner.userId, '39', '100');
    await submitAttempt(database, quizId, safeLearner.userId, '41', '100');

    const { body } = await get(`/batches/${batchId}/students-at-risk`, admin).expect(200);

    const atRiskRow = body.find((r: { userId: string }) => r.userId === atRiskLearner.userId);
    const safeRow = body.find((r: { userId: string }) => r.userId === safeLearner.userId);

    expect(atRiskRow).toBeDefined();
    expect(atRiskRow.averageScorePercent).toBe(39);
    expect(atRiskRow.atRisk).toBe(true);
    expect(atRiskRow.reasons).toContain('average score below 40%');

    expect(safeRow).toBeDefined();
    expect(safeRow.averageScorePercent).toBe(41);
    expect(safeRow.atRisk).toBe(false);
    expect(safeRow.reasons).not.toContain('average score below 40%');
  });

  it('flags a student at-risk for both attendance and quiz score with two reasons', async () => {
    const sessionIds: string[] = [];
    for (let i = 0; i < 10; i++) {
      sessionIds.push(await createLiveSession(database, batchId));
    }
    for (let i = 0; i < 5; i++) {
      await markAttended(database, batchId, sessionIds[i], learner.userId);
    }

    const quizId = await createQuiz(database, batchId);
    await submitAttempt(database, quizId, learner.userId, '39', '100');

    const { body } = await get(`/batches/${batchId}/students-at-risk`, admin).expect(200);

    const row = body.find((r: { userId: string }) => r.userId === learner.userId);
    expect(row).toBeDefined();
    expect(row.atRisk).toBe(true);
    expect(row.reasons).toContain('attendance below 60%');
    expect(row.reasons).toContain('average score below 40%');
    expect(row.sessionsAttended).toBe(5);
    expect(row.sessionsHeld).toBe(10);
  });

  it('does not flag a student whose attendance and quiz score sit exactly on the thresholds', async () => {
    const sessionIds: string[] = [];
    for (let i = 0; i < 10; i++) {
      sessionIds.push(await createLiveSession(database, batchId));
    }
    for (let i = 0; i < 6; i++) {
      await markAttended(database, batchId, sessionIds[i], learner.userId);
    }

    const quizId = await createQuiz(database, batchId);
    await submitAttempt(database, quizId, learner.userId, '40', '100');

    const { body } = await get(`/batches/${batchId}/students-at-risk`, admin).expect(200);

    const row = body.find((r: { userId: string }) => r.userId === learner.userId);
    expect(row).toBeDefined();
    expect(row.attendancePercent).toBe(60);
    expect(row.averageScorePercent).toBe(40);
    expect(row.atRisk).toBe(false);
    expect(row.reasons).toHaveLength(0);
  });

  it('an enrolled learner calling the staff endpoint gets the same 404 as a non-existent batch', async () => {
    const missing = randomUUID();

    const fromEnrolled = await get(`/batches/${batchId}/students-at-risk`, learner);
    const fromMissing = await get(`/batches/${missing}/students-at-risk`, learner);

    expect(fromEnrolled.status).toBe(404);
    expect(fromMissing.status).toBe(404);
    expect(fromEnrolled.body.message).toBe(fromMissing.body.message);
  });

  it('a learner from a different batch is indistinguishable from a request for a non-existent batch', async () => {
    const otherBatchLearner = await createUser(database, 'LEARNER');
    const otherBatchId = await createBatch(database, admin.userId);
    await enrol(database, otherBatchId, otherBatchLearner.userId);

    const fromOtherBatch = await get(`/batches/${batchId}/students-at-risk`, otherBatchLearner);
    const fromMissing = await get(`/batches/${randomUUID()}/students-at-risk`, otherBatchLearner);

    expect(fromOtherBatch.status).toBe(404);
    expect(fromMissing.status).toBe(404);
    expect(fromOtherBatch.body.message).toBe(fromMissing.body.message);
  });
});
