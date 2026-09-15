"use client";

import { BookOpen, Check, Search } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Batch } from "@/features/batches/types";

export function BatchPicker({
  search,
  onSearch,
  loading,
  batches,
  selectedId,
  onSelect,
}: {
  search: string;
  onSearch: (value: string) => void;
  loading: boolean;
  batches: Batch[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm">
          <span className="flex size-5 items-center justify-center rounded-full bg-primary/10 text-[11px] font-semibold text-primary">
            1
          </span>
          Choose a batch
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            placeholder="Search batches…"
            className="h-9 pl-8 text-sm"
            aria-label="Search batches"
          />
        </div>

        {loading ? (
          <div className="space-y-1.5">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-14 w-full rounded-md" />
            ))}
          </div>
        ) : batches.length === 0 ? (
          <EmptyState
            title="No batches found"
            description="Try a different search term."
            className="py-8"
          />
        ) : (
          <ul
            role="listbox"
            aria-label="Batches"
            className="max-h-[360px] space-y-1 overflow-y-auto pr-0.5"
          >
            {batches.map((batch) => {
              const selected = selectedId === batch.batchId;
              return (
                <li key={batch.batchId}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => onSelect(batch.batchId)}
                    className={cn(
                      "flex w-full items-start gap-3 rounded-md border px-3 py-2.5 text-left transition-colors",
                      selected
                        ? "border-primary bg-primary/5"
                        : "border-transparent hover:bg-accent/50",
                    )}
                  >
                    <span
                      className={cn(
                        "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md",
                        selected
                          ? "bg-primary/10 text-primary"
                          : "bg-muted text-muted-foreground",
                      )}
                    >
                      {selected ? (
                        <Check className="size-4" />
                      ) : (
                        <BookOpen className="size-4" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-start justify-between gap-2">
                        <span className="truncate text-sm font-medium">
                          {batch.title}
                        </span>
                        <Badge variant="outline" className="shrink-0 capitalize">
                          {String(batch.status ?? "").toLowerCase()}
                        </Badge>
                      </span>
                      <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
                        {formatMoney(Number(batch.price ?? 0))}
                        {batch.capacity != null
                          ? ` · capacity ${batch.capacity}`
                          : ""}
                        {batch.targetExam ? ` · ${batch.targetExam}` : ""}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
