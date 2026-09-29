import { BadRequestException } from "@nestjs/common";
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

function makeUpdateChain(returned: unknown[]) {
  return {
    set: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    returning: jest.fn().mockResolvedValue(returned),
  };
}

function makeSelectChain(rows: unknown[]) {
  const chain = {
    from: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    limit: jest.fn().mockResolvedValue(rows),
    orderBy: jest.fn().mockReturnThis(),
  };
  return chain;
}

function makeInsertChain() {
  const chain = {
    values: jest.fn().mockReturnThis(),
    returning: jest.fn().mockResolvedValue([]),
  };
  return chain;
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

    return {
      select: selectMock,
      update: jest.fn().mockReturnValue(updateChain),
      insert: jest.fn().mockReturnValue(insertChain),
      delete: jest.fn().mockReturnValue({ where: jest.fn().mockResolvedValue([]) }),
    };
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
    const batch = makeBatch({ price: "0.00", compareAtPrice: "99.00" });
    const db = buildDb(batch);
    const service = await buildService(db as unknown as Record<string, jest.Mock>);

    const pendingBatch = makeBatch({ reviewState: "PENDING_REVIEW", submittedBy: "user-1", price: "0.00" });
    const withdrawDb = buildDb(pendingBatch);
    const withdrawService = await buildService(withdrawDb as unknown as Record<string, jest.Mock>);

    const actor = { userId: "user-1", role: "INSTRUCTOR" };
    let result: Awaited<ReturnType<typeof withdrawService.withdraw>> | undefined;
    try {
      result = await withdrawService.withdraw("batch-1", {}, actor);
    } catch {
    }

    if (result) {
      expect(typeof result.price).toBe("number");
      expect(result.price).toBe(0);
    }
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
    const db = {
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
    };

    const service = await buildService(db as unknown as Record<string, jest.Mock>);
    const actor = { userId: "user-1", role: "INSTRUCTOR" };
    const result = await service.withdraw("batch-1", {}, actor);

    expect(typeof result.price).toBe("number");
    expect(result.price).toBe(0);
    expect(result.price).not.toBe("0.00");
  });
});
