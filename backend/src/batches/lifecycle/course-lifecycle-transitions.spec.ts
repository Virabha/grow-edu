import { BadRequestException } from "@nestjs/common";
import { Test } from "@nestjs/testing";

import { AuditLogService } from "../../audit/audit-log.service";
import { CacheService } from "../../cache/cache.service";
import { CLOCK } from "../../common/clock";
import { DATABASE_CONNECTION } from "../../database/database.module";
import { batchReviewEvents, batches, lessons } from "../../database/schema";
import { JOB_QUEUE } from "../../jobs/job-queue";
import { NotificationsService } from "../../notifications/notifications.service";
import { CourseReviewService } from "./course-review.service";
import { readinessOf } from "./publishable";

type Row = Record<string, unknown>;

const NOW = new Date("2026-06-01T10:00:00.000Z");

function courseRow(overrides: Row = {}): Row {
  return {
    batchId: "batch-1",
    title: "Test Course",
    slug: "test-course",
    status: "DRAFT",
    reviewState: "APPROVED",
    isActive: false,
    visibility: "PUBLIC",
    publishedAt: null,
    submittedBy: null,
    submittedAt: null,
    reviewedBy: null,
    reviewedAt: null,
    reviewNotes: null,
    startDate: null,
    endDate: null,
    thumbnail: "courses/thumb.jpg",
    price: "499.00",
    compareAtPrice: null,
    currency: "INR",
    categoryId: "cat-1",
    createdBy: "author-1",
    createdAt: new Date("2026-01-01"),
    updatedAt: new Date("2026-01-01"),
    isDeleted: false,
    awardsCertificate: false,
    certificateDesignId: null,
    deliveryMode: "RECORDED",
    outcomes: ["Ship something"],
    requirements: [],
    targetAudience: [],
    skills: [],
    faq: [],
    description: "A description",
    shortDescription: null,
    scheduledPublishAt: null,
    ...overrides,
  };
}

function selectChain(rows: Row[]) {
  const chain: Record<string, unknown> = {};
  chain.from = jest.fn(() => chain);
  chain.where = jest.fn(() => chain);
  chain.orderBy = jest.fn(() => chain);
  chain.limit = jest.fn(() => Promise.resolve(rows));
  chain.then = (onFulfilled: (value: Row[]) => unknown) =>
    Promise.resolve(rows).then(onFulfilled);
  return chain;
}

interface Harness {
  db: Record<string, unknown>;
  writes: { table: unknown; fields: Row }[];
  events: Row[];
  audits: Row[];
}

function harness(config: {
  selects: Row[][];
  failLessonUpdate?: boolean;
}): Harness {
  const writes: { table: unknown; fields: Row }[] = [];
  const events: Row[] = [];
  const audits: Row[] = [];
  let selectCall = 0;

  const db: Record<string, unknown> = {
    select: jest.fn(() => {
      const rows = config.selects[selectCall] ?? [];
      selectCall += 1;
      return selectChain(rows);
    }),
    update: jest.fn((table: unknown) => {
      if (table === lessons && config.failLessonUpdate === true) {
        return {
          set: jest.fn(() => ({
            where: jest.fn(() =>
              Promise.reject(
                new Error("could not mark the lessons ready to serve"),
              ),
            ),
          })),
        };
      }
      return {
        set: jest.fn((fields: Row) => {
          writes.push({ table, fields });
          const step: Record<string, unknown> = {};
          step.where = jest.fn(() => step);
          step.returning = jest.fn(() =>
            Promise.resolve([{ ...courseRow(), ...fields }]),
          );
          step.then = (onFulfilled: (value: Row[]) => unknown) =>
            Promise.resolve([]).then(onFulfilled);
          return step;
        }),
      };
    }),
    insert: jest.fn((table: unknown) => ({
      values: jest.fn((values: Row) => {
        if (table === batchReviewEvents) events.push(values);
        return Promise.resolve([]);
      }),
    })),
    delete: jest.fn(() => ({ where: jest.fn(() => Promise.resolve([])) })),
  };

  db.transaction = jest.fn((work: (tx: unknown) => unknown) => work(db));

  return { db, writes, events, audits };
}

async function buildService(h: Harness) {
  const moduleRef = await Test.createTestingModule({
    providers: [
      CourseReviewService,
      { provide: DATABASE_CONNECTION, useValue: h.db },
      { provide: CLOCK, useValue: { now: () => NOW } },
      {
        provide: AuditLogService,
        useValue: {
          record: jest.fn((entry: Row) => {
            h.audits.push(entry);
            return Promise.resolve();
          }),
        },
      },
      { provide: NotificationsService, useValue: { notify: jest.fn() } },
      {
        provide: CacheService,
        useValue: {
          delByPrefix: jest.fn(),
          get: jest.fn(),
          set: jest.fn(),
          epochToken: jest.fn(),
        },
      },
      { provide: JOB_QUEUE, useValue: { add: jest.fn(), process: jest.fn() } },
    ],
  }).compile();

  return moduleRef.get(CourseReviewService);
}

const ADMIN = { userId: "admin-1", role: "PLATFORM_ADMIN" };

function batchWrites(h: Harness) {
  return h.writes.filter((write) => write.table === batches);
}

describe("course lifecycle transitions", () => {
  it("draft to published: writes publishedAt, activates, and records the trail", async () => {
    const h = harness({
      selects: [[courseRow()], [{ subjectId: "sub-1" }]],
    });
    const service = await buildService(h);

    const result = await service.publish("batch-1", ADMIN);

    const [write] = batchWrites(h);
    expect(write.fields.publishedAt).toEqual(NOW);
    expect(write.fields.isActive).toBe(true);
    expect(write.fields.status).toBe("ONGOING");
    expect(write.fields.scheduledPublishAt).toBeNull();
    expect(result.publishedAt).toEqual(NOW);

    expect(h.events.map((event) => event.event)).toEqual(["PUBLISHED"]);
    expect(h.audits).toHaveLength(1);
    expect(h.audits[0].action).toBe("course.publish");
    expect(h.audits[0].after).toMatchObject({ servable: true });
    expect(h.audits[0].before).toMatchObject({ servable: false });
  });

  it("marks the lessons servable before the status write, not after", async () => {
    const h = harness({
      selects: [[courseRow()], [{ subjectId: "sub-1" }]],
    });
    const service = await buildService(h);

    await service.publish("batch-1", ADMIN);

    const tables = h.writes.map((write) => write.table);
    expect(tables.indexOf(lessons)).toBeLessThan(tables.indexOf(batches));
  });

  it("published to unpublished: clears publishedAt and audits the transition", async () => {
    const published = courseRow({
      publishedAt: new Date("2026-05-01"),
      isActive: true,
      status: "ONGOING",
    });
    const h = harness({ selects: [[published]] });
    const service = await buildService(h);

    await service.unpublish("batch-1", ADMIN);

    const [write] = batchWrites(h);
    expect(write.fields.publishedAt).toBeNull();
    expect(write.fields.isActive).toBe(false);
    expect(write.fields.status).toBe("DRAFT");

    expect(h.events.map((event) => event.event)).toEqual(["UNPUBLISHED"]);
    expect(h.audits).toHaveLength(1);
    expect(h.audits[0].action).toBe("course.unpublish");
    expect(h.audits[0].before).toMatchObject({ servable: true });
    expect(h.audits[0].after).toMatchObject({ servable: false });
  });

  it("when the dependent work throws, nothing claims the course is published", async () => {
    const h = harness({
      selects: [[courseRow()], [{ subjectId: "sub-1" }]],
      failLessonUpdate: true,
    });
    const service = await buildService(h);

    await expect(service.publish("batch-1", ADMIN)).rejects.toThrow(
      "could not mark the lessons ready to serve",
    );

    expect(batchWrites(h)).toHaveLength(0);
    expect(h.events).toHaveLength(0);
    expect(h.audits).toHaveLength(0);
  });

  it("refuses to publish a course whose end date has already passed", async () => {
    const stale = courseRow({
      startDate: new Date("2026-01-01"),
      endDate: new Date("2026-02-01"),
    });
    const h = harness({ selects: [[stale]] });
    const service = await buildService(h);

    await expect(service.publish("batch-1", ADMIN)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(batchWrites(h)).toHaveLength(0);
  });

  it("refuses to publish a course with no slug", async () => {
    const h = harness({ selects: [[courseRow({ slug: "" })]] });
    const service = await buildService(h);

    await expect(service.publish("batch-1", ADMIN)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(batchWrites(h)).toHaveLength(0);
  });

  it("deactivating a published course audits it as no longer servable", async () => {
    const published = courseRow({
      publishedAt: new Date("2026-05-01"),
      isActive: true,
      status: "ONGOING",
    });
    const h = harness({ selects: [[published]] });
    const service = await buildService(h);

    await service.setActive("batch-1", { isActive: false }, ADMIN);

    expect(h.audits[0].action).toBe("course.deactivate");
    expect(h.audits[0].before).toMatchObject({ servable: true });
    expect(h.audits[0].after).toMatchObject({ servable: false });
  });

  it("withdrawing a submission is audited", async () => {
    const pending = courseRow({
      reviewState: "PENDING_REVIEW",
      submittedBy: "author-1",
    });
    const h = harness({ selects: [[pending]] });
    const service = await buildService(h);

    await service.withdraw("batch-1", {}, ADMIN);

    expect(h.events.map((event) => event.event)).toEqual(["WITHDRAWN"]);
    expect(h.audits[0].action).toBe("course.withdraw-review");
    expect(h.audits[0].after).toEqual({ reviewState: "DRAFT" });
  });
});

const CHANGES_REQUESTED_AT = new Date("2026-05-20T09:00:00.000Z");

function submitSelects(contentChangedAt: Date): Row[][] {
  return [
    [
      courseRow({
        reviewState: "CHANGES_REQUESTED",
        updatedAt: new Date("2026-05-01"),
      }),
    ],
    [{ instructorCount: 1 }],
    [{ subjectId: "sub-1" }],
    [
      {
        lessonId: "lesson-1",
        title: "Intro",
        type: "TEXT",
        subjectId: "sub-1",
        isDeleted: false,
      },
    ],
    [{ createdAt: CHANGES_REQUESTED_AT }],
    [{ subjectId: "sub-1", updatedAt: new Date("2026-05-02") }],
    [{ updatedAt: contentChangedAt }],
  ];
}

describe("resubmission after changes requested", () => {
  it("refuses a resubmit when nothing changed since the reviewer looked", async () => {
    const h = harness({
      selects: submitSelects(new Date("2026-05-19T09:00:00.000Z")),
    });
    const service = await buildService(h);

    await expect(service.submit("batch-1", {}, ADMIN)).rejects.toMatchObject({
      response: { code: "NO_CHANGES_SINCE_REVIEW" },
    });

    expect(batchWrites(h)).toHaveLength(0);
    expect(h.events).toHaveLength(0);
  });

  it("allows a resubmit once the curriculum has actually changed", async () => {
    const h = harness({
      selects: submitSelects(new Date("2026-05-21T09:00:00.000Z")),
    });
    const service = await buildService(h);

    await service.submit("batch-1", {}, ADMIN);

    const [write] = batchWrites(h);
    expect(write.fields.reviewState).toBe("PENDING_REVIEW");
    expect(h.events.map((event) => event.event)).toEqual(["SUBMITTED"]);
    expect(h.events[0].notes).toBeNull();
    expect(h.audits[0].after).toMatchObject({ noChangesSinceReview: false });
  });

  it("records that nothing changed when the author confirms the resubmit anyway", async () => {
    const h = harness({
      selects: submitSelects(new Date("2026-05-19T09:00:00.000Z")),
    });
    const service = await buildService(h);

    await service.submit("batch-1", { confirmNoChanges: true }, ADMIN);

    expect(h.events).toHaveLength(1);
    expect(String(h.events[0].notes)).toContain("no changes");
    expect(h.audits[0].after).toMatchObject({ noChangesSinceReview: true });
  });
});

describe("pricing is part of readiness", () => {
  function inputFor(overrides: Row) {
    return {
      batch: courseRow(overrides) as never,
      instructorCount: 1,
      sectionCount: 1,
      items: [
        {
          lessonId: "lesson-1",
          title: "Intro",
          type: "TEXT",
        } as never,
      ],
    };
  }

  it("blocks a negative price", () => {
    const result = readinessOf(inputFor({ price: "-5.00" }));
    expect(result.submittable).toBe(false);
    expect(result.missing.map((entry) => entry.field)).toContain("price");
  });

  it("blocks a compare-at price at or below the price", () => {
    const result = readinessOf(
      inputFor({ price: "499.00", compareAtPrice: "399.00" }),
    );
    expect(result.submittable).toBe(false);
    expect(result.missing.map((entry) => entry.field)).toContain(
      "compareAtPrice",
    );
  });

  it("blocks a compare-at price on a free course", () => {
    const result = readinessOf(
      inputFor({ price: "0.00", compareAtPrice: "999.00" }),
    );
    expect(result.submittable).toBe(false);
    expect(result.missing.map((entry) => entry.field)).toContain(
      "compareAtPrice",
    );
  });

  it("accepts a compare-at price above the price", () => {
    const result = readinessOf(
      inputFor({ price: "499.00", compareAtPrice: "999.00" }),
    );
    expect(result.submittable).toBe(true);
  });

  it("accepts a free course with no compare-at price", () => {
    const result = readinessOf(inputFor({ price: "0.00" }));
    expect(result.submittable).toBe(true);
  });
});
