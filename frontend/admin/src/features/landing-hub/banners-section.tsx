"use client";

import { useState } from "react";
import { Image as ImageIcon, Power, PowerOff } from "lucide-react";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { CmsListPanel } from "@/features/cms/components/cms-list-panel";
import { BannerFormDialog } from "@/features/cms/components/banner-form-dialog";
import {
  useBannersAdmin,
  useDeleteBanner,
  useToggleBannerStatus,
} from "@/features/cms/hooks/use-cms";
import type { Banner } from "@/features/cms/types";

export function BannersSection() {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Banner | null>(null);
  const { data: banners = [], isLoading, isError, error, refetch } = useBannersAdmin();
  const deleteBanner = useDeleteBanner();
  const toggleStatus = useToggleBannerStatus();

  return (
    <>
      <CmsListPanel
        items={banners}
        rowKey={(b) => b.bannerId}
        itemView={(banner) => ({
          title: banner.title,
          detail: banner.subtitle || banner.ctaText || undefined,
          media: banner.imageUrl ? (
            <img src={banner.imageUrl} alt="" className="size-12 rounded object-cover" />
          ) : (
            <ImageIcon className="size-12 rounded bg-muted p-3 text-muted-foreground" />
          ),
        })}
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
