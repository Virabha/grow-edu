"use client";

import { useState } from "react";
import { HelpCircle } from "lucide-react";
import { CmsListPanel } from "@/features/cms/components/cms-list-panel";
import { FaqFormDialog } from "@/features/cms/components/faq-form-dialog";
import { useDeleteFaq, useFaqsAdmin } from "@/features/cms/hooks/use-cms";
import type { Faq } from "@/features/cms/types";

export function FaqsSection() {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Faq | null>(null);
  const { data: faqs = [], isLoading, isError, error, refetch } = useFaqsAdmin();
  const deleteFaq = useDeleteFaq();

  return (
    <>
      <CmsListPanel
        items={faqs}
        rowKey={(faq) => faq.faqId}
        itemView={(faq) => ({ title: faq.question, detail: faq.answer })}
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
      />
      <FaqFormDialog open={formOpen} onOpenChange={setFormOpen} faq={editing} />
    </>
  );
}
