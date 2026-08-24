"use client";

import { AlertTriangle, Check, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  STEP_LABEL,
  useCourseReadiness,
  type ReadinessStep,
} from "../hooks/use-course-readiness";

interface ReadinessChecklistProps {
  batchId: string;
  onGoToStep?: (step: ReadinessStep) => void;
  className?: string;
}

export function ReadinessChecklist({
  batchId,
  onGoToStep,
  className,
}: ReadinessChecklistProps) {
  const { data, isLoading } = useCourseReadiness(batchId);

  if (isLoading) {
    return (
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Loader2 className="size-3.5 animate-spin" />
        Checking what this course still needs…
      </p>
    );
  }

  if (!data) return null;

  const blocking = data.missing.filter((entry) => entry.blocksSubmission);
  const soft = data.missing.filter((entry) => !entry.blocksSubmission);

  if (data.submittable && data.ready) {
    return (
      <p
        className={cn(
          "flex items-center gap-1.5 text-xs text-primary",
          className,
        )}
      >
        <Check className="size-3.5" />
        Everything this course needs is in place.
      </p>
    );
  }

  if (data.submittable) {
    return (
      <div className={cn("space-y-2", className)}>
        <p className="flex items-center gap-1.5 text-xs font-medium text-primary">
          <Check className="size-3.5" />
          Ready to send for review
        </p>
        {soft.length > 0 && (
          <ul className="space-y-1">
            {soft.map((requirement) => (
              <RequirementRow
                key={`${requirement.field}-${requirement.message}`}
                requirement={requirement}
                onGoToStep={onGoToStep}
              />
            ))}
          </ul>
        )}
      </div>
    );
  }

  return (
    <div className={cn("space-y-2", className)}>
      <p className="flex items-center gap-1.5 text-xs font-medium text-foreground">
        <AlertTriangle className="size-3.5 text-destructive" />
        {blocking.length} thing{blocking.length === 1 ? "" : "s"} still needed
        before review
      </p>

      <ul className="space-y-1">
        {data.missing.map((requirement) => (
          <RequirementRow
            key={`${requirement.field}-${requirement.message}`}
            requirement={requirement}
            onGoToStep={onGoToStep}
          />
        ))}
      </ul>
    </div>
  );
}

function RequirementRow({
  requirement,
  onGoToStep,
}: {
  requirement: {
    field: string;
    step: ReadinessStep;
    message: string;
    blocksSubmission: boolean;
  };
  onGoToStep?: (step: ReadinessStep) => void;
}) {
  return (
    <li className="flex items-start gap-2 text-xs">
      <span
        className={cn(
          "mt-1 size-1.5 shrink-0 rounded-full",
          requirement.blocksSubmission ? "bg-destructive" : "bg-primary",
        )}
        aria-hidden
      />
      <span className="min-w-0 flex-1 text-muted-foreground">
        {requirement.message}
        {!requirement.blocksSubmission && (
          <span className="ml-1 text-[10px] uppercase tracking-wide text-muted-foreground">
            before approval
          </span>
        )}
      </span>
      {onGoToStep && (
        <button
          type="button"
          onClick={() => onGoToStep(requirement.step)}
          className="shrink-0 font-medium text-primary hover:underline"
        >
          {STEP_LABEL[requirement.step]}
        </button>
      )}
    </li>
  );
}
