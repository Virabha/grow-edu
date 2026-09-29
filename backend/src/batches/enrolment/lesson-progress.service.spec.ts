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
