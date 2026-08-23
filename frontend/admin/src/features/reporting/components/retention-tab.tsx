"use client";
import { Skeleton } from "@/components/ui/skeleton";
import { useRetention } from "../hooks/use-reporting";
import type { RetentionCohortRow } from "../types";

function buildGrid(rows: RetentionCohortRow[]): {
  months: string[];
  offsets: number[];
  cells: Map<string, number>;
} {
  const monthSet = new Set<string>();
  const offsetSet = new Set<number>();
  const cells = new Map<string, number>();

  for (const row of rows) {
    monthSet.add(row.cohortMonth);
    offsetSet.add(row.periodOffset);
    const key = `${row.cohortMonth}:${row.periodOffset}`;
    const existing = cells.get(key) ?? 0;
    cells.set(key, existing + row.activeCount);
  }

  const months = Array.from(monthSet).sort();
  const offsets = Array.from(offsetSet).sort((a, b) => a - b);

  return { months, offsets, cells };
}

function heatColor(value: number, max: number): string {
  if (max === 0) return "bg-muted";
  const intensity = value / max;
  if (intensity >= 0.75) return "bg-primary/80 text-primary-foreground";
  if (intensity >= 0.5) return "bg-primary/50 text-foreground";
  if (intensity >= 0.25) return "bg-primary/25 text-foreground";
  return "bg-primary/10 text-muted-foreground";
}

export function RetentionTab() {
  const { data: rows, isLoading, isError } = useRetention();

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-border bg-card p-5 space-y-2">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-60 w-full" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-5 text-sm text-destructive">
        Failed to load retention cohorts. Refresh to retry.
      </div>
    );
  }

  const cohortRows = rows ?? [];

  if (cohortRows.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-card px-5 py-12 text-center">
        <p className="font-display text-lg font-medium text-foreground">
          No cohort data yet
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          Retention cohorts are computed nightly. Check back after the first
          batch of enrolments.
        </p>
      </div>
    );
  }

  const { months, offsets, cells } = buildGrid(cohortRows);

  const maxVal = Array.from(cells.values()).reduce(
    (m, v) => (v > m ? v : m),
    0,
  );

  return (
    <div className="space-y-3">
      <div className="rounded-2xl border border-border bg-card p-5">
        <div className="mb-3 flex items-center justify-between gap-3">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            Retention cohorts
          </p>
          <p className="text-xs text-muted-foreground">
            Active learners by cohort month and months since enrolment
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr>
                <th className="py-2 pr-4 text-left font-semibold text-muted-foreground whitespace-nowrap">
                  Cohort
                </th>
                {offsets.map((offset) => (
                  <th
                    key={offset}
                    className="py-2 px-2 text-center font-semibold text-muted-foreground whitespace-nowrap"
                  >
                    M+{offset}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {months.map((month) => (
                <tr key={month} className="border-t border-border/50">
                  <td className="py-2 pr-4 font-mono text-foreground whitespace-nowrap">
                    {month}
                  </td>
                  {offsets.map((offset) => {
                    const val = cells.get(`${month}:${offset}`);
                    return (
                      <td
                        key={offset}
                        className={`py-1.5 px-2 text-center rounded tabular-nums ${
                          val !== undefined ? heatColor(val, maxVal) : "text-muted-foreground/40"
                        }`}
                      >
                        {val !== undefined ? val.toLocaleString() : "—"}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
