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
  createSubject,
  createUser,
  enrol,
} from './support/factories';
import { EXECUTION_PROVIDER } from '../src/coding/execution/execution-provider';
import { makeProvider, RecordingProvider, seedProblem } from './support/coding-factories';

describe('curriculum items: nine types, attachments and drip rules', () => {
  let database: TestDatabase;
  let app: INestApplication;
  const clock = new TestClock();

  let admin: TestActor;
  let student: TestActor;
  let batchId: string;
  let subjectId: string;

  let provider: RecordingProvider;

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
    await truncateAll(database);
    clock.set('2026-08-23T09:00:00.000Z');
    admin = await createUser(database, 'PLATFORM_ADMIN');
    student = await createUser(database, 'LEARNER');
    batchId = await createBatch(database, admin.userId);
    subjectId = await createSubject(database, batchId);
    await assignInstructor(database, batchId, admin.userId);
    await enrol(database, batchId, student.userId, {
      accessStartsAt: new Date('2026-08-23T09:00:00.000Z'),
    });
  });

  async function targetsFor(type: string): Promise<Record<string, unknown>> {
    if (type === 'CODING') {
      const problemId = await seedProblem(app, admin);
      await request(app.getHttpServer())
        .post(`/coding/problems/${problemId}/validate`)
        .set(...authHeader(app, admin))
        .send({});
      await request(app.getHttpServer())
        .post(`/coding/problems/${problemId}/publish`)
        .set(...authHeader(app, admin))
        .send({});
      return { problemId };
    }

    if (type === 'LIVE_SESSION') {
      const session = await request(app.getHttpServer())
        .post(`/batches/${batchId}/sessions`)
        .set(...authHeader(app, admin))
        .send({
          title: 'A live class',
          type: 'LIVE',
          liveProvider: 'CUSTOM_URL',
          joinUrl: 'https://example.test/room',
          scheduledStartAt: '2026-09-01T10:00:00.000Z',
          scheduledEndAt: '2026-09-01T11:00:00.000Z',
        })
        .expect(201);
      return { sessionId: session.body.sessionId };
    }

    if (type === 'ASSIGNMENT') {
      const assignment = await request(app.getHttpServer())
        .post('/assignments')
        .set(...authHeader(app, admin))
        .send({
          batchId,
          title: 'A project',
          instructions: 'Build something',
          submissionType: 'FILE',
          maxMarks: 100,
          passMarks: 40,
        })
        .expect(201);
      return { assignmentId: assignment.body.id };
    }

    return {};
  }

  function addLesson(body: Record<string, unknown>) {
    return request(app.getHttpServer())
      .post(`/batches/${batchId}/lessons`)
      .set(...authHeader(app, admin))
      .send({ subjectId, ...body });
  }

  describe('every item type is reachable', () => {
    const types = [
      'VIDEO',
      'TEXT',
      'QUIZ',
      'DOCUMENT',
      'AUDIO',
      'RICH',
      'LIVE_SESSION',
      'CODING',
      'ASSIGNMENT',
    ];

    it.each(types)('accepts a %s item', async (type) => {
      const created = await addLesson({
        title: `A ${type} item`,
        type,
        order: 1,
        ...(await targetsFor(type)),
      });

      expect(created.status).toBe(201);
      expect(created.body.type).toBe(type);
    });

    it('lets an item be created before its target is chosen', async () => {
      for (const type of ['CODING', 'LIVE_SESSION', 'ASSIGNMENT', 'QUIZ']) {
        const created = await addLesson({
          title: `Unlinked ${type}`,
          type,
          order: 1,
        });
        expect(created.status).toBe(201);
        expect(created.body.type).toBe(type);
      }
    });

    it('keeps a target attached when it is chosen after creation', async () => {
      for (const type of ['ASSIGNMENT', 'QUIZ', 'CODING', 'LIVE_SESSION']) {
        const created = await addLesson({
          title: `Later-linked ${type}`,
          type,
          order: 1,
        }).expect(201);

        const targets = await targetsFor(type);
        const [field] = Object.keys(targets);
        if (!field) continue;

        const patched = await request(app.getHttpServer())
          .patch(`/batches/${batchId}/lessons/${created.body.lessonId}`)
          .set(...authHeader(app, admin))
          .send({ [field]: targets[field] })
          .expect(200);

        expect(patched.body[field]).toBe(targets[field]);

        const reread = await request(app.getHttpServer())
          .get(`/batches/${batchId}/lessons/${created.body.lessonId}`)
          .set(...authHeader(app, admin))
          .expect(200);

        expect(reread.body[field]).toBe(targets[field]);
      }
    });

    it('still refuses a target that does not exist', async () => {
      await addLesson({
        title: 'Bad link',
        type: 'CODING',
        order: 1,
        problemId: 'no-such-problem',
      }).expect(404);
    });

    it('refuses a type that does not exist', async () => {
      await addLesson({ title: 'Nope', type: 'HOLOGRAM', order: 1 }).expect(400);
    });

    it('returns every type through the curriculum', async () => {
      for (const [index, type] of types.entries()) {
        await addLesson({
          title: `Item ${index}`,
          type,
          order: index + 1,
          ...(await targetsFor(type)),
        }).expect(201);
      }

      const { body } = await request(app.getHttpServer())
        .get(`/batches/${batchId}/content`)
        .set(...authHeader(app, admin))
        .expect(200);

      const returned = body
        .flatMap((subject: { lessons: Array<{ type: string }> }) =>
          subject.lessons,
        )
        .map((lesson: { type: string }) => lesson.type);

      for (const type of types) expect(returned).toContain(type);
    });
  });

  describe('attachments on an item', () => {
    async function attachTo(lessonId: string, title: string) {
      return request(app.getHttpServer())
        .post(`/batches/${batchId}/resources`)
        .set(...authHeader(app, admin))
        .send({
          title,
          type: 'NOTES',
          fileKey: `files/${title}.pdf`,
          attachedToLessonId: lessonId,
        })
        .expect(201);
    }

    it('attaches a resource to one item rather than the whole batch', async () => {
      const lesson = await addLesson({
        title: 'With slides',
        type: 'VIDEO',
        order: 1,
      }).expect(201);

      await attachTo(lesson.body.lessonId, 'slides');

      const { body } = await request(app.getHttpServer())
        .get(`/batches/${batchId}/resources`)
        .query({ attachedToLessonId: lesson.body.lessonId })
        .set(...authHeader(app, admin))
        .expect(200);

      expect(body).toHaveLength(1);
      expect(body[0].title).toBe('slides');
    });

    it('does not return another item’s attachments', async () => {
      const first = await addLesson({ title: 'One', type: 'VIDEO', order: 1 });
      const second = await addLesson({ title: 'Two', type: 'VIDEO', order: 2 });

      await attachTo(first.body.lessonId, 'first-deck');
      await attachTo(second.body.lessonId, 'second-deck');

      const { body } = await request(app.getHttpServer())
        .get(`/batches/${batchId}/resources`)
        .query({ attachedToLessonId: second.body.lessonId })
        .set(...authHeader(app, admin))
        .expect(200);

      expect(body).toHaveLength(1);
      expect(body[0].title).toBe('second-deck');
    });

    it('keeps batch-level resources visible when no item is named', async () => {
      const lesson = await addLesson({ title: 'One', type: 'VIDEO', order: 1 });
      await attachTo(lesson.body.lessonId, 'item-deck');

      await request(app.getHttpServer())
        .post(`/batches/${batchId}/resources`)
        .set(...authHeader(app, admin))
        .send({ title: 'batch-deck', type: 'NOTES', fileKey: 'files/b.pdf' })
        .expect(201);

      const { body } = await request(app.getHttpServer())
        .get(`/batches/${batchId}/resources`)
        .set(...authHeader(app, admin))
        .expect(200);

      expect(body).toHaveLength(2);
    });

    it('does not add a phantom curriculum item for an attachment', async () => {
      const lesson = await addLesson({ title: 'One', type: 'VIDEO', order: 1 });
      const before = await request(app.getHttpServer())
        .get(`/batches/${batchId}/content`)
        .set(...authHeader(app, admin))
        .expect(200);
      const countBefore = before.body.flatMap(
        (subject: { lessons: unknown[] }) => subject.lessons,
      ).length;

      await attachTo(lesson.body.lessonId, 'slides');

      const after = await request(app.getHttpServer())
        .get(`/batches/${batchId}/content`)
        .set(...authHeader(app, admin))
        .expect(200);
      const countAfter = after.body.flatMap(
        (subject: { lessons: unknown[] }) => subject.lessons,
      ).length;

      expect(countAfter).toBe(countBefore);
    });

    it('hides attachments from someone who cannot see the batch', async () => {
      const stranger = await createUser(database, 'LEARNER');

      await request(app.getHttpServer())
        .get(`/batches/${batchId}/resources`)
        .set(...authHeader(app, stranger))
        .expect(404);
    });
  });

  describe('drip rules', () => {
    async function lockedLesson(rule: Record<string, unknown>) {
      const lesson = await addLesson({
        title: 'Locked',
        type: 'TEXT',
        order: 1,
        status: 'READY',
      }).expect(201);

      await request(app.getHttpServer())
        .put(`/batches/${batchId}/lessons/${lesson.body.lessonId}/unlock-rule`)
        .set(...authHeader(app, admin))
        .send(rule)
        .expect(200);

      return lesson.body.lessonId as string;
    }

    function readAsStudent(lessonId: string) {
      return request(app.getHttpServer())
        .get(`/batches/${batchId}/lessons/${lessonId}`)
        .set(...authHeader(app, student));
    }

    it('withholds an item until its fixed unlock time', async () => {
      const lessonId = await lockedLesson({
        unlockAt: '2026-09-01T00:00:00.000Z',
      });

      const early = await readAsStudent(lessonId);
      expect(early.status).toBe(403);

      clock.set('2026-09-02T00:00:00.000Z');
      await readAsStudent(lessonId).expect(200);
    });

    it('tells the learner when a locked item opens', async () => {
      const lessonId = await lockedLesson({
        unlockAt: '2026-09-01T00:00:00.000Z',
      });

      const early = await readAsStudent(lessonId);
      expect(JSON.stringify(early.body)).toContain('2026-09-01');
    });

    it('unlocks relative to each learner’s own enrolment', async () => {
      const lessonId = await lockedLesson({ unlockAfterDays: 7 });

      const later = await createUser(database, 'LEARNER');
      await enrol(database, batchId, later.userId, {
        accessStartsAt: new Date('2026-08-29T09:00:00.000Z'),
      });

      clock.set('2026-08-31T09:00:00.000Z');
      await readAsStudent(lessonId).expect(200);

      const stillLocked = await request(app.getHttpServer())
        .get(`/batches/${batchId}/lessons/${lessonId}`)
        .set(...authHeader(app, later));
      expect(stillLocked.status).toBe(403);
    });

    it('never withholds anything from staff', async () => {
      const lessonId = await lockedLesson({
        unlockAt: '2026-09-01T00:00:00.000Z',
      });

      await request(app.getHttpServer())
        .get(`/batches/${batchId}/lessons/${lessonId}`)
        .set(...authHeader(app, admin))
        .expect(200);
    });
  });

  describe('rich stems and explanations', () => {
    async function questionWithRich() {
      const quiz = await request(app.getHttpServer())
        .post(`/batches/${batchId}/quizzes`)
        .set(...authHeader(app, admin))
        .send({
          title: 'Rich quiz',
          durationMinutes: 10,
          maxAttempts: 1,
          negativeMarkPercent: 0,
          passingPercent: 40,
        })
        .expect(201);

      const created = await request(app.getHttpServer())
        .post(`/batches/${batchId}/quizzes/${quiz.body.quizId}/questions`)
        .set(...authHeader(app, admin))
        .send({
          order: 1,
          marks: 1,
          type: 'TRUE_FALSE',
          prompt: 'fallback',
          correctAnswer: true,
          promptRich: [
            { type: 'p', children: [{ text: 'What does this print?' }] },
            {
              type: 'code_block',
              lang: 'python',
              children: [{ type: 'code_line', children: [{ text: 'print(1)' }] }],
            },
          ],
          explanationRich: [
            { type: 'p', children: [{ text: 'It prints one.' }] },
          ],
        })
        .expect(201);

      return { quizId: quiz.body.quizId as string, question: created.body };
    }

    it('stores the rich stem alongside the text one', async () => {
      const { question } = await questionWithRich();

      expect(question.promptRich).toHaveLength(2);
      expect(question.prompt).toBe('fallback');
    });

    it('projects a rich explanation to plain text', async () => {
      const { question } = await questionWithRich();

      expect(question.explanation).toContain('It prints one.');
    });

    it('leaves a question with no rich content working', async () => {
      const quiz = await request(app.getHttpServer())
        .post(`/batches/${batchId}/quizzes`)
        .set(...authHeader(app, admin))
        .send({
          title: 'Plain quiz',
          durationMinutes: 10,
          maxAttempts: 1,
          negativeMarkPercent: 0,
          passingPercent: 40,
        })
        .expect(201);

      const created = await request(app.getHttpServer())
        .post(`/batches/${batchId}/quizzes/${quiz.body.quizId}/questions`)
        .set(...authHeader(app, admin))
        .send({
          order: 1,
          marks: 1,
          type: 'TRUE_FALSE',
          prompt: 'Plain stem',
          correctAnswer: false,
        })
        .expect(201);

      expect(created.body.prompt).toBe('Plain stem');
      expect(created.body.promptRich).toBeNull();
    });
  });
});
