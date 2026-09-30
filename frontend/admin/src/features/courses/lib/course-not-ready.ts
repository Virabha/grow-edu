import type { MissingRequirement } from "../hooks/use-course-readiness";

/** Extract actionable checklist items from a COURSE_NOT_READY API error. */
export function missingRequirementsFromError(
  error: unknown,
): MissingRequirement[] {
  if (typeof error !== "object" || error === null) return [];
  const data = (error as { response?: { data?: unknown } }).response?.data;
  if (typeof data !== "object" || data === null) return [];
  const missing = (data as { missing?: unknown }).missing;
  if (!Array.isArray(missing)) return [];

  return missing.flatMap((entry) => {
    if (typeof entry !== "object" || entry === null) return [];
    const row = entry as Record<string, unknown>;
    if (typeof row.message !== "string" || row.message.trim() === "") return [];
    return [
      {
        field: typeof row.field === "string" ? row.field : "unknown",
        step:
          row.step === "basic" ||
          row.step === "more" ||
          row.step === "curriculum" ||
          row.step === "publish"
            ? row.step
            : "publish",
        message: row.message,
        blocksSubmission: row.blocksSubmission !== false,
      },
    ];
  });
}

export function apiErrorCode(error: unknown): string | null {
  if (typeof error !== "object" || error === null) return null;
  const data = (error as { response?: { data?: unknown } }).response?.data;
  if (typeof data !== "object" || data === null) return null;
  const code = (data as { code?: unknown }).code;
  return typeof code === "string" ? code : null;
}

export function courseNotReadyToastMessage(
  error: unknown,
  fallback: string,
): string {
  const missing = missingRequirementsFromError(error);
  if (missing.length === 0) return fallback;
  return missing.map((entry) => entry.message).join(" · ");
}
