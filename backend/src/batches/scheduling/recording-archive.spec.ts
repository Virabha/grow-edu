import { ForbiddenException, NotFoundException } from "@nestjs/common";

import type { BatchAccessService, SignedInViewer } from "../access/batch-access.service";
import type { BatchMediaService } from "../batch-media.service";
import type { CdnService } from "../../cdn/cdn.service";
import { RecordingArchiveService } from "./recording-archive.service";

interface WhereChain extends PromiseLike<unknown[]> {
  limit(n: number): Promise<unknown[]>;
  orderBy(...args: unknown[]): Promise<unknown[]>;
}

function makeWhere(data: unknown[]): WhereChain {
  return {
    then<R1, R2>(
      onfulfilled?: ((v: unknown[]) => R1 | PromiseLike<R1>) | null,
      onrejected?: ((reason: unknown) => R2 | PromiseLike<R2>) | null,
    ): PromiseLike<R1 | R2> {
      return Promise.resolve(data).then(onfulfilled, onrejected);
    },
    limit(): Promise<unknown[]> {
      return Promise.resolve(data);
    },
    orderBy(): Promise<unknown[]> {
      return Promise.resolve(data);
    },
  };
}

interface DbChain {
  select(fields?: unknown): DbChain;
  from(table: unknown): DbChain;
  innerJoin(table: unknown, on: unknown): DbChain;
  where(condition: unknown): WhereChain;
}

function dbStub(...results: unknown[][]): never {
  let idx = 0;
  const chain: DbChain = {
    select: () => chain,
    from: () => chain,
    innerJoin: () => chain,
    where: () => makeWhere(results[idx++] ?? []),
  };
  return chain as never;
}

function makeBatch(
  id: string,
  opts: { family?: string | null; title?: string; slug?: string } = {},
): unknown {
  return {
    batchId: id,
    courseFamilyId: opts.family !== undefined ? opts.family : null,
    title: opts.title ?? "Test Batch",
    slug: opts.slug ?? id,
    isDeleted: false,
  };
}

function makeSession(opts: {
  id?: string;
  batchId?: string;
  videoId?: string | null;
  title?: string;
  thumbnail?: string | null;
} = {}): unknown {
  return {
    sessionId: opts.id ?? "session-1",
    batchId: opts.batchId ?? "batch-a",
    title: opts.title ?? "Class Session",
    recordingVideoId: opts.videoId !== undefined ? opts.videoId : "vid-123",
    recordingThumbnail: opts.thumbnail !== undefined ? opts.thumbnail : null,
    isDeleted: false,
    status: "COMPLETED",
    scheduledStartAt: new Date("2026-08-01T10:00:00Z"),
    scheduledEndAt: null,
    recordingDurationSeconds: 3600,
  };
}

function makeAccess(opts: {
  isStaff?: boolean;
  isEnrolled?: boolean;
  batch?: unknown;
} = {}): BatchAccessService {
  return {
    require: jest.fn().mockResolvedValue({}),
    requireBatch: jest.fn().mockResolvedValue(
      opts.batch ?? makeBatch("batch-a", { family: "family-a" }),
    ),
    isStaff: jest.fn().mockResolvedValue(opts.isStaff ?? false),
    isEnrolled: jest.fn().mockResolvedValue(opts.isEnrolled ?? false),
  } as unknown as BatchAccessService;
}

const mediaStub: BatchMediaService = {
  url: (key?: string | null) => (key ? `https://cdn/${key}` : null),
} as unknown as BatchMediaService;

const cdnStub: CdnService = {
  getSignedEmbedUrl: (id: string) => `https://embed/${id}`,
} as unknown as CdnService;

function makeService(db: never, acc: BatchAccessService) {
  return new RecordingArchiveService(db, acc, mediaStub, cdnStub);
}

const VIEWER: SignedInViewer = { userId: "u-1" };

describe("RecordingArchiveService.playbackUrlFor — session lookup", () => {
  it("throws NotFoundException when session does not exist in the database", async () => {
    const service = makeService(dbStub([]), makeAccess());
    await expect(service.playbackUrlFor("ghost-session", VIEWER)).rejects.toThrow(NotFoundException);
  });

  it("throws NotFoundException when session has no recording — not a ForbiddenException", async () => {
    const sess = makeSession({ videoId: null });
    const db = dbStub([{ session: sess, batch: makeBatch("batch-a", { family: "family-a" }) }]);
    const service = makeService(db, makeAccess());
    await expect(service.playbackUrlFor("session-1", VIEWER)).rejects.toThrow(NotFoundException);
  });

  it("performs no entitlement check before determining a recording is missing", async () => {
    const acc = makeAccess();
    const sess = makeSession({ videoId: null });
    const db = dbStub([{ session: sess, batch: makeBatch("batch-a") }]);
    const service = makeService(db, acc);
    await expect(service.playbackUrlFor("session-1", VIEWER)).rejects.toThrow(NotFoundException);
    expect(acc.isStaff).not.toHaveBeenCalled();
    expect(acc.isEnrolled).not.toHaveBeenCalled();
  });

  it("returns signed embed URL and title when entitled", async () => {
    const sess = makeSession({ title: "Algebra I" });
    const batch = makeBatch("batch-a", { family: "family-a" });
    const db = dbStub([{ session: sess, batch }]);
    const acc = makeAccess({ isStaff: true });
    const service = makeService(db, acc);
    const result = await service.playbackUrlFor("session-1", VIEWER);
    expect(result).toEqual({ playbackUrl: "https://embed/vid-123", title: "Algebra I" });
  });
});

describe("RecordingArchiveService.playbackUrlFor — staff entitlement", () => {
  it("grants access to a staff member of the owning batch", async () => {
    const sess = makeSession();
    const batch = makeBatch("batch-a", { family: "family-a" });
    const db = dbStub([{ session: sess, batch }]);
    const service = makeService(db, makeAccess({ isStaff: true }));
    await expect(service.playbackUrlFor("session-1", VIEWER)).resolves.toMatchObject({
      playbackUrl: "https://embed/vid-123",
    });
  });
});

describe("RecordingArchiveService.playbackUrlFor — direct-enrolment entitlement", () => {
  it("grants access to a learner actively enrolled in the owning batch", async () => {
    const sess = makeSession();
    const batch = makeBatch("batch-a", { family: "family-a" });
    const db = dbStub([{ session: sess, batch }]);
    const service = makeService(db, makeAccess({ isStaff: false, isEnrolled: true }));
    await expect(service.playbackUrlFor("session-1", VIEWER)).resolves.toMatchObject({
      playbackUrl: "https://embed/vid-123",
    });
  });

  it("refuses a learner enrolled in nothing", async () => {
    const sess = makeSession();
    const batch = makeBatch("batch-a", { family: "family-a" });
    const db = dbStub(
      [{ session: sess, batch }],
      [{ batchId: "batch-a" }],
      [],
    );
    const service = makeService(db, makeAccess({ isStaff: false, isEnrolled: false }));
    await expect(service.playbackUrlFor("session-1", VIEWER)).rejects.toThrow(ForbiddenException);
  });
});

describe("RecordingArchiveService.playbackUrlFor — cross-family sibling entitlement", () => {
  it("grants access to a learner enrolled in a sibling batch of the same family", async () => {
    const sess = makeSession({ batchId: "batch-a" });
    const batchA = makeBatch("batch-a", { family: "family-a" });
    const db = dbStub(
      [{ session: sess, batch: batchA }],
      [{ batchId: "batch-a" }, { batchId: "batch-b" }],
      [{ batchId: "batch-b" }],
    );
    const service = makeService(db, makeAccess({ isStaff: false, isEnrolled: false }));
    await expect(service.playbackUrlFor("session-1", VIEWER)).resolves.toMatchObject({
      playbackUrl: "https://embed/vid-123",
    });
  });

  it("refuses a learner enrolled only in a batch from a different family", async () => {
    const sess = makeSession({ batchId: "batch-a" });
    const batchA = makeBatch("batch-a", { family: "family-a" });
    const db = dbStub(
      [{ session: sess, batch: batchA }],
      [{ batchId: "batch-a" }, { batchId: "batch-b" }],
      [],
    );
    const service = makeService(db, makeAccess({ isStaff: false, isEnrolled: false }));
    await expect(service.playbackUrlFor("session-1", VIEWER)).rejects.toThrow(ForbiddenException);
  });
});

describe("RecordingArchiveService.playbackUrlFor — null course-family isolation", () => {
  it("refuses a learner not enrolled in the owning batch when that batch has no family ID", async () => {
    const sess = makeSession({ batchId: "batch-null" });
    const batchNull = makeBatch("batch-null", { family: null });
    const db = dbStub([{ session: sess, batch: batchNull }]);
    const service = makeService(db, makeAccess({ isStaff: false, isEnrolled: false }));
    await expect(service.playbackUrlFor("session-1", VIEWER)).rejects.toThrow(ForbiddenException);
  });

  it("does not group two null-family batches — enrolling in one never entitles the other", async () => {
    const sess = makeSession({ batchId: "batch-null-a" });
    const batchNullA = makeBatch("batch-null-a", { family: null });
    const db = dbStub([{ session: sess, batch: batchNullA }]);
    const acc = makeAccess({ isStaff: false, isEnrolled: false });
    const service = makeService(db, acc);
    await expect(service.playbackUrlFor("session-1", VIEWER)).rejects.toThrow(ForbiddenException);
    expect(acc.isEnrolled).toHaveBeenCalledWith("batch-null-a", VIEWER.userId);
  });
});

describe("RecordingArchiveService.playbackUrlFor — non-ACTIVE enrolment", () => {
  it("refuses when isEnrolled returns false and no active sibling enrolment exists", async () => {
    const sess = makeSession({ batchId: "batch-a" });
    const batchA = makeBatch("batch-a", { family: "family-a" });
    const db = dbStub(
      [{ session: sess, batch: batchA }],
      [{ batchId: "batch-a" }, { batchId: "batch-b" }],
      [],
    );
    const service = makeService(db, makeAccess({ isStaff: false, isEnrolled: false }));
    await expect(service.playbackUrlFor("session-1", VIEWER)).rejects.toThrow(ForbiddenException);
  });

  it("refuses when the sibling enrolment query returns empty — as it does for a non-ACTIVE status", async () => {
    const sess = makeSession({ batchId: "batch-a" });
    const batchA = makeBatch("batch-a", { family: "family-a" });
    const db = dbStub(
      [{ session: sess, batch: batchA }],
      [{ batchId: "batch-a" }, { batchId: "batch-b" }],
      [],
    );
    const service = makeService(db, makeAccess({ isStaff: false, isEnrolled: false }));
    await expect(service.playbackUrlFor("session-1", VIEWER)).rejects.toThrow(ForbiddenException);
  });
});

describe("RecordingArchiveService.playbackUrlFor — deleted batch exclusion from family", () => {
  it("refuses when only the owning batch survives after a sibling is deleted", async () => {
    const sess = makeSession({ batchId: "batch-a" });
    const batchA = makeBatch("batch-a", { family: "family-a" });
    const db = dbStub(
      [{ session: sess, batch: batchA }],
      [{ batchId: "batch-a" }],
    );
    const service = makeService(db, makeAccess({ isStaff: false, isEnrolled: false }));
    await expect(service.playbackUrlFor("session-1", VIEWER)).rejects.toThrow(ForbiddenException);
  });

  it("skips the sibling enrolment query entirely when the family has only one surviving batch", async () => {
    const sess = makeSession({ batchId: "batch-a" });
    const batchA = makeBatch("batch-a", { family: "family-a" });
    const enrollmentLimit = jest.fn().mockResolvedValue([]);
    let whereCall = 0;
    const db = {
      select: () => db,
      from: () => db,
      innerJoin: () => db,
      where: () => {
        whereCall++;
        if (whereCall === 1) {
          return {
            then: (_r: unknown) => undefined,
            limit: () => Promise.resolve([{ session: sess, batch: batchA }]),
            orderBy: () => Promise.resolve([]),
          };
        }
        return {
          then: (resolve: (v: unknown[]) => unknown, reject: (e: unknown) => unknown) =>
            Promise.resolve([{ batchId: "batch-a" }]).then(resolve, reject),
          limit: enrollmentLimit,
          orderBy: () => Promise.resolve([]),
        };
      },
    } as never;
    const service = makeService(db, makeAccess({ isStaff: false, isEnrolled: false }));
    await expect(service.playbackUrlFor("session-1", VIEWER)).rejects.toThrow(ForbiddenException);
    expect(enrollmentLimit).not.toHaveBeenCalled();
  });
});

describe("RecordingArchiveService.listForBatch — archive listing", () => {
  const BATCH_A = makeBatch("batch-a", { family: "family-a", title: "Batch A", slug: "slug-a" });

  it("returns an empty array when no recorded sessions exist", async () => {
    const db = dbStub([{ batchId: "batch-a" }], []);
    const service = makeService(db, makeAccess({ batch: BATCH_A }));
    await expect(service.listForBatch("batch-a", VIEWER)).resolves.toEqual([]);
  });

  it("maps a session to ArchivedRecording with correct shape", async () => {
    const sess = makeSession({ id: "s-1", batchId: "batch-a", title: "Graph Theory" });
    const db = dbStub(
      [{ batchId: "batch-a" }],
      [{ session: sess, batchTitle: "Batch A", batchSlug: "slug-a" }],
    );
    const service = makeService(db, makeAccess({ batch: BATCH_A }));
    const [rec] = await service.listForBatch("batch-a", VIEWER);
    expect(rec.sessionId).toBe("s-1");
    expect(rec.batchId).toBe("batch-a");
    expect(rec.batchTitle).toBe("Batch A");
    expect(rec.batchSlug).toBe("slug-a");
    expect(rec.title).toBe("Graph Theory");
    expect(rec.recordingDurationSeconds).toBe(3600);
  });

  it("marks recordings from the requested batch as isCurrentBatch true", async () => {
    const sess = makeSession({ id: "s-1", batchId: "batch-a" });
    const db = dbStub(
      [{ batchId: "batch-a" }],
      [{ session: sess, batchTitle: "Batch A", batchSlug: "slug-a" }],
    );
    const service = makeService(db, makeAccess({ batch: BATCH_A }));
    const [rec] = await service.listForBatch("batch-a", VIEWER);
    expect(rec.isCurrentBatch).toBe(true);
  });

  it("marks recordings from a sibling batch as isCurrentBatch false", async () => {
    const sessB = makeSession({ id: "s-b", batchId: "batch-b" });
    const db = dbStub(
      [{ batchId: "batch-a" }, { batchId: "batch-b" }],
      [{ session: sessB, batchTitle: "Batch B", batchSlug: "slug-b" }],
    );
    const service = makeService(db, makeAccess({ batch: BATCH_A }));
    const [rec] = await service.listForBatch("batch-a", VIEWER);
    expect(rec.isCurrentBatch).toBe(false);
    expect(rec.batchId).toBe("batch-b");
  });

  it("returns recordings from both current and sibling batches preserving database order", async () => {
    const s1 = makeSession({ id: "s-1", batchId: "batch-a" });
    const s2 = makeSession({ id: "s-2", batchId: "batch-b" });
    const db = dbStub(
      [{ batchId: "batch-a" }, { batchId: "batch-b" }],
      [
        { session: s1, batchTitle: "Batch A", batchSlug: "slug-a" },
        { session: s2, batchTitle: "Batch B", batchSlug: "slug-b" },
      ],
    );
    const service = makeService(db, makeAccess({ batch: BATCH_A }));
    const result = await service.listForBatch("batch-a", VIEWER);
    expect(result).toHaveLength(2);
    expect(result[0].sessionId).toBe("s-1");
    expect(result[0].isCurrentBatch).toBe(true);
    expect(result[1].sessionId).toBe("s-2");
    expect(result[1].isCurrentBatch).toBe(false);
  });

  it("resolves thumbnail keys through the media service", async () => {
    const sess = makeSession({ id: "s-1", batchId: "batch-a", thumbnail: "thumbs/abc.jpg" });
    const db = dbStub(
      [{ batchId: "batch-a" }],
      [{ session: sess, batchTitle: "Batch A", batchSlug: "slug-a" }],
    );
    const service = makeService(db, makeAccess({ batch: BATCH_A }));
    const [rec] = await service.listForBatch("batch-a", VIEWER);
    expect(rec.recordingThumbnail).toBe("https://cdn/thumbs/abc.jpg");
  });

  it("returns null thumbnail when no thumbnail is stored", async () => {
    const sess = makeSession({ id: "s-1", batchId: "batch-a", thumbnail: null });
    const db = dbStub(
      [{ batchId: "batch-a" }],
      [{ session: sess, batchTitle: "Batch A", batchSlug: "slug-a" }],
    );
    const service = makeService(db, makeAccess({ batch: BATCH_A }));
    const [rec] = await service.listForBatch("batch-a", VIEWER);
    expect(rec.recordingThumbnail).toBeNull();
  });

  it("calls access.require and access.requireBatch to gate entry before listing", async () => {
    const db = dbStub([{ batchId: "batch-a" }], []);
    const acc = makeAccess({ batch: BATCH_A });
    const service = makeService(db, acc);
    await service.listForBatch("batch-a", VIEWER);
    expect(acc.require).toHaveBeenCalledWith("batch-a", VIEWER, "READ");
    expect(acc.requireBatch).toHaveBeenCalledWith("batch-a");
  });
});
