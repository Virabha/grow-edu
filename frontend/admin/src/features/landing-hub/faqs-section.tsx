"use client";

import { useState } from "react";
import { HelpCircle } from "lucide-react";
import { DataTableColumn } from "@/components/ui/data-table";
import { CmsListPanel } from "@/features/cms/components/cms-list-panel";
import { FaqFormDialog } from "@/features/cms/components/faq-form-dialog";
import { VisibilityBadge } from "@/features/cms/components/visibility-summary";
import { useDeleteFaq, useFaqsAdmin } from "@/features/cms/hooks/use-cms";
import type { Faq } from "@/features/cms/types";

const columns: DataTableColumn<Faq>[] = [
  {
    key: "question",
    header: "Question",
    className: "max-w-[300px] truncate font-medium",
    cell: (faq) => faq.question,
  },
  {
    key: "answer",
    header: "Answer",
    hideBelow: "md",
    className: "max-w-[300px] truncate text-muted-foreground",
    cell: (faq) => faq.answer,
  },
  { key: "displayOrder", header: "Order", width: "80px", cell: (faq) => faq.displayOrder },
  {
    key: "isActive",
    header: "Status",
    width: "80px",
    cell: (faq) => <VisibilityBadge isActive={faq.isActive} />,
  },
];

export function FaqsSection({ fillHeight = false }: { fillHeight?: boolean }) {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Faq | null>(null);
  const { data: faqs = [], isLoading, isError, error, refetch } = useFaqsAdmin();
  const deleteFaq = useDeleteFaq();

  return (
    <>
      <CmsListPanel
        items={faqs}
        columns={columns}
        rowKey={(faq) => faq.faqId}
        isLoading={isLoading}
        isError={isError}
        error={error}
        onRetry={() => void refetch()}
        emptyTitle="No FAQs yet"
        emptyDescription="Add questions learners see on the home page."
        emptyIcon={<HelpCircle className="h-12 w-12" />}
        noun="FAQs"
        isActive={(f) => f.isActive}
        createLabel="New FAQ"
        onCreate={() => {
          setEditing(null);
          setFormOpen(true);
        }}
        onEdit={(faq) => {
          setEditing(faq);
          setFormOpen(true);
        }}
        onDelete={(faq) => deleteFaq.mutate(faq.faqId)}
        deleteTitle="Delete FAQ?"
        deleteDescription={(item) =>
          `"${item?.question}" will be removed. This cannot be undone.`
        }
        fillHeight={fillHeight}
      />
      <FaqFormDialog open={formOpen} onOpenChange={setFormOpen} faq={editing} />
    </>
  );
}
