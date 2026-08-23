"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import {
  BookOpen,
  Check,
  DollarSign,
  Layers,
  Rocket,
  Video,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/lib/store/auth-store";
import type { Batch } from "@/features/batches/types";
import { StepDetails } from "./step-details";
import { StepCurriculum } from "./step-curriculum";
import { StepVideos } from "./step-videos";
import { StepPricing } from "./step-pricing";
import { StepPublish } from "./step-publish";

const STEPS = [
  { id: 1, label: "Details", icon: BookOpen },
  { id: 2, label: "Curriculum", icon: Layers },
  { id: 3, label: "Videos", icon: Video },
  { id: 4, label: "Pricing", icon: DollarSign },
  { id: 5, label: "Publish", icon: Rocket },
] as const;

type StepId = (typeof STEPS)[number]["id"];

interface CourseWizardProps {
  initialBatch?: Batch | null;
  initialStep?: StepId;
}

export function CourseWizard({
  initialBatch = null,
  initialStep = 1,
}: CourseWizardProps) {
  const router = useRouter();
  const { user } = useAuthStore();
  const isAdmin = user?.role === "PLATFORM_ADMIN";

  const [batch, setBatch] = useState<Batch | null>(initialBatch);
  const [step, setStep] = useState<StepId>(initialBatch ? initialStep : 1);

  useEffect(() => {
    if (initialBatch) setBatch(initialBatch);
  }, [initialBatch]);

  const canNavigateTo = useCallback(
    (target: StepId): boolean => {
      if (target === 1) return true;
      return !!batch;
    },
    [batch],
  );

  const handleCreated = useCallback(
    (created: Batch) => {
      setBatch(created);
      if (!batch) {
        router.replace(`/admin/courses/${created.batchId}/edit`);
      }
    },
    [batch, router],
  );

  const handleUpdated = useCallback((updated: Batch) => {
    setBatch(updated);
  }, []);

  const goTo = useCallback(
    (target: StepId) => {
      if (canNavigateTo(target)) setStep(target);
    },
    [canNavigateTo],
  );

  const next = useCallback(
    () => setStep((s) => Math.min(5, s + 1) as StepId),
    [],
  );
  const prev = useCallback(
    () => setStep((s) => Math.max(1, s - 1) as StepId),
    [],
  );

  return (
    <div className="flex flex-col gap-0">
      <div className="flex items-center gap-0 border-b border-border/60 bg-muted/10 px-5 py-4">
        {STEPS.map((s, idx) => {
          const isDone = step > s.id;
          const isCurrent = step === s.id;
          const canNavigate = canNavigateTo(s.id);
          return (
            <React.Fragment key={s.id}>
              <button
                type="button"
                onClick={() => goTo(s.id)}
                disabled={!canNavigate}
                className="group flex flex-col items-center gap-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                aria-current={isCurrent ? "step" : undefined}
                aria-label={s.label}
              >
                <span
                  className={cn(
                    "flex size-8 items-center justify-center rounded-full border-2 text-xs font-semibold transition-all duration-200",
                    isDone &&
                      "border-primary bg-primary text-primary-foreground",
                    isCurrent &&
                      "border-primary bg-primary text-primary-foreground shadow-[0_0_0_3px_oklch(0.58_0.13_72_/_0.18)]",
                    !isDone &&
                      !isCurrent &&
                      canNavigate &&
                      "border-border text-muted-foreground group-hover:border-primary/60 group-hover:text-primary",
                    !canNavigate &&
                      "cursor-default border-muted text-muted-foreground/40",
                  )}
                >
                  {isDone && !isCurrent ? (
                    <Check className="size-3.5" />
                  ) : (
                    <span>{s.id}</span>
                  )}
                </span>
                <span
                  className={cn(
                    "hidden text-[10px] font-medium whitespace-nowrap sm:block",
                    isCurrent && "text-primary",
                    isDone && !isCurrent && "text-muted-foreground",
                    !isDone && !isCurrent && canNavigate && "text-muted-foreground",
                    !canNavigate && "text-muted-foreground/40",
                  )}
                >
                  {s.label}
                </span>
              </button>
              {idx < STEPS.length - 1 && (
                <div
                  className={cn(
                    "mx-1.5 h-px flex-1 transition-colors duration-300",
                    step > s.id ? "bg-primary/50" : "bg-border",
                  )}
                  aria-hidden
                />
              )}
            </React.Fragment>
          );
        })}
        {batch && (
          <div className="ml-4 flex shrink-0 items-center gap-2">
            <Badge variant="outline" className="font-mono text-[10px]">
              {batch.batchId.slice(0, 8)}
            </Badge>
            <Badge
              className={
                batch.status === "ONGOING" || batch.status === "UPCOMING"
                  ? "bg-emerald-600"
                  : "bg-zinc-500"
              }
            >
              {batch.status}
            </Badge>
          </div>
        )}
      </div>

      <div className="p-6">
        {step === 1 && (
          <StepDetails
            batch={batch}
            onCreated={handleCreated}
            onNext={next}
          />
        )}

        {step === 2 && batch && (
          <StepCurriculum batchId={batch.batchId} onPrev={prev} onNext={next} />
        )}

        {step === 3 && batch && (
          <StepVideos batchId={batch.batchId} onPrev={prev} onNext={next} />
        )}

        {step === 4 && batch && (
          <StepPricing
            batch={batch}
            onUpdated={handleUpdated}
            onPrev={prev}
            onNext={next}
          />
        )}

        {step === 5 && batch && (
          <StepPublish
            batch={batch}
            isAdmin={isAdmin}
            onUpdated={handleUpdated}
            onPrev={prev}
          />
        )}

        {!batch && step > 1 && (
          <div className="py-8 text-center">
            <p className="text-sm text-muted-foreground">
              Complete Step 1 first to unlock this step.
            </p>
            <Button
              variant="outline"
              className="mt-3"
              onClick={() => setStep(1)}
            >
              Go to Details
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
