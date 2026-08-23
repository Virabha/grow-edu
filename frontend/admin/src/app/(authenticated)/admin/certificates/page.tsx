"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Copy,
  MoreHorizontal,
  Pencil,
  Plus,
  ScrollText,
  Star,
  Trash2,
} from "lucide-react";

import { PageLayout } from "@/components/layout/page-layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { CertificatePreview } from "@/features/certificates/components/certificate-preview";
import { TemplateGalleryDialog } from "@/features/certificates/components/template-gallery-dialog";
import {
  useCertificateTemplates,
  useDeleteCertificateTemplate,
  useDuplicateCertificateTemplate,
  useMakeDefaultTemplate,
} from "@/features/certificates/hooks/use-certificates";
import type { CertificateTemplate } from "@/features/certificates/types";

export default function CertificatesPage() {
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [deleting, setDeleting] = useState<CertificateTemplate | null>(null);

  const { data, isLoading } = useCertificateTemplates();
  const duplicate = useDuplicateCertificateTemplate();
  const makeDefault = useMakeDefaultTemplate();
  const remove = useDeleteCertificateTemplate();

  const templates = data ?? [];

  return (
    <PageLayout
      subtitle="Learning"
      header="Certificate"
      description="The certificates learners receive when they complete a course. Start from a ready-made design or build your own."
      actions={
        <Button size="sm" className="gap-1.5" onClick={() => setGalleryOpen(true)}>
          <Plus className="size-3.5" />
          New template
        </Button>
      }
    >
      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((key) => (
            <Skeleton key={key} className="h-64 w-full rounded-xl" />
          ))}
        </div>
      ) : templates.length === 0 ? (
        <EmptyState
          title="No certificate templates yet"
          description="Pick one of the ready-made designs to get started — you can change everything about it afterwards."
          icon={<ScrollText className="h-12 w-12" />}
          action={{
            label: "Browse templates",
            onClick: () => setGalleryOpen(true),
          }}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {templates.map((template) => (
            <div
              key={template.designId}
              className="group overflow-hidden rounded-xl border border-border bg-card transition-shadow hover:shadow-md"
            >
              <Link
                href={`/admin/certificates/${template.designId}`}
                className="block border-b border-border bg-muted/30"
              >
                <CertificatePreview design={template.design} />
              </Link>

              <div className="flex items-start justify-between gap-2 p-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="truncate text-sm font-medium">
                      {template.name}
                    </p>
                    {template.isDefault && (
                      <Badge
                        variant="outline"
                        className="shrink-0 border-emerald-200 bg-emerald-100 text-[10px] text-emerald-800"
                      >
                        Default
                      </Badge>
                    )}
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                    {template.description || "No description"}
                  </p>
                </div>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8 shrink-0"
                      aria-label={`Actions for ${template.name}`}
                    >
                      <MoreHorizontal className="size-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    <DropdownMenuItem asChild>
                      <Link href={`/admin/certificates/${template.designId}`}>
                        <Pencil className="mr-2 size-3.5" />
                        Edit
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => duplicate.mutate(template.designId)}
                    >
                      <Copy className="mr-2 size-3.5" />
                      Duplicate
                    </DropdownMenuItem>
                    {!template.isDefault && (
                      <DropdownMenuItem
                        onClick={() => makeDefault.mutate(template.designId)}
                      >
                        <Star className="mr-2 size-3.5" />
                        Make default
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      disabled={template.isDefault}
                      onClick={() => setDeleting(template)}
                      className="text-destructive focus:text-destructive"
                    >
                      <Trash2 className="mr-2 size-3.5" />
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          ))}
        </div>
      )}

      <TemplateGalleryDialog open={galleryOpen} onOpenChange={setGalleryOpen} />

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete "${deleting?.name}"?`}
        description="This cannot be undone. A template still attached to a course cannot be deleted."
        confirmText="Delete"
        variant="destructive"
        onConfirm={() => {
          if (deleting) remove.mutate(deleting.designId);
          setDeleting(null);
        }}
      />
    </PageLayout>
  );
}
