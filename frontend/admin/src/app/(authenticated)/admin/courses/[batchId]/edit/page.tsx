"use client";

import { use } from "react";
import { PageLayout } from "@/components/layout/page-layout";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { useBatch } from "@/features/batches/hooks/use-batches";
import { CourseWizard } from "@/features/courses/components/course-wizard";

export default function EditCoursePage(props: {
  params: Promise<{ batchId: string }>;
}) {
  const { batchId } = use(props.params);
  const { data: batch, isLoading } = useBatch(batchId);

  if (isLoading) {
    return (
      <PageLayout header="Loading course…">
        <div className="mx-auto w-full max-w-3xl space-y-3">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      </PageLayout>
    );
  }

  if (!batch) {
    return (
      <PageLayout header="Course not found">
        <EmptyState
          title="Course not found"
          description="This course may have been deleted."
        />
      </PageLayout>
    );
  }

  const isPublished = batch.status === "ONGOING" || batch.status === "UPCOMING";

  return (
    <PageLayout
      subtitle="Courses"
      header={batch.title}
      description="Edit your course content, curriculum, pricing, and publish settings."
      actions={
        <div className="flex items-center gap-2">
          {isPublished && (
            <Button asChild variant="outline" size="sm">
              <Link
                href={`/courses/${batch.slug}`}
                target="_blank"
                rel="noreferrer"
              >
                <ExternalLink className="size-3.5 mr-1.5" />
                View course
              </Link>
            </Button>
          )}
          <Button asChild variant="outline" size="sm">
            <Link href="/admin/batches">
              <ArrowLeft className="size-3.5 mr-1.5" />
              All batches
            </Link>
          </Button>
        </div>
      }
    >
      <div className="mx-auto w-full max-w-3xl rounded-2xl border border-border bg-card shadow-sm">
        <CourseWizard initialBatch={batch} initialStep={1} />
      </div>
    </PageLayout>
  );
}
