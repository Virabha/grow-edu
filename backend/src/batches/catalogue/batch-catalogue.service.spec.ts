import { Test } from "@nestjs/testing";
import { BatchCatalogueService } from "./batch-catalogue.service";
import { DATABASE_CONNECTION } from "../../database/database.module";
import { CLOCK } from "../../common/clock";
import { AuditLogService } from "../../audit/audit-log.service";
import { CacheService } from "../../cache/cache.service";
import { CdnService } from "../../cdn/cdn.service";
import { BatchAccessService } from "../access/batch-access.service";
import { BatchMediaService } from "../batch-media.service";
import { AuthoringCapabilityService } from "../access/authoring-capability.service";

const BATCH_ID = "batch-abc";
const PARENT_CAT_ID = "cat-parent-uuid";

function makeBatch(overrides: Record<string, unknown> = {}) {
  return {
    batchId: BATCH_ID,
    title: "Test Course",
    slug: "test-course",
    status: "DRAFT",
    reviewState: "DRAFT",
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
    bannerImage: null,
    price: "500.00",
    compareAtPrice: null,
    currency: "INR",
    categoryId: PARENT_CAT_ID,
    createdBy: "user-1",
    createdAt: new Date("2024-01-01"),
    updatedAt: new Date("2024-01-01"),
    isDeleted: false,
    awardsCertificate: false,
    certificateDesignId: null,
    deliveryMode: "RECORDED",
    selfHostedMeetings: false,
    courseFamilyId: null,
    outcomes: [],
    requirements: [],
    targetAudience: [],
    skills: [],
    faq: [],
    description: null,
    descriptionRich: null,
    shortDescription: null,
    targetExam: null,
    language: "English",
    capacity: null,
    level: null,
    levelId: null,
    promoVideoId: null,
    estimatedDurationMinutes: null,
    scheduledPublishAt: null,
    isLive: false,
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

async function buildService(
  existingBatch: ReturnType<typeof makeBatch>,
  updateChain: ReturnType<typeof makeUpdateChain>,
) {
  const db = {
    update: jest.fn().mockReturnValue(updateChain),
    select: jest.fn().mockReturnValue({
      from: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      limit: jest.fn().mockResolvedValue([]),
    }),
    insert: jest.fn().mockReturnValue({
      values: jest.fn().mockReturnThis(),
      returning: jest.fn().mockResolvedValue([]),
    }),
  };

  const moduleRef = await Test.createTestingModule({
    providers: [
      BatchCatalogueService,
      { provide: DATABASE_CONNECTION, useValue: db },
      {
        provide: BatchAccessService,
        useValue: {
          requireBatch: jest.fn().mockResolvedValue(existingBatch),
          taughtBatchIds: jest.fn().mockResolvedValue([]),
          isEnrolled: jest.fn().mockResolvedValue(false),
        },
      },
      {
        provide: BatchMediaService,
        useValue: { url: jest.fn().mockReturnValue(null) },
      },
      {
        provide: CacheService,
        useValue: {
          get: jest.fn().mockResolvedValue(null),
          set: jest.fn().mockResolvedValue(undefined),
          delByPrefix: jest.fn().mockResolvedValue(undefined),
        },
      },
      {
        provide: CdnService,
        useValue: {},
      },
      {
        provide: CLOCK,
        useValue: { now: () => new Date("2024-06-01") },
      },
      {
        provide: AuditLogService,
        useValue: { record: jest.fn() },
      },
      {
        provide: AuthoringCapabilityService,
        useValue: {
          assertMayWrite: jest.fn(),
          forRole: jest.fn().mockReturnValue({
            canEditContent: true,
            canEditCommercials: true,
            canReview: true,
            canPublish: true,
            canAssignInstructors: true,
          }),
        },
      },
    ],
  }).compile();

  const service = moduleRef.get(BatchCatalogueService);
  return { service, db };
}

const PUBLISHED_BATCH_ROW = {
  organizationId: "org-1",
  batchId: "batch-pub-1",
  slug: "test-course",
  title: "Test Course",
  shortDescription: "Short desc",
  targetExam: null,
  language: "English",
  thumbnail: null,
  bannerImage: null,
  price: "1000.00",
  compareAtPrice: null,
  currency: "INR",
  capacity: null,
  startDate: null,
  endDate: null,
  descriptionRich: null,
  level: null,
  levelId: null,
  levelKey: null,
  goalKey: null,
  promoVideoId: null,
  outcomes: [],
  requirements: [],
  targetAudience: [],
  skills: [],
  faq: [],
  estimatedDurationMinutes: null,
  deliveryMode: "RECORDED",
  selfHostedMeetings: false,
  courseFamilyId: null,
  categoryId: null,
  status: "UPCOMING",
  visibility: "PUBLIC",
  reviewState: "APPROVED",
  isActive: true,
  submittedBy: null,
  submittedAt: null,
  reviewedBy: null,
  reviewedAt: null,
  reviewNotes: null,
  certificateDesignId: null,
  awardsCertificate: false,
  scheduledPublishAt: null,
  isDeleted: false,
  createdBy: "user-internal-id",
  createdAt: new Date("2024-01-01"),
  updatedAt: new Date("2024-01-01"),
  publishedAt: new Date("2024-01-01"),
  description: "Full internal description",
  isLive: false,
};

function makeDbForFindAll(rows: unknown[], count: number, instructorRows: unknown[] = []) {
  let callCount = 0;
  return {
    select: jest.fn().mockImplementation(() => {
      callCount++;
      const n = callCount;
      if (n === 1) {
        return {
          from: jest.fn().mockReturnThis(),
          where: jest.fn().mockReturnThis(),
          orderBy: jest.fn().mockReturnThis(),
          limit: jest.fn().mockReturnThis(),
          offset: jest.fn().mockResolvedValue(rows),
        };
      }
      if (n === 2) {
        return {
          from: jest.fn().mockReturnThis(),
          where: jest.fn().mockResolvedValue([{ count }]),
        };
      }
      return {
        from: jest.fn().mockReturnThis(),
        innerJoin: jest.fn().mockReturnThis(),
        where: jest.fn().mockResolvedValue(instructorRows),
      };
    }),
  };
}

async function buildFindAllService(dbMock: unknown) {
  const moduleRef = await Test.createTestingModule({
    providers: [
      BatchCatalogueService,
      { provide: DATABASE_CONNECTION, useValue: dbMock },
      {
        provide: BatchAccessService,
        useValue: { taughtBatchIds: jest.fn().mockResolvedValue([]) },
      },
      {
        provide: BatchMediaService,
        useValue: { url: jest.fn().mockImplementation((v: unknown) => v) },
      },
      {
        provide: CacheService,
        useValue: {
          get: jest.fn().mockResolvedValue(null),
          set: jest.fn().mockResolvedValue(undefined),
          epochToken: jest.fn().mockResolvedValue("tok"),
        },
      },
      { provide: CdnService, useValue: {} },
      { provide: CLOCK, useValue: { now: () => new Date("2024-06-01") } },
      { provide: AuditLogService, useValue: { record: jest.fn() } },
      { provide: AuthoringCapabilityService, useValue: {} },
    ],
  }).compile();
  return moduleRef.get(BatchCatalogueService);
}

type FindAllResult = {
  data: Record<string, unknown>[];
  pagination: { limit: number; page: number; total: number; totalPages: number };
};

async function buildFindAllServiceWithCache(dbMock: unknown) {
  const cacheSetSpy = jest.fn().mockResolvedValue(undefined);
  const moduleRef = await Test.createTestingModule({
    providers: [
      BatchCatalogueService,
      { provide: DATABASE_CONNECTION, useValue: dbMock },
      {
        provide: BatchAccessService,
        useValue: { taughtBatchIds: jest.fn().mockResolvedValue([]) },
      },
      {
        provide: BatchMediaService,
        useValue: { url: jest.fn().mockImplementation((v: unknown) => v) },
      },
      {
        provide: CacheService,
        useValue: {
          get: jest.fn().mockResolvedValue(null),
          set: cacheSetSpy,
          epochToken: jest.fn().mockResolvedValue("tok"),
        },
      },
      { provide: CdnService, useValue: {} },
      { provide: CLOCK, useValue: { now: () => new Date("2024-06-01") } },
      { provide: AuditLogService, useValue: { record: jest.fn() } },
      { provide: AuthoringCapabilityService, useValue: {} },
    ],
  }).compile();
  return { service: moduleRef.get(BatchCatalogueService), cacheSetSpy };
}

describe("BatchCatalogueService.findAll — public (anonymous) projection", () => {
  it("omits internal fields and price fields from anonymous response", async () => {
    const db = makeDbForFindAll([PUBLISHED_BATCH_ROW], 1);
    const service = await buildFindAllService(db);

    const result = (await service.findAll({} as never, {})) as FindAllResult;

    const item = result.data[0];
    const allowed = new Set([
      "slug", "title", "shortDescription", "targetExam", "language",
      "thumbnail",
      "startDate", "endDate", "deliveryMode", "status", "categoryId", "level", "teachers",
    ]);
    for (const key of Object.keys(item)) {
      expect(allowed.has(key)).toBe(true);
    }
    expect(item).not.toHaveProperty("price");
    expect(item).not.toHaveProperty("compareAtPrice");
    expect(item).not.toHaveProperty("currency");
    expect(item).not.toHaveProperty("batchId");
    expect(item).not.toHaveProperty("createdBy");
    expect(item).not.toHaveProperty("reviewState");
    expect(item).not.toHaveProperty("isActive");
    expect(item).not.toHaveProperty("visibility");
    expect(item).not.toHaveProperty("isDeleted");
    expect(item).not.toHaveProperty("scheduledPublishAt");
    expect(item).not.toHaveProperty("description");
    expect(item).not.toHaveProperty("version");
  });

  it("includes price fields for an authenticated learner", async () => {
    const db = makeDbForFindAll([PUBLISHED_BATCH_ROW], 1);
    const service = await buildFindAllService(db);

    const result = (await service.findAll({} as never, {
      userId: "learner-1",
      role: "LEARNER",
    })) as FindAllResult;

    const item = result.data[0];
    expect(item).toHaveProperty("price", 1000);
    expect(item).toHaveProperty("currency", "INR");
    expect(item).not.toHaveProperty("batchId");
    expect(item).not.toHaveProperty("reviewState");
  });

  it("uses distinct cache keys for anonymous vs learner callers", async () => {
    const db1 = makeDbForFindAll([PUBLISHED_BATCH_ROW], 1);
    const db2 = makeDbForFindAll([PUBLISHED_BATCH_ROW], 1);
    const { service: svc1, cacheSetSpy: spy1 } = await buildFindAllServiceWithCache(db1);
    const { service: svc2, cacheSetSpy: spy2 } = await buildFindAllServiceWithCache(db2);

    await svc1.findAll({} as never, {});
    await svc2.findAll({} as never, { userId: "learner-1", role: "LEARNER" });

    const anonKey: string = spy1.mock.calls[0][0] as string;
    const learnerKey: string = spy2.mock.calls[0][0] as string;
    expect(anonKey).not.toBe(learnerKey);
    expect(anonKey).toContain(":anon:");
    expect(learnerKey).toContain(":learner:");
  });

  it("omits teacher email and userId from anonymous response", async () => {
    const instructorRow = {
      batchId: PUBLISHED_BATCH_ROW.batchId,
      userId: "user-teacher-1",
      firstName: "Jane",
      lastName: "Doe",
      email: "jane@internal.com",
      profileImage: null,
      role: "LEAD",
    };
    const db = makeDbForFindAll([PUBLISHED_BATCH_ROW], 1, [instructorRow]);
    const service = await buildFindAllService(db);

    const result = (await service.findAll({} as never, {})) as FindAllResult;

    const teacher = result.data[0].teachers as Record<string, unknown>[];
    expect(teacher).toHaveLength(1);
    expect(teacher[0]).not.toHaveProperty("email");
    expect(teacher[0]).not.toHaveProperty("userId");
    expect(teacher[0]).toHaveProperty("firstName", "Jane");
    expect(teacher[0]).toHaveProperty("role", "LEAD");
  });

  it("caps anonymous pagination at ANON_PAGE_LIMIT (24)", async () => {
    const db = makeDbForFindAll([], 0);
    const service = await buildFindAllService(db);

    const result = (await service.findAll({ limit: 200 } as never, {})) as FindAllResult;

    expect(result.pagination.limit).toBeLessThanOrEqual(24);
  });

  it("admin response includes batchId and internal fields", async () => {
    const db = makeDbForFindAll([PUBLISHED_BATCH_ROW], 1);
    const service = await buildFindAllService(db);

    const result = (await service.findAll({} as never, {
      userId: "admin-1",
      role: "PLATFORM_ADMIN",
    })) as FindAllResult;

    const item = result.data[0];
    expect(item).toHaveProperty("batchId", PUBLISHED_BATCH_ROW.batchId);
    expect(item).toHaveProperty("createdBy");
    expect(item).toHaveProperty("reviewState");
  });
});

describe("BatchCatalogueService.update — categoryId handling", () => {
  it("leaves categoryId unchanged when not present in dto", async () => {
    const existing = makeBatch({ categoryId: PARENT_CAT_ID });
    const updated = makeBatch({ categoryId: PARENT_CAT_ID });
    const updateChain = makeUpdateChain([updated]);
    const { service } = await buildService(existing, updateChain);

    await service.update(BATCH_ID, { title: "New Title" });

    const setArg: Record<string, unknown> = updateChain.set.mock.calls[0][0];
    expect(setArg).not.toHaveProperty("categoryId");
  });

  it("sets categoryId to null when dto sends empty string", async () => {
    const existing = makeBatch({ categoryId: PARENT_CAT_ID });
    const updated = makeBatch({ categoryId: null });
    const updateChain = makeUpdateChain([updated]);
    const { service } = await buildService(existing, updateChain);

    await service.update(BATCH_ID, { categoryId: "" });

    const setArg: Record<string, unknown> = updateChain.set.mock.calls[0][0];
    expect(setArg.categoryId).toBeNull();
  });

  it("persists the UUID when dto sends a valid categoryId", async () => {
    const existing = makeBatch({ categoryId: null });
    const updated = makeBatch({ categoryId: PARENT_CAT_ID });
    const updateChain = makeUpdateChain([updated]);
    const { service } = await buildService(existing, updateChain);

    await service.update(BATCH_ID, { categoryId: PARENT_CAT_ID });

    const setArg: Record<string, unknown> = updateChain.set.mock.calls[0][0];
    expect(setArg.categoryId).toBe(PARENT_CAT_ID);
  });
});
