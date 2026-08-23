"use client";
import { useState } from "react";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useFunnel } from "../hooks/use-reporting";
import type { FunnelFilters, FunnelStage } from "../types";

const STAGE_LABELS: Record<string, string> = {
  PAGE_VIEW: "Page view",
  CATALOGUE_VIEW: "Catalogue view",
  CHECKOUT_START: "Checkout started",
  CHECKOUT_COMPLETE: "Checkout complete",
};

function stageLabel(kind: string): string {
  return STAGE_LABELS[kind] ?? kind;
}

function ConversionRate({
  current,
  next,
}: {
  current: FunnelStage;
  next: FunnelStage | undefined;
}) {
  if (
    !next ||
    current.count === null ||
    next.count === null ||
    current.count === 0
  ) {
    return null;
  }
  const rate = Math.round((next.count / current.count) * 100);
  return (
    <p className="py-0.5 pl-1 text-[11px] text-muted-foreground">
      {rate}% converted to next stage
    </p>
  );
}

function FunnelBar({
  stage,
  maxCount,
}: {
  stage: FunnelStage;
  maxCount: number;
}) {
  const hasData = stage.count !== null;
  const count = stage.count ?? 0;
  const pct =
    maxCount > 0 && hasData ? Math.max(4, (count / maxCount) * 100) : 0;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-4 text-sm">
        <span className="font-medium text-foreground">
          {stageLabel(stage.kind)}
        </span>
        {hasData ? (
          <span className="font-mono tabular-nums text-foreground">
            {count.toLocaleString()}
          </span>
        ) : (
          <span className="text-xs italic text-muted-foreground">No data</span>
        )}
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-muted">
        {hasData ? (
          <div
            className="h-full rounded-full bg-primary transition-all duration-700"
            style={{ width: `${pct}%` }}
          />
        ) : (
          <div className="h-full w-full rounded-full bg-muted-foreground/20" />
        )}
      </div>
    </div>
  );
}

export function FunnelTab() {
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [source, setSource] = useState("");
  const [appliedFilters, setAppliedFilters] = useState<FunnelFilters>({});

  const { data: funnel, isLoading, isError } = useFunnel(appliedFilters);

  const applyFilters = () => {
    setAppliedFilters({
      fromDate: fromDate || undefined,
      toDate: toDate || undefined,
      source: source.trim() || undefined,
    });
  };

  const stages = funnel?.stages ?? [];
  const maxCount = stages.reduce<number>((max, s) => {
    if (s.count !== null && s.count > max) return s.count;
    return max;
  }, 0);

  const allNull =
    stages.length > 0 && stages.every((s) => s.count === null);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border bg-card p-5">
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground mb-4">
          Filters
        </p>
        <div className="flex flex-wrap items-end gap-4">
          <div className="space-y-1">
            <Label
              htmlFor="funnel-from"
              className="text-xs text-muted-foreground"
            >
              From
            </Label>
            <Input
              id="funnel-from"
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="h-8 w-40 text-xs"
            />
          </div>
          <div className="space-y-1">
            <Label
              htmlFor="funnel-to"
              className="text-xs text-muted-foreground"
            >
              To
            </Label>
            <Input
              id="funnel-to"
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="h-8 w-40 text-xs"
            />
          </div>
          <div className="space-y-1">
            <Label
              htmlFor="funnel-source"
              className="text-xs text-muted-foreground"
            >
              Source
            </Label>
            <Input
              id="funnel-source"
              type="text"
              placeholder="e.g. google"
              value={source}
              onChange={(e) => setSource(e.target.value)}
              className="h-8 w-32 text-xs"
            />
          </div>
          <Button size="sm" onClick={applyFilters} className="mb-0.5">
            Apply
          </Button>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5">
        <div className="mb-5 flex items-center justify-between gap-3">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            Conversion funnel
          </p>
          {appliedFilters.source && (
            <span className="rounded-full border border-border px-2 py-0.5 text-[10px] uppercase tracking-widest text-muted-foreground">
              {appliedFilters.source}
            </span>
          )}
        </div>

        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="space-y-1.5">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-2.5 w-full" />
              </div>
            ))}
          </div>
        ) : isError ? (
          <div className="py-6 text-center text-sm text-destructive">
            Failed to load funnel data. Refresh to retry.
          </div>
        ) : (
          <div className="space-y-1">
            {allNull && (
              <p className="mb-3 text-xs italic text-muted-foreground">
                No funnel events have been captured yet for this filter.
              </p>
            )}
            {stages.map((stage, i) => (
              <div key={stage.kind} className="space-y-1">
                <FunnelBar stage={stage} maxCount={maxCount} />
                <ConversionRate current={stage} next={stages[i + 1]} />
              </div>
            ))}
          </div>
        )}

        <div className="mt-5 border-t border-border/60 pt-4">
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-6 rounded-full bg-primary" />
              Has data
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-6 rounded-full bg-muted-foreground/20" />
              No data captured
            </span>
          </div>
          {isLoading && (
            <Loader2 className="mt-2 size-3.5 animate-spin text-muted-foreground" />
          )}
        </div>
      </div>
    </div>
  );
}
