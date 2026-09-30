import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';

import { createTestApp, authHeader, TestActor } from './support/test-app';
import {
  createTestDatabase,
  truncateAll,
  TestDatabase,
} from './support/test-database';
import { TestClock } from './support/test-clock';
import { createBatch, createUser, enrol } from './support/factories';

type SubmissionType = 'FILE' | 'TEXT' | 'LINK';

describe('assignment submission by type', () => {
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
    await enrol(database, batchId, student.userId);
  });

  async function createAssignment(submissionType: SubmissionType) {
    const created = await request(app.getHttpServer())
      .post('/assignments')
      .set(...authHeader(app, admin))
      .send({
        title: `Reflection (${submissionType})`,
        batchId,
        instructions: 'Say what you learned.',
        submissionType,
        maxMarks: 10,
        passMarks: 4,
        isPublished: true,
      })
      .expect(201);
    return created.body.id as string;
  }

  function submit(assignmentId: string, body: Record<string, unknown>) {
    return request(app.getHttpServer())
      .post(`/assignments/${assignmentId}/submissions`)
      .set(...authHeader(app, student))
      .send(body);
  }

  it('accepts a written answer on a TEXT assignment', async () => {
    const assignmentId = await createAssignment('TEXT');

    const response = await submit(assignmentId, {
      submissionType: 'TEXT',
      textAnswer: 'I learned how the judge reads stdin.',
    }).expect(201);

    expect(response.body.textAnswer).toBe(
      'I learned how the judge reads stdin.',
    );
    expect(response.body.linkUrl ?? null).toBeNull();
  });

  it('accepts a written answer even when the assignment was configured as LINK', async () => {
    const assignmentId = await createAssignment('LINK');

    const response = await submit(assignmentId, {
      submissionType: 'TEXT',
      textAnswer: 'My answer is written out here.',
    }).expect(201);

    expect(response.body.textAnswer).toBe('My answer is written out here.');
    expect(response.body.linkUrl ?? null).toBeNull();
  });

  it('accepts a URL on a LINK assignment', async () => {
    const assignmentId = await createAssignment('LINK');

    const response = await submit(assignmentId, {
      submissionType: 'LINK',
      linkUrl: 'https://example.com/my-work',
    }).expect(201);

    expect(response.body.linkUrl).toBe('https://example.com/my-work');
    expect(response.body.textAnswer ?? null).toBeNull();
  });

  it('refuses a LINK submission with no url', async () => {
    const assignmentId = await createAssignment('LINK');

    await submit(assignmentId, { submissionType: 'LINK' }).expect(400);
  });

  it('refuses a TEXT submission whose answer is only whitespace', async () => {
    const assignmentId = await createAssignment('TEXT');

    await submit(assignmentId, {
      submissionType: 'TEXT',
      textAnswer: '    ',
    }).expect(400);
  });

  it('refuses a FILE submission with no file key', async () => {
    const assignmentId = await createAssignment('FILE');

    await submit(assignmentId, { submissionType: 'FILE' }).expect(400);
  });

  it('infers the type from the payload when none is declared', async () => {
    const assignmentId = await createAssignment('LINK');

    const response = await submit(assignmentId, {
      textAnswer: 'No declared type, but clearly written.',
    }).expect(201);

    expect(response.body.textAnswer).toBe(
      'No declared type, but clearly written.',
    );
  });

  it('tells a learner which submission type the assignment expects', async () => {
    const assignmentId = await createAssignment('LINK');

    const brief = await request(app.getHttpServer())
      .get(`/assignments/${assignmentId}/brief`)
      .set(...authHeader(app, student))
      .expect(200);

    expect(brief.body.submissionType).toBe('LINK');
  });

  it('hides the brief from someone who is not enrolled', async () => {
    const assignmentId = await createAssignment('LINK');
    const outsider = await createUser(database, 'LEARNER');

    await request(app.getHttpServer())
      .get(`/assignments/${assignmentId}/brief`)
      .set(...authHeader(app, outsider))
      .expect(404);
  });
});
