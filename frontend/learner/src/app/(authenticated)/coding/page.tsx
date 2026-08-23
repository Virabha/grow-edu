"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Circle, Code2, Lock } from "lucide-react";
import { toast } from "sonner";
import { PageLayout } from "@/components/layout/page-layout";
import { cn } from "@/lib/utils";
import { useProblems } from "@/lib/hooks/use-coding";
import { getApiError } from "@/lib/api/errors";
import type { ProblemKind } from "@/lib/api/services/coding";

type DifficultyBand = "ALL" | "EASY" | "MEDIUM" | "HARD";

const BAND_LABELS: Record<DifficultyBand, string> = {
  ALL: "All difficulties",
  EASY: "Easy (1–3)",
  MEDIUM: "Medium (4–7)",
  HARD: "Hard (8–10)",
};

const DIFFICULTY_BANDS: DifficultyBand[] = ["ALL", "EASY", "MEDIUM", "HARD"];

function difficultyLabel(d: number): string {
  if (d <= 3) return `Easy · ${d}`;
  if (d <= 7) return `Medium · ${d}`;
  return `Hard · ${d}`;
}

function difficultyClass(d: number): string {
  if (d <= 3) return "bg-emerald-100 text-emerald-800 border-emerald-200";
  if (d <= 7) return "bg-amber-100 text-amber-800 border-amber-200";
  return "bg-red-100 text-red-800 border-red-200";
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
    <div className="divide-y divide-border overflow-hidden rounded-xl border border-border">
      {Array.from({ length: 5 }, (_, i) => (
        <div key={i} className="flex animate-pulse items-center gap-4 px-4 py-3.5">
          <div className="h-4 w-7 rounded bg-muted" />
          <div className="size-4 shrink-0 rounded-full bg-muted" />
          <div className="h-4 flex-1 rounded bg-muted" />
          <div className="h-5 w-16 rounded-full bg-muted" />
          <div className="h-4 w-20 rounded bg-muted" />
        </div>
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
      description="Sharpen your frontend skills with real-world coding challenges."
    >
      <div className="flex flex-wrap items-center gap-2">
        {DIFFICULTY_BANDS.map((b) => (
          <button
            key={b}
            type="button"
            onClick={() => setBand(b)}
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
              band === b
                ? "border-primary bg-primary/10 text-primary"
                : "border-border text-muted-foreground hover:border-primary/40 hover:text-foreground",
            )}
          >
            {BAND_LABELS[b]}
          </button>
        ))}
      </div>

      {isLoading ? (
        <ProblemListSkeleton />
      ) : filtered.length === 0 ? (
        <p className="py-12 text-center text-sm text-muted-foreground">
          No problems match the selected filter.
        </p>
      ) : (
        <div className="divide-y divide-border overflow-hidden rounded-xl border border-border">
          {filtered.map((problem, idx) => {
            const isFrontend = problem.kind === "FRONTEND";
            const rowContent = (
              <div
                className={cn(
                  "flex items-center gap-4 px-4 py-3.5 transition-colors",
                  isFrontend ? "hover:bg-muted/30" : "opacity-60",
                )}
              >
                <span className="w-7 shrink-0 text-sm tabular-nums text-muted-foreground">
                  {idx + 1}
                </span>
                <Circle className="size-4 shrink-0 text-muted-foreground/40" />
                <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
                  {problem.title}
                </span>
                <span
                  className={cn(
                    "inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-xs font-medium",
                    difficultyClass(problem.difficulty),
                  )}
                >
                  {difficultyLabel(problem.difficulty)}
                </span>
                <KindIndicator kind={problem.kind} />
              </div>
            );

            if (!isFrontend) {
              return <div key={problem.problemId}>{rowContent}</div>;
            }

            return (
              <Link
                key={problem.problemId}
                href={`/coding/${problem.problemId}`}
                className="block"
              >
                {rowContent}
              </Link>
            );
          })}
        </div>
      )}
    </PageLayout>
  );
}
