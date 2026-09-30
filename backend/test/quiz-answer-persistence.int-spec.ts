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

describe('in-progress quiz answers survive a reload', () => {
  let database: TestDatabase;
  let app: INestApplication;
  const clock = new TestClock();

  let admin: TestActor;
  let student: TestActor;
  let other: TestActor;
  let batchId: string;
  let quizId: string;
  let questionIds: string[];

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
    student = await createUser(database, 'LEARNER');
    other = await createUser(database, 'LEARNER');
    batchId = await createBatch(database, admin.userId);
    await assignInstructor(database, batchId, admin.userId);
    await enrol(database, batchId, student.userId);
    await enrol(database, batchId, other.userId);

    const quiz = await request(app.getHttpServer())
      .post(`/batches/${batchId}/quizzes`)
      .set(...authHeader(app, admin))
      .send({
        title: 'Resumable quiz',
        durationMinutes: 30,
        maxAttempts: 3,
        negativeMarkPercent: 0,
        passingPercent: 40,
      })
      .expect(201);
    quizId = quiz.body.quizId as string;

    questionIds = [];
    const questions = [
      {
        order: 1,
        marks: 10,
        type: 'MCQ_SINGLE',
        prompt: 'Pick one',
        options: [
          { id: 'a', text: 'Right' },
          { id: 'b', text: 'Wrong' },
        ],
        correctAnswer: 'a',
      },
      {
        order: 2,
        marks: 10,
        type: 'MCQ_MULTI',
        prompt: 'Pick all that apply',
        options: [
          { id: 'a', text: 'Right' },
          { id: 'b', text: 'Also right' },
          { id: 'c', text: 'Wrong' },
        ],
        correctAnswer: ['a', 'b'],
      },
      {
        order: 3,
        marks: 10,
        type: 'SHORT_ANSWER',
        prompt: 'Name the capital of France',
        correctAnswer: { accepted: ['Paris'] },
      },
    ];

    for (const question of questions) {
      const created = await request(app.getHttpServer())
        .post(`/batches/${batchId}/quizzes/${quizId}/questions`)
        .set(...authHeader(app, admin))
        .send(question)
        .expect(201);
      questionIds.push(created.body.questionId as string);
    }

    await request(app.getHttpServer())
      .patch(`/batches/${batchId}/quizzes/${quizId}`)
      .set(...authHeader(app, admin))
      .send({ publish: true })
      .expect(200);
  });

  async function startAttempt(actor: TestActor): Promise<string> {
    const attempt = await request(app.getHttpServer())
      .post(`/batches/${batchId}/quizzes/${quizId}/attempts`)
      .set(...authHeader(app, actor))
      .send({})
      .expect(201);
    return attempt.body.attemptId as string;
  }

  function saveAnswers(
    actor: TestActor,
    attemptId: string,
    answers: Array<{ questionId: string; response?: unknown }>,
  ) {
    return request(app.getHttpServer())
      .patch(
        `/batches/${batchId}/quizzes/${quizId}/attempts/${attemptId}/answers`,
      )
      .set(...authHeader(app, actor))
      .send({ answers });
  }

  function readAttempt(actor: TestActor, attemptId: string) {
    return request(app.getHttpServer())
      .get(`/batches/${batchId}/quizzes/${quizId}/attempts/${attemptId}`)
      .set(...authHeader(app, actor));
  }

  it('gives back partial answers after the attempt is re-read', async () => {
    const attemptId = await startAttempt(student);

    await saveAnswers(student, attemptId, [
      { questionId: questionIds[0], response: 'a' },
      { questionId: questionIds[1], response: ['a', 'b'] },
    ]).expect(200);

    const reread = await readAttempt(student, attemptId).expect(200);

    expect(reread.body.status).toBe('IN_PROGRESS');
    expect(reread.body.answers).toEqual({
      [questionIds[0]]: 'a',
      [questionIds[1]]: ['a', 'b'],
    });
  });

  it('keeps arrays of answers intact rather than emptying them', async () => {
    const attemptId = await startAttempt(student);

    const saved = await saveAnswers(student, attemptId, [
      { questionId: questionIds[1], response: ['a', 'b'] },
    ]).expect(200);

    expect(saved.body.answers[questionIds[1]]).toEqual(['a', 'b']);
  });

  it('merges successive saves instead of replacing the set', async () => {
    const attemptId = await startAttempt(student);

    await saveAnswers(student, attemptId, [
      { questionId: questionIds[0], response: 'a' },
    ]).expect(200);
    await saveAnswers(student, attemptId, [
      { questionId: questionIds[2], response: 'Paris' },
    ]).expect(200);

    const reread = await readAttempt(student, attemptId).expect(200);
    expect(reread.body.answers).toEqual({
      [questionIds[0]]: 'a',
      [questionIds[2]]: 'Paris',
    });
  });

  it('is idempotent — saving the same answer twice changes nothing', async () => {
    const attemptId = await startAttempt(student);

    const first = await saveAnswers(student, attemptId, [
      { questionId: questionIds[0], response: 'a' },
    ]).expect(200);
    const second = await saveAnswers(student, attemptId, [
      { questionId: questionIds[0], response: 'a' },
    ]).expect(200);

    expect(second.body.answers).toEqual(first.body.answers);
  });

  it('clears an answer when the response is null', async () => {
    const attemptId = await startAttempt(student);

    await saveAnswers(student, attemptId, [
      { questionId: questionIds[0], response: 'a' },
    ]).expect(200);
    await saveAnswers(student, attemptId, [
      { questionId: questionIds[0], response: null },
    ]).expect(200);

    const reread = await readAttempt(student, attemptId).expect(200);
    expect(reread.body.answers).toEqual({});
  });

  it('ignores question ids that do not belong to the quiz', async () => {
    const attemptId = await startAttempt(student);

    await saveAnswers(student, attemptId, [
      { questionId: 'not-a-question', response: 'a' },
    ]).expect(200);

    const reread = await readAttempt(student, attemptId).expect(200);
    expect(reread.body.answers).toEqual({});
  });

  it('resuming a started attempt returns the answers already saved', async () => {
    const attemptId = await startAttempt(student);
    await saveAnswers(student, attemptId, [
      { questionId: questionIds[0], response: 'a' },
    ]).expect(200);

    const resumed = await request(app.getHttpServer())
      .post(`/batches/${batchId}/quizzes/${quizId}/attempts`)
      .set(...authHeader(app, student))
      .send({})
      .expect(201);

    expect(resumed.body.attemptId).toBe(attemptId);
    expect(resumed.body.answers).toEqual({ [questionIds[0]]: 'a' });
  });

  it('lists the in-progress attempt so the landing screen can offer Resume', async () => {
    const attemptId = await startAttempt(student);

    const mine = await request(app.getHttpServer())
      .get(`/batches/${batchId}/quizzes/${quizId}/attempts`)
      .set(...authHeader(app, student))
      .expect(200);

    const inProgress = (mine.body as Array<Record<string, unknown>>).filter(
      (row) => row.status === 'IN_PROGRESS',
    );
    expect(inProgress).toHaveLength(1);
    expect(inProgress[0].attemptId).toBe(attemptId);
    expect(inProgress[0].expiresAt).toBeDefined();
  });

  it("answers another learner's attempt with 404, not 403", async () => {
    const attemptId = await startAttempt(student);

    await saveAnswers(other, attemptId, [
      { questionId: questionIds[0], response: 'a' },
    ]).expect(404);
  });

  it('refuses to save into an attempt that is already submitted', async () => {
    const attemptId = await startAttempt(student);

    await request(app.getHttpServer())
      .post(
        `/batches/${batchId}/quizzes/${quizId}/attempts/${attemptId}/submit`,
      )
      .set(...authHeader(app, student))
      .send({ answers: {} })
      .expect(201);

    await saveAnswers(student, attemptId, [
      { questionId: questionIds[0], response: 'a' },
    ]).expect(400);
  });

  describe('scoring is unaffected', () => {
    it('scores answers that were only ever saved in progress', async () => {
      const attemptId = await startAttempt(student);

      await saveAnswers(student, attemptId, [
        { questionId: questionIds[0], response: 'a' },
        { questionId: questionIds[1], response: ['a', 'b'] },
        { questionId: questionIds[2], response: 'Paris' },
      ]).expect(200);

      const submitted = await request(app.getHttpServer())
        .post(
          `/batches/${batchId}/quizzes/${quizId}/attempts/${attemptId}/submit`,
        )
        .set(...authHeader(app, student))
        .send({ answers: {} })
        .expect(201);

      expect(Number(submitted.body.score)).toBe(30);
      expect(Number(submitted.body.maxScore)).toBe(30);
      expect(submitted.body.correctCount).toBe(3);
      expect(submitted.body.skippedCount).toBe(0);
    });

    it('lets the submitted payload override a saved answer', async () => {
      const attemptId = await startAttempt(student);

      await saveAnswers(student, attemptId, [
        { questionId: questionIds[0], response: 'b' },
      ]).expect(200);

      const submitted = await request(app.getHttpServer())
        .post(
          `/batches/${batchId}/quizzes/${quizId}/attempts/${attemptId}/submit`,
        )
        .set(...authHeader(app, student))
        .send({ answers: { [questionIds[0]]: 'a' } })
        .expect(201);

      expect(Number(submitted.body.score)).toBe(10);
      expect(submitted.body.correctCount).toBe(1);
      expect(submitted.body.skippedCount).toBe(2);
    });

    it('scores a partially answered attempt the same way as before', async () => {
      const attemptId = await startAttempt(student);

      await saveAnswers(student, attemptId, [
        { questionId: questionIds[0], response: 'a' },
      ]).expect(200);

      const submitted = await request(app.getHttpServer())
        .post(
          `/batches/${batchId}/quizzes/${quizId}/attempts/${attemptId}/submit`,
        )
        .set(...authHeader(app, student))
        .send({ answers: { [questionIds[0]]: 'a' } })
        .expect(201);

      expect(Number(submitted.body.score)).toBe(10);
      expect(submitted.body.skippedCount).toBe(2);
    });

    it('shows saved answers back in the solutions view', async () => {
      const attemptId = await startAttempt(student);

      await saveAnswers(student, attemptId, [
        { questionId: questionIds[2], response: 'Paris' },
      ]).expect(200);

      await request(app.getHttpServer())
        .post(
          `/batches/${batchId}/quizzes/${quizId}/attempts/${attemptId}/submit`,
        )
        .set(...authHeader(app, student))
        .send({ answers: {} })
        .expect(201);

      const solutions = await request(app.getHttpServer())
        .get(
          `/batches/${batchId}/quizzes/${quizId}/attempts/${attemptId}/solutions`,
        )
        .set(...authHeader(app, student))
        .expect(200);

      const shortAnswer = (
        solutions.body.questions as Array<Record<string, unknown>>
      ).find((q) => q.questionId === questionIds[2]);
      expect(shortAnswer?.userAnswer).toBe('Paris');
    });
  });
});
