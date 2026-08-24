"use client";
import { PageLayout } from "@/components/layout/page-layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { DataTable } from "@/components/ui/data-table";
import type { DataTableColumn } from "@/components/ui/data-table";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Plus, MoreHorizontal, Pencil, Trash2, Briefcase } from "lucide-react";
import { useState, useCallback } from "react";
import { useServicesAdmin, useDeleteService } from "@/features/cms/hooks/use-cms";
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
    cell: (item) => item.description || "-",
  },
  {
    key: "iconName",
    header: "Icon",
    width: "80px",
    cell: (item) => <span className="text-sm">{item.iconName || "-"}</span>,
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
    cell: (item) =>
      item.isActive ? (
        <Badge className="bg-green-500">Active</Badge>
      ) : (
        <Badge variant="secondary">Inactive</Badge>
      ),
  },
];

export default function AdminServicesPage() {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Service | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deletingItem, setDeletingItem] = useState<Service | null>(null);
  const { data: items = [], isLoading } = useServicesAdmin();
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
      className="flex min-h-0 flex-1 flex-col"
      header="Services"
      description="Manage services shown on the learner site."
      actions={
        <div className="flex items-center gap-2">
          <BackButton href="/admin/landing" />
          <Button onClick={handleCreate}>
            <Plus className="h-4 w-4 mr-2" /> Add Service
          </Button>
        </div>
      }
    >
      <DataTable
        data={items}
        columns={columns}
        rowKey={(item) => item.serviceId}
        isLoading={isLoading}
        empty={{
          title: "No services found",
          description: "Add your first service.",
          icon: <Briefcase className="h-12 w-12" />,
        }}
        rowActions={(item) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => handleEdit(item)}>
                <Pencil className="h-4 w-4 mr-2" /> Edit
              </DropdownMenuItem>
              <DropdownMenuItem
                className="text-destructive"
                onClick={() => handleDelete(item)}
              >
                <Trash2 className="h-4 w-4 mr-2" /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      />

      <ServiceFormDialog open={formOpen} onOpenChange={setFormOpen} service={editing} />
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Delete Service"
        description={`Delete "${deletingItem?.title}"? This cannot be undone.`}
        onConfirm={onConfirmDelete}
        confirmText="Delete"
        variant="destructive"
      />
    </PageLayout>
  );
}
