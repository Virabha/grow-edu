import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { eq } from 'drizzle-orm';

import {
  batchCompletionCriteria,
  batchEnrollments,
  lessonProgress,
} from '../src/database/schema';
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
  enrol,
} from './support/factories';

describe('course approval end to end: instructor -> reviewer -> learner', () => {
  let database: TestDatabase;
  let app: INestApplication;
  let clock: TestClock;
  let admin: TestActor;
  let teacher: TestActor;
  let learner: TestActor;
  let batchId: string;
  let subjectA: string;
  let subjectB: string;
  let lessonA: string;
  let lessonB: string;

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
    teacher = await createUser(database, 'INSTRUCTOR');
    learner = await createUser(database, 'LEARNER');

    const categoryId = await createCategory(database);
    batchId = await createBatch(database, teacher.userId, '0', {
      status: 'DRAFT' as never,
      description: 'A complete description of the course',
      thumbnail: 'files/thumb.png',
      outcomes: ['Finish the course'],
      categoryId,
      startDate: new Date('2026-07-01T00:00:00.000Z'),
      endDate: new Date('2027-06-30T00:00:00.000Z'),
    });
    await assignInstructor(database, batchId, teacher.userId);
    subjectA = await createSubject(database, batchId);
    subjectB = await createSubject(database, batchId);
    lessonA = await createLesson(database, subjectA, { type: 'TEXT' });
    lessonB = await createLesson(database, subjectB, { type: 'TEXT' });
  });

  const server = () => request(app.getHttpServer());

  it('walks the whole flow: submit, comment per section, changes, resubmit, approve, publish, learner sees it', async () => {
    const submitted = await server()
      .post(`/admin/courses/${batchId}/submit-for-review`)
      .set(...authHeader(app, teacher))
      .send({ notes: 'Ready for your review' })
      .expect(201);
    expect(submitted.body.reviewState).toBe('PENDING_REVIEW');

    const queue = await server()
      .get('/admin/courses/review-queue')
      .set(...authHeader(app, admin))
      .expect(200);
    const entry = queue.body.find(
      (row: { batchId: string }) => row.batchId === batchId,
    );
    expect(entry).toBeDefined();
    expect(entry.submittedBy).toBe(teacher.userId);
    expect(entry.submittedByName).toBeTruthy();

    const sections = await server()
      .get(`/batches/${batchId}/content`)
      .set(...authHeader(app, admin))
      .expect(200);
    expect(sections.body).toHaveLength(2);

    await server()
      .post(`/admin/courses/${batchId}/comments`)
      .set(...authHeader(app, admin))
      .send({ subjectId: subjectA, body: 'Section 1 needs a summary lesson.' })
      .expect(201);
    await server()
      .post(`/admin/courses/${batchId}/comments`)
      .set(...authHeader(app, admin))
      .send({
        subjectId: subjectB,
        lessonId: lessonB,
        body: 'This video is silent for the first minute.',
      })
      .expect(201);

    const asTeacher = await server()
      .get(`/admin/courses/${batchId}/comments`)
      .set(...authHeader(app, teacher))
      .expect(200);
    expect(asTeacher.body).toHaveLength(2);
    expect(asTeacher.body.map((c: { subjectId: string }) => c.subjectId)).toEqual(
      expect.arrayContaining([subjectA, subjectB]),
    );
    expect(asTeacher.body.every((c: { authorName: string }) => c.authorName)).toBe(
      true,
    );

    await server()
      .post(`/admin/courses/${batchId}/review-decision`)
      .set(...authHeader(app, admin))
      .send({ decision: 'REQUEST_CHANGES', notes: 'See the section notes' })
      .expect(201);

    const publicWhileDraft = await server().get('/batches').expect(200);
    expect(
      publicWhileDraft.body.data.map((b: { batchId: string }) => b.batchId),
    ).not.toContain(batchId);

    const openComments = asTeacher.body as { commentId: string }[];
    for (const comment of openComments) {
      await server()
        .post(
          `/admin/courses/${batchId}/comments/${comment.commentId}/resolve`,
        )
        .set(...authHeader(app, teacher))
        .send({})
        .expect(201);
    }

    const resolved = await server()
      .get(`/admin/courses/${batchId}/comments`)
      .set(...authHeader(app, teacher))
      .expect(200);
    expect(
      resolved.body.every((c: { resolvedAt: string | null }) => c.resolvedAt),
    ).toBe(true);

    await server()
      .post(`/admin/courses/${batchId}/submit-for-review`)
      .set(...authHeader(app, teacher))
      .send({ notes: 'All notes addressed' })
      .expect(201);

    const approved = await server()
      .post(`/admin/courses/${batchId}/review-decision`)
      .set(...authHeader(app, admin))
      .send({ decision: 'APPROVE', publishNow: true })
      .expect(201);
    expect(approved.body.reviewState).toBe('APPROVED');
    expect(approved.body.publishedAt).not.toBeNull();

    const publicAfter = await server().get('/batches').expect(200);
    expect(
      publicAfter.body.data.map((b: { batchId: string }) => b.batchId),
    ).toContain(batchId);

    await server()
      .get(`/batches/${batchId}`)
      .set(...authHeader(app, learner))
      .expect(200);
  });

  it('lets a reviewer delete a note and blocks an instructor from writing one', async () => {
    await server()
      .post(`/admin/courses/${batchId}/submit-for-review`)
      .set(...authHeader(app, teacher))
      .send({})
      .expect(201);

    await server()
      .post(`/admin/courses/${batchId}/comments`)
      .set(...authHeader(app, teacher))
      .send({ body: 'Instructors should not be able to review' })
      .expect(403);

    const created = await server()
      .post(`/admin/courses/${batchId}/comments`)
      .set(...authHeader(app, admin))
      .send({ body: 'A note' })
      .expect(201);

    await server()
      .delete(`/admin/courses/${batchId}/comments/${created.body.commentId}`)
      .set(...authHeader(app, admin))
      .expect(200);

    const after = await server()
      .get(`/admin/courses/${batchId}/comments`)
      .set(...authHeader(app, admin))
      .expect(200);
    expect(after.body).toHaveLength(0);
  });

  it('refuses a comment anchored to a section from another course', async () => {
    const other = await createBatch(database, teacher.userId, '0');
    const foreign = await createSubject(database, other);

    await server()
      .post(`/admin/courses/${batchId}/comments`)
      .set(...authHeader(app, admin))
      .send({ subjectId: foreign, body: 'Wrong course' })
      .expect(404);
  });

  it('keeps a learner out of another course review notes', async () => {
    await server()
      .get(`/admin/courses/${batchId}/comments`)
      .set(...authHeader(app, learner))
      .expect(403);
  });

  it('anchors a comment to a field and round-trips it in the list', async () => {
    await server()
      .post(`/admin/courses/${batchId}/submit-for-review`)
      .set(...authHeader(app, teacher))
      .send({})
      .expect(201);

    const created = await server()
      .post(`/admin/courses/${batchId}/comments`)
      .set(...authHeader(app, admin))
      .send({
        subjectId: subjectA,
        lessonId: lessonA,
        fieldName: 'title',
        body: 'The title of this lesson is unclear',
      })
      .expect(201);

    expect(created.body.fieldName).toBe('title');
    expect(created.body.subjectId).toBe(subjectA);
    expect(created.body.lessonId).toBe(lessonA);

    const listed = await server()
      .get(`/admin/courses/${batchId}/comments`)
      .set(...authHeader(app, teacher))
      .expect(200);

    const comment = listed.body.find(
      (c: { fieldName: string | null }) => c.fieldName === 'title',
    );
    expect(comment).toBeDefined();
    expect(comment.body).toBe('The title of this lesson is unclear');
  });

  it('field-anchored comment survives resubmission', async () => {
    await server()
      .post(`/admin/courses/${batchId}/submit-for-review`)
      .set(...authHeader(app, teacher))
      .send({})
      .expect(201);

    await server()
      .post(`/admin/courses/${batchId}/comments`)
      .set(...authHeader(app, admin))
      .send({
        subjectId: subjectA,
        fieldName: 'description',
        body: 'Missing a proper description',
      })
      .expect(201);

    await server()
      .post(`/admin/courses/${batchId}/review-decision`)
      .set(...authHeader(app, admin))
      .send({ decision: 'REQUEST_CHANGES', notes: 'See the field comments' })
      .expect(201);

    await server()
      .post(`/admin/courses/${batchId}/submit-for-review`)
      .set(...authHeader(app, teacher))
      .send({ notes: 'Addressed' })
      .expect(201);

    const listed = await server()
      .get(`/admin/courses/${batchId}/comments`)
      .set(...authHeader(app, admin))
      .expect(200);

    const survived = listed.body.find(
      (c: { fieldName: string | null }) => c.fieldName === 'description',
    );
    expect(survived).toBeDefined();
  });

  it('blocks an instructor from authoring a review comment', async () => {
    await server()
      .post(`/admin/courses/${batchId}/submit-for-review`)
      .set(...authHeader(app, teacher))
      .send({})
      .expect(201);

    await server()
      .post(`/admin/courses/${batchId}/comments`)
      .set(...authHeader(app, teacher))
      .send({ body: 'Instructors cannot post review comments', fieldName: 'title' })
      .expect(403);
  });
});

describe('certificate is only issued once the learner has actually passed', () => {
  let database: TestDatabase;
  let app: INestApplication;
  let clock: TestClock;
  let admin: TestActor;
  let teacher: TestActor;
  let learner: TestActor;
  let batchId: string;
  let subjectId: string;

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
    teacher = await createUser(database, 'INSTRUCTOR');
    learner = await createUser(database, 'LEARNER');
    batchId = await createBatch(database, teacher.userId, '0', {
      status: 'ONGOING' as never,
    });
    await assignInstructor(database, batchId, teacher.userId);
    subjectId = await createSubject(database, batchId);
    await enrol(database, batchId, learner.userId);
  });

  const server = () => request(app.getHttpServer());

  async function requireLessons(percent: number) {
    const now = new Date('2026-08-23T09:00:00.000Z');
    await database.db.insert(batchCompletionCriteria).values({
      batchId,
      minLessonCompletionPercent: percent,
      minAttendancePercent: 0,
      minTestAveragePercent: 0,
      updatedBy: admin.userId,
      createdAt: now,
      updatedAt: now,
    });
  }

  it('reports what is still outstanding before anything is done', async () => {
    await createLesson(database, subjectId);
    await createLesson(database, subjectId, { order: 2 });
    await requireLessons(100);

    const { body } = await server()
      .get(`/batches/${batchId}/my-certificate/eligibility`)
      .set(...authHeader(app, learner))
      .expect(200);

    expect(body.hasCriteria).toBe(true);
    expect(body.eligible).toBe(false);
    expect(body.alreadyIssued).toBe(false);
    const lessons = body.requirements.find(
      (r: { key: string }) => r.key === 'lessons',
    );
    expect(lessons.required).toBe(100);
    expect(lessons.achieved).toBe(0);
    expect(lessons.met).toBe(false);
  });

  it('refuses to issue a certificate to a learner who has not finished', async () => {
    await createLesson(database, subjectId);
    await requireLessons(100);

    const { body } = await server()
      .post(`/batches/${batchId}/certificates/${learner.userId}`)
      .set(...authHeader(app, admin))
      .send({ requireCompletion: true })
      .expect(400);
    expect(body.message).toMatch(/completion criteria/i);
  });

  it('turns eligible once the learner has completed the lessons', async () => {
    const lessonId = await createLesson(database, subjectId);
    await requireLessons(100);

    await database.db.insert(lessonProgress).values({
      batchId,
      lessonId,
      userId: learner.userId,
      completed: true,
    });

    const { body } = await server()
      .get(`/batches/${batchId}/my-certificate/eligibility`)
      .set(...authHeader(app, learner))
      .expect(200);
    expect(body.eligible).toBe(true);

    await server()
      .post(`/batches/${batchId}/certificates/${learner.userId}`)
      .set(...authHeader(app, admin))
      .send({ requireCompletion: true })
      .expect(201);
  });

  it('issues the PDF using the template attached to that course', async () => {
    const lessonId = await createLesson(database, subjectId);
    await requireLessons(100);
    await database.db.insert(lessonProgress).values({
      batchId,
      lessonId,
      userId: learner.userId,
      completed: true,
    });

    const template = await server()
      .post('/certificate-designs')
      .set(...authHeader(app, admin))
      .send({ name: 'Course specific', presetKey: 'oxbridge-classic' })
      .expect(201);

    await server()
      .put(`/certificate-designs/assign/${batchId}`)
      .set(...authHeader(app, admin))
      .send({ designId: template.body.designId })
      .expect(200);

    await server()
      .post(`/batches/${batchId}/certificates/${learner.userId}`)
      .set(...authHeader(app, admin))
      .send({ requireCompletion: true })
      .expect(201);

    const pdf = await server()
      .get(`/batches/${batchId}/my-certificate/download`)
      .set(...authHeader(app, learner))
      .expect(200);

    expect(pdf.body.subarray(0, 5).toString()).toBe('%PDF-');
    expect(pdf.body.length).toBeGreaterThan(1000);
  });

  it('seeds a starter gallery and never leaves the org without a default', async () => {
    const listed = await server()
      .get('/certificate-designs')
      .set(...authHeader(app, admin))
      .expect(200);

    expect(listed.body.length).toBeGreaterThan(0);
    expect(listed.body.filter((t: { isDefault: boolean }) => t.isDefault)).toHaveLength(
      1,
    );
  });

  it('exposes the whole preset gallery to build from', async () => {
    const { body } = await server()
      .get('/certificate-designs/presets')
      .set(...authHeader(app, admin))
      .expect(200);

    expect(body.length).toBeGreaterThanOrEqual(12);
    expect(
      body.filter((p: { category: string }) => p.category === 'University')
        .length,
    ).toBeGreaterThanOrEqual(4);
  });

  it('will not delete the default template or one a course is using', async () => {
    const created = await server()
      .post('/certificate-designs')
      .set(...authHeader(app, admin))
      .send({ name: 'Attached one', presetKey: 'art-deco' })
      .expect(201);

    await server()
      .put(`/certificate-designs/assign/${batchId}`)
      .set(...authHeader(app, admin))
      .send({ designId: created.body.designId })
      .expect(200);

    await server()
      .delete(`/certificate-designs/${created.body.designId}`)
      .set(...authHeader(app, admin))
      .expect(400);

    const listed = await server()
      .get('/certificate-designs')
      .set(...authHeader(app, admin))
      .expect(200);
    const theDefault = listed.body.find((t: { isDefault: boolean }) => t.isDefault);
    await server()
      .delete(`/certificate-designs/${theDefault.designId}`)
      .set(...authHeader(app, admin))
      .expect(400);
  });

  it('lets an admin build, rename and re-style a template', async () => {
    const created = await server()
      .post('/certificate-designs')
      .set(...authHeader(app, admin))
      .send({ name: 'My own', presetKey: 'ivy-collegiate' })
      .expect(201);
    expect(created.body.design.border.style).toBe('CLASSIC_DOUBLE');

    const updated = await server()
      .put(`/certificate-designs/${created.body.designId}`)
      .set(...authHeader(app, admin))
      .send({
        name: 'My own, renamed',
        design: { border: { style: 'GUILLOCHE', colour: '#155e75', width: 2 } },
      })
      .expect(200);

    expect(updated.body.name).toBe('My own, renamed');
    expect(updated.body.design.border.style).toBe('GUILLOCHE');
    expect(updated.body.design.institution.name).toBe('The University');
  });

  it('refuses two templates with the same name', async () => {
    await server()
      .post('/certificate-designs')
      .set(...authHeader(app, admin))
      .send({ name: 'Duplicate me' })
      .expect(201);
    await server()
      .post('/certificate-designs')
      .set(...authHeader(app, admin))
      .send({ name: 'Duplicate me' })
      .expect(400);
  });

  it('keeps a learner away from the template admin', async () => {
    await server()
      .get('/certificate-designs')
      .set(...authHeader(app, learner))
      .expect(403);
  });
});
