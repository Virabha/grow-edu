"use client";
import { PageLayout } from "@/components/layout/page-layout";
import { Button } from "@/components/ui/button";
import { VisibilityBadge, VisibilitySummary } from "@/features/cms/components/visibility-summary";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { DataTable } from "@/components/ui/data-table";
import type { DataTableColumn } from "@/components/ui/data-table";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Plus, MoreHorizontal, Pencil, Trash2, MessageSquare, Star } from "lucide-react";
import { useState, useCallback } from "react";
import { useTestimonialsAdmin, useDeleteTestimonial } from "@/features/cms/hooks/use-cms";
import { TestimonialFormDialog } from "@/features/cms/components/testimonial-form-dialog";
import { BackButton } from "@/components/ui/back-button";
import type { Testimonial } from "@/features/cms/types";

const columns: DataTableColumn<Testimonial>[] = [
  {
    key: "name",
    header: "Name",
    className: "font-medium",
    cell: (item) => item.name,
  },
  {
    key: "role",
    header: "Role",
    hideBelow: "md",
    className: "text-muted-foreground",
    cell: (item) => [item.role, item.company].filter(Boolean).join(", ") || "-",
  },
  {
    key: "text",
    header: "Text",
    hideBelow: "lg",
    className: "max-w-[250px] truncate text-muted-foreground",
    cell: (item) => item.text,
  },
  {
    key: "rating",
    header: "Rating",
    width: "80px",
    cell: (item) => (
      <div className="flex items-center gap-1">
        <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
        <span className="text-sm">{item.rating}</span>
      </div>
    ),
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

export default function AdminTestimonialsPage() {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Testimonial | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deletingItem, setDeletingItem] = useState<Testimonial | null>(null);
  const { data: items = [], isLoading, isError, error, refetch } = useTestimonialsAdmin();
  const deleteItem = useDeleteTestimonial();

  const handleEdit = useCallback((item: Testimonial) => {
    setEditing(item);
    setFormOpen(true);
  }, []);

  const handleCreate = useCallback(() => {
    setEditing(null);
    setFormOpen(true);
  }, []);

  const handleDelete = useCallback((item: Testimonial) => {
    setDeletingItem(item);
    setConfirmOpen(true);
  }, []);

  const onConfirmDelete = useCallback(() => {
    if (deletingItem) deleteItem.mutate(deletingItem.testimonialId);
  }, [deletingItem, deleteItem]);

  return (
    <PageLayout
      scrollable={false}
      className="flex min-h-0 flex-1 flex-col"
      header="Testimonials"
      description="Manage student testimonials shown on the landing page."
      actions={
        <div className="flex items-center gap-2">
          <BackButton href="/admin/landing" />
          <Button onClick={handleCreate}>
            <Plus className="h-4 w-4 mr-2" /> Add Testimonial
          </Button>
        </div>
      }
    >
      <VisibilitySummary
        total={items.length}
        visible={items.filter((i) => i.isActive).length}
        noun="testimonials"
        isLoading={isLoading}
      />
      <DataTable
        data={items}
        columns={columns}
        rowKey={(item) => item.testimonialId}
        isLoading={isLoading}
        isError={isError}
        error={error}
        onRetry={() => void refetch()}
        empty={{
          title: "No testimonials found",
          description: "Add your first testimonial.",
          icon: <MessageSquare className="h-12 w-12" />,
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

      <TestimonialFormDialog open={formOpen} onOpenChange={setFormOpen} testimonial={editing} />
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Delete Testimonial"
        description={`Delete "${deletingItem?.name}"'s testimonial? This cannot be undone.`}
        onConfirm={onConfirmDelete}
        confirmText="Delete"
        variant="destructive"
      />
    </PageLayout>
  );
}
