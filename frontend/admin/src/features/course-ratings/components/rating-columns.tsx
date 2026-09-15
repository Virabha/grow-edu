import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import type { DataTableColumn } from "@/components/ui/data-table";
import type { CourseRatingItem, RatingStatus } from "../api";
import { RatingStars } from "./rating-stars";

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function StatusBadge({ status }: { status: RatingStatus }) {
  if (status === "PUBLISHED") {
    return (
      <Badge
        variant="outline"
        className="border-primary/35 bg-primary/10 text-[10px] uppercase tracking-wide text-foreground"
      >
        Published
      </Badge>
    );
  }
  return (
    <Badge
      variant="outline"
      className="border-destructive/35 bg-destructive/10 text-[10px] uppercase tracking-wide text-destructive"
    >
      Hidden
    </Badge>
  );
}

export const RATING_COLUMNS: DataTableColumn<CourseRatingItem>[] = [
  {
    key: "course",
    header: "Course",
    className: "max-w-[11rem] align-top",
    cell: (item) => (
      <div className="min-w-0">
        <Link
          href={`/admin/courses/${item.batchId}/edit`}
          className="line-clamp-2 text-sm font-medium hover:underline"
        >
          {item.batchTitle ?? item.batchId}
        </Link>
      </div>
    ),
  },
  {
    key: "learner",
    header: "Learner",
    className: "max-w-[9rem] align-top",
    cell: (item) => (
      <div className="min-w-0">
        <span className="line-clamp-2 text-sm">
          {item.author?.name ?? "Deleted user"}
        </span>
        {item.author?.email ? (
          <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
            {item.author.email}
          </span>
        ) : null}
      </div>
    ),
  },
  {
    key: "rating",
    header: "Stars",
    className: "align-top",
    cell: (item) => (
      <div className="flex flex-col gap-0.5">
        <RatingStars value={item.rating} />
        <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
          {item.rating}/5
        </span>
      </div>
    ),
  },
  {
    key: "comment",
    header: "Comment",
    className: "min-w-[14rem] max-w-[28rem] align-top",
    cell: (item) => (
      <div className="space-y-1">
        {item.title ? (
          <p className="line-clamp-1 text-sm font-medium">{item.title}</p>
        ) : null}
        {item.body ? (
          <p className="line-clamp-3 text-xs leading-relaxed text-muted-foreground">
            {item.body}
          </p>
        ) : !item.title ? (
          <p className="text-xs text-muted-foreground">No written review</p>
        ) : null}
        {item.instructorReply ? (
          <p className="line-clamp-2 border-l-2 border-primary/40 pl-2 text-[11px] text-muted-foreground">
            <span className="font-medium text-foreground">Reply · </span>
            {item.instructorReply}
          </p>
        ) : null}
        {item.status === "HIDDEN" && item.hiddenReason ? (
          <p className="line-clamp-2 border-l-2 border-destructive/40 pl-2 text-[11px] text-destructive">
            <span className="font-medium">Hidden · </span>
            {item.hiddenReason}
          </p>
        ) : null}
      </div>
    ),
  },
  {
    key: "date",
    header: "Date",
    hideBelow: "lg",
    className: "align-top text-xs text-muted-foreground",
    cell: (item) => formatDate(item.createdAt),
  },
  {
    key: "status",
    header: "Status",
    className: "align-top",
    cell: (item) => <StatusBadge status={item.status} />,
  },
];
