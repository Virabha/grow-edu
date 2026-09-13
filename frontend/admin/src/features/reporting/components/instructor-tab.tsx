"use client";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  DatePicker,
  formatDateOnly,
  parseDateOnly,
} from "@/components/ui/date-picker";
import { Label } from "@/components/ui/label";
import { DataTable } from "@/components/ui/data-table";
import { useInstructorComparison } from "../hooks/use-reporting";
import type { InstructorFilters, InstructorStat } from "../types";
import { ReportFilters, ReportPanel } from "./report-panel";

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
      <ReportPanel title="Filters">
        <ReportFilters>
          <div className="space-y-1">
            <Label
              htmlFor="instructor-from"
              className="text-xs text-muted-foreground"
            >
              Batch start from
            </Label>
            <DatePicker
              id="instructor-from"
              value={parseDateOnly(fromDate)}
              onChange={(date) => setFromDate(date ? formatDateOnly(date) : "")}
              placeholder="From"
            />
          </div>
          <div className="space-y-1">
            <Label
              htmlFor="instructor-to"
              className="text-xs text-muted-foreground"
            >
              Batch end to
            </Label>
            <DatePicker
              id="instructor-to"
              value={parseDateOnly(toDate)}
              onChange={(date) => setToDate(date ? formatDateOnly(date) : "")}
              placeholder="To"
            />
          </div>
          <Button size="sm" onClick={applyFilters} className="h-8">
            Apply
          </Button>
        </ReportFilters>
      </ReportPanel>

      {isError ? (
        <ReportPanel>
          <p className="text-sm text-destructive">
            Failed to load instructor data. Refresh to retry.
          </p>
        </ReportPanel>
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
