"use client";

import { useState } from "react";
import { Image as ImageIcon, Power, PowerOff } from "lucide-react";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { DataTableColumn } from "@/components/ui/data-table";
import { CmsListPanel } from "@/features/cms/components/cms-list-panel";
import { BannerFormDialog } from "@/features/cms/components/banner-form-dialog";
import { VisibilityBadge } from "@/features/cms/components/visibility-summary";
import {
  useBannersAdmin,
  useDeleteBanner,
  useToggleBannerStatus,
} from "@/features/cms/hooks/use-cms";
import type { Banner } from "@/features/cms/types";

const columns: DataTableColumn<Banner>[] = [
  { key: "title", header: "Title", className: "font-medium", cell: (b) => b.title },
  {
    key: "imageUrl",
    header: "Image",
    cell: (b) =>
      b.imageUrl ? (
        <a href={b.imageUrl} target="_blank" rel="noopener noreferrer" className="text-sm text-primary">
          View
        </a>
      ) : (
        "—"
      ),
  },
  { key: "displayOrder", header: "Order", cell: (b) => b.displayOrder },
  { key: "isActive", header: "Status", cell: (b) => <VisibilityBadge isActive={b.isActive} /> },
];

export function BannersSection({ fillHeight = false }: { fillHeight?: boolean }) {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Banner | null>(null);
  const { data: banners = [], isLoading, isError, error, refetch } = useBannersAdmin();
  const deleteBanner = useDeleteBanner();
  const toggleStatus = useToggleBannerStatus();

  return (
    <>
      <CmsListPanel
        items={banners}
        columns={columns}
        rowKey={(b) => b.bannerId}
        isLoading={isLoading}
        isError={isError}
        error={error}
        onRetry={() => void refetch()}
        emptyTitle="No banners"
        emptyDescription="Add a banner for the learner homepage hero rotator."
        emptyIcon={<ImageIcon className="h-12 w-12" />}
        noun="banners"
        isActive={(b) => b.isActive}
        createLabel="New banner"
        onCreate={() => {
          setEditing(null);
          setFormOpen(true);
        }}
        onEdit={(b) => {
          setEditing(b);
          setFormOpen(true);
        }}
        onDelete={(b) => deleteBanner.mutate(b.bannerId)}
        deleteTitle="Delete banner?"
        deleteDescription={() => "This banner will be removed. This cannot be undone."}
        fillHeight={fillHeight}
        extraRowActions={(b) => (
          <DropdownMenuItem
            onClick={() =>
              toggleStatus.mutate({ bannerId: b.bannerId, activate: !b.isActive })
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
        )}
      />
      <BannerFormDialog open={formOpen} onOpenChange={setFormOpen} banner={editing} />
    </>
  );
}
