"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { BookOpen, ExternalLink, Pencil } from "lucide-react";
import { PageLayout } from "@/components/layout/page-layout";
import { PageFilters } from "@/components/layout/page-filters";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DataTableSkeleton } from "@/components/ui/data-table-skeleton";
import { EmptyState } from "@/components/ui/empty-state";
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
      subtitle="Teaching"
      header="My courses"
      description="Courses you are assigned to. Everything saves as you type."
      filters={
        <PageFilters
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search your courses…"
        />
      }
    >
      {isLoading ? (
        <DataTableSkeleton columnCount={5} />
      ) : courses.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="size-6" />}
          title="No courses assigned to you yet"
          description="An administrator creates the course and assigns you to it. Once that happens it appears here and you can start building."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Course</TableHead>
                <TableHead className="hidden sm:table-cell">Schedule</TableHead>
                <TableHead className="hidden md:table-cell">Review</TableHead>
                <TableHead className="hidden lg:table-cell">
                  Availability
                </TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {courses.map((course) => (
                <TableRow key={course.batchId}>
                  <TableCell className="font-medium">
                    <Link
                      href={`/instructor/courses/${course.batchId}/edit`}
                      className="hover:underline"
                    >
                      {course.title}
                    </Link>
                  </TableCell>
                  <TableCell className="hidden text-muted-foreground sm:table-cell">
                    {formatSchedule(course.startDate, course.endDate)}
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    <ReviewStateBadge state={course.reviewState} />
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">
                    <LiveStateBadge
                      publishedAt={course.publishedAt}
                      isActive={course.isActive}
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1.5">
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
                        <Link
                          href={`/instructor/courses/${course.batchId}/edit`}
                        >
                          <Pencil className="mr-1.5 size-3.5" />
                          Edit
                        </Link>
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </PageLayout>
  );
}
