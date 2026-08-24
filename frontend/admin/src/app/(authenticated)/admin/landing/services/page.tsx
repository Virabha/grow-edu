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
import { Plus, MoreHorizontal, Pencil, Trash2, Briefcase } from "lucide-react";
import { useState, useCallback } from "react";
import {
  useServicesAdmin,
  useDeleteService,
} from "@/features/cms/hooks/use-cms";
import { ServiceFormDialog } from "@/features/cms/components/service-form-dialog";
import { BackButton } from "@/components/ui/back-button";
import type { Service } from "@/features/cms/types";

const columns: DataTableColumn<Service>[] = [
  {
    key: "title",
    header: "Title",
    className: "font-medium",
    cell: (item) => item.title,
  },
  {
    key: "slug",
    header: "Slug",
    hideBelow: "md",
    className: "font-mono text-xs text-muted-foreground",
    cell: (item) => item.slug,
  },
  {
    key: "description",
    header: "Description",
    hideBelow: "lg",
    className: "max-w-[250px] truncate text-muted-foreground",
    cell: (item) => item.description || "—",
  },
  {
    key: "iconName",
    header: "Icon",
    width: "80px",
    cell: (item) => <span className="text-sm">{item.iconName || "—"}</span>,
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

export default function AdminServicesPage() {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Service | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deletingItem, setDeletingItem] = useState<Service | null>(null);
  const { data: items = [], isLoading, isError, error, refetch } =
    useServicesAdmin();
  const deleteItem = useDeleteService();

  const handleEdit = useCallback((item: Service) => {
    setEditing(item);
    setFormOpen(true);
  }, []);

  const handleCreate = useCallback(() => {
    setEditing(null);
    setFormOpen(true);
  }, []);

  const handleDelete = useCallback((item: Service) => {
    setDeletingItem(item);
    setConfirmOpen(true);
  }, []);

  const onConfirmDelete = useCallback(() => {
    if (deletingItem) deleteItem.mutate(deletingItem.serviceId);
  }, [deletingItem, deleteItem]);

  return (
    <PageLayout
      scrollable={false}
      className="flex min-h-0 flex-1 flex-col gap-2.5"
      header="Services"
      description="Service offerings on the learner site."
      actions={
        <div className="flex items-center gap-2">
          <BackButton
            href="/admin/landing"
            label="Landing"
            className="h-9 gap-1.5"
          />
          <Button size="sm" className="h-9 gap-1.5" onClick={handleCreate}>
            <Plus className="size-3.5" />
            New service
          </Button>
        </div>
      }
    >
      <VisibilitySummary
        total={items.length}
        visible={items.filter((i) => i.isActive).length}
        noun="services"
        isLoading={isLoading}
        className="shrink-0"
      />
      <DataTable
        data={items}
        columns={columns}
        rowKey={(item) => item.serviceId}
        isLoading={isLoading}
        isError={isError}
        error={error}
        onRetry={() => void refetch()}
        fillHeight
        empty={{
          title: "No services yet",
          description: "Add your first service.",
          icon: <Briefcase className="h-12 w-12" />,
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

      <ServiceFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        service={editing}
      />
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Delete service?"
        description={`"${deletingItem?.title}" will be removed. This cannot be undone.`}
        onConfirm={onConfirmDelete}
        confirmText="Delete"
        variant="destructive"
      />
    </PageLayout>
  );
}
