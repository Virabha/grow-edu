"use client";
import { PageLayout } from "@/components/layout/page-layout";
import { Button } from "@/components/ui/button";
import {
  VisibilityBadge,
  VisibilitySummary,
} from "@/features/cms/components/visibility-summary";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DataTable } from "@/components/ui/data-table";
import type { DataTableColumn } from "@/components/ui/data-table";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Plus, MoreHorizontal, Pencil, Trash2, Award } from "lucide-react";
import { useState, useCallback } from "react";
import {
  useWhyChooseUsAdmin,
  useDeleteWhyChooseUs,
} from "@/features/cms/hooks/use-cms";
import { WhyChooseFormDialog } from "@/features/cms/components/why-choose-form-dialog";
import { BackButton } from "@/components/ui/back-button";
import type { WhyChooseUs } from "@/features/cms/types";

const columns: DataTableColumn<WhyChooseUs>[] = [
  {
    key: "iconName",
    header: "Icon",
    className: "font-mono text-sm",
    cell: (item) => item.iconName,
  },
  {
    key: "title",
    header: "Title",
    className: "font-medium",
    cell: (item) => item.title,
  },
  {
    key: "description",
    header: "Description",
    hideBelow: "md",
    className: "max-w-[250px] truncate text-muted-foreground",
    cell: (item) => item.description || "—",
  },
  {
    key: "displayOrder",
    header: "Order",
    width: "80px",
    cell: (item) => item.displayOrder,
  },
  {
    key: "isActive",
    header: "Status",
    width: "80px",
    cell: (item) => <VisibilityBadge isActive={item.isActive} />,
  },
];

export default function AdminWhyChooseUsPage() {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<WhyChooseUs | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deletingItem, setDeletingItem] = useState<WhyChooseUs | null>(null);
  const { data: items = [], isLoading, isError, error, refetch } =
    useWhyChooseUsAdmin();
  const deleteItem = useDeleteWhyChooseUs();

  const handleEdit = useCallback((item: WhyChooseUs) => {
    setEditing(item);
    setFormOpen(true);
  }, []);

  const handleCreate = useCallback(() => {
    setEditing(null);
    setFormOpen(true);
  }, []);

  const handleDelete = useCallback((item: WhyChooseUs) => {
    setDeletingItem(item);
    setConfirmOpen(true);
  }, []);

  const onConfirmDelete = useCallback(() => {
    if (deletingItem) deleteItem.mutate(deletingItem.id);
  }, [deletingItem, deleteItem]);

  return (
    <PageLayout
      scrollable={false}
      className="flex min-h-0 flex-1 flex-col gap-2.5"
      header="Why choose us"
      description="Trust points on the landing page."
      actions={
        <div className="flex items-center gap-2">
          <BackButton
            href="/admin/landing"
            label="Landing"
            className="h-9 gap-1.5"
          />
          <Button size="sm" className="h-9 gap-1.5" onClick={handleCreate}>
            <Plus className="size-3.5" />
            New item
          </Button>
        </div>
      }
    >
      <VisibilitySummary
        total={items.length}
        visible={items.filter((i) => i.isActive).length}
        noun="trust points"
        isLoading={isLoading}
        className="shrink-0"
      />
      <DataTable
        data={items}
        columns={columns}
        rowKey={(item) => item.id}
        isLoading={isLoading}
        isError={isError}
        error={error}
        onRetry={() => void refetch()}
        fillHeight
        empty={{
          title: "No items yet",
          description: "Add your first trust point.",
          icon: <Award className="h-12 w-12" />,
        }}
        rowActions={(item) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="size-9"
                aria-label={`Actions for ${item.title}`}
              >
                <MoreHorizontal className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => handleEdit(item)}>
                <Pencil className="mr-2 size-3.5" /> Edit
              </DropdownMenuItem>
              <DropdownMenuItem
                className="text-destructive"
                onClick={() => handleDelete(item)}
              >
                <Trash2 className="mr-2 size-3.5" /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      />

      <WhyChooseFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        item={editing}
      />
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Delete item?"
        description={`"${deletingItem?.title}" will be removed. This cannot be undone.`}
        onConfirm={onConfirmDelete}
        confirmText="Delete"
        variant="destructive"
      />
    </PageLayout>
  );
}
