"use client";
import { PageLayout } from "@/components/layout/page-layout";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { DataTable } from "@/components/ui/data-table";
import type { DataTableColumn } from "@/components/ui/data-table";
import { Plus, MoreHorizontal, Pencil, Trash2, Power, PowerOff, Image as ImageIcon } from "lucide-react";
import { useState, useCallback } from "react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { BackButton } from "@/components/ui/back-button";
import { useBannersAdmin, useDeleteBanner, useToggleBannerStatus } from "@/features/cms/hooks/use-cms";
import { BannerFormDialog } from "@/features/cms/components/banner-form-dialog";
import { VisibilityBadge, VisibilitySummary } from "@/features/cms/components/visibility-summary";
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
        <a href={b.imageUrl} target="_blank" rel="noopener noreferrer" className="text-primary text-sm">
          View
        </a>
      ) : (
        "-"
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
  const { data: banners = [], isLoading, isError, error, refetch } = useBannersAdmin();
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
      className="flex min-h-0 flex-1 flex-col"
      header="Banners"
      description="Manage hero banners and promos on the learner site."
      actions={<BackButton href="/admin/landing" label="Back to Landing" />}
    >
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-3">
          <VisibilitySummary
            total={banners.length}
            visible={banners.filter((b) => b.isActive).length}
            noun="banners"
            isLoading={isLoading}
          />
          <Button
            className="ml-auto shrink-0"
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4 mr-2" /> Add Banner
          </Button>
        </div>
        <DataTable
          data={banners}
          columns={columns}
          rowKey={(b) => b.bannerId}
          isLoading={isLoading}
          isError={isError}
          error={error}
          onRetry={() => void refetch()}
          empty={{
            title: "No banners",
            description: "Add a banner to show on the learner homepage.",
            icon: <ImageIcon className="h-12 w-12" />,
          }}
          rowActions={(b) => (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm">
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem
                  onClick={() => {
                    setEditing(b);
                    setFormOpen(true);
                  }}
                >
                  <Pencil className="h-4 w-4 mr-2" /> Edit
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() =>
                    toggleStatus.mutate({ bannerId: b.bannerId, activate: !b.isActive })
                  }
                >
                  {b.isActive ? (
                    <>
                      <PowerOff className="h-4 w-4 mr-2" /> Deactivate
                    </>
                  ) : (
                    <>
                      <Power className="h-4 w-4 mr-2" /> Activate
                    </>
                  )}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="text-destructive"
                  onClick={() => handleDeleteClick(b)}
                >
                  <Trash2 className="h-4 w-4 mr-2" /> Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        />
      </div>
      <BannerFormDialog open={formOpen} onOpenChange={setFormOpen} banner={editing} />
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Delete Banner"
        description="Delete this banner? This action cannot be undone."
        onConfirm={onConfirmDelete}
        confirmText="Delete"
        variant="destructive"
      />
    </PageLayout>
  );
}
