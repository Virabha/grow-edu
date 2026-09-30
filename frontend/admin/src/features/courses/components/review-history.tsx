"use client";

import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDateTime } from "@/lib/format";
import { useReviewHistory } from "@/features/course-review/hooks/use-course-review";
import { REVIEW_EVENT_LABELS, type ReviewEvent } from "@/features/course-review/types";

const ROLE_LABELS: Record<string, string> = {
  PLATFORM_ADMIN: "admin",
  INSTRUCTOR: "instructor",
};

function eventColorClass(event: ReviewEvent): string {
  if (event === "APPROVED" || event === "PUBLISHED") {
    return "border-emerald-200 bg-emerald-50/60";
  }
  if (event === "CHANGES_REQUESTED") {
    return "border-amber-200 bg-amber-50/60";
  }
  if (event === "SUBMITTED") {
    return "border-primary/30 bg-primary/10";
  }
  return "border-border bg-muted/40";
}

interface ReviewHistoryProps {
  batchId: string;
}

export function ReviewHistory({ batchId }: ReviewHistoryProps) {
  const { data, isLoading } = useReviewHistory(batchId);

  if (isLoading) {
    return (
      <div className="space-y-2">
        <Skeleton className="h-10 w-full rounded-md" />
        <Skeleton className="h-10 w-full rounded-md" />
      </div>
    );
  }

  const events = data ?? [];

  if (events.length === 0) {
    return (
      <p className="text-xs text-muted-foreground">
        Nothing yet. Every submission, decision and publish lands here once this
        course has been sent for review.
      </p>
    );
  }

  return (
    <ul className="space-y-2">
      {events.map((entry) => {
        const label =
          REVIEW_EVENT_LABELS[entry.event] ??
          entry.event.toLowerCase().replace(/_/g, " ");
        const roleLabel = entry.actorRole
          ? (ROLE_LABELS[entry.actorRole] ?? entry.actorRole.toLowerCase())
          : null;
        return (
          <li
            key={entry.reviewEventId}
            className={cn(
              "rounded-md border px-2.5 py-2 text-xs",
              eventColorClass(entry.event),
            )}
          >
            <div className="flex items-baseline justify-between gap-2">
              <p className="font-medium text-foreground">
                {entry.actorName ?? "Someone"}
                {roleLabel && (
                  <span className="ml-1 font-normal text-muted-foreground">
                    ({roleLabel})
                  </span>
                )}{" "}
                <span className="font-normal">{label}</span>
              </p>
              <time
                dateTime={entry.createdAt}
                className="shrink-0 text-[11px] text-muted-foreground"
              >
                {formatDateTime(entry.createdAt)}
              </time>
            </div>
            {entry.notes && (
              <p className="mt-1 whitespace-pre-wrap text-muted-foreground">
                {entry.notes}
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
}
