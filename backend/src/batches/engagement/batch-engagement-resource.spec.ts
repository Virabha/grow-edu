import { Test } from "@nestjs/testing";
import { DATABASE_CONNECTION } from "../../database/database.module";
import { BatchAccessService } from "../access/batch-access.service";
import { BatchMediaService } from "../batch-media.service";
import {
  FilesService,
  type FileAvailability,
} from "../../files/files.service";
import { CLOCK } from "../../common/clock";
import { JOB_QUEUE } from "../../jobs/job-queue";
import { NotificationsService } from "../../notifications/notifications.service";
import { BatchEngagementService } from "./batch-engagement.service";

type Chain = {
  from: (...a: unknown[]) => Chain;
  where: (...a: unknown[]) => Chain;
  orderBy: (...a: unknown[]) => Chain;
  limit: (...a: unknown[]) => Chain;
  then: (
    onfulfilled?: ((value: unknown[]) => unknown) | null,
    onrejected?: ((reason: unknown) => unknown) | null,
  ) => Promise<unknown>;
};

function makeChain(rows: unknown[]): Chain {
  const c: Chain = {
    from: () => c,
    where: () => c,
    orderBy: () => c,
    limit: () => c,
    then: (ok, fail) => Promise.resolve(rows).then(ok, fail),
  };
  return c;
}

function stubResource(overrides: Partial<Record<string, unknown>> = {}): Record<string, unknown> {
  return {
    resourceId: "res-1",
    batchId: "batch-1",
    subjectId: null,
    title: "Test Resource",
    description: null,
    type: "NOTES",
    fileKey: "batches/abc.pdf",
    fileSize: 1024,
    pageCount: 5,
    dayNumber: null,
    lessonId: null,
    attachedToLessonId: null,
    publishAt: null,
    isDownloadable: false,
    uploadedBy: "user-1",
    isDeleted: false,
    createdAt: new Date(),
    updatedAt: new Date(),
    organizationId: "org-1",
    ...overrides,
  };
}

async function makeService(rows: unknown[], availabilityMap: Map<string, FileAvailability>, isStaff = false) {
  const checkBulkAvailability = jest.fn().mockResolvedValue(availabilityMap);
  const db = { select: jest.fn(() => makeChain(rows)) };
  const access = {
    require: jest.fn().mockResolvedValue({ isStaff }),
    requireBatch: jest.fn(),
    enrolledUserIds: jest.fn(),
  };
  const media = { url: jest.fn((key: string | null | undefined) => key ? `https://cdn.example.com/${key}` : null) };
  const files = { checkBulkAvailability };
  const notifications = { fanout: jest.fn() };
  const clock = { now: () => new Date() };
  const jobs = {
    register: jest.fn(),
    enqueue: jest.fn(),
    repeat: jest.fn().mockResolvedValue(undefined),
  };

  const moduleRef = await Test.createTestingModule({
    providers: [
      BatchEngagementService,
      { provide: DATABASE_CONNECTION, useValue: db },
      { provide: BatchAccessService, useValue: access },
      { provide: BatchMediaService, useValue: media },
      { provide: FilesService, useValue: files },
      { provide: NotificationsService, useValue: notifications },
      { provide: CLOCK, useValue: clock },
      { provide: JOB_QUEUE, useValue: jobs },
    ],
  }).compile();

  const service = moduleRef.get(BatchEngagementService);
  return { service, checkBulkAvailability };
}

const VIEWER = { userId: "u1", role: "LEARNER" as const };
const BATCH_ID = "batch-1";

describe("BatchEngagementService — resource availability", () => {
  it("returns a URL and fileMissing:false when the file exists", async () => {
    const key = "batches/abc.pdf";
    const row = stubResource({ fileKey: key });
    const avail = new Map<string, FileAvailability>([[key, "available"]]);
    const { service } = await makeService([row], avail);

    const results = await service.listResources(BATCH_ID, VIEWER, {});

    expect(results).toHaveLength(1);
    expect(results[0].fileMissing).toBe(false);
    expect(results[0].fileUrl).toBe(`https://cdn.example.com/${key}`);
    expect(results[0].viewUrl).toBe(`https://cdn.example.com/${key}`);
  });

  it("returns url:null and fileMissing:true when the file is missing from CDN", async () => {
    const key = "scaffolds/bad-seed-path.pdf";
    const row = stubResource({ fileKey: key });
    const avail = new Map<string, FileAvailability>([[key, "missing"]]);
    const { service } = await makeService([row], avail);

    const results = await service.listResources(BATCH_ID, VIEWER, {});

    expect(results).toHaveLength(1);
    expect(results[0].fileMissing).toBe(true);
    expect(results[0].fileUrl).toBeNull();
    expect(results[0].viewUrl).toBeNull();
    expect(results[0].downloadUrl).toBeNull();
  });

  it("does not flag fileMissing for a resource with no fileKey (link-type)", async () => {
    const row = stubResource({ fileKey: null });
    const avail = new Map<string, FileAvailability>();
    const { service } = await makeService([row], avail);

    const results = await service.listResources(BATCH_ID, VIEWER, {});

    expect(results).toHaveLength(1);
    expect(results[0].fileMissing).toBe(false);
  });

  it("issues exactly one checkBulkAvailability call for N resources, not N calls", async () => {
    const keys = ["batches/r1.pdf", "batches/r2.pdf", "batches/r3.pdf"];
    const rows = keys.map((k, i) => stubResource({ resourceId: `res-${i}`, fileKey: k }));
    const avail = new Map<string, FileAvailability>(keys.map((k) => [k, "available"]));
    const { service, checkBulkAvailability } = await makeService(rows, avail);

    await service.listResources(BATCH_ID, VIEWER, {});

    expect(checkBulkAvailability).toHaveBeenCalledTimes(1);
    expect(checkBulkAvailability).toHaveBeenCalledWith(keys);
  });

  it("keeps the URL and does not claim deletion when availability is unknown", async () => {
    const key = "documents/real-file.pdf";
    const row = stubResource({ fileKey: key, isDownloadable: true });
    const avail = new Map<string, FileAvailability>([[key, "unknown"]]);
    const { service } = await makeService([row], avail);

    const results = await service.listResources(BATCH_ID, VIEWER, {});

    expect(results[0].fileMissing).toBe(false);
    expect(results[0].fileAvailability).toBe("unknown");
    expect(results[0].fileUrl).toBe(`https://cdn.example.com/${key}`);
    expect(results[0].downloadUrl).toBe(`https://cdn.example.com/${key}`);
  });

  it("treats a key absent from the availability map as unknown, not missing", async () => {
    const row = stubResource({ fileKey: "documents/orphan.pdf" });
    const { service } = await makeService(
      [row],
      new Map<string, FileAvailability>(),
    );

    const results = await service.listResources(BATCH_ID, VIEWER, {});

    expect(results[0].fileMissing).toBe(false);
    expect(results[0].fileAvailability).toBe("unknown");
  });

  it("downloadUrl is null even for staff when file is missing", async () => {
    const key = "scaffolds/missing.pdf";
    const row = stubResource({ fileKey: key, isDownloadable: true });
    const avail = new Map<string, FileAvailability>([[key, "missing"]]);
    const { service } = await makeService([row], avail, true);

    const results = await service.listResources(BATCH_ID, VIEWER, {});

    expect(results[0].fileMissing).toBe(true);
    expect(results[0].downloadUrl).toBeNull();
  });
});
