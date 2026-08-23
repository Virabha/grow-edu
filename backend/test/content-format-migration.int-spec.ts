import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { eq } from 'drizzle-orm';

import { createTestApp, authHeader, TestActor } from './support/test-app';
import {
  createTestDatabase,
  truncateAll,
  TestDatabase,
} from './support/test-database';
import { TestClock } from './support/test-clock';
import {
  createBatch,
  createLesson,
  createSubject,
  createUser,
  enrol,
} from './support/factories';
import {
  Taxonomy,
  createQuestion,
  createTaxonomy,
  seedDifficultyScale,
  text,
} from './support/assessment-factories';
import { richLessonContent } from '../src/database/schema';

describe('content format migration', () => {
  let database: TestDatabase;
  let app: INestApplication;
  const clock = new TestClock();

  let admin: TestActor;
  let student: TestActor;
  let batchId: string;
  let subjectId: string;
  let lessonId: string;
  let taxonomy: Taxonomy;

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
    subjectId = await createSubject(database, batchId);
    await enrol(database, batchId, student.userId);
    lessonId = await createLesson(database, subjectId, {
      type: 'RICH',
      order: 1,
    });
    await seedDifficultyScale(database);
    taxonomy = await createTaxonomy(database, admin.userId);
  });

  function putContent(content: unknown) {
    return request(app.getHttpServer())
      .put(`/batches/${batchId}/lessons/${lessonId}/rich-content`)
      .set(...authHeader(app, admin))
      .send({ content });
  }

  function readContent(actor: TestActor) {
    return request(app.getHttpServer())
      .get(`/batches/${batchId}/lessons/${lessonId}/rich-content`)
      .set(...authHeader(app, actor));
  }

  const everyVariant = [
    { type: 'TEXT', text: 'An opening paragraph.' },
    { type: 'MATH', latex: 'F = ma' },
    { type: 'CODE', language: 'python', code: 'print(1)\nprint(2)' },
    { type: 'IMAGE', fileId: 'files/diagram.png', alt: 'A diagram' },
    { type: 'TABLE', headers: ['In', 'Out'], rows: [['1', '2']] },
  ];

  describe('lessons authored today', () => {
    it('returns both the block form and the rich form', async () => {
      await putContent(everyVariant).expect(200);

      const { body } = await readContent(admin).expect(200);

      expect(body.blocks).toHaveLength(everyVariant.length);
      expect(Array.isArray(body.blocksRich)).toBe(true);
      expect(body.blocksRich.length).toBeGreaterThan(0);
    });

    it('converts every block variant into a recognisable node', async () => {
      await putContent(everyVariant).expect(200);

      const { body } = await readContent(admin).expect(200);
      const types = body.blocksRich.map((node: { type: string }) => node.type);

      expect(types).toEqual([
        'p',
        'equation',
        'code_block',
        'img',
        'table',
      ]);
    });

    it('keeps the code language through conversion', async () => {
      await putContent([
        { type: 'CODE', language: 'rust', code: 'fn main() {}' },
      ]).expect(200);

      const { body } = await readContent(admin).expect(200);
      expect(body.blocksRich[0].lang).toBe('rust');
    });

    it('keeps the maths expression through conversion', async () => {
      await putContent([{ type: 'MATH', latex: 'E = mc^2' }]).expect(200);

      const { body } = await readContent(admin).expect(200);
      expect(body.blocksRich[0].texExpression).toBe('E = mc^2');
    });
  });

  describe('lessons that predate the rich column', () => {
    async function clearRichColumn() {
      await database.db
        .update(richLessonContent)
        .set({ blocksRich: null })
        .where(eq(richLessonContent.lessonId, lessonId));
    }

    it('still returns a rich form when the column was never backfilled', async () => {
      await putContent(everyVariant).expect(200);
      await clearRichColumn();

      const { body } = await readContent(admin).expect(200);

      expect(body.blocksRich).toHaveLength(everyVariant.length);
      expect(body.blocks).toHaveLength(everyVariant.length);
    });

    it('leaves the original blocks untouched', async () => {
      await putContent(everyVariant).expect(200);
      await clearRichColumn();

      const { body } = await readContent(admin).expect(200);

      expect(body.blocks[0]).toMatchObject({ type: 'TEXT' });
      expect(body.blocks[2]).toMatchObject({ type: 'CODE', language: 'python' });
    });
  });

  describe('inline questions survive conversion', () => {
    async function lessonWithQuestion() {
      const questionId = await createQuestion(database, taxonomy, admin.userId, {
        type: 'SINGLE_CORRECT',
        prompt: text('Which is correct?'),
      });

      await putContent([
        { type: 'TEXT', text: 'Read this, then answer.' },
        { type: 'QUESTION', questionId },
        { type: 'TEXT', text: 'Now carry on.' },
      ]).expect(200);

      return questionId;
    }

    it('keeps the question in position rather than dropping it', async () => {
      await lessonWithQuestion();

      const { body } = await readContent(student).expect(200);
      const types = body.blocksRich.map((node: { type: string }) => node.type);

      expect(types).toEqual(['p', 'inline_question', 'p']);
    });

    it('keeps the question id resolvable', async () => {
      const questionId = await lessonWithQuestion();

      const { body } = await readContent(student).expect(200);

      expect(body.blocksRich[1].questionId).toBe(questionId);
      expect(body.inlineQuestionIds).toContain(questionId);
    });

    it('still lets a learner answer the question end to end', async () => {
      const questionId = await lessonWithQuestion();

      const answered = await request(app.getHttpServer())
        .post(
          `/batches/${batchId}/lessons/${lessonId}/inline-questions/${questionId}`,
        )
        .set(...authHeader(app, student))
        .send({ response: 'a' })
        .expect(201);

      expect(answered.body.outcome).toBe('CORRECT');
    });

    it('still records a wrong answer as wrong', async () => {
      const questionId = await lessonWithQuestion();

      const answered = await request(app.getHttpServer())
        .post(
          `/batches/${batchId}/lessons/${lessonId}/inline-questions/${questionId}`,
        )
        .set(...authHeader(app, student))
        .send({ response: 'b' })
        .expect(201);

      expect(answered.body.outcome).not.toBe('CORRECT');
    });

    it('answers the question even when the rich column was never backfilled', async () => {
      const questionId = await lessonWithQuestion();
      await database.db
        .update(richLessonContent)
        .set({ blocksRich: null })
        .where(eq(richLessonContent.lessonId, lessonId));

      await request(app.getHttpServer())
        .post(
          `/batches/${batchId}/lessons/${lessonId}/inline-questions/${questionId}`,
        )
        .set(...authHeader(app, student))
        .send({ response: 'a' })
        .expect(201);
    });
  });

  describe('idempotency through the write path', () => {
    it('produces the same rich form when the same content is saved twice', async () => {
      await putContent(everyVariant).expect(200);
      const first = await readContent(admin).expect(200);

      await putContent(everyVariant).expect(200);
      const second = await readContent(admin).expect(200);

      expect(second.body.blocksRich).toEqual(first.body.blocksRich);
    });
  });
});
