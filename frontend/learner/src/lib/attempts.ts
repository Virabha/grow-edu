export const UNLIMITED_ATTEMPTS = 0;

export function isUnlimitedAttempts(maxAttempts: number): boolean {
  return Number.isFinite(maxAttempts) ? maxAttempts <= UNLIMITED_ATTEMPTS : true;
}

export function describeAttemptLimit(maxAttempts: number): string {
  if (isUnlimitedAttempts(maxAttempts)) return "unlimited attempts";
  return `max ${maxAttempts} attempt${maxAttempts === 1 ? "" : "s"}`;
}

export function describeAttemptsLeft(
  maxAttempts: number,
  attemptsRemaining: number | null | undefined,
): string {
  if (isUnlimitedAttempts(maxAttempts)) return "Unlimited attempts";
  if (attemptsRemaining === null || attemptsRemaining === undefined) {
    return describeAttemptLimit(maxAttempts);
  }
  if (attemptsRemaining <= 0) return "No attempts remaining";
  return `${attemptsRemaining} of ${maxAttempts} attempt${
    maxAttempts === 1 ? "" : "s"
  } remaining`;
}
