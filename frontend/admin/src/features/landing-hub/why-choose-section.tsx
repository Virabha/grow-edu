"use client";

import { useState } from "react";
import { Award } from "lucide-react";
import { CmsListPanel } from "@/features/cms/components/cms-list-panel";
import { WhyChooseFormDialog } from "@/features/cms/components/why-choose-form-dialog";
import { useDeleteWhyChooseUs, useWhyChooseUsAdmin } from "@/features/cms/hooks/use-cms";
import type { WhyChooseUs } from "@/features/cms/types";

export function WhyChooseSection() {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<WhyChooseUs | null>(null);
  const { data: items = [], isLoading, isError, error, refetch } = useWhyChooseUsAdmin();
  const deleteItem = useDeleteWhyChooseUs();

  return (
    <>
      <CmsListPanel
        items={items}
        rowKey={(item) => item.id}
        itemView={(item) => ({
          title: item.title,
          detail: item.description || item.iconName,
        })}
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
      />
      <WhyChooseFormDialog open={formOpen} onOpenChange={setFormOpen} item={editing} />
    </>
  );
}
