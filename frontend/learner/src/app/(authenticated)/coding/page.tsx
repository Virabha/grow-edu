"use client";

import { useEffect, useState } from "react";
import { Circle, Code2, Lock } from "lucide-react";
import { toast } from "sonner";
import { FilterChips } from "@/components/layout/filter-bar";
import { PageLayout } from "@/components/layout/page-layout";
import { EmptyState } from "@/components/ui/empty-state";
import { ListRow } from "@/components/ui/list-row";
import { cn } from "@/lib/utils";
import { useProblems } from "@/lib/hooks/use-coding";
import { getApiError } from "@/lib/api/errors";
import type { ProblemKind } from "@/lib/api/services/coding";

type DifficultyBand = "ALL" | "EASY" | "MEDIUM" | "HARD";

const BAND_OPTIONS = [
  { value: "ALL" as const, label: "All difficulties" },
  { value: "EASY" as const, label: "Easy (1–3)" },
  { value: "MEDIUM" as const, label: "Medium (4–7)" },
  { value: "HARD" as const, label: "Hard (8–10)" },
];

function difficultyLabel(d: number): string {
  if (d <= 3) return `Easy · ${d}`;
  if (d <= 7) return `Medium · ${d}`;
  return `Hard · ${d}`;
}

function difficultyClass(d: number): string {
  if (d <= 3) return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300";
  if (d <= 7) return "bg-amber-500/15 text-amber-800 dark:text-amber-300";
  return "bg-red-500/15 text-red-700 dark:text-red-300";
}

function inBand(difficulty: number, band: DifficultyBand): boolean {
  if (band === "ALL") return true;
  if (band === "EASY") return difficulty <= 3;
  if (band === "MEDIUM") return difficulty >= 4 && difficulty <= 7;
  return difficulty >= 8;
}

function KindIndicator({ kind }: { kind: ProblemKind }) {
  if (kind === "FRONTEND") {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
        <Code2 className="size-3" />
        Frontend
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
      <Lock className="size-3" />
      Coming soon
    </span>
  );
}

function ProblemListSkeleton() {
  return (
    <div className="space-y-2">
      {Array.from({ length: 5 }, (_, i) => (
        <div key={i} className="h-14 animate-pulse rounded-md bg-muted" />
      ))}
    </div>
  );
}

export default function CodingPage() {
  const [band, setBand] = useState<DifficultyBand>("ALL");

  const { data: problems = [], isLoading, error } = useProblems();

  useEffect(() => {
    if (error) {
      toast.error(getApiError(error).message);
    }
  }, [error]);

  const filtered = problems.filter((p) => inBand(p.difficulty, band));

  return (
    <PageLayout
      subtitle="Practice"
      header="Coding problems"
      description="Run tests in a split editor. Start a problem, submit when it passes."
      toolbar={
        <FilterChips
          options={BAND_OPTIONS}
          value={band}
          onChange={setBand}
          aria-label="Difficulty"
        />
      }
    >
      {isLoading ? (
        <ProblemListSkeleton />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No problems match the selected filter"
          description="Try another difficulty band."
          icon={<Code2 />}
          action={
            band !== "ALL"
              ? { label: "Show all", onClick: () => setBand("ALL") }
              : undefined
          }
        />
      ) : (
        <ul className="space-y-2">
          {filtered.map((problem, idx) => {
            const isFrontend = problem.kind === "FRONTEND";
            return (
              <li key={problem.problemId}>
                <ListRow
                  href={isFrontend ? `/coding/${problem.problemId}` : undefined}
                  disabled={!isFrontend}
                  leading={
                    <span className="w-6 shrink-0 font-mono text-xs tabular-nums text-muted-foreground sm:w-7">
                      {idx + 1}
                    </span>
                  }
                  media={<Circle className="size-4 shrink-0 text-muted-foreground/40" />}
                  title={problem.title}
                  trailing={
                    <span className="flex shrink-0 items-center gap-2">
                      <span
                        className={cn(
                          "inline-flex items-center rounded-md px-2 py-0.5 font-mono text-[11px] font-medium",
                          difficultyClass(problem.difficulty),
                        )}
                      >
                        {difficultyLabel(problem.difficulty)}
                      </span>
                      <span className="hidden sm:inline">
                        <KindIndicator kind={problem.kind} />
                      </span>
                    </span>
                  }
                />
              </li>
            );
          })}
        </ul>
      )}
    </PageLayout>
  );
}
