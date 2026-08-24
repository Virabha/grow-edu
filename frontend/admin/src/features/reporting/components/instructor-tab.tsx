"use client";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DataTable } from "@/components/ui/data-table";
import { useInstructorComparison } from "../hooks/use-reporting";
import type { InstructorFilters, InstructorStat } from "../types";

function pct(val: number | null): string {
  if (val === null) return "—";
  return `${(val * 100).toFixed(1)}%`;
}

function seconds(val: number | null): string {
  if (val === null) return "—";
  if (val < 60) return `${Math.round(val)}s`;
  if (val < 3600) return `${Math.round(val / 60)}m`;
  return `${(val / 3600).toFixed(1)}h`;
}

export function InstructorTab() {
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [appliedFilters, setAppliedFilters] = useState<InstructorFilters>({});

  const { data: instructors, isLoading, isError } = useInstructorComparison(appliedFilters);

  const applyFilters = () => {
    setAppliedFilters({
      fromDate: fromDate || undefined,
      toDate: toDate || undefined,
    });
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border bg-card p-5">
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground mb-4">
          Filters
        </p>
        <div className="flex flex-wrap gap-4 items-end">
          <div className="space-y-1">
            <Label
              htmlFor="instructor-from"
              className="text-xs text-muted-foreground"
            >
              Batch start from
            </Label>
            <Input
              id="instructor-from"
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="h-8 w-40 text-xs"
            />
          </div>
          <div className="space-y-1">
            <Label
              htmlFor="instructor-to"
              className="text-xs text-muted-foreground"
            >
              Batch end to
            </Label>
            <Input
              id="instructor-to"
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="h-8 w-40 text-xs"
            />
          </div>
          <Button size="sm" onClick={applyFilters} className="mb-0.5">
            Apply
          </Button>
        </div>
      </div>

      {isError ? (
        <div className="rounded-2xl border border-border bg-card p-5 text-sm text-destructive">
          Failed to load instructor data. Refresh to retry.
        </div>
      ) : (
        <DataTable<InstructorStat>
          fillHeight={false}
          data={instructors ?? []}
          columns={[
            {
              key: "instructor",
              header: "Instructor",
              className: "font-medium text-foreground",
              cell: (row) => row.name ?? "—",
            },
            {
              key: "batches",
              header: "Batches",
              align: "right",
              className: "tabular-nums text-sm",
              cell: (row) => row.batchCount,
            },
            {
              key: "attendance",
              header: "Attendance",
              align: "right",
              className: "tabular-nums text-sm",
              cell: (row) => pct(row.attendanceRate),
            },
            {
              key: "completion",
              header: "Completion",
              align: "right",
              className: "tabular-nums text-sm",
              cell: (row) => pct(row.completionRate),
            },
            {
              key: "avg-response",
              header: "Avg response",
              align: "right",
              className: "tabular-nums text-sm",
              cell: (row) => seconds(row.avgDoubtResponseSeconds),
            },
          ]}
          rowKey={(row) => row.instructorId}
          isLoading={isLoading}
          empty={{
            title: "No instructors found for the selected date range.",
          }}
        />
      )}
    </div>
  );
}
