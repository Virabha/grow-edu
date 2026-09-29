import { BatchReportingService } from "./batch-reporting.service";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function chain(rows: unknown[]): any {
  const p = Promise.resolve(rows);
  const noop = (): unknown => c;
  const c = Object.assign(p, {
    from: jest.fn(noop),
    innerJoin: jest.fn(noop),
    where: jest.fn(noop),
    orderBy: jest.fn(noop),
    limit: jest.fn(noop),
    groupBy: jest.fn(noop),
  });
  return c;
}

function makeDb(...rowSets: unknown[][]) {
  const mock = jest.fn();
  rowSets.forEach((rows) => mock.mockReturnValueOnce(chain(rows)));
  return { select: mock };
}

function makeScheduling(overrides: Partial<{ liveTotal: number; attended: number; percent: number | null }> = {}) {
  return {
    attendanceFor: jest.fn().mockResolvedValue({
      liveTotal: overrides.liveTotal ?? 0,
      attended: overrides.attended ?? 0,
      percent: overrides.percent ?? null,
    }),
  };
}

describe("BatchReportingService.myProgress – B-14 avg score", () => {
  it("returns 50% average when three attempts score 0/10, 5/10, 10/10 on the same quiz", async () => {
    const db = makeDb(
      [{ recordingTotal: 0 }],
      [{ quizTotal: 1 }],
      [{ lessonTotal: 0 }],
      [{ lessonsDone: 0 }],
      [
        { quizId: "q1", score: "0", maxScore: "10" },
        { quizId: "q1", score: "5", maxScore: "10" },
        { quizId: "q1", score: "10", maxScore: "10" },
      ],
    );

    const svc = new BatchReportingService(
      db as never,
      { require: jest.fn().mockResolvedValue({ isStaff: false }) } as never,
      {} as never,
      makeScheduling() as never,
    );

    const result = await svc.myProgress("batch-1", { userId: "user-1" } as never);

    expect(result.quizzes.averageScorePercent).toBe(50);
    expect(result.quizzes.attempted).toBe(1);
  });

  it("does not incorrectly report 100% when best attempt is perfect but others are not", async () => {
    const db = makeDb(
      [{ recordingTotal: 0 }],
      [{ quizTotal: 1 }],
      [{ lessonTotal: 0 }],
      [{ lessonsDone: 0 }],
      [
        { quizId: "q1", score: "0", maxScore: "10" },
        { quizId: "q1", score: "10", maxScore: "10" },
      ],
    );

    const svc = new BatchReportingService(
      db as never,
      { require: jest.fn().mockResolvedValue({ isStaff: false }) } as never,
      {} as never,
      makeScheduling() as never,
    );

    const result = await svc.myProgress("batch-1", { userId: "user-1" } as never);

    expect(result.quizzes.averageScorePercent).toBe(50);
  });

  it("returns null when there are no attempts", async () => {
    const db = makeDb(
      [{ recordingTotal: 0 }],
      [{ quizTotal: 0 }],
      [{ lessonTotal: 0 }],
      [{ lessonsDone: 0 }],
      [],
    );

    const svc = new BatchReportingService(
      db as never,
      { require: jest.fn().mockResolvedValue({ isStaff: false }) } as never,
      {} as never,
      makeScheduling() as never,
    );

    const result = await svc.myProgress("batch-1", { userId: "user-1" } as never);

    expect(result.quizzes.averageScorePercent).toBeNull();
    expect(result.quizzes.attempted).toBe(0);
  });

  it("counts distinct quizzes for attempted, not total attempt rows", async () => {
    const db = makeDb(
      [{ recordingTotal: 0 }],
      [{ quizTotal: 2 }],
      [{ lessonTotal: 0 }],
      [{ lessonsDone: 0 }],
      [
        { quizId: "q1", score: "4", maxScore: "10" },
        { quizId: "q1", score: "8", maxScore: "10" },
        { quizId: "q2", score: "6", maxScore: "10" },
      ],
    );

    const svc = new BatchReportingService(
      db as never,
      { require: jest.fn().mockResolvedValue({ isStaff: false }) } as never,
      {} as never,
      makeScheduling() as never,
    );

    const result = await svc.myProgress("batch-1", { userId: "user-1" } as never);

    expect(result.quizzes.attempted).toBe(2);
    expect(result.quizzes.averageScorePercent).toBe(60);
  });
});

describe("BatchReportingService.myDashboard – B-13 open quizzes", () => {
  function quizRow(quizId: string, maxAttempts: number) {
    return {
      quiz: {
        quizId,
        maxAttempts,
        batchId: "batch-1",
        title: `Quiz ${quizId}`,
        isDeleted: false,
        publishedAt: new Date(),
        closesAt: null,
        createdAt: new Date(),
      },
      batch: { batchId: "batch-1", title: "Batch", slug: "batch" },
    };
  }

  async function runDashboard(rawQuizzes: ReturnType<typeof quizRow>[], attemptCounts: { quizId: string; used: number }[]) {
    const db = makeDb(
      [],
      rawQuizzes,
      [],
      [],
      attemptCounts,
    );

    const svc = new BatchReportingService(
      db as never,
      {} as never,
      { findMine: jest.fn().mockResolvedValue([{ batchId: "batch-1" }]) } as never,
      {} as never,
    );

    return svc.myDashboard("user-1");
  }

  it("excludes a quiz where maxAttempts=1 and 1 attempt is used", async () => {
    const result = await runDashboard(
      [quizRow("exhausted", 1), quizRow("available", 2)],
      [
        { quizId: "exhausted", used: 1 },
        { quizId: "available", used: 1 },
      ],
    );

    const ids = result.openQuizzes.map((q: { quizId: string }) => q.quizId);
    expect(ids).not.toContain("exhausted");
    expect(ids).toContain("available");
  });

  it("includes a quiz with maxAttempts=0 (unlimited) regardless of attempts used", async () => {
    const result = await runDashboard(
      [quizRow("unlimited", 0)],
      [{ quizId: "unlimited", used: 99 }],
    );

    const ids = result.openQuizzes.map((q: { quizId: string }) => q.quizId);
    expect(ids).toContain("unlimited");
  });

  it("includes a quiz that has never been attempted", async () => {
    const result = await runDashboard(
      [quizRow("fresh", 3)],
      [],
    );

    const ids = result.openQuizzes.map((q: { quizId: string }) => q.quizId);
    expect(ids).toContain("fresh");
  });
});
