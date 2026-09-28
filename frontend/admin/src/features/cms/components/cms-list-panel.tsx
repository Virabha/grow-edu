"use client";

import { useCallback, useState, type ReactNode } from "react";
import { AlertTriangle, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getApiError } from "@/lib/api/errors";
import {
  VisibilityBadge,
  VisibilitySummary,
} from "@/features/cms/components/visibility-summary";

type CmsListPanelProps<T> = {
  items: T[];
  rowKey: (item: T) => string;
  itemView: (item: T) => { title: string; detail?: string; media?: ReactNode };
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
};

export function CmsListPanel<T>({
  items,
  rowKey,
  itemView,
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
}: CmsListPanelProps<T>) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState<T | null>(null);

  const handleDelete = useCallback((item: T) => {
    setDeleting(item);
    setConfirmOpen(true);
  }, []);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2.5">
      <div className="flex flex-col gap-2">
        <div className="flex justify-end">
          <Button size="sm" className="h-9 shrink-0 gap-1.5" onClick={onCreate}>
            <Plus className="size-3.5" />
            {createLabel}
          </Button>
        </div>
        <VisibilitySummary
          total={items.length}
          visible={items.filter(isActive).length}
          noun={noun}
          isLoading={isLoading}
        />
      </div>
      {isLoading ? (
        <div className="space-y-2">
          {[0, 1, 2].map((row) => (
            <Skeleton key={row} className="h-14 w-full rounded-md" />
          ))}
        </div>
      ) : isError ? (
        <ListError error={error} onRetry={onRetry} />
      ) : items.length === 0 ? (
        <EmptyState title={emptyTitle} description={emptyDescription} icon={emptyIcon} />
      ) : (
        <ul className="space-y-2">
          {items.map((item) => {
            const view = itemView(item);
            return (
              <li
                key={rowKey(item)}
                className="flex items-center gap-2 rounded-md border border-border bg-card px-2 py-2"
              >
                {view.media ? <div className="shrink-0">{view.media}</div> : null}
                <button
                  type="button"
                  className="min-w-0 flex-1 rounded-md px-1 py-0.5 text-left hover:bg-muted/50"
                  onClick={() => onEdit(item)}
                >
                  <span className="block truncate text-sm font-medium">{view.title}</span>
                  {view.detail ? (
                    <span className="block truncate text-xs text-muted-foreground">{view.detail}</span>
                  ) : null}
                </button>
                <span className="shrink-0">
                  <VisibilityBadge isActive={isActive(item)} />
                </span>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="size-8 shrink-0" aria-label={`Actions for ${view.title}`}>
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
              </li>
            );
          })}
        </ul>
      )}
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

function ListError({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const detail = getApiError(error, "Could not load this list.");
  const denied = detail.statusCode === 401 || detail.statusCode === 403;
  return (
    <EmptyState
      title="Could not load this list"
      description={denied ? "Your account does not have permission to view this." : detail.message}
      icon={<AlertTriangle className="h-12 w-12 text-destructive" />}
      action={onRetry ? { label: "Try again", onClick: onRetry } : undefined}
    />
  );
}
