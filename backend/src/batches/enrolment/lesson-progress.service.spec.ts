import { LessonProgressService } from "./lesson-progress.service";

function makeInsertChain() {
  const returning = jest.fn().mockResolvedValue([{ completed: true }]);
  const onConflictDoUpdate = jest.fn().mockReturnValue({ returning });
  const values = jest.fn().mockReturnValue({ onConflictDoUpdate });
  return { insert: jest.fn().mockReturnValue({ values }), values };
}

function selectWithLimit(rows: unknown[]) {
  return {
    from: jest.fn().mockReturnValue({
      where: jest.fn().mockReturnValue({
        limit: jest.fn().mockResolvedValue(rows),
      }),
    }),
  };
}

function selectDirect(rows: unknown[]) {
  return {
    from: jest.fn().mockReturnValue({
      where: jest.fn().mockResolvedValue(rows),
    }),
  };
}

function selectWithOrderByLimit(rows: unknown[]) {
  return {
    from: jest.fn().mockReturnValue({
      where: jest.fn().mockReturnValue({
        orderBy: jest.fn().mockReturnValue({
          limit: jest.fn().mockResolvedValue(rows),
        }),
      }),
    }),
  };
}

function selectWithJoins(rows: unknown[], joins: number) {
  const where = jest.fn().mockResolvedValue(rows);
  let node: Record<string, unknown> = { where };
  for (let depth = 0; depth < joins; depth += 1) {
    const inner = node;
    node = { innerJoin: jest.fn().mockReturnValue(inner) };
  }
  return { from: jest.fn().mockReturnValue(node) };
}

function makeService(db: unknown) {
  return new LessonProgressService(
    db as never,
    {
      require: jest.fn(),
      requireForLesson: jest.fn(),
      requireBatch: jest.fn(),
      enrolledUserIds: jest.fn(),
    } as never,
    { getGroup: jest.fn() } as never,
    { now: () => new Date("2026-01-01T00:00:00Z") } as never,
  );
}

const VIEWER = { userId: "user-1" } as never;

const LESSON_ROW = { lessonId: "lesson-1" };

describe("LessonProgressService.markLessonCompleteForQuiz", () => {
  it("does nothing when no lesson is linked to the quizId", async () => {
    const db = { select: jest.fn(), insert: jest.fn() };
    db.select.mockReturnValueOnce(selectWithLimit([]));

    const svc = makeService(db);
    await expect(
      svc.markLessonCompleteForQuiz("batch-1", "quiz-1", "user-1"),
    ).resolves.toBeUndefined();
    expect(db.insert).not.toHaveBeenCalled();
  });

  it("does nothing when lesson is already complete", async () => {
    const db = { select: jest.fn(), insert: jest.fn() };
    db.select
      .mockReturnValueOnce(selectWithLimit([LESSON_ROW]))
      .mockReturnValueOnce(selectDirect([{ completed: true }]));

    const svc = makeService(db);
    await svc.markLessonCompleteForQuiz("batch-1", "quiz-1", "user-1");
    expect(db.insert).not.toHaveBeenCalled();
  });

  it("does nothing when best attempt score is below passing percent", async () => {
    const db = { select: jest.fn(), insert: jest.fn() };
    db.select
      .mockReturnValueOnce(selectWithLimit([LESSON_ROW]))
      .mockReturnValueOnce(selectDirect([]))
      .mockReturnValueOnce(selectWithLimit([{ passingPercent: "60" }]))
      .mockReturnValueOnce(selectWithOrderByLimit([{ score: "1", maxScore: "2" }]));

    const svc = makeService(db);
    await svc.markLessonCompleteForQuiz("batch-1", "quiz-1", "user-1");
    expect(db.insert).not.toHaveBeenCalled();
  });

  it("marks lesson complete when best attempt passes", async () => {
    const { insert, values } = makeInsertChain();
    const db = { select: jest.fn(), insert };
    db.select
      .mockReturnValueOnce(selectWithLimit([LESSON_ROW]))
      .mockReturnValueOnce(selectDirect([]))
      .mockReturnValueOnce(selectWithLimit([{ passingPercent: "40" }]))
      .mockReturnValueOnce(selectWithOrderByLimit([{ score: "2", maxScore: "2" }]));

    const svc = makeService(db);
    await svc.markLessonCompleteForQuiz("batch-1", "quiz-1", "user-1");

    expect(insert).toHaveBeenCalled();
    expect(values).toHaveBeenCalledWith(
      expect.objectContaining({ completed: true, lessonId: "lesson-1" }),
    );
  });

  it("marks lesson complete when quiz has maxScore 0 (treated as 100 pct)", async () => {
    const { insert, values } = makeInsertChain();
    const db = { select: jest.fn(), insert };
    db.select
      .mockReturnValueOnce(selectWithLimit([LESSON_ROW]))
      .mockReturnValueOnce(selectDirect([]))
      .mockReturnValueOnce(selectWithLimit([{ passingPercent: "40" }]))
      .mockReturnValueOnce(selectWithOrderByLimit([{ score: "0", maxScore: "0" }]));

    const svc = makeService(db);
    await svc.markLessonCompleteForQuiz("batch-1", "quiz-1", "user-1");

    expect(insert).toHaveBeenCalled();
    expect(values).toHaveBeenCalledWith(
      expect.objectContaining({ completed: true }),
    );
  });

  it("is idempotent – skips insert when already complete", async () => {
    const db = { select: jest.fn(), insert: jest.fn() };
    db.select
      .mockReturnValueOnce(selectWithLimit([LESSON_ROW]))
      .mockReturnValueOnce(selectDirect([{ completed: true }]));

    const svc = makeService(db);
    await svc.markLessonCompleteForQuiz("batch-1", "quiz-1", "user-1");
    expect(db.insert).not.toHaveBeenCalled();
  });

  it("does nothing when no SUBMITTED attempt exists", async () => {
    const db = { select: jest.fn(), insert: jest.fn() };
    db.select
      .mockReturnValueOnce(selectWithLimit([LESSON_ROW]))
      .mockReturnValueOnce(selectDirect([]))
      .mockReturnValueOnce(selectWithLimit([{ passingPercent: "40" }]))
      .mockReturnValueOnce(selectWithOrderByLimit([]));

    const svc = makeService(db);
    await svc.markLessonCompleteForQuiz("batch-1", "quiz-1", "user-1");
    expect(db.insert).not.toHaveBeenCalled();
  });
});

function completionInsertChain(row: unknown) {
  const returning = jest.fn().mockResolvedValue([row]);
  const onConflictDoUpdate = jest.fn().mockReturnValue({ returning });
  const values = jest.fn().mockReturnValue({ onConflictDoUpdate });
  return {
    insert: jest.fn().mockReturnValue({ values }),
    values,
    onConflictDoUpdate,
  };
}

describe("LessonProgressService.markLessonCompleteForProblem", () => {
  it("writes a completed row for every enrolled batch that links the problem", async () => {
    const { insert, values } = completionInsertChain({
      lessonId: "lesson-1",
      completed: true,
    });
    const db = { select: jest.fn(), insert };
    db.select.mockReturnValueOnce(
      selectWithJoins(
        [
          { lessonId: "lesson-1", batchId: "batch-1" },
          { lessonId: "lesson-2", batchId: "batch-2" },
        ],
        2,
      ),
    );

    const svc = makeService(db);
    await svc.markLessonCompleteForProblem("problem-1", "user-1");

    expect(insert).toHaveBeenCalledTimes(2);
    expect(values).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        userId: "user-1",
        lessonId: "lesson-1",
        batchId: "batch-1",
        completed: true,
      }),
    );
    expect(values).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ lessonId: "lesson-2", batchId: "batch-2" }),
    );
  });

  it("writes nothing when the solver is not enrolled in any linking batch", async () => {
    const db = { select: jest.fn(), insert: jest.fn() };
    db.select.mockReturnValueOnce(selectWithJoins([], 2));

    const svc = makeService(db);
    await svc.markLessonCompleteForProblem("problem-1", "user-1");

    expect(db.insert).not.toHaveBeenCalled();
  });

  it("keeps the original completedAt when the row is already complete", async () => {
    const { insert, onConflictDoUpdate } = completionInsertChain({
      lessonId: "lesson-1",
      completed: true,
    });
    const db = { select: jest.fn(), insert };
    db.select.mockReturnValueOnce(
      selectWithJoins([{ lessonId: "lesson-1", batchId: "batch-1" }], 2),
    );

    const svc = makeService(db);
    await svc.markLessonCompleteForProblem("problem-1", "user-1");

    const [conflict] = onConflictDoUpdate.mock.calls[0] as [
      { set: Record<string, unknown> },
    ];
    expect(conflict.set.completed).toBe(true);
    expect(conflict.set.completedAt).not.toBeInstanceOf(Date);
  });
});

describe("LessonProgressService.listFor", () => {
  it("reports a solved coding lesson as completed on a later read even when no progress row was written", async () => {
    const healed = {
      lessonId: "lesson-1",
      batchId: "batch-1",
      completed: true,
    };
    const { insert, values } = completionInsertChain(healed);
    const db = { select: jest.fn(), selectDistinct: jest.fn(), insert };
    db.select
      .mockReturnValueOnce(selectDirect([]))
      .mockReturnValueOnce(
        selectWithJoins([{ lessonId: "lesson-1", problemId: "problem-1" }], 1),
      );
    db.selectDistinct
      .mockReturnValueOnce(selectDirect([{ problemId: "problem-1" }]))
      .mockReturnValueOnce(selectDirect([]));

    const svc = makeService(db);
    const rows = await svc.listFor("batch-1", VIEWER);

    expect(values).toHaveBeenCalledWith(
      expect.objectContaining({ lessonId: "lesson-1", completed: true }),
    );
    expect(rows).toEqual([healed]);
    expect(insert).toHaveBeenCalledTimes(1);
  });

  it("heals a coding lesson whose stored row exists but is not complete", async () => {
    const stale = {
      lessonId: "lesson-1",
      batchId: "batch-1",
      completed: false,
    };
    const { insert } = completionInsertChain({ ...stale, completed: true });
    const db = { select: jest.fn(), selectDistinct: jest.fn(), insert };
    db.select
      .mockReturnValueOnce(selectDirect([stale]))
      .mockReturnValueOnce(
        selectWithJoins([{ lessonId: "lesson-1", problemId: "problem-1" }], 1),
      );
    db.selectDistinct
      .mockReturnValueOnce(selectDirect([]))
      .mockReturnValueOnce(selectDirect([{ problemId: "problem-1" }]));

    const svc = makeService(db);
    const rows = await svc.listFor("batch-1", VIEWER);

    expect(rows).toEqual([{ ...stale, completed: true }]);
  });

  it("does not rewrite a coding lesson that is already complete", async () => {
    const row = { lessonId: "lesson-1", batchId: "batch-1", completed: true };
    const db = { select: jest.fn(), selectDistinct: jest.fn(), insert: jest.fn() };
    db.select
      .mockReturnValueOnce(selectDirect([row]))
      .mockReturnValueOnce(
        selectWithJoins([{ lessonId: "lesson-1", problemId: "problem-1" }], 1),
      );

    const svc = makeService(db);
    const rows = await svc.listFor("batch-1", VIEWER);

    expect(rows).toEqual([row]);
    expect(db.selectDistinct).not.toHaveBeenCalled();
    expect(db.insert).not.toHaveBeenCalled();
  });

  it("leaves an unsolved coding lesson alone", async () => {
    const db = { select: jest.fn(), selectDistinct: jest.fn(), insert: jest.fn() };
    db.select
      .mockReturnValueOnce(selectDirect([]))
      .mockReturnValueOnce(
        selectWithJoins([{ lessonId: "lesson-1", problemId: "problem-1" }], 1),
      );
    db.selectDistinct
      .mockReturnValueOnce(selectDirect([]))
      .mockReturnValueOnce(selectDirect([]));

    const svc = makeService(db);
    const rows = await svc.listFor("batch-1", VIEWER);

    expect(rows).toEqual([]);
    expect(db.insert).not.toHaveBeenCalled();
  });

  it("skips the solved lookup entirely for a batch with no coding lessons", async () => {
    const row = { lessonId: "lesson-9", batchId: "batch-1", completed: false };
    const db = { select: jest.fn(), selectDistinct: jest.fn(), insert: jest.fn() };
    db.select
      .mockReturnValueOnce(selectDirect([row]))
      .mockReturnValueOnce(selectWithJoins([], 1));

    const svc = makeService(db);
    const rows = await svc.listFor("batch-1", VIEWER);

    expect(rows).toEqual([row]);
    expect(db.selectDistinct).not.toHaveBeenCalled();
  });
});
