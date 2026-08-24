"use client";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { CourseReviewState } from "@/features/batches/types";
import { REVIEW_STATE_LABELS } from "../types";

const TONE: Record<CourseReviewState, string> = {
  DRAFT: "border-border bg-muted text-muted-foreground",
  PENDING_REVIEW: "border-primary/30 bg-primary/10 text-foreground",
  CHANGES_REQUESTED: "border-destructive/30 bg-destructive/10 text-destructive",
  APPROVED: "border-primary/40 bg-primary/15 text-foreground",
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
        className={cn("border-border bg-muted text-muted-foreground", className)}
      >
        Not published
      </Badge>
    );
  }
  if (!isActive) {
    return (
      <Badge
        variant="outline"
        className={cn(
          "border-destructive/30 bg-destructive/10 text-destructive",
          className,
        )}
      >
        Inactive
      </Badge>
    );
  }
  return (
    <Badge
      variant="outline"
      className={cn("border-primary/40 bg-primary/15 text-foreground", className)}
    >
      Live
    </Badge>
  );
}
