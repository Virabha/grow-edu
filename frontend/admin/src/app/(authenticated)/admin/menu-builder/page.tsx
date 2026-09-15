"use client";

import * as React from "react";
import { toast } from "sonner";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";

import { PageLayout } from "@/components/layout/page-layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FormSheet } from "@/components/ui/form-sheet";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { apiClient } from "@/lib/api/client";
import {
  useCreateResource,
  useDeleteResource,
  useResourceList,
  useUpdateResource,
  type ResourceRow,
} from "@/lib/hooks/use-resource";
import {
  reorder as reorderItems,
  SortableHandle,
  useSortableIndex,
} from "@/features/courses/components/sortable-list";
import { getApiError } from "@/lib/api/errors";
import { cn } from "@/lib/utils";

const MENUS = [
  { key: "header", label: "Header menu", hint: "The main navigation across the top." },
  { key: "footer-0", label: "Faculty", hint: "Usually instructor links." },
  { key: "footer-1", label: "Footer column 1", hint: "Usually company links." },
  { key: "footer-2", label: "Footer column 2", hint: "Usually legal links." },
  { key: "footer-3", label: "Footer column 3", hint: "Usually support links." },
];

interface Draft {
  menu: string;
  id?: string;
  label: string;
  url: string;
  openInNewTab: boolean;
  isActive: boolean;
}

const EMPTY: Draft = {
  menu: "header",
  label: "",
  url: "",
  openInNewTab: false,
  isActive: true,
};

interface MenuRow {
  id: string;
  key: string;
  name: string;
}

interface RenameDraft {
  key: string;
  id?: string;
  name: string;
}

export default function MenuBuilderPage() {
  const queryClient = useQueryClient();
  const [draft, setDraft] = React.useState<Draft | null>(null);
  const [pendingDelete, setPendingDelete] = React.useState<ResourceRow | null>(null);
  const [renameDraft, setRenameDraft] = React.useState<RenameDraft | null>(null);

  const { data, isLoading } = useResourceList("menu-items", { limit: 100 });
  const create = useCreateResource("menu-items");
  const update = useUpdateResource("menu-items");
  const remove = useDeleteResource("menu-items");

  const { data: menuData } = useResourceList<MenuRow>("menus", { limit: 100 });
  const createMenu = useCreateResource<MenuRow>("menus");
  const updateMenu = useUpdateResource<MenuRow>("menus");

  const reorder = useMutation({
    mutationFn: (order: string[]) =>
      apiClient.put("/menu-items/reorder", { order }).then((r) => r.data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["menu-items"] }),
  });

  const items = data?.data ?? [];
  const menuRows = menuData?.data ?? [];
  const saving = create.isLoading || update.isLoading;
  const renaming = createMenu.isLoading || updateMenu.isLoading;

  function itemsFor(menu: string) {
    return items
      .filter((i) => i.menu === menu)
      .sort((a, b) => Number(a.displayOrder ?? 0) - Number(b.displayOrder ?? 0));
  }

  function menuRowFor(key: string) {
    return menuRows.find((m) => m.key === key);
  }

  function submitRename(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!renameDraft) return;
    const name = renameDraft.name.trim();
    if (!name) {
      toast.error("Give this column a name.");
      return;
    }

    const done = {
      onSuccess: () => {
        toast.success("Column renamed");
        setRenameDraft(null);
      },
      onError: (err: unknown) =>
        toast.error(getApiError(err, "Could not rename").message),
    };

    if (renameDraft.id) {
      updateMenu.mutate({ id: renameDraft.id, name }, done);
    } else {
      createMenu.mutate({ key: renameDraft.key, name }, done);
    }
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft) return;
    if (!draft.label.trim() || !draft.url.trim()) {
      toast.error("A menu item needs both a label and a URL.");
      return;
    }

    const body = {
      menu: draft.menu,
      label: draft.label.trim(),
      url: draft.url.trim(),
      openInNewTab: draft.openInNewTab,
      isActive: draft.isActive,
    };

    const done = {
      onSuccess: () => {
        toast.success(draft.id ? "Menu item updated" : "Menu item added");
        setDraft(null);
      },
      onError: (err: unknown) =>
        toast.error(getApiError(err, "Could not save").message),
    };

    if (draft.id) update.mutate({ ...body, id: draft.id }, done);
    else create.mutate({ ...body, displayOrder: itemsFor(draft.menu).length + 1 }, done);
  }

  return (
    <PageLayout
      header="Menu builder"
      description="The five navigation menus on the public site. Reorder items, rename columns, and point them wherever you need."
    >
      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-64 w-full rounded-lg" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 [&>*]:min-w-0 sm:grid-cols-2">
          {MENUS.map((menu) => {
            const list = itemsFor(menu.key);
            const row = menuRowFor(menu.key);
            const title = row?.name || menu.label;
            return (
              <Card key={menu.key} className="rounded-md border-border bg-card">
                <CardHeader className="flex flex-row items-start justify-between gap-2 pb-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1">
                      <CardTitle className="text-sm">{title}</CardTitle>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-6 shrink-0"
                        onClick={() =>
                          setRenameDraft({ key: menu.key, id: row?.id, name: title })
                        }
                        aria-label={`Rename ${title}`}
                      >
                        <Pencil className="size-3" />
                      </Button>
                    </div>
                    <p className="text-xs text-muted-foreground">{menu.hint}</p>
                  </div>
                  <Button
                    size="icon"
                    variant="outline"
                    className="size-9 shrink-0"
                    onClick={() => setDraft({ ...EMPTY, menu: menu.key })}
                    aria-label={`Add item to ${title}`}
                  >
                    <Plus className="size-3.5" />
                  </Button>
                </CardHeader>
                <CardContent>
                  <MenuItemList
                    items={list}
                    reorderLoading={reorder.isLoading}
                    onReorder={(order) => reorder.mutate(order)}
                    onEdit={(item) =>
                      setDraft({
                        menu: String(item.menu),
                        id: String(item.id),
                        label: String(item.label ?? ""),
                        url: String(item.url ?? ""),
                        openInNewTab: item.openInNewTab === true,
                        isActive: item.isActive !== false,
                      })
                    }
                    onDelete={setPendingDelete}
                  />
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <FormSheet
        open={!!draft}
        onOpenChange={(open) => !open && setDraft(null)}
        title={draft?.id ? "Edit menu item" : "Add menu item"}
        description={
          MENUS.find((m) => m.key === draft?.menu)?.label ?? "Menu item"
        }
        onSubmit={submit}
        submitLabel={draft?.id ? "Save changes" : "Add item"}
        submitting={saving}
        size="sm"
      >
        {draft && (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="menu-label">Label</Label>
              <Input
                id="menu-label"
                className="h-9"
                value={draft.label}
                onChange={(e) => setDraft({ ...draft, label: e.target.value })}
                placeholder="Courses"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="menu-url">URL</Label>
              <Input
                id="menu-url"
                className="h-9"
                value={draft.url}
                onChange={(e) => setDraft({ ...draft, url: e.target.value })}
                placeholder="/courses or https://…"
              />
            </div>
            <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2.5">
              <Label htmlFor="menu-newtab" className="text-sm">
                Open in a new tab
              </Label>
              <Switch
                id="menu-newtab"
                checked={draft.openInNewTab}
                onCheckedChange={(v) => setDraft({ ...draft, openInNewTab: v })}
              />
            </div>
            <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2.5">
              <Label htmlFor="menu-active" className="text-sm">
                Visible
              </Label>
              <Switch
                id="menu-active"
                checked={draft.isActive}
                onCheckedChange={(v) => setDraft({ ...draft, isActive: v })}
              />
            </div>
          </div>
        )}
      </FormSheet>

      <FormSheet
        open={!!renameDraft}
        onOpenChange={(open) => !open && setRenameDraft(null)}
        title="Rename column"
        description={MENUS.find((m) => m.key === renameDraft?.key)?.hint}
        onSubmit={submitRename}
        submitLabel="Save name"
        submitting={renaming}
        size="sm"
      >
        {renameDraft && (
          <div className="space-y-1.5">
            <Label htmlFor="menu-name">Column name</Label>
            <Input
              id="menu-name"
              className="h-9"
              value={renameDraft.name}
              onChange={(e) => setRenameDraft({ ...renameDraft, name: e.target.value })}
              placeholder="Quick Links"
            />
          </div>
        )}
      </FormSheet>

      <ConfirmDialog
        open={!!pendingDelete}
        onOpenChange={(open) => !open && setPendingDelete(null)}
        title="Remove this menu item?"
        description={`"${String(pendingDelete?.label ?? "")}" will disappear from the site navigation.`}
        confirmText="Remove"
        variant="destructive"
        onConfirm={() => {
          if (!pendingDelete) return;
          remove.mutate(String(pendingDelete.id), {
            onSuccess: () => {
              toast.success("Menu item removed");
              setPendingDelete(null);
            },
          });
        }}
      />
    </PageLayout>
  );
}

function MenuItemList({
  items,
  reorderLoading,
  onReorder,
  onEdit,
  onDelete,
}: {
  items: ResourceRow[];
  reorderLoading: boolean;
  onReorder: (order: string[]) => void;
  onEdit: (item: ResourceRow) => void;
  onDelete: (item: ResourceRow) => void;
}) {
  const sortable = useSortableIndex((from, to) => {
    const next = reorderItems(items, from, to);
    onReorder(next.map((item) => String(item.id)));
  });

  if (items.length === 0) {
    return (
      <p className="py-6 text-center text-xs text-muted-foreground">
        Nothing in this menu yet.
      </p>
    );
  }

  return (
    <ol className="divide-y divide-border">
      {items.map((item, index) => (
        <li
          key={String(item.id)}
          className={cn(
            "flex items-center gap-2 rounded-md py-2 transition-opacity first:pt-0 last:pb-0",
            sortable.itemClassName(index),
          )}
          {...sortable.rowProps(index)}
        >
          <SortableHandle
            disabled={reorderLoading}
            label={`Reorder ${String(item.label)}`}
            {...sortable.handleProps(index)}
          />

          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1 truncate text-sm font-medium">
              {String(item.label)}
              {item.openInNewTab === true && (
                <ExternalLink
                  className="h-3 w-3 shrink-0 text-muted-foreground"
                  aria-label="Opens in a new tab"
                />
              )}
              {item.isActive === false && (
                <span className="rounded bg-muted px-1 py-0.5 text-[10px] text-muted-foreground">
                  hidden
                </span>
              )}
            </p>
            <p className="truncate font-mono text-[11px] text-muted-foreground">
              {String(item.url)}
            </p>
          </div>

          <div className="flex shrink-0 items-center">
            <Button
              variant="ghost"
              size="icon"
              className="size-9"
              onClick={() => onEdit(item)}
              aria-label={`Edit ${String(item.label)}`}
            >
              <Pencil className="size-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="size-9 text-destructive hover:text-destructive"
              onClick={() => onDelete(item)}
              aria-label={`Delete ${String(item.label)}`}
            >
              <Trash2 className="size-3.5" />
            </Button>
          </div>
        </li>
      ))}
    </ol>
  );
}
