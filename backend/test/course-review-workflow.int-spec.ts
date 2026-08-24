import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';

import {
  createTestDatabase,
  truncateAll,
  TestDatabase,
} from './support/test-database';
import { createTestApp, authHeader, TestActor } from './support/test-app';
import { TestClock } from './support/test-clock';
import {
  assignInstructor,
  createBatch,
  createCategory,
  createLesson,
  createSubject,
  createUser,
} from './support/factories';

describe('course review, publication and activation', () => {
  let database: TestDatabase;
  let app: INestApplication;
  let clock: TestClock;
  let admin: TestActor;
  let reviewer: TestActor;
  let otherAdmin: TestActor;
  let teacher: TestActor;
  let stranger: TestActor;
  let learner: TestActor;
  let batchId: string;

  beforeAll(async () => {
    database = await createTestDatabase();
    clock = new TestClock();
    app = await createTestApp(database, clock);
  });

  afterAll(async () => {
    if (app) await app.close();
    if (database) await database.destroy();
  });

  beforeEach(async () => {
    await truncateAll(database);
    clock.set('2026-08-23T09:00:00.000Z');
    admin = await createUser(database, 'PLATFORM_ADMIN');
    reviewer = await createUser(database, 'PLATFORM_ADMIN');
    otherAdmin = await createUser(database, 'PLATFORM_ADMIN');
    teacher = await createUser(database, 'INSTRUCTOR');
    stranger = await createUser(database, 'INSTRUCTOR');
    learner = await createUser(database, 'LEARNER');
    const categoryId = await createCategory(database);
    batchId = await createBatch(database, teacher.userId, '0', {
      status: 'DRAFT' as never,
      description: 'A full description of the course',
      thumbnail: 'files/thumb.png',
      outcomes: ['Understand the material'],
      categoryId,
      startDate: new Date('2026-09-01T00:00:00.000Z'),
      endDate: new Date('2027-06-30T00:00:00.000Z'),
    });
    await assignInstructor(database, batchId, teacher.userId);
    const subjectId = await createSubject(database, batchId);
    await createLesson(database, subjectId, { type: 'TEXT', order: 1 });
  });

  const server = () => request(app.getHttpServer());

  function submit(actor: TestActor, body: Record<string, unknown> = {}) {
    return server()
      .post(`/admin/courses/${batchId}/submit-for-review`)
      .set(...authHeader(app, actor))
      .send(body);
  }

  function decide(actor: TestActor, body: Record<string, unknown>) {
    return server()
      .post(`/admin/courses/${batchId}/review-decision`)
      .set(...authHeader(app, actor))
      .send(body);
  }

  it('starts a new course in DRAFT and unpublished', async () => {
    const { body } = await server()
      .get(`/batches/${batchId}`)
      .set(...authHeader(app, admin))
      .expect(200);
    expect(body.reviewState).toBe('DRAFT');
    expect(body.isActive).toBe(true);
    expect(body.publishedAt).toBeNull();
  });

  it('lets the owning teacher submit for review and records who asked', async () => {
    const { body } = await submit(teacher, {
      notes: 'Ready for a first pass',
    }).expect(201);

    expect(body.reviewState).toBe('PENDING_REVIEW');
    expect(body.submittedBy).toBe(teacher.userId);
    expect(body.submittedAt).not.toBeNull();

    const queue = await server()
      .get('/admin/courses/review-queue')
      .set(...authHeader(app, admin))
      .expect(200);

    const entry = queue.body.find((row: { batchId: string }) => row.batchId === batchId);
    expect(entry).toBeDefined();
    expect(entry.submittedBy).toBe(teacher.userId);
    expect(entry.submittedByName).toBeTruthy();
  });

  it('refuses a submission from an instructor who does not teach the course', async () => {
    await submit(stranger).expect(403);
  });

  it('refuses to submit a course that is missing an instructor', async () => {
    const bare = await createBatch(database, admin.userId, '0', {
      status: 'DRAFT' as never,
      description: 'Described',
      thumbnail: 'files/thumb.png',
      outcomes: ['Something'],
    });
    const bareSubject = await createSubject(database, bare);
    await createLesson(database, bareSubject, { type: 'TEXT', order: 1 });

    const { body } = await server()
      .post(`/admin/courses/${bare}/submit-for-review`)
      .set(...authHeader(app, admin))
      .send({})
      .expect(400);
    expect(JSON.stringify(body.missing)).toMatch(/instructor/i);
  });

  it('will not queue the same course for review twice', async () => {
    await submit(teacher).expect(201);
    await submit(teacher).expect(400);
  });

  it('lets the author withdraw a submission', async () => {
    await submit(teacher).expect(201);
    const { body } = await server()
      .post(`/admin/courses/${batchId}/withdraw-review`)
      .set(...authHeader(app, teacher))
      .send({})
      .expect(201);
    expect(body.reviewState).toBe('DRAFT');

    const queue = await server()
      .get('/admin/courses/review-queue')
      .set(...authHeader(app, admin))
      .expect(200);
    expect(queue.body).toHaveLength(0);
  });

  it('routes a course to named reviewers and keeps others out of the decision', async () => {
    await submit(teacher, { reviewerIds: [reviewer.userId] }).expect(201);

    const listed = await server()
      .get(`/admin/courses/${batchId}/reviewers`)
      .set(...authHeader(app, admin))
      .expect(200);
    expect(listed.body).toHaveLength(1);
    expect(listed.body[0].reviewerId).toBe(reviewer.userId);

    await decide(otherAdmin, { decision: 'APPROVE' }).expect(403);
    await decide(reviewer, { decision: 'APPROVE' }).expect(201);
  });

  it('shows an assigned reviewer only their own queue when asked', async () => {
    await submit(teacher, { reviewerIds: [reviewer.userId] }).expect(201);

    const mine = await server()
      .get('/admin/courses/review-queue?mine=true')
      .set(...authHeader(app, reviewer))
      .expect(200);
    expect(mine.body.map((r: { batchId: string }) => r.batchId)).toContain(batchId);

    const notMine = await server()
      .get('/admin/courses/review-queue?mine=true')
      .set(...authHeader(app, otherAdmin))
      .expect(200);
    expect(notMine.body).toHaveLength(0);
  });

  it('sends a course back for changes with a reason, and requires one', async () => {
    await submit(teacher).expect(201);
    await decide(admin, { decision: 'REQUEST_CHANGES' }).expect(400);

    const { body } = await decide(admin, {
      decision: 'REQUEST_CHANGES',
      notes: 'The syllabus is missing week 4',
    }).expect(201);

    expect(body.reviewState).toBe('CHANGES_REQUESTED');
    expect(body.reviewNotes).toMatch(/week 4/);
    expect(body.publishedAt).toBeNull();
  });

  it('will not publish a course that has not been approved', async () => {
    await server()
      .post(`/admin/courses/${batchId}/publish`)
      .set(...authHeader(app, admin))
      .send({})
      .expect(400);
  });

  it('approves then publishes, and the course becomes publicly visible', async () => {
    await submit(teacher).expect(201);
    const approved = await decide(admin, { decision: 'APPROVE' }).expect(201);
    expect(approved.body.reviewState).toBe('APPROVED');
    expect(approved.body.publishedAt).toBeNull();

    const published = await server()
      .post(`/admin/courses/${batchId}/publish`)
      .set(...authHeader(app, admin))
      .send({})
      .expect(201);
    expect(published.body.publishedAt).not.toBeNull();
    expect(published.body.isActive).toBe(true);
    expect(published.body.status).toBe('UPCOMING');

    const publicList = await server().get('/batches').expect(200);
    expect(
      publicList.body.data.map((b: { batchId: string }) => b.batchId),
    ).toContain(batchId);
  });

  it('publishes a course whose start date has already passed as ONGOING', async () => {
    const runningCategoryId = await createCategory(database);
    const running = await createBatch(database, teacher.userId, '0', {
      status: 'DRAFT' as never,
      description: 'Already running',
      thumbnail: 'files/thumb.png',
      outcomes: ['Keep up'],
      categoryId: runningCategoryId,
      startDate: new Date('2026-07-01T00:00:00.000Z'),
      endDate: new Date('2027-06-30T00:00:00.000Z'),
    });
    await assignInstructor(database, running, teacher.userId);
    const runningSubject = await createSubject(database, running);
    await createLesson(database, runningSubject, { type: 'TEXT', order: 1 });

    await server()
      .post(`/admin/courses/${running}/submit-for-review`)
      .set(...authHeader(app, teacher))
      .send({})
      .expect(201);

    const { body } = await server()
      .post(`/admin/courses/${running}/review-decision`)
      .set(...authHeader(app, admin))
      .send({ decision: 'APPROVE', publishNow: true })
      .expect(201);

    expect(body.status).toBe('ONGOING');
  });

  it('approves and publishes in one step when asked to', async () => {
    await submit(teacher).expect(201);
    const { body } = await decide(admin, {
      decision: 'APPROVE',
      publishNow: true,
    }).expect(201);

    expect(body.reviewState).toBe('APPROVED');
    expect(body.publishedAt).not.toBeNull();
  });

  it('hides a deactivated course from the public catalogue but keeps it for staff', async () => {
    await submit(teacher).expect(201);
    await decide(admin, { decision: 'APPROVE', publishNow: true }).expect(201);

    const deactivated = await server()
      .post(`/admin/courses/${batchId}/active`)
      .set(...authHeader(app, admin))
      .send({ isActive: false, reason: 'Pulled while we fix the pricing' })
      .expect(201);
    expect(deactivated.body.isActive).toBe(false);

    const publicList = await server().get('/batches').expect(200);
    expect(
      publicList.body.data.map((b: { batchId: string }) => b.batchId),
    ).not.toContain(batchId);

    await server()
      .get(`/batches/${batchId}`)
      .set(...authHeader(app, learner))
      .expect(404);

    await server()
      .get(`/batches/${batchId}`)
      .set(...authHeader(app, admin))
      .expect(200);
  });

  it('brings a deactivated course back', async () => {
    await submit(teacher).expect(201);
    await decide(admin, { decision: 'APPROVE', publishNow: true }).expect(201);
    await server()
      .post(`/admin/courses/${batchId}/active`)
      .set(...authHeader(app, admin))
      .send({ isActive: false })
      .expect(201);

    const { body } = await server()
      .post(`/admin/courses/${batchId}/active`)
      .set(...authHeader(app, admin))
      .send({ isActive: true })
      .expect(201);
    expect(body.isActive).toBe(true);

    const publicList = await server().get('/batches').expect(200);
    expect(
      publicList.body.data.map((b: { batchId: string }) => b.batchId),
    ).toContain(batchId);
  });

  it('refuses to activate a course that was never published', async () => {
    await server()
      .post(`/admin/courses/${batchId}/active`)
      .set(...authHeader(app, admin))
      .send({ isActive: true })
      .expect(400);
  });

  it('unpublishes a live course and takes it out of the catalogue', async () => {
    await submit(teacher).expect(201);
    await decide(admin, { decision: 'APPROVE', publishNow: true }).expect(201);

    const { body } = await server()
      .post(`/admin/courses/${batchId}/unpublish`)
      .set(...authHeader(app, admin))
      .send({})
      .expect(201);
    expect(body.publishedAt).toBeNull();
    expect(body.isActive).toBe(false);

    const publicList = await server().get('/batches').expect(200);
    expect(
      publicList.body.data.map((b: { batchId: string }) => b.batchId),
    ).not.toContain(batchId);
  });

  it('keeps a readable trail of every decision', async () => {
    await submit(teacher, { notes: 'First pass' }).expect(201);
    await decide(admin, {
      decision: 'REQUEST_CHANGES',
      notes: 'Fix week 4',
    }).expect(201);
    await submit(teacher, { notes: 'Fixed' }).expect(201);
    await decide(admin, { decision: 'APPROVE', publishNow: true }).expect(201);
    await server()
      .post(`/admin/courses/${batchId}/active`)
      .set(...authHeader(app, admin))
      .send({ isActive: false })
      .expect(201);

    const { body } = await server()
      .get(`/admin/courses/${batchId}/review-history`)
      .set(...authHeader(app, admin))
      .expect(200);

    const events = body.map((row: { event: string }) => row.event);
    expect(events).toContain('SUBMITTED');
    expect(events).toContain('CHANGES_REQUESTED');
    expect(events).toContain('APPROVED');
    expect(events).toContain('PUBLISHED');
    expect(events).toContain('DEACTIVATED');
    expect(body.every((row: { actorName: unknown }) => row.actorName)).toBe(true);
  });

  it('refuses a submission from a course with no category', async () => {
    const bare = await createBatch(database, teacher.userId, '0', {
      status: 'DRAFT' as never,
      description: 'Described',
      thumbnail: 'files/thumb.png',
      outcomes: ['Something'],
      startDate: new Date('2026-09-01T00:00:00.000Z'),
      endDate: new Date('2027-06-30T00:00:00.000Z'),
    });
    await assignInstructor(database, bare, teacher.userId);
    const bareSubject = await createSubject(database, bare);
    await createLesson(database, bareSubject, { type: 'TEXT', order: 1 });

    const { body } = await server()
      .post(`/admin/courses/${bare}/submit-for-review`)
      .set(...authHeader(app, admin))
      .send({})
      .expect(400);
    expect(JSON.stringify(body.missing)).toMatch(/category/i);
  });

  it('returns a badge count of courses waiting for review', async () => {
    const before = await server()
      .get('/admin/courses/review-queue/count')
      .set(...authHeader(app, admin))
      .expect(200);
    expect(before.body.count).toBe(0);

    await submit(teacher).expect(201);

    const after = await server()
      .get('/admin/courses/review-queue/count')
      .set(...authHeader(app, admin))
      .expect(200);
    expect(after.body.count).toBe(1);
  });

  it('blocks a learner from admin review endpoints with a role refusal; an admin querying outside assigned scope sees absent courses rather than a refusal', async () => {
    await server()
      .get('/admin/courses/review-queue')
      .set(...authHeader(app, learner))
      .expect(403);
    await submit(learner).expect(403);

    await submit(teacher, { reviewerIds: [reviewer.userId] }).expect(201);
    const unassigned = await server()
      .get('/admin/courses/review-queue?mine=true')
      .set(...authHeader(app, otherAdmin))
      .expect(200);
    expect(unassigned.body).toHaveLength(0);
  });
});
