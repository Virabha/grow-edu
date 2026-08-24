"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { BookOpen, ExternalLink, Pencil } from "lucide-react";
import { PageLayout } from "@/components/layout/page-layout";
import { PageFilters } from "@/components/layout/page-filters";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import {
  LiveStateBadge,
  ReviewStateBadge,
} from "@/features/course-review/components/review-state-badge";
import { useBatches } from "@/features/batches/hooks/use-batches";
import { formatSchedule } from "@/lib/format";

export default function InstructorCoursesPage() {
  const [search, setSearch] = useState("");

  const { data, isLoading } = useBatches({
    search: search || undefined,
    limit: 100,
  });

  const courses = useMemo(() => data?.data ?? [], [data]);

  return (
    <PageLayout
      scrollable={false}
      className="flex min-h-0 flex-1 flex-col"
      header="My courses"
      description="Courses you teach. Edits save as you type."
      filters={
        <PageFilters
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search your courses…"
        />
      }
    >
      <DataTable
        data={courses}
        columns={[
          {
            key: "course",
            header: "Course",
            cell: (course) => (
              <Link
                href={`/instructor/courses/${course.batchId}/edit`}
                className="font-medium hover:underline"
              >
                {course.title}
              </Link>
            ),
          },
          {
            key: "schedule",
            header: "Schedule",
            hideBelow: "sm",
            cell: (course) => (
              <span className="text-muted-foreground">
                {formatSchedule(course.startDate, course.endDate)}
              </span>
            ),
          },
          {
            key: "review",
            header: "Review",
            hideBelow: "md",
            cell: (course) => (
              <ReviewStateBadge state={course.reviewState} />
            ),
          },
          {
            key: "availability",
            header: "Availability",
            hideBelow: "lg",
            cell: (course) => (
              <LiveStateBadge
                publishedAt={course.publishedAt}
                isActive={course.isActive}
              />
            ),
          },
        ]}
        rowKey={(course) => course.batchId}
        isLoading={isLoading}
        empty={{
          title: "No courses assigned to you yet",
          description:
            "An administrator creates the course and assigns you to it. Once that happens it appears here and you can start building.",
          icon: <BookOpen className="size-6" />,
        }}
        rowActions={(course) => (
          <>
            {course.publishedAt && (
              <Button asChild size="sm" variant="ghost">
                <Link
                  href={`/courses/${course.slug}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <ExternalLink className="size-3.5" />
                </Link>
              </Button>
            )}
            <Button asChild size="sm" variant="outline">
              <Link href={`/instructor/courses/${course.batchId}/edit`}>
                <Pencil className="mr-1.5 size-3.5" />
                Edit
              </Link>
            </Button>
          </>
        )}
      />
    </PageLayout>
  );
}
