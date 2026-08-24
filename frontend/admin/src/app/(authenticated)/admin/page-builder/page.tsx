"use client";

import * as React from "react";
import { toast } from "sonner";
import { ExternalLink, Eye, EyeOff, FileText, Globe, Plus, Trash2 } from "lucide-react";

import { PageLayout } from "@/components/layout/page-layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { FormSheet } from "@/components/ui/form-sheet";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

export default function PageBuilderPage() {
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [creating, setCreating] = React.useState(false);
  const [title, setTitle] = React.useState("");
  const [slug, setSlug] = React.useState("");
  const [deleteConfirm, setDeleteConfirm] = React.useState(false);
  const [previewOpen, setPreviewOpen] = React.useState(false);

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

  return (
    <PageLayout
      header="Page builder"
      description="Build custom pages by stacking sections from the template library."
      actions={
        <Button size="sm" className="h-9 gap-1.5" onClick={() => setCreating(true)}>
          <Plus className="size-3.5" />
          New page
        </Button>
      }
    >
      <div className="grid gap-4 [&>*]:min-w-0 lg:grid-cols-[300px_1fr]">
        <Card className="rounded-2xl border-border bg-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Pages</CardTitle>
          </CardHeader>
          <CardContent>
            {pages.isLoading ? (
              <div className="space-y-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full rounded-md" />
                ))}
              </div>
            ) : rows.length === 0 ? (
              <EmptyState
                title="No pages yet"
                description="Create one to start building."
                className="py-6"
              />
            ) : (
              <ul className="space-y-1" role="listbox" aria-label="Pages">
                {rows.map((row) => {
                  const active = row.id === selectedId;
                  return (
                    <li key={row.id}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={active}
                        onClick={() => setSelectedId(row.id)}
                        className={cn(
                          "flex w-full items-start gap-2 rounded-md border px-2.5 py-2 text-left transition-colors",
                          active
                            ? "border-primary bg-primary/5"
                            : "border-transparent hover:bg-accent/50",
                        )}
                      >
                        <FileText
                          className={cn(
                            "mt-0.5 h-4 w-4 shrink-0",
                            active
                              ? "text-primary"
                              : "text-muted-foreground/50",
                          )}
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium">
                            {row.title}
                          </span>
                          <span className="block truncate font-mono text-[11px] text-muted-foreground">
                            /{row.slug}
                          </span>
                          <span className="mt-1 flex items-center gap-2">
                            <StatusPill value={row.status} />
                            <span className="text-[11px] text-muted-foreground">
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
          </CardContent>
        </Card>

        {selectedId !== null && pageDetail !== null ? (
          <Card className="min-w-0 rounded-2xl border-border bg-card">
            <CardHeader className="pb-2">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <CardTitle className="text-sm">{pageDetail.title}</CardTitle>
                  <p className="font-mono text-xs text-muted-foreground">
                    /{pageDetail.slug}
                  </p>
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
            <CardContent>
              <Tabs defaultValue="sections">
                <TabsList className="mb-4">
                  <TabsTrigger value="sections">Sections</TabsTrigger>
                  <TabsTrigger value="metadata">Metadata &amp; SEO</TabsTrigger>
                </TabsList>
                <TabsContent value="sections">
                  <BlocksEditor
                    blocks={pageDetail.blocks}
                    templates={palette.data ?? []}
                    templatesLoading={palette.isLoading}
                    saving={updatePage.isLoading}
                    onBlocksChange={handleBlocksChange}
                  />
                </TabsContent>
                <TabsContent value="metadata">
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
          <Card className="rounded-2xl border-border bg-card">
            <CardContent className="pt-6">
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-10 w-full rounded-md" />
                ))}
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className="rounded-2xl border-border bg-card">
            <CardContent className="flex h-60 items-center justify-center">
              <EmptyState
                title="No page selected"
                description="Choose a page from the list on the left."
                className="py-8"
              />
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
