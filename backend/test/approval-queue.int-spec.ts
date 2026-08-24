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

describe('instructor submissions view', () => {
  let database: TestDatabase;
  let app: INestApplication;
  let clock: TestClock;
  let admin: TestActor;
  let teacher: TestActor;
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
    clock.set('2026-10-05T09:00:00.000Z');
    admin = await createUser(database, 'PLATFORM_ADMIN');
    teacher = await createUser(database, 'INSTRUCTOR');
    const categoryId = await createCategory(database);
    batchId = await createBatch(database, teacher.userId, '0', {
      description: 'A course about something',
      thumbnail: 'files/thumb.png',
      outcomes: ['Learn things'],
      categoryId,
      deliveryMode: 'RECORDED' as never,
      startDate: null,
      endDate: null,
    });
    await assignInstructor(database, batchId, teacher.userId);
    const subjectId = await createSubject(database, batchId);
    await createLesson(database, subjectId, { type: 'TEXT', order: 1 });
  });

  it('returns course-level state for the instructor who created the course', async () => {
    const { body } = await request(app.getHttpServer())
      .get('/instructor/submissions')
      .set(...authHeader(app, teacher))
      .expect(200);

    expect(Array.isArray(body)).toBe(true);
    expect(body).toHaveLength(1);
    expect(body[0].batchId).toBe(batchId);
    expect(body[0].reviewState).toBe('DRAFT');
    expect(body[0].title).toEqual(expect.any(String));
  });

  it('shows the review state after submission and after a decision', async () => {
    await request(app.getHttpServer())
      .post(`/admin/courses/${batchId}/submit-for-review`)
      .set(...authHeader(app, teacher))
      .send({})
      .expect(201);

    const submitted = await request(app.getHttpServer())
      .get('/instructor/submissions')
      .set(...authHeader(app, teacher))
      .expect(200);

    expect(submitted.body[0].reviewState).toBe('PENDING_REVIEW');

    await request(app.getHttpServer())
      .post(`/admin/courses/${batchId}/review-decision`)
      .set(...authHeader(app, admin))
      .send({ decision: 'REQUEST_CHANGES', notes: 'Fix the introduction' })
      .expect(201);

    const changesRequested = await request(app.getHttpServer())
      .get('/instructor/submissions')
      .set(...authHeader(app, teacher))
      .expect(200);

    expect(changesRequested.body[0].reviewState).toBe('CHANGES_REQUESTED');
    expect(changesRequested.body[0].reviewNotes).toMatch(/Fix the introduction/);
  });

  it('includes courses the instructor is assigned to, not just created ones', async () => {
    const otherAdmin = await createUser(database, 'PLATFORM_ADMIN');
    const categoryId = await createCategory(database);
    const otherBatch = await createBatch(database, otherAdmin.userId, '0', {
      description: 'Another course',
      thumbnail: 'files/thumb.png',
      outcomes: ['Learn more'],
      categoryId,
      deliveryMode: 'RECORDED' as never,
      startDate: null,
      endDate: null,
    });
    await assignInstructor(database, otherBatch, teacher.userId);

    const { body } = await request(app.getHttpServer())
      .get('/instructor/submissions')
      .set(...authHeader(app, teacher))
      .expect(200);

    const ids = body.map((row: { batchId: string }) => row.batchId);
    expect(ids).toContain(batchId);
    expect(ids).toContain(otherBatch);
  });

  it('returns nothing for an instructor with no courses', async () => {
    const stranger = await createUser(database, 'INSTRUCTOR');

    const { body } = await request(app.getHttpServer())
      .get('/instructor/submissions')
      .set(...authHeader(app, stranger))
      .expect(200);

    expect(body).toEqual([]);
  });
});

describe('payment queue', () => {
  let database: TestDatabase;
  let app: INestApplication;
  let clock: TestClock;
  let admin: TestActor;
  let buyer: TestActor;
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
    clock.set('2026-10-05T09:00:00.000Z');
    admin = await createUser(database, 'PLATFORM_ADMIN');
    buyer = await createUser(database, 'LEARNER');
    batchId = await createBatch(database, admin.userId, '2000.00');
  });

  async function startPayment(): Promise<string> {
    const { body } = await request(app.getHttpServer())
      .post(`/batches/${batchId}/checkout`)
      .set(...authHeader(app, buyer))
      .send({})
      .expect(201);
    return body.paymentId;
  }

  function uploadProof(paymentId: string, txn: string) {
    return request(app.getHttpServer())
      .post(`/payments/${paymentId}/upload-proof`)
      .set(...authHeader(app, buyer))
      .send({
        proofUrl: 'https://cdn.example.com/proof.png',
        transactionId: txn,
        payerName: 'Asha Rao',
      });
  }

  async function pendingQueue() {
    const { body } = await request(app.getHttpServer())
      .get('/payments/pending-review')
      .set(...authHeader(app, admin))
      .expect(200);
    return body.data as {
      paymentId: string;
      amount: number;
      proofUrl: string | null;
      payer: { name: string | null; email: string | null };
      product: { title: string; batchId: string | null };
    }[];
  }

  async function myPayment(paymentId: string) {
    const { body } = await request(app.getHttpServer())
      .get(`/payments/my/${paymentId}`)
      .set(...authHeader(app, buyer))
      .expect(200);
    return body;
  }

  async function unread(actor: TestActor): Promise<number> {
    const { body } = await request(app.getHttpServer())
      .get('/notifications/unread-count')
      .set(...authHeader(app, actor))
      .expect(200);
    return body.count ?? body.unread ?? body;
  }

  it('shows proof, amount, payer and product together', async () => {
    const paymentId = await startPayment();
    await uploadProof(paymentId, 'TXN-100001').expect(201);

    const [entry] = await pendingQueue();

    expect(entry.paymentId).toBe(paymentId);
    expect(entry.amount).toBe(2000);
    expect(entry.proofUrl).toBe('https://cdn.example.com/proof.png');
    expect(entry.payer.name).toBe('Asha Rao');
    expect(entry.payer.email).toBe(buyer.email);
    expect(entry.product.batchId).toBe(batchId);
    expect(entry.product.title).toEqual(expect.any(String));
  });

  it('refuses a rejection with no reason', async () => {
    const paymentId = await startPayment();
    await uploadProof(paymentId, 'TXN-100002').expect(201);

    await request(app.getHttpServer())
      .post(`/payments/${paymentId}/reject`)
      .set(...authHeader(app, admin))
      .send({})
      .expect(400);

    expect(await pendingQueue()).toHaveLength(1);
  });

  it('lets the buyer read the reason and send new proof', async () => {
    const paymentId = await startPayment();
    await uploadProof(paymentId, 'TXN-100003').expect(201);

    await request(app.getHttpServer())
      .post(`/payments/${paymentId}/reject`)
      .set(...authHeader(app, admin))
      .send({ reason: 'The screenshot is cropped; the amount is not visible.' })
      .expect(200);

    const rejected = await myPayment(paymentId);
    expect(rejected.status).toBe('REJECTED');
    expect(rejected.reviewNotes).toBe(
      'The screenshot is cropped; the amount is not visible.',
    );

    await uploadProof(paymentId, 'TXN-100004').expect(201);

    const retried = await myPayment(paymentId);
    expect(retried.status).toBe('PROOF_UPLOADED');
    expect(await pendingQueue()).toHaveLength(1);
  });

  it('tells the buyer their proof was refused', async () => {
    const paymentId = await startPayment();
    await uploadProof(paymentId, 'TXN-100005').expect(201);
    const before = await unread(buyer);

    await request(app.getHttpServer())
      .post(`/payments/${paymentId}/reject`)
      .set(...authHeader(app, admin))
      .send({ reason: 'The transaction reference does not match.' })
      .expect(200);

    expect(await unread(buyer)).toBe(before + 1);
  });

  it('grants access and records the actor when a payment is approved', async () => {
    const paymentId = await startPayment();
    await uploadProof(paymentId, 'TXN-100006').expect(201);

    await request(app.getHttpServer())
      .post(`/payments/${paymentId}/approve`)
      .set(...authHeader(app, admin))
      .send({})
      .expect(200);

    const { body: enrolled } = await request(app.getHttpServer())
      .get('/batches/mine')
      .set(...authHeader(app, buyer))
      .expect(200);
    expect(
      (enrolled.data ?? enrolled).map((b: { batchId: string }) => b.batchId),
    ).toContain(batchId);

    const { body: log } = await request(app.getHttpServer())
      .get('/audit-log?action=payment.approve')
      .set(...authHeader(app, admin))
      .expect(200);
    expect(log[0].actorId).toBe(admin.userId);
    expect(log[0].targetId).toBe(paymentId);
  });

  it('records the rejection with the actor and the reason', async () => {
    const paymentId = await startPayment();
    await uploadProof(paymentId, 'TXN-100007').expect(201);

    await request(app.getHttpServer())
      .post(`/payments/${paymentId}/reject`)
      .set(...authHeader(app, admin))
      .send({ reason: 'Duplicate of an earlier submission.' })
      .expect(200);

    const { body } = await request(app.getHttpServer())
      .get('/audit-log?action=payment.reject')
      .set(...authHeader(app, admin))
      .expect(200);

    expect(body[0].actorId).toBe(admin.userId);
    expect(body[0].after.notes).toBe('Duplicate of an earlier submission.');
  });
});
