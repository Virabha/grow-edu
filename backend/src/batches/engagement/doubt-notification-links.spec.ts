import { Test } from "@nestjs/testing";

import { AiService } from "../../ai/ai.service";
import { AuditLogService } from "../../audit/audit-log.service";
import { CLOCK } from "../../common/clock";
import { DATABASE_CONNECTION } from "../../database/database.module";
import { JOB_QUEUE } from "../../jobs/job-queue";
import { NotificationsService } from "../../notifications/notifications.service";
import { SettingsService } from "../../settings/settings.service";
import { BatchAccessService } from "../access/batch-access.service";
import { DoubtAnswerService } from "./doubt-answer.service";
import { DoubtGroundingService } from "./doubt-grounding.service";
import { DoubtInboxService } from "./doubt-inbox.service";

const BATCH_ID = "batch-9f2c";
const DOUBT_ID = "doubt-1";
const STUDENT_ID = "student-1";
const INSTRUCTOR_ID = "instructor-1";
const EXPECTED_LINK = `/admin/batches/${BATCH_ID}`;

function thenable(rows: unknown[]) {
  const chain: Record<string, unknown> = {};
  for (const method of [
    "from",
    "set",
    "values",
    "leftJoin",
    "innerJoin",
    "where",
    "orderBy",
    "limit",
    "onConflictDoNothing",
    "returning",
  ]) {
    chain[method] = () => chain;
  }
  chain.then = (
    ok?: ((value: unknown[]) => unknown) | null,
    fail?: ((reason: unknown) => unknown) | null,
  ) => Promise.resolve(rows).then(ok, fail);
  return chain;
}

function queuedDb(queues: {
  select?: unknown[][];
  insert?: unknown[][];
  update?: unknown[][];
}) {
  const take = (name: "select" | "insert" | "update") => {
    const queue = queues[name] ?? [];
    return thenable(queue.shift() ?? []);
  };
  return {
    select: jest.fn(() => take("select")),
    insert: jest.fn(() => take("insert")),
    update: jest.fn(() => take("update")),
  };
}

function aiAnswerRow(overrides: Record<string, unknown> = {}) {
  return {
    answerId: "answer-1",
    doubtId: DOUBT_ID,
    batchId: BATCH_ID,
    askedBy: STUDENT_ID,
    subjectId: null,
    topicId: null,
    status: "ANSWERED",
    answerText: "An automated answer",
    citations: [],
    markedUnhelpfulAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

function doubtRow(overrides: Record<string, unknown> = {}) {
  return {
    doubtId: DOUBT_ID,
    batchId: BATCH_ID,
    askedBy: STUDENT_ID,
    subjectId: null,
    title: "Why is the sky blue?",
    body: "Please explain scattering.",
    anchorType: "BATCH",
    anchorId: null,
    status: "OPEN",
    assignedTo: null,
    isDeleted: false,
    consentToAttribution: false,
    promotedReplyId: null,
    promotedAt: null,
    promotedBy: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

async function makeAnswerService(db: ReturnType<typeof queuedDb>, sources: unknown[]) {
  const notifications = { create: jest.fn().mockResolvedValue(undefined) };
  const grounding = {
    retrieve: jest
      .fn()
      .mockResolvedValue({ sources, accessibleLessonIds: new Set<string>() }),
  };
  const ai = { completeStructured: jest.fn() };
  const jobs = {
    register: jest.fn(),
    enqueue: jest.fn(),
    repeat: jest.fn().mockResolvedValue(undefined),
  };

  const moduleRef = await Test.createTestingModule({
    providers: [
      DoubtAnswerService,
      { provide: DATABASE_CONNECTION, useValue: db },
      { provide: DoubtGroundingService, useValue: grounding },
      { provide: AiService, useValue: ai },
      { provide: NotificationsService, useValue: notifications },
      { provide: CLOCK, useValue: { now: () => new Date() } },
      { provide: JOB_QUEUE, useValue: jobs },
    ],
  }).compile();

  return { service: moduleRef.get(DoubtAnswerService), notifications };
}

async function makeInboxService(db: ReturnType<typeof queuedDb>) {
  const notifications = { create: jest.fn().mockResolvedValue(undefined) };
  const access = {
    require: jest.fn().mockResolvedValue({ isStaff: true, batch: { slug: "b" } }),
    taughtBatchIds: jest.fn().mockResolvedValue([BATCH_ID]),
    enrolledUserIds: jest.fn().mockResolvedValue([]),
  };
  const settings = { getGroup: jest.fn().mockResolvedValue({ values: {} }) };
  const auditLog = { record: jest.fn().mockResolvedValue(undefined) };

  const moduleRef = await Test.createTestingModule({
    providers: [
      DoubtInboxService,
      { provide: DATABASE_CONNECTION, useValue: db },
      { provide: CLOCK, useValue: { now: () => new Date() } },
      { provide: BatchAccessService, useValue: access },
      { provide: NotificationsService, useValue: notifications },
      { provide: SettingsService, useValue: settings },
      { provide: AuditLogService, useValue: auditLog },
    ],
  }).compile();

  return { service: moduleRef.get(DoubtInboxService), notifications };
}

describe("doubt notifications point at a route that exists", () => {
  it("escalate sends the instructor to the batch page, not /instructor/doubts", async () => {
    const db = queuedDb({
      select: [
        [aiAnswerRow()],
        [{ title: "Why is the sky blue?", askedBy: STUDENT_ID }],
        [{ instructorId: INSTRUCTOR_ID }],
      ],
      update: [[], []],
    });
    const { service, notifications } = await makeAnswerService(db, []);

    await service.escalate(BATCH_ID, DOUBT_ID, STUDENT_ID);

    const instructorCall = notifications.create.mock.calls.find(
      ([arg]) => (arg as { userId: string }).userId === INSTRUCTOR_ID,
    );
    expect(instructorCall).toBeDefined();
    expect(instructorCall![0]).toMatchObject({
      link: EXPECTED_LINK,
      batchId: BATCH_ID,
    });
    expect(instructorCall![0].link).not.toBe("/instructor/doubts");
  });

  it("a doubt the AI cannot answer notifies the instructor at the batch page", async () => {
    const answer = aiAnswerRow({ status: "PENDING", answerText: null });
    const db = queuedDb({
      select: [
        [{ doubt: doubtRow() }],
        [doubtRow()],
        [{ instructorId: INSTRUCTOR_ID }],
        [],
      ],
      insert: [[answer]],
      update: [[]],
    });
    const { service, notifications } = await makeAnswerService(db, []);

    await service.drain();

    const instructorCall = notifications.create.mock.calls.find(
      ([arg]) => (arg as { userId: string }).userId === INSTRUCTOR_ID,
    );
    expect(instructorCall).toBeDefined();
    expect(instructorCall![0]).toMatchObject({
      link: EXPECTED_LINK,
      batchId: BATCH_ID,
    });
  });

  it("assigning a doubt links the assignee to the batch page", async () => {
    const db = queuedDb({
      select: [[doubtRow()], [{ instructorId: INSTRUCTOR_ID }]],
      update: [[doubtRow({ assignedTo: INSTRUCTOR_ID })]],
    });
    const { service, notifications } = await makeInboxService(db);

    await service.assign(
      BATCH_ID,
      DOUBT_ID,
      { instructorId: INSTRUCTOR_ID },
      { userId: "admin-1", role: "PLATFORM_ADMIN" },
    );

    expect(notifications.create).toHaveBeenCalledTimes(1);
    expect(notifications.create.mock.calls[0][0]).toMatchObject({
      userId: INSTRUCTOR_ID,
      link: EXPECTED_LINK,
      batchId: BATCH_ID,
    });
  });

  it("every emitted doubt link is a path the admin app can route", async () => {
    const db = queuedDb({
      select: [[doubtRow()], [{ instructorId: INSTRUCTOR_ID }]],
      update: [[doubtRow({ assignedTo: INSTRUCTOR_ID })]],
    });
    const { service, notifications } = await makeInboxService(db);

    await service.assign(
      BATCH_ID,
      DOUBT_ID,
      { instructorId: INSTRUCTOR_ID },
      { userId: "admin-1", role: "PLATFORM_ADMIN" },
    );

    const links = notifications.create.mock.calls
      .map(([arg]) => (arg as { link?: string }).link)
      .filter((link): link is string => typeof link === "string");

    expect(links.length).toBeGreaterThan(0);
    for (const link of links) {
      expect(link).toMatch(/^\/admin\/batches\/[^/]+$/);
    }
  });
});
