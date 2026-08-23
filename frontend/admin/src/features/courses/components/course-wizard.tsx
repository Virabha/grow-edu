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
    <div className="flex flex-col">
      <div className="flex items-center gap-3 border-b border-border px-4 py-3 sm:px-6">
        <nav
          aria-label="Course setup steps"
          className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto scrollbar-hide"
        >
          {STEPS.map((s, idx) => {
            const Icon = s.icon;
            const isDone = step > s.id;
            const isCurrent = step === s.id;
            const canNavigate = canNavigateTo(s.id);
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
                  onClick={() => goTo(s.id)}
                  disabled={!canNavigate}
                  className={cn(
                    "flex shrink-0 items-center gap-2 rounded-lg px-2 py-1.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    isCurrent && "bg-muted text-foreground",
                    !isCurrent &&
                      canNavigate &&
                      "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                    !canNavigate && "cursor-default text-muted-foreground/40",
                  )}
                  aria-current={isCurrent ? "step" : undefined}
                  aria-label={s.label}
                >
                  <span
                    className={cn(
                      "flex size-7 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold transition-colors",
                      isDone &&
                        "bg-primary text-primary-foreground",
                      isCurrent &&
                        !isDone &&
                        "bg-primary text-primary-foreground",
                      !isDone &&
                        !isCurrent &&
                        canNavigate &&
                        "bg-muted text-muted-foreground",
                      !canNavigate && "bg-muted/50 text-muted-foreground/40",
                    )}
                  >
                    {isDone && !isCurrent ? (
                      <Check className="size-3.5" strokeWidth={2.5} />
                    ) : (
                      <Icon className="size-3.5" />
                    )}
                  </span>
                  <span
                    className={cn(
                      "hidden text-xs font-medium sm:inline",
                      isCurrent && "text-foreground",
                    )}
                  >
                    {s.label}
                  </span>
                </button>
              </React.Fragment>
            );
          })}
        </nav>

        {batch && (
          <div className="flex shrink-0 items-center gap-1.5">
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

      <div className="p-4 sm:p-6">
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
          <div className="py-10 text-center">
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
