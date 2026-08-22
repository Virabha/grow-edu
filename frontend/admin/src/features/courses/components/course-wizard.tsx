"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  BookOpen,
  Check,
  DollarSign,
  Layers,
  Rocket,
  Video,
} from "lucide-react";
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

function StepIndicator({
  step,
  current,
  done,
  onClick,
}: {
  step: (typeof STEPS)[number];
  current: boolean;
  done: boolean;
  onClick: () => void;
}) {
  const Icon = step.icon;
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition-colors",
        current
          ? "bg-primary text-primary-foreground"
          : done
            ? "text-foreground hover:bg-muted/60"
            : "text-muted-foreground cursor-default",
      )}
    >
      {done && !current ? (
        <span className="flex size-5 items-center justify-center rounded-full bg-emerald-600 text-white">
          <Check className="size-3" />
        </span>
      ) : (
        <span
          className={cn(
            "flex size-5 items-center justify-center rounded-full text-xs font-semibold",
            current
              ? "bg-primary-foreground/20 text-primary-foreground"
              : "bg-muted text-muted-foreground",
          )}
        >
          {step.id}
        </span>
      )}
      <Icon className="size-3.5" />
      <span className="hidden sm:inline">{step.label}</span>
    </button>
  );
}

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
      <div className="flex flex-wrap gap-1 border-b border-border/60 bg-muted/20 px-4 py-2.5">
        {STEPS.map((s) => (
          <StepIndicator
            key={s.id}
            step={s}
            current={step === s.id}
            done={step > s.id || (!!batch && s.id < step)}
            onClick={() => goTo(s.id)}
          />
        ))}
        {batch && (
          <div className="ml-auto flex items-center gap-2">
            <Badge variant="outline" className="text-[10px] font-mono">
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

      <div className="p-5">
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
          <div className="text-center py-8">
            <p className="text-muted-foreground text-sm">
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
