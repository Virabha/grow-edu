"use client";

import { Badge } from "@/components/ui/badge";

import type { ResultOutcome, SubmissionRow } from "../types";

const OUTCOME_LABEL: Record<ResultOutcome, string> = {
  invited: "Invited",
  enrolled: "Enrolled",
  already_enrolled: "Already enrolled",
  already_invited: "Already invited",
  not_a_user: "No account yet",
  invalid: "Invalid address",
};

const OUTCOME_VARIANT: Record<
  ResultOutcome,
  "default" | "secondary" | "destructive" | "outline"
> = {
  invited: "default",
  enrolled: "default",
  already_enrolled: "secondary",
  already_invited: "secondary",
  not_a_user: "outline",
  invalid: "destructive",
};

const OUTCOME_HINT: Partial<Record<ResultOutcome, string>> = {
  already_invited: "A live invitation is already waiting on this address.",
  not_a_user: "No account uses this address — invite it by email instead.",
  invalid: "This is not a valid email address.",
};

export function outcomeLabel(status: ResultOutcome): string {
  return OUTCOME_LABEL[status];
}

export function ResultRows({
  title,
  rows,
  onDismiss,
}: {
  title: string;
  rows: SubmissionRow[];
  onDismiss: () => void;
}) {
  if (rows.length === 0) return null;

  return (
    <div className="rounded-lg border border-border">
      <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          {title}
        </p>
        <button
          type="button"
          onClick={onDismiss}
          className="text-[11px] text-muted-foreground underline-offset-2 hover:underline"
        >
          Dismiss
        </button>
      </div>
      <ul className="divide-y divide-border">
        {rows.map((row) => (
          <li
            key={row.key}
            className="flex items-start justify-between gap-3 px-3 py-2"
          >
            <div className="min-w-0">
              <p className="truncate text-sm">{row.label}</p>
              {OUTCOME_HINT[row.status] && (
                <p className="text-[11px] text-muted-foreground">
                  {OUTCOME_HINT[row.status]}
                </p>
              )}
            </div>
            <Badge variant={OUTCOME_VARIANT[row.status]} className="shrink-0">
              {OUTCOME_LABEL[row.status]}
            </Badge>
          </li>
        ))}
      </ul>
    </div>
  );
}
