"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { queryKeys } from "@/lib/query-keys";
import { BookOpen, Check, Layers, Rocket, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { batchesApi } from "@/features/batches/api/batches.api";
import { InstructorReviewNotes } from "@/features/course-review/components/instructor-review-notes";
import type { Batch } from "@/features/batches/types";
import type { FileUploadHandle } from "@/components/ui/file-upload";
import { useCourseAutosave } from "../hooks/use-course-autosave";
import {
  isEditableIn,
  readOnlyReasonFor,
  useCourseCapabilities,
  NO_CAPABILITIES,
} from "../hooks/use-course-capabilities";
import { draftFieldError, partitionCourseDraft } from "../lib/draft-schema";
import { useStepValidity } from "../hooks/use-step-validity";
import { AutosaveIndicator } from "./autosave-indicator";
import { ReopenForEditingBanner } from "./reopen-for-editing-banner";
import { ReviewDecisionBar } from "./review-decision-bar";
import { StepBasicInfo } from "./step-basic-info";
import { StepMoreInfo } from "./step-more-info";
import { CurriculumTree } from "./curriculum/curriculum-tree";
import { StepPublish } from "./step-publish";
import { VideoEncodingMonitor } from "./video-encoding-monitor";
import { useCourseReadiness, readinessKeys } from "../hooks/use-course-readiness";
import type { CourseWizardMode } from "../types";

export type { CourseWizardMode } from "../types";

function lifecycleBadge(batch: {
  publishedAt: string | null;
  reviewState: string;
  isActive: boolean;
  status: string;
  visibility: string;
}): {
  label: string;
  className: string;
  title?: string;
} {
  if (batch.publishedAt !== null) {
    if (!batch.isActive) {
      return {
        label: "Published · inactive",
        className:
          "border-destructive/40 bg-destructive/10 text-destructive",
        title:
          "This course is marked published but deactivated, so its public page returns Not found. Reactivate it to make it reachable.",
      };
    }
    if (batch.status === "COMPLETED" || batch.status === "ARCHIVED") {
      return {
        label: "Published · off catalogue",
        className: "border-amber-500/40 bg-amber-500/10 text-amber-700",
        title: `This course is published but its status is ${batch.status.toLowerCase()}, so it is not listed in the catalogue.`,
      };
    }
    if (batch.visibility !== "PUBLIC") {
      return {
        label: "Published · unlisted",
        className: "border-border bg-muted text-muted-foreground",
        title:
          "This course is published but not PUBLIC, so it is reachable only by direct link or by an assigned organisation.",
      };
    }
    return {
      label: "Live",
      className:
        "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
      title: "Published, active and listed — learners can reach it.",
    };
  }
  if (batch.reviewState === "PENDING_REVIEW") {
    return {
      label: "In review",
      className: "border-primary/40 bg-primary/15 text-foreground",
    };
  }
  if (batch.reviewState === "CHANGES_REQUESTED") {
    return {
      label: "Changes requested",
      className: "border-destructive/40 bg-destructive/10 text-destructive",
    };
  }
  if (batch.reviewState === "APPROVED") {
    return {
      label: "Approved",
      className: "border-primary/40 bg-primary/15 text-foreground",
    };
  }
  return {
    label: "Draft",
    className: "border-border bg-muted text-muted-foreground",
  };
}

const STEPS = [
  { id: 1, label: "Basic info", shortLabel: "Basic", icon: BookOpen },
  { id: 2, label: "More info", shortLabel: "More", icon: Sparkles },
  { id: 3, label: "Curriculum", shortLabel: "Items", icon: Layers },
  { id: 4, label: "Publish", shortLabel: "Publish", icon: Rocket },
] as const;

export type StepId = (typeof STEPS)[number]["id"];
export type StepKey = "basic" | "more" | "curriculum" | "publish";

export const STEP_FOR: Record<StepKey, StepId> = {
  basic: 1,
  more: 2,
  curriculum: 3,
  publish: 4,
};

const READINESS_STEP_FOR: Record<StepId, "basic" | "more" | "curriculum" | "publish"> = {
  1: "basic",
  2: "more",
  3: "curriculum",
  4: "publish",
};

interface CourseWizardProps {
  initialBatch: Batch;
  initialStep?: StepId;
  mode?: CourseWizardMode;
}

export function CourseWizard({
  initialBatch,
  initialStep = 1,
  mode = "author",
}: CourseWizardProps) {
  const queryClient = useQueryClient();
  const [batch, setBatch] = useState<Batch>(initialBatch);
  const [step, setStep] = useState<StepId>(initialStep);
  const thumbnailUploadRef = useRef<FileUploadHandle>(null);

  useEffect(() => {
    setBatch(initialBatch);
  }, [initialBatch]);

  const capsQuery = useCourseCapabilities(batch.batchId);
  const capabilities = capsQuery.data ?? NO_CAPABILITIES;
  const reviewEditable = isEditableIn(batch.reviewState);
  const capsKnown = capsQuery.isFetched;
  const canEditContent = capsKnown ? capabilities.canEditContent : reviewEditable;
  const editable = mode === "author" && reviewEditable && canEditContent;

  const save = useCallback(
    async (patch: Record<string, unknown>, version: string | null) => {
      const updated = await batchesApi.update(batch.batchId, {
        ...patch,
        ...(version ? { version } : {}),
      });
      setBatch((current) => ({ ...current, ...updated }));
      return { version: updated.version };
    },
    [batch.batchId],
  );

  const autosave = useCourseAutosave({
    version: batch.version,
    editable,
    readOnlyReason:
      mode === "review"
        ? "Read-only while you review"
        : readOnlyReasonFor(batch.reviewState, batch.publishedAt) ??
          (reviewEditable && capsKnown && !capabilities.canEditContent
            ? "You can view this draft, but your account cannot change it."
            : undefined),
    partition: partitionCourseDraft,
    save,
    onSaved: () => {
      void queryClient.invalidateQueries({
        queryKey: readinessKeys.detail(batch.batchId),
      });
    },
  });

  const validity = useStepValidity();
  const { data: readiness } = useCourseReadiness(batch.batchId);

  const validateStep = useCallback((): boolean => {
    if (mode === "review") return true;
    if (step === 1) {
      return validity.validate({
        title: batch.title.trim() ? draftFieldError("title", batch.title) : "Title is required",
        slug: batch.slug.trim() ? draftFieldError("slug", batch.slug) : "URL slug is required",
        language: batch.language?.trim()
          ? null
          : "Language is required",
      });
    }
    return !validity.hasErrors;
  }, [
    batch.language,
    batch.slug,
    batch.title,
    mode,
    step,
    validity,
  ]);

  const applyLocally = useCallback((patch: Partial<Batch>) => {
    setBatch((current) => ({ ...current, ...patch }));
  }, []);

  const onReloaded = useCallback(() => {
    autosave.reload();
    void queryClient.invalidateQueries({
      queryKey: queryKeys.batches.detail(batch.batchId),
    });
  }, [autosave, queryClient, batch.batchId]);

  const stepProps = useMemo(
    () => ({
      batch,
      editable,
      capabilities,
      autosave,
      applyLocally,
      validity,
      readinessRequirements: readiness?.missing ?? [],
      thumbnailUploadRef,
      mode,
    }),
    [batch, editable, capabilities, autosave, applyLocally, validity, readiness, mode],
  );

  return (
    <div className="flex h-full min-h-0 flex-col">
      <VideoEncodingMonitor />

      <div className="shrink-0 flex flex-col gap-2.5 border-b border-border px-3 py-3 sm:px-4 md:px-5">
        <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
          <nav
            aria-label="Course setup steps"
            className="-mx-1 flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto px-1 scrollbar-hide sm:gap-1"
          >
            {STEPS.map((s, idx) => {
              const Icon = s.icon;
              const stepHasMissing =
                readiness?.missing.some(
                  (r) =>
                    r.blocksSubmission &&
                    r.step === READINESS_STEP_FOR[s.id],
                ) ?? false;
              const isDone = step > s.id && !stepHasMissing;
              const isCurrent = step === s.id;
              return (
                <React.Fragment key={s.id}>
                  {idx > 0 && (
                    <div
                      className={cn(
                        "mx-0.5 hidden h-px w-4 shrink-0 sm:block sm:w-6",
                        isDone || isCurrent ? "bg-primary/40" : "bg-border",
                      )}
                      aria-hidden
                    />
                  )}
                  <button
                    type="button"
                    disabled={
                      mode === "author" && s.id > step && validity.hasErrors
                    }
                    onClick={() => {
                      if (s.id > step && !validateStep()) return;
                      setStep(s.id);
                    }}
                    className={cn(
                      "flex shrink-0 items-center gap-1.5 rounded-lg px-1.5 py-1.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:gap-2 sm:px-2",
                      isCurrent && "bg-muted text-foreground",
                      !isCurrent &&
                        "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                    )}
                    aria-current={isCurrent ? "step" : undefined}
                  >
                    <span
                      className={cn(
                        "flex size-7 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold transition-colors",
                        isDone || isCurrent
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground",
                      )}
                    >
                      {isDone && !isCurrent ? (
                        <Check className="size-3.5" strokeWidth={2.5} />
                      ) : (
                        <Icon className="size-3.5" />
                      )}
                    </span>
                    <span className="truncate text-[10px] font-medium sm:hidden">
                      {s.shortLabel}
                    </span>
                    <span className="hidden truncate text-xs font-medium sm:inline">
                      {s.label}
                    </span>
                  </button>
                </React.Fragment>
              );
            })}
          </nav>

          <div className="flex shrink-0 flex-wrap items-center justify-end gap-x-2 gap-y-1 self-end sm:self-auto">
            {mode === "author" && autosave.status.kind !== "conflict" && (
              <AutosaveIndicator
                compact
                status={autosave.status}
                heldBack={autosave.heldBack}
                onReload={onReloaded}
                onOverwrite={autosave.overwrite}
                onRetry={() => void autosave.flush()}
              />
            )}
            {(() => {
              const { label, className, title } = lifecycleBadge(batch);
              return (
                <Badge variant="outline" className={className} title={title}>
                  {label}
                </Badge>
              );
            })()}
          </div>
        </div>

        {mode === "author" && autosave.status.kind === "conflict" && (
          <AutosaveIndicator
            status={autosave.status}
            heldBack={autosave.heldBack}
            onReload={onReloaded}
            onOverwrite={autosave.overwrite}
            onRetry={() => void autosave.flush()}
          />
        )}
      </div>

      {mode === "author" && !reviewEditable && (
        <div className="shrink-0">
          <ReopenForEditingBanner
            batch={batch}
            onReopened={(updated) => setBatch((c) => ({ ...c, ...updated }))}
          />
        </div>
      )}

      <ScrollArea className="min-h-0 flex-1">
        <div className="min-w-0 space-y-3 p-3 sm:p-4 md:p-5">
          <InstructorReviewNotes
            batchId={batch.batchId}
            onGoToCurriculum={() => setStep(STEP_FOR.curriculum)}
          />
          {step === 1 && <StepBasicInfo {...stepProps} />}
          {step === 2 && <StepMoreInfo {...stepProps} />}
          {step === 3 && (
            <CurriculumTree batchId={batch.batchId} editable={editable} />
          )}
          {step === 4 && (
            <StepPublish
              {...stepProps}
              onGoToStep={(target) => setStep(STEP_FOR[target])}
              onBatchChanged={(updated) => setBatch((c) => ({ ...c, ...updated }))}
            />
          )}
        </div>
      </ScrollArea>

      {mode === "review" ? (
        <div className="shrink-0">
          <ReviewDecisionBar
            batch={batch}
            onDecided={(updated) => setBatch((c) => ({ ...c, ...updated }))}
            onGoToStep={(target) => setStep(STEP_FOR[target])}
          />
        </div>
      ) : null}

      <div className="shrink-0 grid grid-cols-2 gap-2 border-t border-border bg-card px-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-4 md:px-5">
        <Button
          variant="outline"
          className="h-9 w-full"
          disabled={step === 1}
          onClick={() => setStep((s) => Math.max(1, s - 1) as StepId)}
        >
          Back
        </Button>
        <Button
          className="h-9 w-full"
          disabled={step === 4}
          onClick={async () => {
            if (!validateStep()) return;
            if (step === 1 && thumbnailUploadRef.current) {
              try {
                const uploaded = await thumbnailUploadRef.current.flushUpload();
                if (uploaded) {
                  autosave.set({ thumbnail: uploaded.key });
                  applyLocally({ thumbnail: uploaded.key });
                }
              } catch {
                return;
              }
            }
            await autosave.flush();
            setStep((s) => Math.min(4, s + 1) as StepId);
          }}
        >
          Continue
        </Button>
      </div>
    </div>
  );
}
