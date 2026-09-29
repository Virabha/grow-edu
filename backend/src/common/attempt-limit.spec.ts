import {
  UNLIMITED_ATTEMPTS,
  attemptsRemaining,
  describeAttemptLimit,
  hasAttemptsLeft,
  isUnlimitedAttempts,
} from "./attempt-limit";

describe("isUnlimitedAttempts", () => {
  it("treats zero as unlimited", () => {
    expect(isUnlimitedAttempts(UNLIMITED_ATTEMPTS)).toBe(true);
  });

  it("treats a negative value as unlimited rather than a hard lock", () => {
    expect(isUnlimitedAttempts(-1)).toBe(true);
  });

  it("treats any positive value as limited", () => {
    expect(isUnlimitedAttempts(1)).toBe(false);
    expect(isUnlimitedAttempts(999)).toBe(false);
  });
});

describe("hasAttemptsLeft", () => {
  it("always allows another attempt when unlimited", () => {
    expect(hasAttemptsLeft(0, UNLIMITED_ATTEMPTS)).toBe(true);
    expect(hasAttemptsLeft(5_000, UNLIMITED_ATTEMPTS)).toBe(true);
  });

  it("allows the only attempt on a one-time quiz", () => {
    expect(hasAttemptsLeft(0, 1)).toBe(true);
  });

  it("blocks a second attempt on a one-time quiz", () => {
    expect(hasAttemptsLeft(1, 1)).toBe(false);
  });

  it("allows attempts up to the limit and blocks at the boundary", () => {
    expect(hasAttemptsLeft(1, 3)).toBe(true);
    expect(hasAttemptsLeft(2, 3)).toBe(true);
    expect(hasAttemptsLeft(3, 3)).toBe(false);
  });

  it("stays blocked if the count somehow exceeds the limit", () => {
    expect(hasAttemptsLeft(4, 3)).toBe(false);
  });
});

describe("attemptsRemaining", () => {
  it("reports null for unlimited so callers can render it distinctly", () => {
    expect(attemptsRemaining(3, UNLIMITED_ATTEMPTS)).toBeNull();
  });

  it("counts down towards the limit", () => {
    expect(attemptsRemaining(0, 3)).toBe(3);
    expect(attemptsRemaining(2, 3)).toBe(1);
    expect(attemptsRemaining(3, 3)).toBe(0);
  });

  it("never reports a negative remainder", () => {
    expect(attemptsRemaining(9, 3)).toBe(0);
  });
});

describe("describeAttemptLimit", () => {
  it("names the unlimited case", () => {
    expect(describeAttemptLimit(UNLIMITED_ATTEMPTS)).toBe("Unlimited attempts");
  });

  it("uses the singular for a one-time quiz", () => {
    expect(describeAttemptLimit(1)).toBe("Max 1 attempt");
  });

  it("uses the plural beyond one", () => {
    expect(describeAttemptLimit(3)).toBe("Max 3 attempts");
  });
});
