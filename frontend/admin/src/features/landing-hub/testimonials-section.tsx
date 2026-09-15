"use client";

import { useState } from "react";
import { MessageSquare, Star } from "lucide-react";
import { DataTableColumn } from "@/components/ui/data-table";
import { CmsListPanel } from "@/features/cms/components/cms-list-panel";
import { TestimonialFormDialog } from "@/features/cms/components/testimonial-form-dialog";
import { VisibilityBadge } from "@/features/cms/components/visibility-summary";
import { useDeleteTestimonial, useTestimonialsAdmin } from "@/features/cms/hooks/use-cms";
import type { Testimonial } from "@/features/cms/types";

const columns: DataTableColumn<Testimonial>[] = [
  { key: "name", header: "Name", className: "font-medium", cell: (item) => item.name },
  {
    key: "role",
    header: "Role",
    hideBelow: "md",
    className: "text-muted-foreground",
    cell: (item) => [item.role, item.company].filter(Boolean).join(", ") || "—",
  },
  {
    key: "text",
    header: "Quote",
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
        <Star className="size-3 fill-yellow-400 text-yellow-400" />
        <span className="text-sm">{item.rating}</span>
      </div>
    ),
  },
  { key: "displayOrder", header: "Order", width: "80px", cell: (item) => item.displayOrder },
  {
    key: "isActive",
    header: "Status",
    width: "80px",
    cell: (item) => <VisibilityBadge isActive={item.isActive} />,
  },
];

export function TestimonialsSection({ fillHeight = false }: { fillHeight?: boolean }) {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Testimonial | null>(null);
  const { data: items = [], isLoading, isError, error, refetch } =
    useTestimonialsAdmin();
  const deleteItem = useDeleteTestimonial();

  return (
    <>
      <CmsListPanel
        items={items}
        columns={columns}
        rowKey={(item) => item.testimonialId}
        isLoading={isLoading}
        isError={isError}
        error={error}
        onRetry={() => void refetch()}
        emptyTitle="No testimonials yet"
        emptyDescription="Learner quotes on the home page use this list."
        emptyIcon={<MessageSquare className="h-12 w-12" />}
        noun="testimonials"
        isActive={(i) => i.isActive}
        createLabel="New testimonial"
        onCreate={() => {
          setEditing(null);
          setFormOpen(true);
        }}
        onEdit={(item) => {
          setEditing(item);
          setFormOpen(true);
        }}
        onDelete={(item) => deleteItem.mutate(item.testimonialId)}
        deleteTitle="Delete testimonial?"
        deleteDescription={(item) =>
          `"${item?.name}"'s testimonial will be removed. This cannot be undone.`
        }
        fillHeight={fillHeight}
      />
      <TestimonialFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        testimonial={editing}
      />
    </>
  );
}
