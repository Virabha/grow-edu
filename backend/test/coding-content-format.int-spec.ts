import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { eq } from 'drizzle-orm';

import { EXECUTION_PROVIDER } from '../src/coding/execution/execution-provider';
import { createTestApp, authHeader, TestActor } from './support/test-app';
import {
  createTestDatabase,
  truncateAll,
  TestDatabase,
} from './support/test-database';
import { TestClock } from './support/test-clock';
import { createUser } from './support/factories';
import { makeProvider, RecordingProvider } from './support/coding-factories';
import { codingProblems } from '../src/database/schema';

describe('coding problem content format', () => {
  let database: TestDatabase;
  let app: INestApplication;
  let provider: RecordingProvider;
  const clock = new TestClock();

  let instructor: TestActor;
  let learner: TestActor;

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
    instructor = await createUser(database, 'INSTRUCTOR');
    learner = await createUser(database, 'LEARNER');
  });

  async function authorProblem(slug: string) {
    const created = await request(app.getHttpServer())
      .post('/coding/problems')
      .set(...authHeader(app, instructor))
      .send({
        title: 'Sum two numbers',
        slug,
        difficulty: 2,
        statement: [
          { type: 'TEXT', text: 'Return the sum of two integers.' },
          { type: 'CODE', language: 'python', code: 'def add(a, b):\n    ...' },
          { type: 'MATH', latex: 'a + b' },
        ],
        constraints: [{ type: 'TEXT', text: 'n <= 100' }],
      })
      .expect(201);
    return created.body.problemId as string;
  }

  function readProblem(problemId: string) {
    return request(app.getHttpServer())
      .get(`/coding/problems/${problemId}`)
      .set(...authHeader(app, instructor));
  }

  it('returns the statement in both the block form and the rich form', async () => {
    const problemId = await authorProblem('sum-two-numbers');

    const { body } = await readProblem(problemId).expect(200);

    expect(body.statement).toHaveLength(3);
    expect(body.statementRich).toHaveLength(3);
  });

  it('preserves the code language so highlighting survives', async () => {
    const problemId = await authorProblem('sum-lang');

    const { body } = await readProblem(problemId).expect(200);
    const codeNode = body.statementRich.find(
      (node: { type: string }) => node.type === 'code_block',
    );

    expect(codeNode.lang).toBe('python');
  });

  it('preserves maths as an equation node', async () => {
    const problemId = await authorProblem('sum-maths');

    const { body } = await readProblem(problemId).expect(200);
    const equation = body.statementRich.find(
      (node: { type: string }) => node.type === 'equation',
    );

    expect(equation.texExpression).toBe('a + b');
  });

  it('converts the constraints too', async () => {
    const problemId = await authorProblem('sum-constraints');

    const { body } = await readProblem(problemId).expect(200);

    expect(body.constraints).toHaveLength(1);
    expect(body.constraintsRich[0].type).toBe('p');
  });

  it('still returns a rich form for a problem that predates the column', async () => {
    const problemId = await authorProblem('sum-legacy');
    await database.db
      .update(codingProblems)
      .set({ statementRich: null, constraintsRich: null })
      .where(eq(codingProblems.problemId, problemId));

    const { body } = await readProblem(problemId).expect(200);

    expect(body.statementRich).toHaveLength(3);
    expect(body.constraintsRich).toHaveLength(1);
  });

  it('leaves the original statement blocks untouched', async () => {
    const problemId = await authorProblem('sum-untouched');
    await database.db
      .update(codingProblems)
      .set({ statementRich: null })
      .where(eq(codingProblems.problemId, problemId));

    const { body } = await readProblem(problemId).expect(200);

    expect(body.statement[0]).toEqual({
      type: 'TEXT',
      text: 'Return the sum of two integers.',
    });
  });

  it('produces the same rich form when the statement is saved again', async () => {
    const problemId = await authorProblem('sum-idempotent');
    const first = await readProblem(problemId).expect(200);

    await request(app.getHttpServer())
      .put(`/coding/problems/${problemId}`)
      .set(...authHeader(app, instructor))
      .send({
        statement: [
          { type: 'TEXT', text: 'Return the sum of two integers.' },
          { type: 'CODE', language: 'python', code: 'def add(a, b):\n    ...' },
          { type: 'MATH', latex: 'a + b' },
        ],
      })
      .expect(200);

    const second = await readProblem(problemId).expect(200);

    expect(second.body.statementRich).toEqual(first.body.statementRich);
  });

  describe('authoring in the rich editor', () => {
    const RICH_STATEMENT = [
      {
        type: 'h2',
        children: [{ text: 'Goal' }],
      },
      {
        type: 'p',
        children: [
          { text: 'Return the ' },
          { text: 'sum', bold: true },
          { text: ' of two integers.' },
        ],
      },
    ];

    function authorRich(slug: string, statement: unknown) {
      return request(app.getHttpServer())
        .post('/coding/problems')
        .set(...authHeader(app, instructor))
        .send({ title: 'Rich problem', slug, statement });
    }

    it('accepts a rich document as the statement', async () => {
      const created = await authorRich('rich-accepted', RICH_STATEMENT).expect(
        201,
      );

      const { body } = await readProblem(
        created.body.problemId as string,
      ).expect(200);

      expect(body.statementRich).toEqual(RICH_STATEMENT);
    });

    it('keeps the block form in step so learners still see the statement', async () => {
      const created = await authorRich('rich-blocks', RICH_STATEMENT).expect(
        201,
      );

      const { body } = await readProblem(
        created.body.problemId as string,
      ).expect(200);

      expect(body.statement).toEqual([
        { type: 'TEXT', text: 'Goal' },
        { type: 'TEXT', text: 'Return the sum of two integers.' },
      ]);
    });

    it('rejects a statement that only looks filled in', async () => {
      const { body } = await authorRich('rich-empty', [
        { type: 'p', children: [{ text: '   ' }] },
      ]).expect(400);

      expect(String(body.message)).toContain('statement');
    });

    it('carries a rich statement through an update', async () => {
      const created = await authorRich('rich-updated', RICH_STATEMENT).expect(
        201,
      );
      const problemId = created.body.problemId as string;

      const next = [{ type: 'p', children: [{ text: 'Rewritten.' }] }];
      await request(app.getHttpServer())
        .put(`/coding/problems/${problemId}`)
        .set(...authHeader(app, instructor))
        .send({ statement: next })
        .expect(200);

      const { body } = await readProblem(problemId).expect(200);

      expect(body.statementRich).toEqual(next);
      expect(body.statement).toEqual([{ type: 'TEXT', text: 'Rewritten.' }]);
    });

    it('still accepts the legacy block form', async () => {
      const problemId = await authorProblem('rich-legacy-still-works');

      const { body } = await readProblem(problemId).expect(200);

      expect(body.statement).toHaveLength(3);
      expect(body.statementRich[0].type).toBe('p');
    });
  });

  describe('reading back an editorial', () => {
    async function writeEditorial(problemId: string) {
      await request(app.getHttpServer())
        .put(`/coding/problems/${problemId}/editorial`)
        .set(...authHeader(app, instructor))
        .send({
          body: [{ type: 'p', children: [{ text: 'Add the two numbers.' }] }],
          modelSolution: 'return a + b',
          modelSolutionLanguage: 'python',
          timeComplexity: 'O(1)',
          spaceComplexity: 'O(1)',
        })
        .expect(200);
    }

    it('returns the editorial an author just saved', async () => {
      const problemId = await authorProblem('editorial-round-trip');
      await writeEditorial(problemId);

      const { body } = await readProblem(problemId).expect(200);

      expect(body.editorial).toMatchObject({
        modelSolution: 'return a + b',
        modelSolutionLanguage: 'python',
        timeComplexity: 'O(1)',
        spaceComplexity: 'O(1)',
      });
    });

    it('returns the editorial body in the rich form the author wrote', async () => {
      const problemId = await authorProblem('editorial-rich');
      await writeEditorial(problemId);

      const { body } = await readProblem(problemId).expect(200);

      expect(body.editorial.bodyRich).toEqual([
        { type: 'p', children: [{ text: 'Add the two numbers.' }] },
      ]);
    });

    it('reports no editorial rather than omitting the field', async () => {
      const problemId = await authorProblem('editorial-absent');

      const { body } = await readProblem(problemId).expect(200);

      expect(body.editorial).toBeNull();
    });

    it('withholds the editorial from a learner reading the problem', async () => {
      const problemId = await authorProblem('editorial-withheld');
      await writeEditorial(problemId);
      await database.db
        .update(codingProblems)
        .set({ status: 'PUBLISHED' })
        .where(eq(codingProblems.problemId, problemId));

      const { body } = await request(app.getHttpServer())
        .get(`/coding/problems/${problemId}`)
        .set(...authHeader(app, learner))
        .expect(200);

      expect(body.editorial).toBeNull();
    });
  });
});
