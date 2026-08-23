"use client";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { CourseReviewState } from "@/features/batches/types";
import { REVIEW_STATE_LABELS } from "../types";

const TONE: Record<CourseReviewState, string> = {
  DRAFT: "bg-zinc-100 text-zinc-700 border-zinc-200",
  PENDING_REVIEW: "bg-amber-100 text-amber-800 border-amber-200",
  CHANGES_REQUESTED: "bg-rose-100 text-rose-800 border-rose-200",
  APPROVED: "bg-emerald-100 text-emerald-800 border-emerald-200",
};

export function ReviewStateBadge({
  state,
  className,
}: {
  state: CourseReviewState;
  className?: string;
}) {
  return (
    <Badge
      variant="outline"
      className={cn("font-medium", TONE[state], className)}
    >
      {REVIEW_STATE_LABELS[state]}
    </Badge>
  );
}

export function LiveStateBadge({
  publishedAt,
  isActive,
  className,
}: {
  publishedAt: string | null;
  isActive: boolean;
  className?: string;
}) {
  if (!publishedAt) {
    return (
      <Badge
        variant="outline"
        className={cn("border-zinc-200 bg-zinc-100 text-zinc-600", className)}
      >
        Not published
      </Badge>
    );
  }
  if (!isActive) {
    return (
      <Badge
        variant="outline"
        className={cn("border-orange-200 bg-orange-100 text-orange-800", className)}
      >
        Inactive
      </Badge>
    );
  }
  return (
    <Badge
      variant="outline"
      className={cn("border-emerald-200 bg-emerald-100 text-emerald-800", className)}
    >
      Live
    </Badge>
  );
}
