"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import type { CourseReviewState } from "@/features/batches/types";

export interface CourseCapabilities {
  canEditContent: boolean;
  canEditCommercials: boolean;
  canReview: boolean;
  canPublish: boolean;
  canAssignInstructors: boolean;
}

export const NO_CAPABILITIES: CourseCapabilities = {
  canEditContent: false,
  canEditCommercials: false,
  canReview: false,
  canPublish: false,
  canAssignInstructors: false,
};

export function useCourseCapabilities(batchId: string | null) {
  return useQuery({
    queryKey: ["courses", "capabilities", batchId],
    queryFn: () =>
      apiClient
        .get<CourseCapabilities>(`/batches/${batchId}/capabilities`)
        .then((r) => r.data),
    enabled: !!batchId,
    staleTime: 60_000,
  });
}

export function isEditableIn(reviewState: CourseReviewState): boolean {
  return reviewState === "DRAFT" || reviewState === "CHANGES_REQUESTED";
}

export function readOnlyReasonFor(
  reviewState: CourseReviewState,
  publishedAt?: string | null,
): string | undefined {
  if (reviewState === "PENDING_REVIEW") {
    return "Locked while under review";
  }
  if (reviewState === "APPROVED") {
    return publishedAt
      ? "Approved and visible to learners"
      : "Approved — not yet visible to learners until published";
  }
  return undefined;
}
