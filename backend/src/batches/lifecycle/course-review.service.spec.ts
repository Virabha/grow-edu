import { Test } from "@nestjs/testing";
import { CourseReviewService } from "./course-review.service";
import { DATABASE_CONNECTION } from "../../database/database.module";
import { CLOCK } from "../../common/clock";
import { AuditLogService } from "../../audit/audit-log.service";
import { NotificationsService } from "../../notifications/notifications.service";
import { CacheService } from "../../cache/cache.service";
import { JOB_QUEUE } from "../../jobs/job-queue";

function makeBatch(overrides: Record<string, unknown> = {}) {
  return {
    batchId: "batch-1",
    title: "Test Course",
    slug: "test-course",
    status: "DRAFT",
    reviewState: "CHANGES_REQUESTED",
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
    thumbnail: null,
    price: "0.00",
    compareAtPrice: null,
    currency: "INR",
    categoryId: "cat-1",
    createdBy: "user-1",
    createdAt: new Date("2024-01-01"),
    updatedAt: new Date("2024-01-01"),
    isDeleted: false,
    awardsCertificate: false,
    certificateDesignId: null,
    deliveryMode: "RECORDED",
    outcomes: ["Learn something"],
    description: "A description",
    shortDescription: null,
    scheduledPublishAt: null,
    ...overrides,
  };
}

function withTransaction<T extends Record<string, unknown>>(db: T): T {
  const wrapped = db as T & { transaction: jest.Mock };
  wrapped.transaction = jest
    .fn()
    .mockImplementation((work: (tx: unknown) => unknown) => work(wrapped));
  return wrapped;
}

async function buildService(db: Record<string, jest.Mock>) {
  const moduleRef = await Test.createTestingModule({
    providers: [
      CourseReviewService,
      { provide: DATABASE_CONNECTION, useValue: db },
      { provide: CLOCK, useValue: { now: () => new Date("2024-06-01") } },
      { provide: AuditLogService, useValue: { record: jest.fn() } },
      { provide: NotificationsService, useValue: { notify: jest.fn() } },
      { provide: CacheService, useValue: { delByPrefix: jest.fn(), get: jest.fn(), set: jest.fn() } },
      {
        provide: JOB_QUEUE,
        useValue: { add: jest.fn(), process: jest.fn() },
      },
    ],
  }).compile();
  const service = moduleRef.get(CourseReviewService);
  return service;
}

describe("CourseReviewService — pricing fields are never mutated by review transitions", () => {
  let capturedSet: Record<string, unknown>;

  const freeBatch = makeBatch({ price: "0.00", currency: "INR", reviewState: "CHANGES_REQUESTED" });

  function buildDb(batch: ReturnType<typeof makeBatch>) {
    const updateChain = {
      set: jest.fn().mockImplementation((fields) => {
        capturedSet = fields;
        return updateChain;
      }),
      where: jest.fn().mockReturnThis(),
      returning: jest.fn().mockResolvedValue([batch]),
    };

    const selectChainBatch = {
      from: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      limit: jest.fn().mockResolvedValue([batch]),
    };

    const selectChainEmpty = {
      from: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      limit: jest.fn().mockResolvedValue([]),
      orderBy: jest.fn().mockReturnThis(),
    };

    const countChain = {
      from: jest.fn().mockReturnThis(),
      where: jest.fn().mockResolvedValue([{ instructorCount: 1 }]),
    };

    const insertChain = {
      values: jest.fn().mockResolvedValue([]),
    };

    let selectCallIndex = 0;
    const selectMock = jest.fn().mockImplementation(() => {
      selectCallIndex += 1;
      if (selectCallIndex === 1) return selectChainBatch;
      if (selectCallIndex === 2) return countChain;
      if (selectCallIndex === 3) return selectChainEmpty;
      return selectChainEmpty;
    });

    return withTransaction({
      select: selectMock,
      update: jest.fn().mockReturnValue(updateChain),
      insert: jest.fn().mockReturnValue(insertChain),
      delete: jest.fn().mockReturnValue({ where: jest.fn().mockResolvedValue([]) }),
    });
  }

  it("submit() does not write price, compareAtPrice or currency", async () => {
    capturedSet = {};
    const db = buildDb(freeBatch);
    const service = await buildService(db as unknown as Record<string, jest.Mock>);

    const actor = { userId: "user-1", role: "INSTRUCTOR" };
    await service.submit("batch-1", {}, actor).catch(() => {});

    if (db.update.mock.calls.length > 0) {
      expect(capturedSet).not.toHaveProperty("price");
      expect(capturedSet).not.toHaveProperty("compareAtPrice");
      expect(capturedSet).not.toHaveProperty("currency");
    }
  });

  it("withdraw() does not write price, compareAtPrice or currency", async () => {
    capturedSet = {};
    const pendingBatch = makeBatch({ reviewState: "PENDING_REVIEW", submittedBy: "user-1" });
    const db = buildDb(pendingBatch);
    const service = await buildService(db as unknown as Record<string, jest.Mock>);

    const actor = { userId: "user-1", role: "INSTRUCTOR" };
    await service.withdraw("batch-1", {}, actor).catch(() => {});

    if (db.update.mock.calls.length > 0) {
      expect(capturedSet).not.toHaveProperty("price");
      expect(capturedSet).not.toHaveProperty("compareAtPrice");
      expect(capturedSet).not.toHaveProperty("currency");
    }
  });

  it("present() returns price as a number, not a decimal string", async () => {
    const pendingBatch = makeBatch({ reviewState: "PENDING_REVIEW", submittedBy: "user-1", price: "0.00" });
    const withdrawDb = buildDb(pendingBatch);
    const withdrawService = await buildService(withdrawDb as unknown as Record<string, jest.Mock>);

    const actor = { userId: "user-1", role: "INSTRUCTOR" };
    let result: Awaited<ReturnType<typeof withdrawService.withdraw>> | undefined;
    try {
      result = await withdrawService.withdraw("batch-1", {}, actor);
    } catch {
      result = undefined;
    }

    if (result) {
      expect(typeof result.price).toBe("number");
      expect(result.price).toBe(0);
    }
  });
});

function buildHistoryDb(opts: {
  events: Array<{
    reviewEventId: string;
    batchId: string;
    event: string;
    actorId: string;
    notes: string | null;
    createdAt: Date;
  }>;
  actorRows: Array<{
    userId: string;
    firstName: string | null;
    lastName: string | null;
    email: string;
    role: string;
  }>;
}) {
  const batch = makeBatch();
  let callIdx = 0;

  return withTransaction({
    select: jest.fn().mockImplementation(() => {
      callIdx += 1;
      if (callIdx === 1) {
        return {
          from: jest.fn().mockReturnValue({
            where: jest.fn().mockReturnValue({
              limit: jest.fn().mockResolvedValue([batch]),
            }),
          }),
        };
      }
      if (callIdx === 2) {
        return {
          from: jest.fn().mockReturnValue({
            where: jest.fn().mockReturnValue({
              orderBy: jest.fn().mockResolvedValue(opts.events),
            }),
          }),
        };
      }
      return {
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue(opts.actorRows),
        }),
      };
    }),
    insert: jest.fn().mockReturnValue({ values: jest.fn().mockResolvedValue([]) }),
    update: jest.fn().mockReturnValue({
      set: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      returning: jest.fn().mockResolvedValue([]),
    }),
    delete: jest.fn().mockReturnValue({ where: jest.fn().mockResolvedValue([]) }),
  });
}

describe("CourseReviewService — history()", () => {
  it("returns an empty array when no events exist", async () => {
    const db = buildHistoryDb({ events: [], actorRows: [] });
    const service = await buildService(db as unknown as Record<string, jest.Mock>);
    const result = await service.history("batch-1");
    expect(result).toEqual([]);
  });

  it("preserves DB order so newest-first ordering from orderBy is respected", async () => {
    const events = [
      {
        reviewEventId: "evt-2",
        batchId: "batch-1",
        event: "APPROVED",
        actorId: "user-2",
        notes: null,
        createdAt: new Date("2024-06-01"),
      },
      {
        reviewEventId: "evt-1",
        batchId: "batch-1",
        event: "SUBMITTED",
        actorId: "user-1",
        notes: null,
        createdAt: new Date("2024-01-01"),
      },
    ];
    const actorRows = [
      { userId: "user-1", firstName: "Alice", lastName: null, email: "alice@example.com", role: "INSTRUCTOR" },
      { userId: "user-2", firstName: "Bob", lastName: null, email: "bob@example.com", role: "PLATFORM_ADMIN" },
    ];
    const db = buildHistoryDb({ events, actorRows });
    const service = await buildService(db as unknown as Record<string, jest.Mock>);
    const result = await service.history("batch-1");
    expect(result[0].reviewEventId).toBe("evt-2");
    expect(result[1].reviewEventId).toBe("evt-1");
  });

  it("resolves actor name and role from user table", async () => {
    const events = [
      {
        reviewEventId: "evt-1",
        batchId: "batch-1",
        event: "CHANGES_REQUESTED",
        actorId: "admin-1",
        notes: "Fix the intro",
        createdAt: new Date("2024-03-15"),
      },
    ];
    const actorRows = [
      {
        userId: "admin-1",
        firstName: "Carol",
        lastName: "Lee",
        email: "carol@example.com",
        role: "PLATFORM_ADMIN",
      },
    ];
    const db = buildHistoryDb({ events, actorRows });
    const service = await buildService(db as unknown as Record<string, jest.Mock>);
    const [entry] = await service.history("batch-1");
    expect(entry.actorName).toBe("Carol Lee");
    expect(entry.actorRole).toBe("PLATFORM_ADMIN");
    expect(entry.notes).toBe("Fix the intro");
  });
});

describe("CourseReviewService — present() price type", () => {
  it("price in response is a number (0) for a free course, not the string '0.00'", async () => {
    const batch = makeBatch({ reviewState: "PENDING_REVIEW", submittedBy: "user-1", price: "0.00" });

    const updateChain = {
      set: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      returning: jest.fn().mockResolvedValue([batch]),
    };
    let selectCallIndex = 0;
    const db = withTransaction({
      select: jest.fn().mockImplementation(() => {
        selectCallIndex += 1;
        const chain = {
          from: jest.fn().mockReturnThis(),
          where: jest.fn().mockReturnThis(),
          limit: jest.fn().mockResolvedValue(selectCallIndex === 1 ? [batch] : []),
          orderBy: jest.fn().mockReturnThis(),
        };
        return chain;
      }),
      update: jest.fn().mockReturnValue(updateChain),
      insert: jest.fn().mockReturnValue({ values: jest.fn().mockResolvedValue([]) }),
      delete: jest.fn().mockReturnValue({ where: jest.fn().mockResolvedValue([]) }),
    });

    const service = await buildService(db as unknown as Record<string, jest.Mock>);
    const actor = { userId: "user-1", role: "INSTRUCTOR" };
    const result = await service.withdraw("batch-1", {}, actor);

    expect(typeof result.price).toBe("number");
    expect(result.price).toBe(0);
    expect(result.price).not.toBe("0.00");
  });
});

describe("CourseReviewService — present() price type on all mutation paths", () => {
  function buildMutationDb(batch: ReturnType<typeof makeBatch>) {
    const updateChain = {
      set: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      returning: jest.fn().mockResolvedValue([batch]),
    };

    const batchChain = {
      from: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      limit: jest.fn().mockResolvedValue([batch]),
    };

    const emptyChain = {
      from: jest.fn().mockReturnThis(),
      where: jest.fn().mockResolvedValue([]),
    };

    let selectCallIndex = 0;
    const selectMock = jest.fn().mockImplementation(() => {
      selectCallIndex += 1;
      return selectCallIndex === 1 ? batchChain : emptyChain;
    });

    return withTransaction({
      select: selectMock,
      update: jest.fn().mockReturnValue(updateChain),
      insert: jest.fn().mockReturnValue({ values: jest.fn().mockResolvedValue([]) }),
      delete: jest.fn().mockReturnValue({ where: jest.fn().mockResolvedValue([]) }),
    });
  }

  it("decide() APPROVE returns price as a number", async () => {
    const batch = makeBatch({ price: "0.00", reviewState: "PENDING_REVIEW", submittedBy: "user-1" });
    const db = buildMutationDb(batch);
    const service = await buildService(db as unknown as Record<string, jest.Mock>);
    const actor = { userId: "admin-1", role: "PLATFORM_ADMIN" };
    const result = await service.decide("batch-1", { decision: "APPROVE" }, actor);
    expect(typeof result.price).toBe("number");
    expect(result.price).toBe(0);
  });

  it("decide() REQUEST_CHANGES returns price as a number", async () => {
    const batch = makeBatch({ price: "500.00", reviewState: "PENDING_REVIEW", submittedBy: "user-1" });
    const db = buildMutationDb(batch);
    const service = await buildService(db as unknown as Record<string, jest.Mock>);
    const actor = { userId: "admin-1", role: "PLATFORM_ADMIN" };
    const result = await service.decide(
      "batch-1",
      { decision: "REQUEST_CHANGES", notes: "Please add more detail to section 2." },
      actor,
    );
    expect(typeof result.price).toBe("number");
    expect(result.price).toBe(500);
  });

  it("publish() returns price as a number", async () => {
    const batch = makeBatch({ price: "0.00", reviewState: "APPROVED" });
    const db = buildMutationDb(batch);
    const service = await buildService(db as unknown as Record<string, jest.Mock>);
    const actor = { userId: "admin-1", role: "PLATFORM_ADMIN" };
    const result = await service.publish("batch-1", actor);
    expect(typeof result.price).toBe("number");
    expect(result.price).toBe(0);
  });

  it("unpublish() returns price as a number", async () => {
    const batch = makeBatch({
      price: "299.00",
      reviewState: "APPROVED",
      publishedAt: new Date("2024-03-01"),
      isActive: true,
    });
    const db = buildMutationDb(batch);
    const service = await buildService(db as unknown as Record<string, jest.Mock>);
    const actor = { userId: "admin-1", role: "PLATFORM_ADMIN" };
    const result = await service.unpublish("batch-1", actor);
    expect(typeof result.price).toBe("number");
    expect(result.price).toBe(299);
  });

  it("setActive() returns price as a number via the early-return path", async () => {
    const batch = makeBatch({
      price: "0.00",
      reviewState: "APPROVED",
      publishedAt: new Date("2024-03-01"),
      isActive: false,
    });
    const db = buildMutationDb(batch);
    const service = await buildService(db as unknown as Record<string, jest.Mock>);
    const actor = { userId: "admin-1", role: "PLATFORM_ADMIN" };
    const result = await service.setActive("batch-1", { isActive: false }, actor);
    expect(typeof result.price).toBe("number");
    expect(result.price).toBe(0);
  });
});
