"use client";
import { PageLayout } from "@/components/layout/page-layout";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DataTable } from "@/components/ui/data-table";
import type { DataTableColumn } from "@/components/ui/data-table";
import {
  Plus,
  MoreHorizontal,
  Pencil,
  Trash2,
  Power,
  PowerOff,
  Image as ImageIcon,
} from "lucide-react";
import { useState, useCallback } from "react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { BackButton } from "@/components/ui/back-button";
import {
  useBannersAdmin,
  useDeleteBanner,
  useToggleBannerStatus,
} from "@/features/cms/hooks/use-cms";
import { BannerFormDialog } from "@/features/cms/components/banner-form-dialog";
import {
  VisibilityBadge,
  VisibilitySummary,
} from "@/features/cms/components/visibility-summary";
import type { Banner } from "@/features/cms/types";

const columns: DataTableColumn<Banner>[] = [
  {
    key: "title",
    header: "Title",
    className: "font-medium",
    cell: (b) => b.title,
  },
  {
    key: "imageUrl",
    header: "Image",
    cell: (b) =>
      b.imageUrl ? (
        <a
          href={b.imageUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm text-primary"
        >
          View
        </a>
      ) : (
        "—"
      ),
  },
  {
    key: "displayOrder",
    header: "Order",
    cell: (b) => b.displayOrder,
  },
  {
    key: "isActive",
    header: "Status",
    cell: (b) => <VisibilityBadge isActive={b.isActive} />,
  },
];

export default function AdminBannersPage() {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Banner | null>(null);
  const { data: banners = [], isLoading, isError, error, refetch } =
    useBannersAdmin();
  const deleteBanner = useDeleteBanner();
  const toggleStatus = useToggleBannerStatus();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deletingBanner, setDeletingBanner] = useState<Banner | null>(null);

  const handleDeleteClick = useCallback((b: Banner) => {
    setDeletingBanner(b);
    setConfirmOpen(true);
  }, []);

  const onConfirmDelete = useCallback(() => {
    if (deletingBanner) deleteBanner.mutate(deletingBanner.bannerId);
  }, [deletingBanner, deleteBanner]);

  return (
    <PageLayout
      scrollable={false}
      className="flex min-h-0 flex-1 flex-col gap-2.5"
      header="Banners"
      description="Hero banners and promos on the learner site."
      actions={
        <div className="flex items-center gap-2">
          <BackButton
            href="/admin/landing"
            label="Landing"
            className="h-9 gap-1.5"
          />
          <Button
            size="sm"
            className="h-9 gap-1.5"
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus className="size-3.5" />
            New banner
          </Button>
        </div>
      }
    >
      <VisibilitySummary
        total={banners.length}
        visible={banners.filter((b) => b.isActive).length}
        noun="banners"
        isLoading={isLoading}
        className="shrink-0"
      />
      <DataTable
        data={banners}
        columns={columns}
        rowKey={(b) => b.bannerId}
        isLoading={isLoading}
        isError={isError}
        error={error}
        onRetry={() => void refetch()}
        fillHeight
        empty={{
          title: "No banners",
          description: "Add a banner to show on the learner homepage.",
          icon: <ImageIcon className="h-12 w-12" />,
        }}
        rowActions={(b) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="size-9"
                aria-label={`Actions for ${b.title}`}
              >
                <MoreHorizontal className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onClick={() => {
                  setEditing(b);
                  setFormOpen(true);
                }}
              >
                <Pencil className="mr-2 size-3.5" /> Edit
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() =>
                  toggleStatus.mutate({
                    bannerId: b.bannerId,
                    activate: !b.isActive,
                  })
                }
              >
                {b.isActive ? (
                  <>
                    <PowerOff className="mr-2 size-3.5" /> Deactivate
                  </>
                ) : (
                  <>
                    <Power className="mr-2 size-3.5" /> Activate
                  </>
                )}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-destructive"
                onClick={() => handleDeleteClick(b)}
              >
                <Trash2 className="mr-2 size-3.5" /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      />
      <BannerFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        banner={editing}
      />
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Delete banner?"
        description="This banner will be removed. This cannot be undone."
        onConfirm={onConfirmDelete}
        confirmText="Delete"
        variant="destructive"
      />
    </PageLayout>
  );
}
