"use client";

import Link from "next/link";
import { ArrowLeft, CalendarPlus, ExternalLink } from "lucide-react";
import { PageLayout } from "@/components/layout/page-layout";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { useBatch } from "@/features/batches/hooks/use-batches";
import { InstructorReviewNotes } from "@/features/course-review/components/instructor-review-notes";
import { CourseWizard, type CourseWizardMode } from "./course-wizard";

interface CourseEditorPageProps {
  batchId: string;
  backHref: string;
  backLabel: string;
  mode?: CourseWizardMode;
  classesHref?: string;
}

export function CourseEditorPage({
  batchId,
  backHref,
  backLabel,
  mode = "author",
  classesHref,
}: CourseEditorPageProps) {
  const { data: batch, isLoading } = useBatch(batchId);

  if (isLoading) {
    return (
      <PageLayout header="Loading course…">
        <div className="mx-auto w-full max-w-4xl space-y-3">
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
          description="It may have been deleted, or it may not be yours to open."
        />
      </PageLayout>
    );
  }

  const isPublished = !!batch.publishedAt && batch.isActive;

  return (
    <PageLayout
      header={batch.title}
      description="Edits save as you type."
      scrollable={false}
      actions={
        <div className="flex items-center gap-2">
          {classesHref && (
            <Button asChild size="sm" className="h-9 gap-1.5 sm:h-8">
              <Link href={classesHref}>
                <CalendarPlus className="size-3.5 shrink-0" />
                <span className="hidden sm:inline">Classes</span>
                <span className="sm:hidden">Class</span>
              </Link>
            </Button>
          )}
          {isPublished && (
            <Button asChild variant="outline" size="sm" className="h-9 gap-1.5 sm:h-8">
              <Link
                href={`/courses/${batch.slug}`}
                target="_blank"
                rel="noreferrer"
              >
                <ExternalLink className="size-3.5 shrink-0" />
                <span className="hidden sm:inline">View course</span>
                <span className="sm:hidden">View</span>
              </Link>
            </Button>
          )}
          <Button asChild variant="outline" size="sm" className="h-9 gap-1.5 sm:h-8">
            <Link href={backHref}>
              <ArrowLeft className="size-3.5 shrink-0" />
              <span className="hidden sm:inline">{backLabel}</span>
              <span className="sm:hidden">Back</span>
            </Link>
          </Button>
        </div>
      }
    >
      <div className="mx-auto flex w-full max-w-5xl min-h-0 flex-1 flex-col gap-3 sm:gap-4 [&>*]:min-w-0">
        <InstructorReviewNotes batchId={batchId} />
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-border bg-card">
          <CourseWizard initialBatch={batch} initialStep={1} mode={mode} />
        </div>
      </div>
    </PageLayout>
  );
}
