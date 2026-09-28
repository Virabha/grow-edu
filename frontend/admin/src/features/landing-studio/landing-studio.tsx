"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ExternalLink } from "lucide-react";
import { toast } from "@/lib/toast";
import { PageLayout } from "@/components/layout/page-layout";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { apiClient } from "@/lib/api/client";
import { env } from "@/lib/env";
import { getApiError } from "@/lib/api/errors";
import { useResourceList, useUpdateResource, type ResourceRow } from "@/lib/hooks/use-resource";
import { SectionBody } from "./section-body";
import { SectionCopyForm } from "./section-copy-form";
import { SectionPreview } from "./section-preview";
import { SectionRail, type RailSection } from "./section-rail";
import { PaneCollapseButton, StudioPanes } from "./studio-panes";
import {
  isShowcaseOrder,
  sectionLabel,
  showcaseOrderIds,
  type CopyDraft,
} from "./section-meta";

const FIXED = new Set(["footer", "page-chrome"]);

export function LandingStudio() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { data, isLoading, isError, error, refetch } = useResourceList("home-sections", {
    limit: 50,
    sort: "displayOrder",
    order: "asc",
  });
  const update = useUpdateResource("home-sections");
  const [draft, setDraft] = useState<CopyDraft | null>(null);
  const [dirty, setDirty] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const rows = useMemo(
    () =>
      [...(data?.data ?? [])].sort(
        (a, b) => Number(a.displayOrder ?? 0) - Number(b.displayOrder ?? 0),
      ),
    [data],
  );
  const sections: RailSection[] = rows.map((row) => ({
    id: String(row.id),
    key: String(row.key),
    name: String(row.name ?? ""),
    visible: row.isVisible === true,
  }));
  const keys = sections.map((section) => section.key);
  const requested = searchParams.get("section") ?? "";
  const selected =
    FIXED.has(requested) || keys.includes(requested) ? requested : (keys[0] ?? "banners");
  const selectedRow = rows.find((row) => String(row.key) === selected) ?? null;

  const onDraft = useCallback((next: CopyDraft) => {
    setDraft(next);
  }, []);
  const onTouch = useCallback(() => setDirty(true), []);

  const reorder = useMutation({
    mutationFn: (order: string[]) =>
      apiClient.put("/home-sections/reorder", { order }).then((response) => response.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["home-sections"] });
      setRefreshKey((value) => value + 1);
      toast.success("Order saved");
    },
    onError: (err) => toast.error(getApiError(err, "Could not save the order").message),
  });

  function select(key: string) {
    setDirty(false);
    setDraft(null);
    router.replace(`/admin/landing?section=${key}`, { scroll: false });
  }

  function toggle(section: RailSection, visible: boolean) {
    const snapshots = queryClient.getQueriesData({ queryKey: ["home-sections"] });
    queryClient.setQueriesData({ queryKey: ["home-sections"] }, (current: unknown) => {
      if (!current || typeof current !== "object" || !("data" in current)) return current;
      const page = current as { data?: { id?: unknown; isVisible?: boolean }[] };
      if (!Array.isArray(page.data)) return current;
      return {
        ...page,
        data: page.data.map((row) =>
          String(row.id) === section.id ? { ...row, isVisible: visible } : row,
        ),
      };
    });
    update.mutate(
      { id: section.id, isVisible: visible, visible },
      {
        onSuccess: () => {
          toast.success(
            visible
              ? `${sectionLabel(section.key, section.name)} is shown`
              : `${sectionLabel(section.key, section.name)} is hidden`,
          );
          setRefreshKey((value) => value + 1);
        },
        onError: (err) => {
          for (const [key, data] of snapshots) queryClient.setQueryData(key, data);
          toast.error(getApiError(err, "Could not update").message);
        },
      },
    );
  }

  return (
    <PageLayout
      header="Landing page"
      description="Reorder the homepage, edit each block, and preview it while you work."
      scrollable={false}
      className="flex min-h-0 flex-1 flex-col gap-3"
      actions={
        <div className="flex flex-wrap items-center gap-2">
          {sections.length > 0 && !isShowcaseOrder(keys) ? (
            <Button
              size="sm"
              variant="outline"
              className="h-9"
              disabled={reorder.isLoading}
              onClick={() => reorder.mutate(showcaseOrderIds(sections))}
            >
              Use showcase order
            </Button>
          ) : null}
          <Button asChild size="sm" variant="outline" className="h-9">
            <Link href={env.NEXT_PUBLIC_LEARNER_URL} target="_blank">
              <ExternalLink className="mr-1.5 size-3.5" />
              Open site
            </Link>
          </Button>
        </div>
      }
    >
      {isError ? (
        <EmptyState
          title="Could not load the landing page"
          description={getApiError(error, "Please try again.").message}
          action={{ label: "Try again", onClick: () => void refetch() }}
        />
      ) : isLoading ? (
        <Skeleton className="h-64 w-full rounded-md" />
      ) : sections.length === 0 ? (
        <EmptyState
          title="No sections yet"
          description="Run the site chrome seed to create the homepage sections."
        />
      ) : (
        <StudioPanes
          sections={
            <SectionRail
              sections={sections}
              selected={selected}
              onSelect={select}
              onToggle={toggle}
              onReorder={(ids) => reorder.mutate(ids)}
              busy={reorder.isLoading}
            />
          }
          editor={
            <div className="flex h-full min-h-0 flex-col">
              <div className="mb-2 flex shrink-0 items-center justify-between">
                <p className="text-xs font-medium">Editor</p>
                <PaneCollapseButton label="Collapse editor" />
              </div>
              <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain scrollbar-hide">
                {selectedRow ? (
                  <SectionCopyForm
                    key={String(selectedRow.id)}
                    row={selectedRow as ResourceRow}
                    onDraft={onDraft}
                    onTouch={onTouch}
                    onSaved={() => {
                      setDirty(false);
                      setRefreshKey((value) => value + 1);
                    }}
                  />
                ) : null}
                <SectionBody sectionKey={selected} />
              </div>
            </div>
          }
          preview={
            <SectionPreview
              sectionKey={selected}
              draft={selectedRow ? draft : null}
              dirty={dirty}
              refreshKey={refreshKey}
            />
          }
        />
      )}
    </PageLayout>
  );
}
