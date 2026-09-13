"use client";

import * as React from "react";
import { toast } from "@/lib/toast";
import {
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Globe,
  PanelLeft,
  PanelLeftClose,
  Plus,
  Trash2,
} from "lucide-react";

import { PageLayout } from "@/components/layout/page-layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { FormSheet } from "@/components/ui/form-sheet";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StatusPill } from "@/components/admin/status-pill";
import { getApiError } from "@/lib/api/errors";
import { env } from "@/lib/env";
import { cn } from "@/lib/utils";

import { BlocksEditor } from "@/features/page-builder/components/blocks-editor";
import { MetadataForm } from "@/features/page-builder/components/metadata-form";
import { PagePreviewDialog } from "@/features/page-builder/components/page-preview-dialog";
import {
  useCreatePage,
  useDeletePage,
  usePage,
  usePages,
  usePublishPage,
  useUnpublishPage,
  useUpdatePage,
  usePaletteSections,
} from "@/features/page-builder/hooks/use-page-builder";
import type { PageBlock, UpdatePageDto } from "@/features/page-builder/types";

const SIDEBAR_COLLAPSED_KEY = "page-builder-sidebar-collapsed";

function readSidebarCollapsed(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === "true";
  } catch {
    return false;
  }
}

function persistSidebarCollapsed(collapsed: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(collapsed));
  } catch {
    return;
  }
}

export default function PageBuilderPage() {
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [creating, setCreating] = React.useState(false);
  const [title, setTitle] = React.useState("");
  const [slug, setSlug] = React.useState("");
  const [deleteConfirm, setDeleteConfirm] = React.useState(false);
  const [previewOpen, setPreviewOpen] = React.useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false);

  React.useEffect(() => {
    setSidebarCollapsed(readSidebarCollapsed());
  }, []);

  function toggleSidebar() {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      persistSidebarCollapsed(next);
      return next;
    });
  }

  const pages = usePages();
  const detail = usePage(selectedId);
  const palette = usePaletteSections();

  const createPage = useCreatePage();
  const updatePage = useUpdatePage();
  const publishPage = usePublishPage();
  const unpublishPage = useUnpublishPage();
  const deletePage = useDeletePage();

  const rows = pages.data?.data ?? [];
  const selectedRow = rows.find((p) => p.id === selectedId) ?? null;
  const pageDetail = detail.data ?? null;

  React.useEffect(() => {
    if (selectedId === null && rows.length > 0) {
      const first = rows[0];
      if (first !== undefined) setSelectedId(first.id);
    }
  }, [rows, selectedId]);

  function handleBlocksChange(blocks: PageBlock[]) {
    if (selectedId === null) return;
    updatePage.mutate(
      { id: selectedId, dto: { blocks } },
      {
        onSuccess: () => toast.success("Sections saved"),
        onError: (err) =>
          toast.error(getApiError(err, "Could not save sections").message),
      },
    );
  }

  function handleMetadataSave(dto: UpdatePageDto) {
    if (selectedId === null) return;
    updatePage.mutate(
      { id: selectedId, dto },
      {
        onSuccess: () => toast.success("Metadata saved"),
        onError: (err) =>
          toast.error(getApiError(err, "Could not save metadata").message),
      },
    );
  }

  function handlePublish() {
    if (selectedId === null) return;
    publishPage.mutate(selectedId, {
      onSuccess: () => toast.success("Page published"),
      onError: (err) =>
        toast.error(getApiError(err, "Could not publish").message),
    });
  }

  function handleUnpublish() {
    if (selectedId === null) return;
    unpublishPage.mutate(selectedId, {
      onSuccess: () => toast.success("Page unpublished"),
      onError: (err) =>
        toast.error(getApiError(err, "Could not unpublish").message),
    });
  }

  function handleDelete() {
    if (selectedId === null) return;
    deletePage.mutate(selectedId, {
      onSuccess: () => {
        toast.success("Page deleted");
        setSelectedId(null);
      },
      onError: (err) =>
        toast.error(getApiError(err, "Could not delete").message),
    });
  }

  function openLivePage() {
    if (selectedRow === null) return;
    window.open(
      `${env.NEXT_PUBLIC_LEARNER_URL}/pages/${selectedRow.slug}`,
      "_blank",
      "noopener,noreferrer",
    );
  }

  function submitCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim()) {
      toast.error("Give the page a title.");
      return;
    }
    createPage.mutate(
      {
        title: title.trim(),
        slug: slug.trim() || undefined,
      },
      {
        onSuccess: (page) => {
          toast.success("Page created");
          setCreating(false);
          setTitle("");
          setSlug("");
          setSelectedId(page.id);
        },
        onError: (err) =>
          toast.error(getApiError(err, "Could not create page").message),
      },
    );
  }

  const isSaving =
    updatePage.isLoading ||
    publishPage.isLoading ||
    unpublishPage.isLoading;

  const paneCardClass =
    "flex h-full min-h-0 flex-col overflow-hidden rounded-md border-border bg-card";
  const rightPaneBodyClass = "min-h-0 flex-1 overflow-y-auto";

  const expandSidebarButton = (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="size-9 shrink-0"
      onClick={toggleSidebar}
      aria-label="Expand pages sidebar"
    >
      <PanelLeft className="size-4" />
    </Button>
  );

  return (
    <PageLayout
      scrollable={false}
      className="flex min-h-0 flex-1 flex-col"
      header="Page builder"
      description="Compose custom learner pages from section templates."
      actions={
        <Button size="sm" className="h-9 gap-1.5" onClick={() => setCreating(true)}>
          <Plus className="size-3.5" />
          New page
        </Button>
      }
    >
      <div
        className={cn(
          "grid min-h-0 flex-1 gap-4 [&>*]:min-w-0",
          sidebarCollapsed ? "lg:grid-cols-1" : "lg:grid-cols-[300px_1fr]",
        )}
      >
        {!sidebarCollapsed && (
        <Card className={paneCardClass}>
          <CardHeader className="shrink-0 px-3 pb-1.5 pt-3">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-sm">Pages</CardTitle>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-9 shrink-0"
                onClick={toggleSidebar}
                aria-label="Collapse pages sidebar"
              >
                <PanelLeftClose className="size-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="flex min-h-0 flex-1 flex-col p-0">
            <ScrollArea className="min-h-0 flex-1">
              <div className="w-full min-w-0 px-2 pb-2">
                {pages.isLoading ? (
                  <div className="space-y-1">
                    {Array.from({ length: 4 }).map((_, i) => (
                      <Skeleton key={i} className="h-10 w-full rounded-md" />
                    ))}
                  </div>
                ) : rows.length === 0 ? (
                  <div className="flex min-h-full items-center justify-center">
                    <EmptyState
                      title="No pages yet"
                      description="Create one to start building."
                      className="py-6"
                    />
                  </div>
                ) : (
                  <ul className="w-full space-y-0.5" role="listbox" aria-label="Pages">
                    {rows.map((row) => {
                      const active = row.id === selectedId;
                      return (
                        <li key={row.id} className="w-full">
                          <button
                            type="button"
                            role="option"
                            aria-selected={active}
                            onClick={() => setSelectedId(row.id)}
                            className={cn(
                              "flex w-full items-start gap-1.5 rounded-md px-2 py-1.5 text-left transition-colors",
                              active
                                ? "bg-muted ring-1 ring-ring"
                                : "hover:bg-muted/60",
                            )}
                          >
                            <FileText
                              className={cn(
                                "mt-0.5 size-3.5 shrink-0",
                                active
                                  ? "text-foreground"
                                  : "text-muted-foreground/60",
                              )}
                            />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-medium leading-tight">
                                {row.title}
                              </span>
                              <span className="mt-0.5 block truncate font-mono text-xs text-muted-foreground">
                                /{row.slug}
                              </span>
                              <span className="mt-0.5 flex items-center gap-1">
                                <StatusPill value={row.status} />
                                <span className="text-[10px] text-muted-foreground">
                                  {row.sections} sections
                                </span>
                              </span>
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
        )}

        {selectedId !== null && pageDetail !== null ? (
          <Card className={cn(paneCardClass, "min-w-0")}>
            <CardHeader className="shrink-0 pb-2">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex min-w-0 items-start gap-2">
                  {sidebarCollapsed && expandSidebarButton}
                  <div className="min-w-0">
                  <CardTitle className="text-sm">{pageDetail.title}</CardTitle>
                  <p className="font-mono text-xs text-muted-foreground">
                    /{pageDetail.slug}
                  </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-9 gap-1.5"
                    onClick={() => setPreviewOpen(true)}
                  >
                    <Eye className="size-3.5" />
                    Preview
                  </Button>
                  {pageDetail.status === "PUBLISHED" && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-9 gap-1.5"
                      onClick={openLivePage}
                    >
                      <ExternalLink className="size-3.5" />
                      View live
                    </Button>
                  )}
                  {pageDetail.status === "DRAFT" ? (
                    <Button
                      type="button"
                      size="sm"
                      className="h-9 gap-1.5"
                      onClick={handlePublish}
                      disabled={isSaving}
                    >
                      <Globe className="size-3.5" />
                      {publishPage.isLoading ? "Publishing…" : "Publish"}
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-9 gap-1.5"
                      onClick={handleUnpublish}
                      disabled={isSaving}
                    >
                      <EyeOff className="size-3.5" />
                      {unpublishPage.isLoading ? "Unpublishing…" : "Unpublish"}
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-9 text-destructive hover:text-destructive"
                    onClick={() => setDeleteConfirm(true)}
                    disabled={isSaving}
                    aria-label="Delete page"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="flex min-h-0 flex-1 flex-col p-3 pt-0">
              <Tabs id="admin-page-builder" defaultValue="sections" className="flex min-h-0 flex-1 flex-col">
                <TabsList className="mb-4 shrink-0">
                  <TabsTrigger value="sections">Sections</TabsTrigger>
                  <TabsTrigger value="metadata">Metadata &amp; SEO</TabsTrigger>
                </TabsList>
                <TabsContent value="sections" className={cn("mt-0", rightPaneBodyClass)}>
                  <BlocksEditor
                    blocks={pageDetail.blocks}
                    templates={palette.data ?? []}
                    templatesLoading={palette.isLoading}
                    saving={updatePage.isLoading}
                    onBlocksChange={handleBlocksChange}
                  />
                </TabsContent>
                <TabsContent value="metadata" className={cn("mt-0", rightPaneBodyClass)}>
                  <MetadataForm
                    key={pageDetail.id}
                    page={pageDetail}
                    saving={updatePage.isLoading}
                    onSave={handleMetadataSave}
                  />
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        ) : selectedId !== null && detail.isLoading ? (
          <Card className={paneCardClass}>
            <CardHeader className="shrink-0 pb-2">
              <div className="flex items-center gap-2">
                {sidebarCollapsed && expandSidebarButton}
                <Skeleton className="h-5 w-40" />
              </div>
            </CardHeader>
            <CardContent className={cn("flex flex-col p-3 pt-0", rightPaneBodyClass)}>
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-10 w-full rounded-md" />
                ))}
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className={paneCardClass}>
            <CardContent className="flex min-h-0 flex-1 flex-col p-3">
              {sidebarCollapsed && (
                <div className="mb-2 shrink-0">{expandSidebarButton}</div>
              )}
              <div className="flex min-h-0 flex-1 items-center justify-center">
                <EmptyState
                  title="No page selected"
                  description="Choose a page from the list on the left."
                  className="py-8"
                />
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <FormSheet
        open={creating}
        onOpenChange={setCreating}
        title="New page"
        description="Create the page first, then stack sections onto it."
        onSubmit={submitCreate}
        submitLabel="Create page"
        submitting={createPage.isLoading}
        size="sm"
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="page-title">Title</Label>
            <Input
              id="page-title"
              className="h-9"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Corporate training"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="page-slug">Slug</Label>
            <Input
              id="page-slug"
              className="h-9"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="corporate-training"
            />
            <p className="text-xs text-muted-foreground">
              Leave blank and we will build one from the title.
            </p>
          </div>
        </div>
      </FormSheet>

      <ConfirmDialog
        open={deleteConfirm}
        onOpenChange={setDeleteConfirm}
        title="Delete page?"
        description={`"${selectedRow?.title ?? ""}" will be permanently deleted and cannot be recovered.`}
        onConfirm={handleDelete}
        confirmText="Delete"
        variant="destructive"
      />

      {pageDetail !== null && (
        <PagePreviewDialog
          open={previewOpen}
          onOpenChange={setPreviewOpen}
          page={pageDetail}
          templates={palette.data ?? []}
        />
      )}
    </PageLayout>
  );
}
