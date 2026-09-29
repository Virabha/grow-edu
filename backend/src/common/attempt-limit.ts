export const UNLIMITED_ATTEMPTS = 0;

export function isUnlimitedAttempts(maxAttempts: number): boolean {
  return !Number.isFinite(maxAttempts) || maxAttempts <= UNLIMITED_ATTEMPTS;
}

export function hasAttemptsLeft(used: number, maxAttempts: number): boolean {
  if (isUnlimitedAttempts(maxAttempts)) return true;
  return used < maxAttempts;
}

export function attemptsRemaining(
  used: number,
  maxAttempts: number,
): number | null {
  if (isUnlimitedAttempts(maxAttempts)) return null;
  return Math.max(0, maxAttempts - used);
}

export function describeAttemptLimit(maxAttempts: number): string {
  if (isUnlimitedAttempts(maxAttempts)) return "Unlimited attempts";
  return `Max ${maxAttempts} attempt${maxAttempts === 1 ? "" : "s"}`;
}
