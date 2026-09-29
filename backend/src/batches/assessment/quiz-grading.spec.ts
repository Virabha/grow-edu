import { fractionEarned } from "./quiz-grading";

describe("fractionEarned TRUE_FALSE", () => {
  function q(correct: boolean) {
    return { type: "TRUE_FALSE" as const, correctAnswer: correct };
  }

  it("stored-correct=true, answered true → grade 1 (CORRECT)", () => {
    expect(fractionEarned(q(true), "true")).toBe(1);
  });

  it("stored-correct=true, answered false → grade 0 (WRONG)", () => {
    expect(fractionEarned(q(true), "false")).toBe(0);
  });

  it("stored-correct=false, answered false → grade 1 (CORRECT)", () => {
    expect(fractionEarned(q(false), "false")).toBe(1);
  });

  it("stored-correct=false, answered true → grade 0 (WRONG)", () => {
    expect(fractionEarned(q(false), "true")).toBe(0);
  });

  it("serialized correctAnswer for stored-correct=true is boolean true", () => {
    expect(q(true).correctAnswer).toBe(true);
    expect(typeof q(true).correctAnswer).toBe("boolean");
  });

  it("serialized correctAnswer for stored-correct=false is boolean false", () => {
    expect(q(false).correctAnswer).toBe(false);
    expect(typeof q(false).correctAnswer).toBe("boolean");
  });

  it("boolean answer true is also accepted (not just the string)", () => {
    expect(fractionEarned(q(true), true)).toBe(1);
    expect(fractionEarned(q(false), false)).toBe(1);
  });

  it("blank / null answer → grade 0 (SKIPPED in mark(), fraction=0 here)", () => {
    expect(fractionEarned(q(true), null)).toBe(0);
    expect(fractionEarned(q(false), null)).toBe(0);
    expect(fractionEarned(q(true), undefined)).toBe(0);
  });
});
