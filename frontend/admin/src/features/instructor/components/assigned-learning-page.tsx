"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  CalendarClock,
  Pencil,
  Plus,
} from "lucide-react";
import { PageLayout } from "@/components/layout/page-layout";
import { PageFilters } from "@/components/layout/page-filters";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ReviewStateBadge } from "@/features/course-review/components/review-state-badge";
import { useBatches } from "@/features/batches/hooks/use-batches";
import type { Batch, BatchDeliveryMode } from "@/features/batches/types";
import { formatSchedule } from "@/lib/format";

type DeliveryFilter = "ALL" | BatchDeliveryMode;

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

export function AssignedLearningPage() {
  const [search, setSearch] = useState("");
  const [deliveryFilter, setDeliveryFilter] = useState<DeliveryFilter>("ALL");

  const trimmedSearch = search.trim();
  const { data, isLoading } = useBatches({
    search: trimmedSearch === "" ? undefined : trimmedSearch,
    limit: 100,
  });

  const rows = useMemo(
    () =>
      (data?.data ?? []).filter((batch) =>
        deliveryFilter === "ALL" ? true : batch.deliveryMode === deliveryFilter,
      ),
    [data, deliveryFilter],
  );

  return (
    <PageLayout
      scrollable={false}
      className="flex min-h-0 flex-1 flex-col"
      header="Courses"
      description="All courses and batches assigned to you. Use the delivery filter to narrow by type, or create a new recorded course."
      actions={
        <Button asChild size="sm" className="h-9 gap-1.5 sm:h-8">
          <Link href="/instructor/courses/new">
            <Plus className="size-3.5" />
            Create course
          </Link>
        </Button>
      }
      filters={
        <PageFilters
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search courses…"
          activeCount={deliveryFilter !== "ALL" ? 1 : 0}
        >
          <Select
            value={deliveryFilter}
            onValueChange={(v) => setDeliveryFilter(v as DeliveryFilter)}
          >
            <SelectTrigger className="w-full text-xs">
              <SelectValue placeholder="Delivery" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Any delivery</SelectItem>
              <SelectItem value="RECORDED">Recorded, self-paced</SelectItem>
              <SelectItem value="LIVE">Live cohort</SelectItem>
              <SelectItem value="HYBRID">Hybrid</SelectItem>
            </SelectContent>
          </Select>
        </PageFilters>
      }
    >
      <DataTable
        data={rows}
        columns={[
          {
            key: "title",
            header: "Course",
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
          title: "No courses assigned to you",
          description:
            "Create a recorded course directly, or an administrator will assign a live batch to you.",
          icon: <BookOpen className="size-6" />,
        }}
        rowActions={(batch) => (
          <div className="flex flex-wrap items-center justify-end gap-1.5">
            {batch.deliveryMode !== "RECORDED" && (
              <Button asChild size="sm">
                <Link href={`/instructor/classes?batchId=${batch.batchId}`}>
                  <CalendarClock className="size-3.5" />
                  Classes
                </Link>
              </Button>
            )}
            <Button asChild size="sm" variant="outline">
              <Link href={instructorEditorHref(batch)}>
                <Pencil className="size-3.5" />
                Open
              </Link>
            </Button>
          </div>
        )}
      />
    </PageLayout>
  );
}
