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
