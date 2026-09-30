"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  CalendarPlus,
  ExternalLink,
  MessageSquareWarning,
} from "lucide-react";
import { PageLayout } from "@/components/layout/page-layout";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { useBatch } from "@/features/batches/hooks/use-batches";
import { env } from "@/lib/env";
import { InstructorReviewNotes } from "@/features/course-review/components/instructor-review-notes";
import { CourseWizard, STEP_FOR, type CourseWizardMode, type StepKey } from "./course-wizard";

interface CourseEditorPageProps {
  batchId: string;
  backHref: string;
  backLabel: string;
  mode?: CourseWizardMode;
  classesHref?: string;
  classesLabel?: string;
}

const VALID_STEP_KEYS = Object.keys(STEP_FOR) as StepKey[];

export function CourseEditorPage({
  batchId,
  backHref,
  backLabel,
  mode = "author",
  classesHref,
  classesLabel = "Classes",
}: CourseEditorPageProps) {
  const searchParams = useSearchParams();
  const stepParam = searchParams.get("step");
  const stepKey = VALID_STEP_KEYS.find((k) => k === stepParam) ?? null;
  const initialStep = stepKey !== null ? STEP_FOR[stepKey] : 1;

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
          title="We could not open this course"
          description="It has either been deleted, or it is not assigned to you. Go back to the course list and pick it from there."
          action={
            <Button asChild variant="outline" size="sm">
              <Link href={backHref}>{backLabel}</Link>
            </Button>
          }
        />
      </PageLayout>
    );
  }

  const isPublished = !!batch.publishedAt && batch.isActive;
  const previewHref = `${env.NEXT_PUBLIC_LEARNER_URL}/courses/${batch.slug}?v=${encodeURIComponent(batch.updatedAt)}`;
  const changesRequested =
    batch.reviewState === "CHANGES_REQUESTED" &&
    batch.reviewNotes !== null &&
    batch.reviewNotes.trim() !== "";
  const cohortBack =
    backHref === "/admin/courses" && batch.deliveryMode === "LIVE"
      ? { href: "/admin/courses?delivery=LIVE", label: "Live batches" }
      : backHref === "/admin/courses" && batch.deliveryMode === "HYBRID"
        ? { href: "/admin/courses?delivery=HYBRID", label: "Hybrid batches" }
        : null;

  return (
    <PageLayout
      header={batch.title}
      description={mode === "review" ? "Read-only — you're reviewing this course." : "Edits save as you type."}
      scrollable={false}
      actions={
        <div className="flex items-center gap-2">
          {classesHref && batch.deliveryMode !== "RECORDED" && (
            <Button asChild size="sm" className="h-9 gap-1.5 sm:h-8">
              <Link href={classesHref}>
                <CalendarPlus className="size-3.5 shrink-0" />
                <span className="hidden sm:inline">{classesLabel}</span>
                <span className="sm:hidden">Classes</span>
              </Link>
            </Button>
          )}
          {isPublished && (
            <Button
              asChild
              variant="outline"
              size="sm"
              className="h-9 gap-1.5 sm:h-8"
              title="Opens the live course page with a fresh copy, not a cached one"
            >
              <Link href={previewHref} target="_blank" rel="noreferrer">
                <ExternalLink className="size-3.5 shrink-0" />
                <span className="hidden sm:inline">View course</span>
                <span className="sm:hidden">View</span>
              </Link>
            </Button>
          )}
          <Button asChild variant="outline" size="sm" className="h-9 gap-1.5 sm:h-8">
            <Link href={cohortBack?.href ?? backHref}>
              <ArrowLeft className="size-3.5 shrink-0" />
              <span className="hidden sm:inline">{cohortBack?.label ?? backLabel}</span>
              <span className="sm:hidden">Back</span>
            </Link>
          </Button>
        </div>
      }
    >
      <div className="mx-auto flex w-full max-w-5xl min-h-0 flex-1 flex-col gap-3 sm:gap-4 [&>*]:min-w-0">
        {changesRequested && (
          <div
            role="alert"
            className="rounded-md border border-destructive/30 bg-destructive/10 p-3"
          >
            <p className="flex items-center gap-1.5 text-xs font-medium text-foreground">
              <MessageSquareWarning className="size-3.5 shrink-0 text-destructive" />
              The reviewer asked for changes
            </p>
            <p className="mt-1 whitespace-pre-wrap text-xs text-muted-foreground">
              {batch.reviewNotes}
            </p>
          </div>
        )}
        <InstructorReviewNotes batchId={batchId} />
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-md border border-border bg-card">
          <CourseWizard initialBatch={batch} initialStep={initialStep} mode={mode} />
        </div>
      </div>
    </PageLayout>
  );
}
