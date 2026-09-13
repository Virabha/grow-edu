"use client";

import Link from "next/link";
import { useAuthStore } from "@/lib/store/auth-store";
import { useProblems } from "@/lib/hooks/use-coding";
import { cn } from "@/lib/utils";
import {
  catalogContainerClass,
  catalogRailClass,
} from "@/components/catalog/catalog-ui";
import { SectionHeading, TextLink } from "./section-heading";

function difficultyLabel(d: number): string {
  if (d <= 3) return "Easy";
  if (d <= 7) return "Medium";
  return "Hard";
}

export function CodingRail() {
  const user = useAuthStore((s) => s.user);
  const { data: problems = [], isLoading } = useProblems(!!user);

  const featured = problems.slice(0, 6);

  return (
    <section className="bg-background py-5" aria-labelledby="coding-heading">
      <div className={catalogContainerClass}>
        <SectionHeading
          id="coding-heading"
          kicker="Lab"
          title="Coding tests"
          action={<TextLink href="/coding">View all</TextLink>}
        />

        {!user ? (
          <div
            className={cn(
              "flex flex-col items-start justify-between gap-3 rounded-md border border-border bg-card px-3 py-3 sm:flex-row sm:items-center",
              catalogRailClass.course,
            )}
          >
            <div>
              <p className="text-sm font-medium text-foreground">
                Sign in to open the problem set
              </p>
              <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                Guest listing needs a public problems API.
              </p>
            </div>
            <Link
              href="/login?redirect=/coding"
              className="inline-flex h-8 items-center rounded-md bg-code px-3 text-sm font-medium text-code-foreground hover:opacity-90"
            >
              Sign in
            </Link>
          </div>
        ) : isLoading ? (
          <div className="divide-y divide-border overflow-hidden rounded-md border border-border bg-card">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-10 animate-pulse bg-muted/50" />
            ))}
          </div>
        ) : featured.length === 0 ? (
          <p className="text-sm text-muted-foreground">No published problems yet.</p>
        ) : (
          <div
            className={cn(
              "overflow-hidden rounded-md border border-border bg-card",
              catalogRailClass.course,
            )}
          >
            <ul className="divide-y divide-border">
              {featured.map((problem, idx) => (
                <li key={problem.problemId}>
                  <Link
                    href={`/coding/${problem.problemId}`}
                    className="flex items-center gap-3 px-3 py-2 text-sm hover:bg-muted/60"
                  >
                    <span className="w-6 shrink-0 font-mono text-[11px] text-muted-foreground">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="min-w-0 flex-1 truncate font-medium text-foreground">
                      {problem.title}
                    </span>
                    <span className="font-mono text-[11px] text-code">
                      {difficultyLabel(problem.difficulty)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
