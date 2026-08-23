import { ConflictException } from "@nestjs/common";

export const STALE_VERSION = "STALE_VERSION";
export const LOCKED_FOR_REVIEW = "LOCKED_FOR_REVIEW";
export const LOCKED_PUBLISHED = "LOCKED_PUBLISHED";
export const NOT_REOPENABLE = "NOT_REOPENABLE";

type ReviewState = "DRAFT" | "PENDING_REVIEW" | "CHANGES_REQUESTED" | "APPROVED";

export function versionOf(updatedAt: Date | null | undefined): string {
  return updatedAt ? updatedAt.toISOString() : "";
}

export function assertVersionMatches(
  expected: string | undefined,
  actual: Date | null | undefined,
): void {
  if (expected === undefined) return;
  const current = versionOf(actual);
  if (expected === current) return;

  throw new ConflictException({
    code: STALE_VERSION,
    message:
      "Someone else changed this course since you loaded it. " +
      "Reload to see their changes, or overwrite them.",
    currentVersion: current,
  });
}

const ALWAYS_EDITABLE_FIELDS = new Set(["certificateDesignId", "version"]);

export function isCertificateOnlyChange(payload: object): boolean {
  const keys = Object.keys(payload).filter(
    (key) => (payload as Record<string, unknown>)[key] !== undefined,
  );
  if (keys.length === 0) return false;
  return keys.every((key) => ALWAYS_EDITABLE_FIELDS.has(key));
}

export function assertEditableInReviewState(reviewState: ReviewState): void {
  if (reviewState === "DRAFT" || reviewState === "CHANGES_REQUESTED") return;

  if (reviewState === "PENDING_REVIEW") {
    throw new ConflictException({
      code: LOCKED_FOR_REVIEW,
      message:
        "This course is locked while it is under review. " +
        "Withdraw the submission to keep editing.",
    });
  }

  throw new ConflictException({
    code: LOCKED_PUBLISHED,
    message:
      "This course is approved and visible to learners. " +
      "Reopen it for editing to make changes.",
  });
}

export function assertReopenable(reviewState: ReviewState): void {
  if (reviewState === "APPROVED") return;

  throw new ConflictException({
    code: NOT_REOPENABLE,
    message: "Only an approved course can be reopened for editing.",
  });
}
