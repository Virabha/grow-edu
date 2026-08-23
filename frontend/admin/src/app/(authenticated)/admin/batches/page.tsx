"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { PageLayout } from "@/components/layout/page-layout";
import { PageFilters } from "@/components/layout/page-filters";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  LiveStateBadge,
  ReviewStateBadge,
} from "@/features/course-review/components/review-state-badge";
import { SubmitForReviewDialog } from "@/features/course-review/components/submit-for-review-dialog";
import {
  usePublishCourse,
  useSetCourseActive,
} from "@/features/course-review/hooks/use-course-review";
import { DataTableSkeleton } from "@/components/ui/data-table-skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  BookOpen,
  GraduationCap,
  Eye,
  MoreHorizontal,
  Pencil,
  Plus,
  Power,
  PowerOff,
  Send,
  Trash2,
  Upload,
  ExternalLink,
} from "lucide-react";
import {
  useBatches,
  useDeleteBatch,
} from "@/features/batches/hooks/use-batches";
import { BatchFormDialog } from "@/features/batches/components/batch-form-dialog";
import type { Batch, BatchStatus } from "@/features/batches/types";
import { useAuthStore } from "@/lib/store/auth-store";

const STATUS_TONE: Record<BatchStatus, string> = {
  DRAFT: "bg-zinc-500",
  UPCOMING: "bg-amber-500",
  ONGOING: "bg-emerald-600",
  COMPLETED: "bg-blue-600",
  ARCHIVED: "bg-zinc-400",
};

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function AdminBatchesPage() {
  const { user } = useAuthStore();
  const isAdmin = user?.role === "PLATFORM_ADMIN";
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Batch | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState<Batch | null>(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<BatchStatus | "ALL">("ALL");

  const { data, isLoading } = useBatches({
    search: search || undefined,
    status: status === "ALL" ? undefined : status,
    limit: 50,
  });
  const removeBatch = useDeleteBatch();
  const publish = usePublishCourse();
  const setActive = useSetCourseActive();
  const [submitting, setSubmitting] = useState<Batch | null>(null);

  const items = data?.data ?? [];

  const handleCreate = useCallback(() => {
    setEditing(null);
    setFormOpen(true);
  }, []);

  const handleEdit = useCallback((batch: Batch) => {
    setEditing(batch);
    setFormOpen(true);
  }, []);

  const handleDelete = useCallback((batch: Batch) => {
    setDeleting(batch);
    setConfirmOpen(true);
  }, []);

  const onConfirmDelete = useCallback(() => {
    if (deleting) removeBatch.mutate(deleting.batchId);
  }, [deleting, removeBatch]);

  return (
    <PageLayout
      subtitle="Cohorts"
      header="Batches"
      description="Live cohorts with schedules, recordings, and dedicated student rosters."
      actions={
        isAdmin ? (
          <Button size="sm" onClick={handleCreate} className="gap-1.5">
            <Plus className="size-3.5" />
            New batch
          </Button>
        ) : null
      }
      filters={
        <PageFilters
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search title, exam…"
        >
          <Select
            value={status}
            onValueChange={(v) => setStatus(v as BatchStatus | "ALL")}
          >
            <SelectTrigger className="h-8 w-full text-xs sm:w-[160px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All statuses</SelectItem>
              <SelectItem value="DRAFT">Draft</SelectItem>
              <SelectItem value="UPCOMING">Upcoming</SelectItem>
              <SelectItem value="ONGOING">Ongoing</SelectItem>
              <SelectItem value="COMPLETED">Completed</SelectItem>
              <SelectItem value="ARCHIVED">Archived</SelectItem>
            </SelectContent>
          </Select>
        </PageFilters>
      }
    >
      {isLoading ? (
        <DataTableSkeleton columnCount={7} rowCount={5} />
      ) : items.length === 0 ? (
        <EmptyState
          title="No batches yet"
          description="Create your first cohort to start scheduling live classes and uploading recordings."
          icon={<GraduationCap className="h-12 w-12" />}
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-card">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-b-border/70">
                  <TableHead className="font-display text-xs">Batch</TableHead>
                  <TableHead className="hidden font-display text-xs sm:table-cell">
                    Type
                  </TableHead>
                  <TableHead className="hidden font-display text-xs md:table-cell">
                    Target exam
                  </TableHead>
                  <TableHead className="hidden font-display text-xs lg:table-cell">
                    Dates
                  </TableHead>
                  <TableHead className="hidden font-display text-xs lg:table-cell">
                    Price
                  </TableHead>
                  <TableHead className="font-display text-xs">Status</TableHead>
                  <TableHead className="text-right font-display text-xs">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((b) => (
                  <TableRow
                    key={b.batchId}
                    className="border-b-border/60 transition-colors hover:bg-muted/40"
                  >
                    <TableCell>
                      <Link
                        href={`/admin/batches/${b.batchId}`}
                        className="font-medium hover:underline"
                      >
                        {b.title}
                      </Link>
                      {b.shortDescription && (
                        <p className="text-xs text-muted-foreground line-clamp-1">
                          {b.shortDescription}
                        </p>
                      )}
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      {b.deliveryMode === "RECORDED" ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                          <BookOpen className="size-3" />
                          Course
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/40 px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                          <GraduationCap className="size-3" />
                          Cohort
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="hidden md:table-cell text-muted-foreground">
                      {b.targetExam ?? "—"}
                    </TableCell>
                    <TableCell className="hidden lg:table-cell text-muted-foreground">
                      {formatDate(b.startDate)} – {formatDate(b.endDate)}
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">
                      {b.price === 0 ? (
                        <span className="font-medium text-green-600">Free</span>
                      ) : (
                        <span>
                          {b.currency} {b.price.toFixed(0)}
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col items-start gap-1">
                        <Badge className={STATUS_TONE[b.status]}>
                          {b.status}
                        </Badge>
                        <div className="flex flex-wrap items-center gap-1">
                          <ReviewStateBadge state={b.reviewState} />
                          <LiveStateBadge
                            publishedAt={b.publishedAt}
                            isActive={b.isActive}
                          />
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem asChild>
                            <Link href={`/admin/batches/${b.batchId}`}>
                              <ExternalLink className="h-4 w-4 mr-2" />
                              Manage
                            </Link>
                          </DropdownMenuItem>
                          {isAdmin && b.deliveryMode === "RECORDED" ? (
                            <DropdownMenuItem asChild>
                              <Link
                                href={`/admin/courses/${b.batchId}/edit`}
                              >
                                <Pencil className="h-4 w-4 mr-2" />
                                Edit course
                              </Link>
                            </DropdownMenuItem>
                          ) : isAdmin ? (
                            <DropdownMenuItem onClick={() => handleEdit(b)}>
                              <Pencil className="h-4 w-4 mr-2" />
                              Edit
                            </DropdownMenuItem>
                          ) : null}
                          <DropdownMenuSeparator />
                          {b.reviewState === "PENDING_REVIEW" ? (
                            <DropdownMenuItem asChild>
                              <Link href={`/admin/courses/review/${b.batchId}`}>
                                <Eye className="h-4 w-4 mr-2" />
                                Open review
                              </Link>
                            </DropdownMenuItem>
                          ) : (
                            <DropdownMenuItem onClick={() => setSubmitting(b)}>
                              <Send className="h-4 w-4 mr-2" />
                              Send for approval
                            </DropdownMenuItem>
                          )}
                          {isAdmin && !b.publishedAt && (
                            <DropdownMenuItem
                              disabled={b.reviewState !== "APPROVED"}
                              onClick={() => publish.mutate(b.batchId)}
                            >
                              <Upload className="h-4 w-4 mr-2" />
                              {b.reviewState === "APPROVED"
                                ? "Publish"
                                : "Publish (needs approval)"}
                            </DropdownMenuItem>
                          )}
                          {isAdmin && b.publishedAt && (
                            <DropdownMenuItem
                              onClick={() =>
                                setActive.mutate({
                                  batchId: b.batchId,
                                  isActive: !b.isActive,
                                })
                              }
                            >
                              {b.isActive ? (
                                <>
                                  <PowerOff className="h-4 w-4 mr-2" />
                                  Make inactive
                                </>
                              ) : (
                                <>
                                  <Power className="h-4 w-4 mr-2" />
                                  Make active
                                </>
                              )}
                            </DropdownMenuItem>
                          )}
                          {isAdmin && (
                            <DropdownMenuItem
                              className="text-destructive"
                              onClick={() => handleDelete(b)}
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Delete
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      {editing !== null && editing.deliveryMode !== "RECORDED" && (
        <BatchFormDialog
          open={formOpen}
          batch={editing}
          onOpenChange={setFormOpen}
        />
      )}
      {editing === null && (
        <BatchFormDialog
          open={formOpen}
          batch={null}
          onOpenChange={setFormOpen}
        />
      )}
      <ConfirmDialog
        open={confirmOpen}
        title="Delete batch"
        confirmText="Delete"
        variant="destructive"
        onConfirm={onConfirmDelete}
        onOpenChange={setConfirmOpen}
        description={`Delete "${deleting?.title}"? Enrolled students will lose access.`}
      />
      <SubmitForReviewDialog
        course={submitting}
        onClose={() => setSubmitting(null)}
      />
    </PageLayout>
  );
}
