"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { BookOpen, Layers3, Pencil } from "lucide-react";
import { PageLayout } from "@/components/layout/page-layout";
import { PageFilters } from "@/components/layout/page-filters";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { ReviewStateBadge } from "@/features/course-review/components/review-state-badge";
import { useBatches } from "@/features/batches/hooks/use-batches";
import type { Batch } from "@/features/batches/types";
import { formatSchedule } from "@/lib/format";

type AssignedLearningView = "BATCHES" | "COURSES";

const DELIVERY_LABEL: Record<Batch["deliveryMode"], string> = {
  LIVE: "Live",
  HYBRID: "Hybrid",
  RECORDED: "Recorded",
};

export function belongsInCourseLibrary(batch: Batch): boolean {
  return (
    batch.deliveryMode === "RECORDED" ||
    batch.status === "COMPLETED" ||
    batch.status === "ARCHIVED"
  );
}

export function instructorEditorHref(batch: Batch): string {
  return belongsInCourseLibrary(batch)
    ? `/instructor/courses/${batch.batchId}/edit`
    : `/instructor/batches/${batch.batchId}/edit`;
}

export function AssignedLearningPage({ view }: { view: AssignedLearningView }) {
  const [search, setSearch] = useState("");
  const { data, isLoading } = useBatches({
    search: search || undefined,
    limit: 100,
  });

  const rows = useMemo(
    () =>
      (data?.data ?? []).filter((batch) =>
        view === "COURSES"
          ? belongsInCourseLibrary(batch)
          : !belongsInCourseLibrary(batch),
      ),
    [data, view],
  );

  const batchesView = view === "BATCHES";

  return (
    <PageLayout
      scrollable={false}
      className="flex min-h-0 flex-1 flex-col"
      header={batchesView ? "My batches" : "Course library"}
      description={
        batchesView
          ? "Live and hybrid batches assigned to you. Open one to schedule meetings or streams and add video, text, quizzes, coding questions, and assignments."
          : "Recorded courses and completed batches. Attached class recordings remain organized with the original course content."
      }
      filters={
        <PageFilters
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder={
            batchesView ? "Search your batches…" : "Search your courses…"
          }
        />
      }
    >
      <DataTable
        data={rows}
        columns={[
          {
            key: "title",
            header: batchesView ? "Batch" : "Course",
            cell: (batch) => (
              <Link
                href={instructorEditorHref(batch)}
                className="font-medium hover:underline"
              >
                {batch.title}
              </Link>
            ),
          },
          {
            key: "delivery",
            header: "Delivery",
            hideBelow: "sm",
            cell: (batch) => (
              <Badge variant="outline">
                {DELIVERY_LABEL[batch.deliveryMode]}
              </Badge>
            ),
          },
          {
            key: "schedule",
            header: "Schedule",
            hideBelow: "md",
            cell: (batch) => (
              <span className="text-muted-foreground">
                {formatSchedule(batch.startDate, batch.endDate)}
              </span>
            ),
          },
          {
            key: "status",
            header: "Status",
            cell: (batch) => (
              <Badge
                variant={
                  batch.status === "ONGOING" || batch.status === "COMPLETED"
                    ? "default"
                    : "secondary"
                }
              >
                {batch.status}
              </Badge>
            ),
          },
          {
            key: "review",
            header: "Review",
            hideBelow: "lg",
            cell: (batch) => <ReviewStateBadge state={batch.reviewState} />,
          },
        ]}
        rowKey={(batch) => batch.batchId}
        isLoading={isLoading}
        empty={{
          title: batchesView
            ? "No active batches assigned to you"
            : "No recorded or completed courses yet",
          description: batchesView
            ? "An administrator assigns a batch to you. It will appear here with access to its sessions and full curriculum."
            : "Recorded courses appear here immediately; live batches move here automatically when they are completed.",
          icon: batchesView ? (
            <Layers3 className="size-6" />
          ) : (
            <BookOpen className="size-6" />
          ),
        }}
        rowActions={(batch) => (
          <Button asChild size="sm" variant="outline">
            <Link href={instructorEditorHref(batch)}>
              <Pencil className="mr-1.5 size-3.5" />
              Open
            </Link>
          </Button>
        )}
      />
    </PageLayout>
  );
}
