"use client";

import * as React from "react";
import { toast } from "@/lib/toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Eye, EyeOff, LayoutTemplate } from "lucide-react";

import { PageLayout } from "@/components/layout/page-layout";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  reorder as reorderItems,
  SortableHandle,
  useSortableIndex,
} from "@/features/courses/components/sortable-list";
import { apiClient } from "@/lib/api/client";
import {
  useResourceList,
  useUpdateResource,
  type ResourceRow,
} from "@/lib/hooks/use-resource";
import { getApiError } from "@/lib/api/errors";
import { cn } from "@/lib/utils";

const CANONICAL_ORDER = [
  "hero",
  "stats",
  "brands",
  "banners",
  "explore",
  "categories",
  "courses",
  "coding",
  "why",
  "about",
  "instructors",
  "testimonials",
  "workshop",
  "faq",
  "services",
] as const;

export default function HomeSectionsPage() {
  const queryClient = useQueryClient();
  const { data, isLoading, isError, error, refetch } = useResourceList(
    "home-sections",
    { limit: 50, sort: "displayOrder", order: "asc" },
  );
  const update = useUpdateResource("home-sections");

  const reorder = useMutation({
    mutationFn: (order: string[]) =>
      apiClient.put("/home-sections/reorder", { order }).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["home-sections"] });
      toast.success("Order saved");
    },
    onError: (err) =>
      toast.error(getApiError(err, "Could not save the order").message),
  });

  const sections = React.useMemo(
    () =>
      [...(data?.data ?? [])].sort(
        (a, b) => Number(a.displayOrder ?? 0) - Number(b.displayOrder ?? 0),
      ),
    [data],
  );

  const missingCanonical = CANONICAL_ORDER.filter(
    (key) => !sections.some((s) => String(s.key) === key),
  );

  const sortable = useSortableIndex((from, to) => {
    const next = reorderItems(sections, from, to);
    reorder.mutate(next.map((s) => String(s.id)));
  });

  function toggle(row: ResourceRow, visible: boolean) {
    update.mutate(
      { id: String(row.id), isVisible: visible },
      {
        onSuccess: () =>
          toast.success(
            visible
              ? `${String(row.name)} is now shown`
              : `${String(row.name)} is hidden`,
          ),
        onError: (err) =>
          toast.error(getApiError(err, "Could not update").message),
      },
    );
  }

  const visibleCount = sections.filter((s) => s.isVisible === true).length;

  return (
    <PageLayout
      header="Home page sections"
      description="Reorder and toggle the blocks on the public homepage."
      scrollable={false}
      className="flex min-h-0 flex-1 flex-col"
      actions={
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="rounded-md border border-border bg-card px-2 py-1 tabular-nums">
            {visibleCount}/{sections.length} visible
          </span>
        </div>
      }
    >
      {isError ? (
        <EmptyState
          title="We could not load sections"
          description={getApiError(error, "Please try again.").message}
          action={{ label: "Try again", onClick: () => void refetch() }}
        />
      ) : isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full rounded-md" />
          ))}
        </div>
      ) : sections.length === 0 ? (
        <EmptyState
          icon={<LayoutTemplate className="size-5" />}
          title="No sections configured"
          description="Run the site chrome seed to create the homepage section list."
        />
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-3">
          {missingCanonical.length > 0 ? (
            <div className="shrink-0 rounded-md border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-xs text-amber-800 dark:text-amber-200">
              Missing from the database: {missingCanonical.join(", ")}. Re-run
              site chrome seed to restore them.
            </div>
          ) : null}

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain rounded-md border border-border bg-card">
            <ol className="divide-y divide-border">
              {sections.map((section, index) => {
                const visible = section.isVisible === true;
                return (
                  <li
                    key={String(section.id)}
                    className={cn(
                      "flex items-center gap-3 px-3 py-2.5 transition-opacity",
                      !visible && "opacity-60",
                      sortable.itemClassName(index),
                    )}
                    {...sortable.rowProps(index)}
                  >
                    <SortableHandle
                      disabled={reorder.isLoading}
                      label={`Reorder ${String(section.name)}`}
                      {...sortable.handleProps(index)}
                    />

                    <span className="w-7 shrink-0 font-mono text-[11px] tabular-nums text-muted-foreground">
                      {String(index + 1).padStart(2, "0")}
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium tracking-tight">
                        {String(section.name)}
                      </p>
                      <p className="font-mono text-[11px] text-muted-foreground">
                        {String(section.key)}
                      </p>
                    </div>

                    <span className="hidden items-center gap-1.5 text-[11px] text-muted-foreground sm:inline-flex">
                      {visible ? (
                        <Eye className="size-3.5" />
                      ) : (
                        <EyeOff className="size-3.5" />
                      )}
                      {visible ? "Shown" : "Hidden"}
                    </span>

                    <Switch
                      checked={visible}
                      onCheckedChange={(next) => toggle(section, next)}
                      aria-label={`Show ${String(section.name)} on the home page`}
                      className="shrink-0"
                    />
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      )}
    </PageLayout>
  );
}
