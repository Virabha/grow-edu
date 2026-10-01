export const UNLIMITED_ATTEMPTS = 0;

export function isUnlimitedAttempts(maxAttempts: number): boolean {
  return !Number.isFinite(maxAttempts) || maxAttempts <= UNLIMITED_ATTEMPTS;
}

export function effectiveMax(maxAttempts: number, granted = 0): number {
  if (isUnlimitedAttempts(maxAttempts)) return maxAttempts;
  return maxAttempts + granted;
}

export function hasAttemptsLeft(
  used: number,
  maxAttempts: number,
  granted = 0,
): boolean {
  if (isUnlimitedAttempts(maxAttempts)) return true;
  return used < maxAttempts + granted;
}

export function attemptsRemaining(
  used: number,
  maxAttempts: number,
  granted = 0,
): number | null {
  if (isUnlimitedAttempts(maxAttempts)) return null;
  return Math.max(0, maxAttempts + granted - used);
}

export function describeAttemptLimit(maxAttempts: number): string {
  if (isUnlimitedAttempts(maxAttempts)) return "Unlimited attempts";
  return `Max ${maxAttempts} attempt${maxAttempts === 1 ? "" : "s"}`;
}
