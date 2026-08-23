"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  BookOpen,
  Eye,
  MoreHorizontal,
  Pencil,
  Plus,
  Power,
  PowerOff,
  Send,
  Undo2,
  Upload,
} from "lucide-react";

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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DataTableSkeleton } from "@/components/ui/data-table-skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useBatches } from "@/features/batches/hooks/use-batches";
import type {
  Batch,
  BatchDeliveryMode,
  BatchStatus,
  CourseReviewState,
} from "@/features/batches/types";
import {
  LiveStateBadge,
  ReviewStateBadge,
} from "@/features/course-review/components/review-state-badge";
import { SubmitForReviewDialog } from "@/features/course-review/components/submit-for-review-dialog";
import {
  usePublishCourse,
  useReviewQueue,
  useSetCourseActive,
  useUnpublishCourse,
  useWithdrawReview,
} from "@/features/course-review/hooks/use-course-review";
import { useAuthStore } from "@/lib/store/auth-store";

const STATUS_TONE: Record<BatchStatus, string> = {
  DRAFT: "bg-zinc-500",
  UPCOMING: "bg-amber-500",
  ONGOING: "bg-emerald-600",
  COMPLETED: "bg-blue-600",
  ARCHIVED: "bg-zinc-400",
};

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

type PendingAction =
  | { kind: "publish"; course: Batch }
  | { kind: "unpublish"; course: Batch }
  | { kind: "deactivate"; course: Batch }
  | { kind: "activate"; course: Batch }
  | { kind: "withdraw"; course: Batch };

export default function AdminCoursesPage() {
  const { user } = useAuthStore();
  const isAdmin = user?.role === "PLATFORM_ADMIN";

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<BatchStatus | "ALL">("ALL");
  const [reviewState, setReviewState] = useState<CourseReviewState | "ALL">(
    "ALL",
  );
  const [live, setLive] = useState<"ALL" | "LIVE" | "INACTIVE" | "UNPUBLISHED">(
    "ALL",
  );
  const [delivery, setDelivery] = useState<BatchDeliveryMode | "ALL">("ALL");
  const [submitting, setSubmitting] = useState<Batch | null>(null);
  const [pending, setPending] = useState<PendingAction | null>(null);

  const { data, isLoading } = useBatches({
    search: search || undefined,
    status: status === "ALL" ? undefined : status,
    reviewState: reviewState === "ALL" ? undefined : reviewState,
    limit: 100,
  });
  const { data: queue } = useReviewQueue(false);

  const publish = usePublishCourse();
  const unpublish = useUnpublishCourse();
  const setActive = useSetCourseActive();
  const withdraw = useWithdrawReview();

  const items = useMemo(() => {
    const rows = (data?.data ?? []).filter(
      (course) => delivery === "ALL" || course.deliveryMode === delivery,
    );
    if (live === "ALL") return rows;
    return rows.filter((course) => {
      if (live === "UNPUBLISHED") return !course.publishedAt;
      if (live === "INACTIVE") return !!course.publishedAt && !course.isActive;
      return !!course.publishedAt && course.isActive;
    });
  }, [data, live, delivery]);

  const awaitingReview = queue?.length ?? 0;

  function runPending() {
    if (!pending) return;
    const id = pending.course.batchId;
    if (pending.kind === "publish") publish.mutate(id);
    if (pending.kind === "unpublish") unpublish.mutate(id);
    if (pending.kind === "activate")
      setActive.mutate({ batchId: id, isActive: true });
    if (pending.kind === "deactivate")
      setActive.mutate({ batchId: id, isActive: false });
    if (pending.kind === "withdraw") withdraw.mutate({ batchId: id });
    setPending(null);
  }

  const confirmCopy: Record<
    PendingAction["kind"],
    { title: string; description: string; destructive: boolean }
  > = {
    publish: {
      title: "Publish this course?",
      description:
        "It will appear in the public catalogue and students will be able to enrol.",
      destructive: false,
    },
    unpublish: {
      title: "Take this course off the catalogue?",
      description:
        "New students will not find it. Students already enrolled keep their access. The course also becomes inactive.",
      destructive: true,
    },
    activate: {
      title: "Make this course active?",
      description: "It will show in the catalogue again.",
      destructive: false,
    },
    deactivate: {
      title: "Make this course inactive?",
      description:
        "It stays published but is hidden from the catalogue. Enrolled students keep their access.",
      destructive: true,
    },
    withdraw: {
      title: "Pull this course out of review?",
      description:
        "It goes back to draft and drops off the reviewer's queue. You can send it again later.",
      destructive: false,
    },
  };

  return (
    <PageLayout
      subtitle="Catalogue"
      header="Courses"
      description="Every course on the platform, what state it is in, and who still has to sign it off."
      actions={
        <div className="flex items-center gap-2">
          {awaitingReview > 0 && (
            <Button asChild size="sm" variant="outline" className="gap-1.5">
              <Link href="/admin/courses/review">
                <Eye className="size-3.5" />
                Review queue
                <Badge className="ml-1 bg-amber-500 px-1.5 text-[10px] hover:bg-amber-500">
                  {awaitingReview}
                </Badge>
              </Link>
            </Button>
          )}
          <Button asChild size="sm" className="gap-1.5">
            <Link href="/admin/courses/new">
              <Plus className="size-3.5" />
              New course
            </Link>
          </Button>
        </div>
      }
      filters={
        <PageFilters
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search course title, exam…"
        >
          <Select
            value={reviewState}
            onValueChange={(v) => setReviewState(v as CourseReviewState | "ALL")}
          >
            <SelectTrigger className="h-8 w-full text-xs sm:w-[170px]">
              <SelectValue placeholder="Review state" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Any review state</SelectItem>
              <SelectItem value="DRAFT">Draft</SelectItem>
              <SelectItem value="PENDING_REVIEW">In review</SelectItem>
              <SelectItem value="CHANGES_REQUESTED">
                Changes requested
              </SelectItem>
              <SelectItem value="APPROVED">Approved</SelectItem>
            </SelectContent>
          </Select>
          <Select
            value={delivery}
            onValueChange={(v) => setDelivery(v as BatchDeliveryMode | "ALL")}
          >
            <SelectTrigger className="h-8 w-full text-xs sm:w-[150px]">
              <SelectValue placeholder="Delivery" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Any delivery</SelectItem>
              <SelectItem value="RECORDED">Recorded</SelectItem>
              <SelectItem value="LIVE">Live</SelectItem>
              <SelectItem value="HYBRID">Hybrid</SelectItem>
            </SelectContent>
          </Select>
          <Select
            value={live}
            onValueChange={(v) => setLive(v as typeof live)}
          >
            <SelectTrigger className="h-8 w-full text-xs sm:w-[150px]">
              <SelectValue placeholder="Availability" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Any availability</SelectItem>
              <SelectItem value="LIVE">Live</SelectItem>
              <SelectItem value="INACTIVE">Inactive</SelectItem>
              <SelectItem value="UNPUBLISHED">Not published</SelectItem>
            </SelectContent>
          </Select>
          <Select
            value={status}
            onValueChange={(v) => setStatus(v as BatchStatus | "ALL")}
          >
            <SelectTrigger className="h-8 w-full text-xs sm:w-[150px]">
              <SelectValue placeholder="Schedule" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Any schedule</SelectItem>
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
        <DataTableSkeleton columnCount={6} rowCount={6} />
      ) : items.length === 0 ? (
        <EmptyState
          title="No courses match this view"
          description="Change the filters, or create a course to get started."
          icon={<BookOpen className="h-12 w-12" />}
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-card">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-b-border/70">
                  <TableHead className="font-display text-xs">Course</TableHead>
                  <TableHead className="font-display text-xs">Review</TableHead>
                  <TableHead className="font-display text-xs">
                    Availability
                  </TableHead>
                  <TableHead className="hidden font-display text-xs md:table-cell">
                    Schedule
                  </TableHead>
                  <TableHead className="hidden font-display text-xs lg:table-cell">
                    Published
                  </TableHead>
                  <TableHead className="text-right font-display text-xs">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((course) => {
                  const published = !!course.publishedAt;
                  return (
                    <TableRow
                      key={course.batchId}
                      className="border-b-border/60 transition-colors hover:bg-muted/40"
                    >
                      <TableCell>
                        <Link
                          href={`/admin/courses/${course.batchId}/edit`}
                          className="font-medium hover:underline"
                        >
                          {course.title}
                        </Link>
                        <p className="text-xs text-muted-foreground">
                          {course.targetExam ?? course.language}
                        </p>
                      </TableCell>
                      <TableCell>
                        <ReviewStateBadge state={course.reviewState} />
                        {course.reviewState === "CHANGES_REQUESTED" &&
                          course.reviewNotes && (
                            <p className="mt-1 max-w-[240px] truncate text-xs text-muted-foreground">
                              {course.reviewNotes}
                            </p>
                          )}
                      </TableCell>
                      <TableCell>
                        <LiveStateBadge
                          publishedAt={course.publishedAt}
                          isActive={course.isActive}
                        />
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        <span
                          className={`inline-block size-2 rounded-full ${STATUS_TONE[course.status]} mr-1.5 align-middle`}
                          aria-hidden="true"
                        />
                        <span className="text-xs capitalize">
                          {course.status.toLowerCase()}
                        </span>
                      </TableCell>
                      <TableCell className="hidden text-xs text-muted-foreground lg:table-cell">
                        {formatDate(course.publishedAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-8"
                              aria-label={`Actions for ${course.title}`}
                            >
                              <MoreHorizontal className="size-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-56">
                            <DropdownMenuItem asChild>
                              <Link
                                href={`/admin/courses/${course.batchId}/edit`}
                              >
                                <Pencil className="mr-2 size-3.5" />
                                Edit course
                              </Link>
                            </DropdownMenuItem>

                            {course.reviewState === "PENDING_REVIEW" ? (
                              <>
                                <DropdownMenuItem asChild>
                                  <Link
                                    href={`/admin/courses/review/${course.batchId}`}
                                  >
                                    <Eye className="mr-2 size-3.5" />
                                    Open review
                                  </Link>
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() =>
                                    setPending({ kind: "withdraw", course })
                                  }
                                >
                                  <Undo2 className="mr-2 size-3.5" />
                                  Withdraw from review
                                </DropdownMenuItem>
                              </>
                            ) : (
                              <DropdownMenuItem
                                onClick={() => setSubmitting(course)}
                              >
                                <Send className="mr-2 size-3.5" />
                                Send for review
                              </DropdownMenuItem>
                            )}

                            {isAdmin && (
                              <>
                                <DropdownMenuSeparator />
                                {!published ? (
                                  <DropdownMenuItem
                                    disabled={course.reviewState !== "APPROVED"}
                                    onClick={() =>
                                      setPending({ kind: "publish", course })
                                    }
                                  >
                                    <Upload className="mr-2 size-3.5" />
                                    {course.reviewState === "APPROVED"
                                      ? "Publish"
                                      : "Publish (needs approval)"}
                                  </DropdownMenuItem>
                                ) : (
                                  <>
                                    {course.isActive ? (
                                      <DropdownMenuItem
                                        onClick={() =>
                                          setPending({
                                            kind: "deactivate",
                                            course,
                                          })
                                        }
                                      >
                                        <PowerOff className="mr-2 size-3.5" />
                                        Make inactive
                                      </DropdownMenuItem>
                                    ) : (
                                      <DropdownMenuItem
                                        onClick={() =>
                                          setPending({
                                            kind: "activate",
                                            course,
                                          })
                                        }
                                      >
                                        <Power className="mr-2 size-3.5" />
                                        Make active
                                      </DropdownMenuItem>
                                    )}
                                    <DropdownMenuItem
                                      onClick={() =>
                                        setPending({ kind: "unpublish", course })
                                      }
                                    >
                                      <Undo2 className="mr-2 size-3.5" />
                                      Unpublish
                                    </DropdownMenuItem>
                                  </>
                                )}
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      <SubmitForReviewDialog
        course={submitting}
        onClose={() => setSubmitting(null)}
      />

      <ConfirmDialog
        open={pending !== null}
        onOpenChange={(open) => !open && setPending(null)}
        title={pending ? confirmCopy[pending.kind].title : ""}
        description={pending ? confirmCopy[pending.kind].description : ""}
        confirmText={
          pending?.kind === "publish"
            ? "Publish"
            : pending?.kind === "activate"
              ? "Activate"
              : "Confirm"
        }
        variant={
          pending && confirmCopy[pending.kind].destructive
            ? "destructive"
            : "default"
        }
        onConfirm={runPending}
      />
    </PageLayout>
  );
}
