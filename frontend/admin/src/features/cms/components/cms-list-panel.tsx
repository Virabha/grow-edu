"use client";

import { useCallback, useState, type ReactNode } from "react";
import { MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { VisibilitySummary } from "@/features/cms/components/visibility-summary";

type CmsListPanelProps<T> = {
  items: T[];
  columns: DataTableColumn<T>[];
  rowKey: (item: T) => string;
  isLoading: boolean;
  isError?: boolean;
  error?: unknown;
  onRetry?: () => void;
  emptyTitle: string;
  emptyDescription: string;
  emptyIcon: ReactNode;
  noun: string;
  isActive: (item: T) => boolean;
  createLabel: string;
  onCreate: () => void;
  onEdit: (item: T) => void;
  onDelete: (item: T) => void;
  deleteTitle: string;
  deleteDescription: (item: T | null) => string;
  extraRowActions?: (item: T) => ReactNode;
  fillHeight?: boolean;
};

export function CmsListPanel<T>({
  items,
  columns,
  rowKey,
  isLoading,
  isError,
  error,
  onRetry,
  emptyTitle,
  emptyDescription,
  emptyIcon,
  noun,
  isActive,
  createLabel,
  onCreate,
  onEdit,
  onDelete,
  deleteTitle,
  deleteDescription,
  extraRowActions,
  fillHeight = false,
}: CmsListPanelProps<T>) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState<T | null>(null);

  const handleDelete = useCallback((item: T) => {
    setDeleting(item);
    setConfirmOpen(true);
  }, []);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2">
        <VisibilitySummary
          total={items.length}
          visible={items.filter(isActive).length}
          noun={noun}
          isLoading={isLoading}
        />
        <Button size="sm" className="h-9 shrink-0 gap-1.5" onClick={onCreate}>
          <Plus className="size-3.5" />
          {createLabel}
        </Button>
      </div>
      <DataTable
        data={items}
        columns={columns}
        rowKey={rowKey}
        isLoading={isLoading}
        isError={isError}
        error={error}
        onRetry={onRetry}
        fillHeight={fillHeight}
        empty={{
          title: emptyTitle,
          description: emptyDescription,
          icon: emptyIcon,
        }}
        rowActions={(item) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="size-9" aria-label="Actions">
                <MoreHorizontal className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => onEdit(item)}>
                <Pencil className="mr-2 size-3.5" /> Edit
              </DropdownMenuItem>
              {extraRowActions?.(item)}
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
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={deleteTitle}
        description={deleteDescription(deleting)}
        onConfirm={() => {
          if (deleting) onDelete(deleting);
        }}
        confirmText="Delete"
        variant="destructive"
      />
    </div>
  );
}
