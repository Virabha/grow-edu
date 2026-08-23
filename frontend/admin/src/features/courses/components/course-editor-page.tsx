"use client";

import Link from "next/link";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { PageLayout } from "@/components/layout/page-layout";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { useBatch } from "@/features/batches/hooks/use-batches";
import { CourseCertificateCard } from "@/features/certificates/components/course-certificate-card";
import { InstructorReviewNotes } from "@/features/course-review/components/instructor-review-notes";
import { CourseWizard, type CourseWizardMode } from "./course-wizard";

interface CourseEditorPageProps {
  batchId: string;
  backHref: string;
  backLabel: string;
  subtitle: string;
  mode?: CourseWizardMode;
}

export function CourseEditorPage({
  batchId,
  backHref,
  backLabel,
  subtitle,
  mode = "author",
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
      subtitle={subtitle}
      header={batch.title}
      description="Content, curriculum, pricing and publishing. Changes save as you type."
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
            <Link href={backHref}>
              <ArrowLeft className="size-3.5 mr-1.5" />
              {backLabel}
            </Link>
          </Button>
        </div>
      }
    >
      <div className="mx-auto grid w-full max-w-6xl gap-4 [&>*]:min-w-0 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <CourseWizard initialBatch={batch} initialStep={1} mode={mode} />
        </div>
        <div className="space-y-4">
          <CourseCertificateCard
            batchId={batchId}
            currentDesignId={batch.certificateDesignId ?? null}
          />
          <InstructorReviewNotes batchId={batchId} />
        </div>
      </div>
    </PageLayout>
  );
}
