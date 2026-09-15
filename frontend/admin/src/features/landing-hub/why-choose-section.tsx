"use client";

import { useState } from "react";
import { Award } from "lucide-react";
import { DataTableColumn } from "@/components/ui/data-table";
import { CmsListPanel } from "@/features/cms/components/cms-list-panel";
import { WhyChooseFormDialog } from "@/features/cms/components/why-choose-form-dialog";
import { VisibilityBadge } from "@/features/cms/components/visibility-summary";
import { useDeleteWhyChooseUs, useWhyChooseUsAdmin } from "@/features/cms/hooks/use-cms";
import type { WhyChooseUs } from "@/features/cms/types";

const columns: DataTableColumn<WhyChooseUs>[] = [
  { key: "iconName", header: "Icon", className: "font-mono text-sm", cell: (item) => item.iconName },
  { key: "title", header: "Title", className: "font-medium", cell: (item) => item.title },
  {
    key: "description",
    header: "Description",
    hideBelow: "md",
    className: "max-w-[250px] truncate text-muted-foreground",
    cell: (item) => item.description || "—",
  },
  { key: "displayOrder", header: "Order", width: "80px", cell: (item) => item.displayOrder },
  {
    key: "isActive",
    header: "Status",
    width: "80px",
    cell: (item) => <VisibilityBadge isActive={item.isActive} />,
  },
];

export function WhyChooseSection({ fillHeight = false }: { fillHeight?: boolean }) {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<WhyChooseUs | null>(null);
  const { data: items = [], isLoading, isError, error, refetch } = useWhyChooseUsAdmin();
  const deleteItem = useDeleteWhyChooseUs();

  return (
    <>
      <CmsListPanel
        items={items}
        columns={columns}
        rowKey={(item) => item.id}
        isLoading={isLoading}
        isError={isError}
        error={error}
        onRetry={() => void refetch()}
        emptyTitle="No items yet"
        emptyDescription="Add trust points for the why-choose-us block."
        emptyIcon={<Award className="h-12 w-12" />}
        noun="trust points"
        isActive={(i) => i.isActive}
        createLabel="New item"
        onCreate={() => {
          setEditing(null);
          setFormOpen(true);
        }}
        onEdit={(item) => {
          setEditing(item);
          setFormOpen(true);
        }}
        onDelete={(item) => deleteItem.mutate(item.id)}
        deleteTitle="Delete item?"
        deleteDescription={(item) =>
          `"${item?.title}" will be removed. This cannot be undone.`
        }
        fillHeight={fillHeight}
      />
      <WhyChooseFormDialog open={formOpen} onOpenChange={setFormOpen} item={editing} />
    </>
  );
}
