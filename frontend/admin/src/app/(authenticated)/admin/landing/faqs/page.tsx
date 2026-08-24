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
import { Plus, MoreHorizontal, Pencil, Trash2, HelpCircle } from "lucide-react";
import { useState, useCallback } from "react";
import { useFaqsAdmin, useDeleteFaq } from "@/features/cms/hooks/use-cms";
import { FaqFormDialog } from "@/features/cms/components/faq-form-dialog";
import { BackButton } from "@/components/ui/back-button";
import type { Faq } from "@/features/cms/types";

const columns: DataTableColumn<Faq>[] = [
  {
    key: "question",
    header: "Question",
    headerClassName: "max-w-[300px]",
    className: "max-w-[300px] truncate font-medium",
    cell: (faq) => faq.question,
  },
  {
    key: "answer",
    header: "Answer",
    headerClassName: "max-w-[300px]",
    className: "max-w-[300px] truncate text-muted-foreground",
    hideBelow: "md",
    cell: (faq) => faq.answer,
  },
  {
    key: "displayOrder",
    header: "Order",
    width: "80px",
    cell: (faq) => faq.displayOrder,
  },
  {
    key: "isActive",
    header: "Status",
    width: "80px",
    cell: (faq) => <VisibilityBadge isActive={faq.isActive} />,
  },
];

export default function AdminFaqsPage() {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Faq | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deletingItem, setDeletingItem] = useState<Faq | null>(null);
  const { data: faqs = [], isLoading, isError, error, refetch } =
    useFaqsAdmin();
  const deleteFaq = useDeleteFaq();

  const handleEdit = useCallback((faq: Faq) => {
    setEditing(faq);
    setFormOpen(true);
  }, []);

  const handleCreate = useCallback(() => {
    setEditing(null);
    setFormOpen(true);
  }, []);

  const handleDelete = useCallback((faq: Faq) => {
    setDeletingItem(faq);
    setConfirmOpen(true);
  }, []);

  const onConfirmDelete = useCallback(() => {
    if (deletingItem) deleteFaq.mutate(deletingItem.faqId);
  }, [deletingItem, deleteFaq]);

  return (
    <PageLayout
      scrollable={false}
      className="flex min-h-0 flex-1 flex-col gap-2.5"
      header="FAQs"
      description="Questions answered on the learner site."
      actions={
        <div className="flex items-center gap-2">
          <BackButton
            href="/admin/landing"
            label="Landing"
            className="h-9 gap-1.5"
          />
          <Button size="sm" className="h-9 gap-1.5" onClick={handleCreate}>
            <Plus className="size-3.5" />
            New FAQ
          </Button>
        </div>
      }
    >
      <VisibilitySummary
        total={faqs.length}
        visible={faqs.filter((f) => f.isActive).length}
        noun="FAQs"
        isLoading={isLoading}
        className="shrink-0"
      />
      <DataTable
        data={faqs}
        columns={columns}
        rowKey={(faq) => faq.faqId}
        isLoading={isLoading}
        isError={isError}
        error={error}
        onRetry={() => void refetch()}
        fillHeight
        empty={{
          title: "No FAQs yet",
          description: "Add your first FAQ to help learners.",
          icon: <HelpCircle className="h-12 w-12" />,
        }}
        rowActions={(faq) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="size-9"
                aria-label={`Actions for FAQ`}
              >
                <MoreHorizontal className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => handleEdit(faq)}>
                <Pencil className="mr-2 size-3.5" /> Edit
              </DropdownMenuItem>
              <DropdownMenuItem
                className="text-destructive"
                onClick={() => handleDelete(faq)}
              >
                <Trash2 className="mr-2 size-3.5" /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      />

      <FaqFormDialog open={formOpen} onOpenChange={setFormOpen} faq={editing} />
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Delete FAQ?"
        description={`"${deletingItem?.question}" will be removed. This cannot be undone.`}
        onConfirm={onConfirmDelete}
        confirmText="Delete"
        variant="destructive"
      />
    </PageLayout>
  );
}
