import {
  COMPLETION_DEFAULTS,
  CompletionInput,
  CompletionThresholds,
  isComplete,
} from "./completion";

const T = COMPLETION_DEFAULTS;

function base(overrides: Partial<CompletionInput> = {}): CompletionInput {
  return {
    type: "TEXT",
    watchedSeconds: 0,
    listenedSeconds: 0,
    pagesViewed: 0,
    durationSeconds: null,
    audioDurationSeconds: null,
    pageCount: null,
    blockCount: null,
    quizSubmitted: false,
    assignmentSubmitted: false,
    attendanceSeconds: 0,
    markedComplete: false,
    problemSolved: false,
    ...overrides,
  };
}

describe("isComplete – markedComplete short-circuit", () => {
  const types = [
    "VIDEO",
    "AUDIO",
    "DOCUMENT",
    "RICH",
    "QUIZ",
    "CODING",
    "ASSIGNMENT",
    "LIVE_SESSION",
    "TEXT",
  ] as const;

  it.each(types)(
    "returns true for %s when markedComplete is true",
    (type) => {
      const input = base({
        type,
        markedComplete: true,
        durationSeconds: 600,
        audioDurationSeconds: 600,
        pageCount: 20,
        blockCount: 5,
      });
      expect(isComplete(input, T)).toBe(true);
    },
  );
});

describe("isComplete – threshold-based paths still work when not marked complete", () => {
  it("VIDEO: completes when watch percent reached", () => {
    expect(
      isComplete(
        base({ type: "VIDEO", durationSeconds: 100, watchedSeconds: 90 }),
        T,
      ),
    ).toBe(true);
  });

  it("VIDEO: incomplete when watch percent not reached", () => {
    expect(
      isComplete(
        base({ type: "VIDEO", durationSeconds: 100, watchedSeconds: 50 }),
        T,
      ),
    ).toBe(false);
  });

  it("VIDEO: incomplete when no duration and not marked", () => {
    expect(
      isComplete(base({ type: "VIDEO", durationSeconds: null }), T),
    ).toBe(false);
  });

  it("AUDIO: completes when listened percent reached", () => {
    expect(
      isComplete(
        base({
          type: "AUDIO",
          audioDurationSeconds: 100,
          listenedSeconds: 91,
        }),
        T,
      ),
    ).toBe(true);
  });

  it("AUDIO: incomplete when no audioDuration and not marked", () => {
    expect(
      isComplete(
        base({ type: "AUDIO", audioDurationSeconds: null }),
        T,
      ),
    ).toBe(false);
  });

  it("DOCUMENT: completes when pages percent reached", () => {
    expect(
      isComplete(
        base({ type: "DOCUMENT", pageCount: 10, pagesViewed: 8 }),
        T,
      ),
    ).toBe(true);
  });

  it("DOCUMENT: incomplete when no pageCount and not marked", () => {
    expect(
      isComplete(base({ type: "DOCUMENT", pageCount: null }), T),
    ).toBe(false);
  });

  it("DOCUMENT: a zero pageCount never auto-completes, however many pages are claimed", () => {
    expect(
      isComplete(base({ type: "DOCUMENT", pageCount: 0, pagesViewed: 0 }), T),
    ).toBe(false);
    expect(
      isComplete(base({ type: "DOCUMENT", pageCount: 0, pagesViewed: 25 }), T),
    ).toBe(false);
  });

  it("DOCUMENT: a null pageCount never auto-completes, however many pages are claimed", () => {
    expect(
      isComplete(
        base({ type: "DOCUMENT", pageCount: null, pagesViewed: 25 }),
        T,
      ),
    ).toBe(false);
  });

  it("DOCUMENT: a missing file still completes when the learner marks it done", () => {
    expect(
      isComplete(
        base({
          type: "DOCUMENT",
          pageCount: null,
          pagesViewed: 0,
          markedComplete: true,
        }),
        T,
      ),
    ).toBe(true);
  });

  it("LIVE_SESSION: completes when attendance meets threshold", () => {
    expect(
      isComplete(
        base({ type: "LIVE_SESSION", attendanceSeconds: 300 }),
        T,
      ),
    ).toBe(true);
  });

  it("LIVE_SESSION: incomplete without enough attendance", () => {
    expect(
      isComplete(
        base({ type: "LIVE_SESSION", attendanceSeconds: 100 }),
        T,
      ),
    ).toBe(false);
  });

  it("CODING: completes when problem solved", () => {
    expect(
      isComplete(base({ type: "CODING", problemSolved: true }), T),
    ).toBe(true);
  });

  it("CODING: incomplete when problem not solved", () => {
    expect(
      isComplete(base({ type: "CODING", problemSolved: false }), T),
    ).toBe(false);
  });

  it("CODING: a persisted completion survives a recompute that cannot see the run", () => {
    expect(
      isComplete(
        base({ type: "CODING", markedComplete: true, problemSolved: false }),
        T,
      ),
    ).toBe(true);
  });

  it("QUIZ: completes when quiz submitted", () => {
    expect(
      isComplete(base({ type: "QUIZ", quizSubmitted: true }), T),
    ).toBe(true);
  });

  it("QUIZ: incomplete when quiz not submitted", () => {
    expect(
      isComplete(base({ type: "QUIZ", quizSubmitted: false }), T),
    ).toBe(false);
  });

  it("ASSIGNMENT: completes when submitted", () => {
    expect(
      isComplete(
        base({ type: "ASSIGNMENT", assignmentSubmitted: true }),
        T,
      ),
    ).toBe(true);
  });

  it("TEXT: incomplete when not marked", () => {
    expect(isComplete(base({ type: "TEXT", markedComplete: false }), T)).toBe(
      false,
    );
  });

  it("TEXT: completes when marked", () => {
    expect(isComplete(base({ type: "TEXT", markedComplete: true }), T)).toBe(
      true,
    );
  });
});

describe("isComplete – LIVE_SESSION does not complete from markedComplete=false alone", () => {
  it("still requires attendance when not marked", () => {
    const thresholds: CompletionThresholds = {
      ...T,
      liveSessionMinAttendanceSeconds: 300,
    };
    expect(
      isComplete(
        base({ type: "LIVE_SESSION", attendanceSeconds: 0, markedComplete: false }),
        thresholds,
      ),
    ).toBe(false);
  });
});
