"use client";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useInstructorComparison } from "../hooks/use-reporting";
import type { InstructorFilters } from "../types";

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

      <div className="rounded-2xl border border-border bg-card overflow-hidden">
        {isLoading ? (
          <div className="p-5 space-y-2">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : isError ? (
          <div className="p-5 text-sm text-destructive">
            Failed to load instructor data. Refresh to retry.
          </div>
        ) : !instructors || instructors.length === 0 ? (
          <div className="px-5 py-10 text-center">
            <p className="text-sm text-muted-foreground">
              No instructors found for the selected date range.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-b-border/70">
                  <TableHead className="font-display text-xs">
                    Instructor
                  </TableHead>
                  <TableHead className="font-display text-xs text-right">
                    Batches
                  </TableHead>
                  <TableHead className="font-display text-xs text-right">
                    Attendance
                  </TableHead>
                  <TableHead className="font-display text-xs text-right">
                    Completion
                  </TableHead>
                  <TableHead className="font-display text-xs text-right">
                    Avg response
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {instructors.map((instructor) => (
                  <TableRow
                    key={instructor.instructorId}
                    className="border-b-border/60"
                  >
                    <TableCell className="font-medium text-foreground">
                      {instructor.name ?? "—"}
                    </TableCell>
                    <TableCell className="text-right tabular-nums text-sm">
                      {instructor.batchCount}
                    </TableCell>
                    <TableCell className="text-right tabular-nums text-sm">
                      {pct(instructor.attendanceRate)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums text-sm">
                      {pct(instructor.completionRate)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums text-sm">
                      {seconds(instructor.avgDoubtResponseSeconds)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </div>
  );
}
