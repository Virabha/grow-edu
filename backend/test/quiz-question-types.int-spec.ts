import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';

import { createTestApp, authHeader, TestActor } from './support/test-app';
import {
  createTestDatabase,
  truncateAll,
  TestDatabase,
} from './support/test-database';
import { TestClock } from './support/test-clock';
import { assignInstructor, createBatch, createUser, enrol } from './support/factories';

describe('quiz question types, through submission', () => {
  let database: TestDatabase;
  let app: INestApplication;
  const clock = new TestClock();

  let admin: TestActor;
  let student: TestActor;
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
    student = await createUser(database, 'LEARNER');
    batchId = await createBatch(database, admin.userId);
    await assignInstructor(database, batchId, admin.userId);
    await enrol(database, batchId, student.userId);
  });

  const questionIdByQuiz = new Map<string, string>();

  async function makeQuiz(question: Record<string, unknown>) {
    const quiz = await request(app.getHttpServer())
      .post(`/batches/${batchId}/quizzes`)
      .set(...authHeader(app, admin))
      .send({
        title: 'A quiz',
        durationMinutes: 30,
        maxAttempts: 3,
        negativeMarkPercent: 0,
        passingPercent: 40,
      })
      .expect(201);

    const quizId = quiz.body.quizId as string;

    const created = await request(app.getHttpServer())
      .post(`/batches/${batchId}/quizzes/${quizId}/questions`)
      .set(...authHeader(app, admin))
      .send({ order: 1, marks: 10, ...question })
      .expect(201);

    questionIdByQuiz.set(quizId, created.body.questionId as string);

    await request(app.getHttpServer())
      .patch(`/batches/${batchId}/quizzes/${quizId}`)
      .set(...authHeader(app, admin))
      .send({ publish: true })
      .expect(200);

    return quizId;
  }

  async function scoreOf(quizId: string, answer: unknown): Promise<number> {
    const attempt = await request(app.getHttpServer())
      .post(`/batches/${batchId}/quizzes/${quizId}/attempts`)
      .set(...authHeader(app, student))
      .send({})
      .expect(201);

    const attemptId = attempt.body.attemptId as string;
    const questionId = questionIdByQuiz.get(quizId) ?? '';

    const submitted = await request(app.getHttpServer())
      .post(
        `/batches/${batchId}/quizzes/${quizId}/attempts/${attemptId}/submit`,
      )
      .set(...authHeader(app, student))
      .send({ answers: { [questionId]: answer } })
      .expect(201);

    return Number(submitted.body.score);
  }

  describe('single-answer multiple choice', () => {
    const question = {
      type: 'MCQ_SINGLE',
      prompt: 'Pick one',
      options: [
        { id: 'a', text: 'Right' },
        { id: 'b', text: 'Wrong' },
      ],
      correctAnswer: 'a',
    };

    it('scores full marks for the correct option', async () => {
      expect(await scoreOf(await makeQuiz(question), 'a')).toBe(10);
    });

    it('scores nothing for the wrong option', async () => {
      expect(await scoreOf(await makeQuiz(question), 'b')).toBe(0);
    });
  });

  describe('multi-answer multiple choice', () => {
    const base = {
      type: 'MCQ_MULTI',
      prompt: 'Pick all that apply',
      options: [
        { id: 'a', text: 'Right' },
        { id: 'b', text: 'Also right' },
        { id: 'c', text: 'Wrong' },
      ],
      correctAnswer: ['a', 'b'],
    };

    it('scores full marks for an exactly correct selection', async () => {
      expect(await scoreOf(await makeQuiz(base), ['a', 'b'])).toBe(10);
    });

    it('scores nothing for a partial selection when partial credit is off', async () => {
      expect(await scoreOf(await makeQuiz(base), ['a'])).toBe(0);
    });

    it('awards proportional marks for a partial selection when it is on', async () => {
      const quizId = await makeQuiz({ ...base, allowPartialCredit: true });
      expect(await scoreOf(quizId, ['a'])).toBe(5);
    });

    it('penalises a wrong pick even with partial credit on', async () => {
      const quizId = await makeQuiz({ ...base, allowPartialCredit: true });
      expect(await scoreOf(quizId, ['a', 'c'])).toBe(0);
    });
  });

  describe('true or false', () => {
    const question = {
      type: 'TRUE_FALSE',
      prompt: 'The sky is blue',
      correctAnswer: true,
    };

    it('scores full marks for the correct value', async () => {
      expect(await scoreOf(await makeQuiz(question), true)).toBe(10);
    });

    it('scores nothing for the wrong value', async () => {
      expect(await scoreOf(await makeQuiz(question), false)).toBe(0);
    });

    it('needs no options', async () => {
      await expect(makeQuiz(question)).resolves.toBeDefined();
    });
  });

  describe('numerical', () => {
    const question = {
      type: 'NUMERICAL',
      prompt: 'What is pi to two places?',
      correctAnswer: { value: 3.14, tolerance: 0.01 },
    };

    it('scores a value inside the tolerance', async () => {
      expect(await scoreOf(await makeQuiz(question), 3.15)).toBe(10);
    });

    it('scores nothing outside the tolerance', async () => {
      expect(await scoreOf(await makeQuiz(question), 3.2)).toBe(0);
    });
  });

  describe('short answer', () => {
    const question = {
      type: 'SHORT_ANSWER',
      prompt: 'Name the capital of France',
      correctAnswer: { accepted: ['Paris', 'paris city'] },
    };

    it('accepts an exact match', async () => {
      expect(await scoreOf(await makeQuiz(question), 'Paris')).toBe(10);
    });

    it('accepts a different case and surrounding space', async () => {
      expect(await scoreOf(await makeQuiz(question), '  pARIS  ')).toBe(10);
    });

    it('accepts any of the listed answers', async () => {
      expect(await scoreOf(await makeQuiz(question), 'paris city')).toBe(10);
    });

    it('refuses something that is not accepted', async () => {
      expect(await scoreOf(await makeQuiz(question), 'Lyon')).toBe(0);
    });

    it('supports a wildcard pattern', async () => {
      const quizId = await makeQuiz({
        type: 'SHORT_ANSWER',
        prompt: 'Any greeting',
        correctAnswer: { accepted: [], pattern: 'hello*' },
      });

      expect(await scoreOf(quizId, 'hello there')).toBe(10);
    });

    it('does not hang on a pathological pattern', async () => {
      const quizId = await makeQuiz({
        type: 'SHORT_ANSWER',
        prompt: 'Pathological',
        correctAnswer: { accepted: [], pattern: '*'.repeat(60) + 'z' },
      });

      const started = Date.now();
      expect(await scoreOf(quizId, 'a'.repeat(2000))).toBe(0);
      expect(Date.now() - started).toBeLessThan(15000);
    });
  });

  describe('fill in the blank', () => {
    const question = {
      type: 'FILL_BLANK',
      prompt: 'A {{0}} is a {{1}}',
      correctAnswer: {
        gaps: [{ accepted: ['dog'] }, { accepted: ['mammal', 'animal'] }],
      },
    };

    it('scores full marks when every gap is right', async () => {
      expect(await scoreOf(await makeQuiz(question), ['dog', 'mammal'])).toBe(
        10,
      );
    });

    it('awards per-gap credit when one gap is wrong', async () => {
      expect(await scoreOf(await makeQuiz(question), ['dog', 'plant'])).toBe(5);
    });

    it('scores nothing when every gap is wrong', async () => {
      expect(await scoreOf(await makeQuiz(question), ['cat', 'plant'])).toBe(0);
    });

    it('accepts any listed answer for a gap', async () => {
      expect(await scoreOf(await makeQuiz(question), ['dog', 'animal'])).toBe(
        10,
      );
    });
  });

  describe('authoring validation', () => {
    it('refuses a true/false question whose answer is not a boolean', async () => {
      const quiz = await request(app.getHttpServer())
        .post(`/batches/${batchId}/quizzes`)
        .set(...authHeader(app, admin))
        .send({
          title: 'Bad',
          durationMinutes: 10,
          maxAttempts: 1,
          negativeMarkPercent: 0,
          passingPercent: 40,
        })
        .expect(201);

      await request(app.getHttpServer())
        .post(`/batches/${batchId}/quizzes/${quiz.body.quizId}/questions`)
        .set(...authHeader(app, admin))
        .send({
          order: 1,
          marks: 1,
          type: 'TRUE_FALSE',
          prompt: 'Bad',
          correctAnswer: 'yes',
        })
        .expect(400);
    });

    it('refuses a short answer question with neither accepted answers nor a pattern', async () => {
      const quiz = await request(app.getHttpServer())
        .post(`/batches/${batchId}/quizzes`)
        .set(...authHeader(app, admin))
        .send({
          title: 'Bad',
          durationMinutes: 10,
          maxAttempts: 1,
          negativeMarkPercent: 0,
          passingPercent: 40,
        })
        .expect(201);

      await request(app.getHttpServer())
        .post(`/batches/${batchId}/quizzes/${quiz.body.quizId}/questions`)
        .set(...authHeader(app, admin))
        .send({
          order: 1,
          marks: 1,
          type: 'SHORT_ANSWER',
          prompt: 'Bad',
          correctAnswer: { accepted: [] },
        })
        .expect(400);
    });

    it('refuses a fill-in-the-blank question with no gaps', async () => {
      const quiz = await request(app.getHttpServer())
        .post(`/batches/${batchId}/quizzes`)
        .set(...authHeader(app, admin))
        .send({
          title: 'Bad',
          durationMinutes: 10,
          maxAttempts: 1,
          negativeMarkPercent: 0,
          passingPercent: 40,
        })
        .expect(201);

      await request(app.getHttpServer())
        .post(`/batches/${batchId}/quizzes/${quiz.body.quizId}/questions`)
        .set(...authHeader(app, admin))
        .send({
          order: 1,
          marks: 1,
          type: 'FILL_BLANK',
          prompt: 'Bad',
          correctAnswer: { gaps: [] },
        })
        .expect(400);
    });
  });
});
