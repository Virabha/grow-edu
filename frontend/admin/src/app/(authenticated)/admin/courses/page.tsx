"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  BookOpen,
  Eye,
  MoreHorizontal,
  Pencil,
  Plus,
  Power,
  PowerOff,
  Radio,
  Send,
  Undo2,
  Upload,
} from "lucide-react";

import { PageLayout } from "@/components/layout/page-layout";
import { PageFilters } from "@/components/layout/page-filters";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DatePicker, formatDateOnly, parseDateOnly } from "@/components/ui/date-picker";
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
import { PaginationBar } from "@/components/ui/pagination";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { cn } from "@/lib/utils";
import { useDebounce } from "@/hooks/use-debounce";
import { useBatches } from "@/features/batches/hooks/use-batches";
import type {
  Batch,
  BatchDeliveryMode,
  BatchOrderBy,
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
  DRAFT: "bg-muted-foreground",
  UPCOMING: "bg-primary",
  ONGOING: "bg-foreground",
  COMPLETED: "bg-primary/70",
  ARCHIVED: "bg-muted-foreground/50",
};

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

const DELIVERY_LABEL: Record<BatchDeliveryMode, string> = {
  RECORDED: "Recorded",
  LIVE: "Live cohort",
  HYBRID: "Hybrid",
};

type PendingAction =
  | { kind: "publish"; course: Batch }
  | { kind: "unpublish"; course: Batch }
  | { kind: "deactivate"; course: Batch }
  | { kind: "activate"; course: Batch }
  | { kind: "withdraw"; course: Batch };

const PAGE_LIMIT = 20;

export default function AdminCoursesPage() {
  const { user } = useAuthStore();
  const isAdmin = user?.role === "PLATFORM_ADMIN";

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);
  const [status, setStatus] = useState<BatchStatus | "ALL">("ALL");
  const [reviewState, setReviewState] = useState<CourseReviewState | "ALL">("ALL");
  const [delivery, setDelivery] = useState<BatchDeliveryMode | "ALL">("ALL");
  const [orderBy, setOrderBy] = useState<BatchOrderBy>("newest");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  const [submitting, setSubmitting] = useState<Batch | null>(null);
  const [pending, setPending] = useState<PendingAction | null>(null);

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("delivery");
    if (
      requested === "LIVE" ||
      requested === "HYBRID" ||
      requested === "RECORDED"
    ) {
      setDelivery(requested);
    }
  }, []);

  const { data, isLoading, isFetching } = useBatches({
    search: debouncedSearch || undefined,
    status: status === "ALL" ? undefined : status,
    reviewState: reviewState === "ALL" ? undefined : reviewState,
    deliveryMode: delivery === "ALL" ? undefined : delivery,
    createdFrom: dateFrom || undefined,
    createdTo: dateTo || undefined,
    orderBy,
    page,
    limit: PAGE_LIMIT,
  });

  const { data: queue } = useReviewQueue(false);

  const publish = usePublishCourse();
  const unpublish = useUnpublishCourse();
  const setActive = useSetCourseActive();
  const withdraw = useWithdrawReview();

  const items = data?.data ?? [];
  const totalPages = data?.pagination?.totalPages ?? 1;
  const currentPage = data?.pagination?.page ?? 1;
  const totalItems = data?.pagination?.total ?? 0;

  const awaitingReview = queue?.length ?? 0;
  const activeFilterCount = [
    status !== "ALL",
    reviewState !== "ALL",
    delivery !== "ALL",
    orderBy !== "newest",
    Boolean(dateFrom),
    Boolean(dateTo),
  ].filter(Boolean).length;

  function resetPage() {
    setPage(1);
  }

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

  const paginationBar = (
    <PaginationBar
      currentPage={currentPage}
      totalPages={totalPages}
      onPageChange={setPage}
      totalItems={totalItems}
      itemLabel="courses"
      disabled={isFetching}
    />
  );

  return (
    <PageLayout
      scrollable={false}
      className="flex min-h-0 flex-1 flex-col"
      header="Courses"
      description="Review state and catalogue status."
      actions={
        <div className="flex items-center gap-2">
          {awaitingReview > 0 && (
            <Button asChild size="sm" variant="outline" className="gap-1.5">
              <Link href="/admin/courses/review">
                <Eye className="size-3.5" />
                Review queue
                <Badge className="ml-1 bg-primary px-1.5 text-[10px] text-primary-foreground hover:bg-primary">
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
          onSearchChange={(v) => { setSearch(v); resetPage(); }}
          searchPlaceholder="Search courses…"
          activeCount={activeFilterCount}
        >
          <Select
            value={status}
            onValueChange={(v) => { setStatus(v as BatchStatus | "ALL"); resetPage(); }}
          >
            <SelectTrigger className="h-8 w-full text-xs">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Any status</SelectItem>
              <SelectItem value="DRAFT">Draft</SelectItem>
              <SelectItem value="UPCOMING">Upcoming</SelectItem>
              <SelectItem value="ONGOING">Ongoing</SelectItem>
              <SelectItem value="COMPLETED">Completed</SelectItem>
              <SelectItem value="ARCHIVED">Archived</SelectItem>
            </SelectContent>
          </Select>
          <Select
            value={reviewState}
            onValueChange={(v) => { setReviewState(v as CourseReviewState | "ALL"); resetPage(); }}
          >
            <SelectTrigger className="h-8 w-full text-xs">
              <SelectValue placeholder="Review" />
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
            onValueChange={(v) => { setDelivery(v as BatchDeliveryMode | "ALL"); resetPage(); }}
          >
            <SelectTrigger className="h-8 w-full text-xs">
              <SelectValue placeholder="Delivery" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Any delivery</SelectItem>
              <SelectItem value="RECORDED">Recorded, self-paced</SelectItem>
              <SelectItem value="LIVE">Live cohort</SelectItem>
              <SelectItem value="HYBRID">Hybrid</SelectItem>
            </SelectContent>
          </Select>
          <Select
            value={orderBy}
            onValueChange={(v) => { setOrderBy(v as BatchOrderBy); resetPage(); }}
          >
            <SelectTrigger className="h-8 w-full text-xs">
              <SelectValue placeholder="Order by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Newest first</SelectItem>
              <SelectItem value="oldest">Oldest first</SelectItem>
              <SelectItem value="title_asc">Title A–Z</SelectItem>
              <SelectItem value="title_desc">Title Z–A</SelectItem>
            </SelectContent>
          </Select>
          <DatePicker
            value={parseDateOnly(dateFrom)}
            onChange={(date) => { setDateFrom(date ? formatDateOnly(date) : ""); resetPage(); }}
            placeholder="Created from"
            className="h-8 text-xs"
          />
          <DatePicker
            value={parseDateOnly(dateTo)}
            onChange={(date) => { setDateTo(date ? formatDateOnly(date) : ""); resetPage(); }}
            placeholder="Created to"
            className="h-8 text-xs"
          />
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
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="space-y-3 md:hidden">
            {items.map((course) => {
              const published = !!course.publishedAt;
              return (
                <article
                  key={course.batchId}
                  className="overflow-hidden rounded-2xl border border-border bg-card p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/admin/courses/${course.batchId}/edit`}
                        className="line-clamp-2 font-medium hover:underline"
                      >
                        {course.title}
                      </Link>
                      <p className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-muted-foreground">
                        <span>{DELIVERY_LABEL[course.deliveryMode]}</span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">
                          {course.targetExam ?? course.language}
                        </span>
                      </p>
                    </div>
                    <CourseActionsMenu
                      course={course}
                      isAdmin={isAdmin}
                      published={published}
                      onSubmit={() => setSubmitting(course)}
                      onPending={setPending}
                    />
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <ReviewStateBadge state={course.reviewState} />
                    <LiveStateBadge
                      publishedAt={course.publishedAt}
                      isActive={course.isActive}
                    />
                    <span className="inline-flex items-center text-xs capitalize text-muted-foreground">
                      <span
                        className={`mr-1.5 inline-block size-2 rounded-full ${STATUS_TONE[course.status]}`}
                        aria-hidden="true"
                      />
                      {course.status.toLowerCase()}
                    </span>
                  </div>

                  {course.reviewState === "CHANGES_REQUESTED" &&
                    course.reviewNotes && (
                      <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">
                        {course.reviewNotes}
                      </p>
                    )}

                  <p className="mt-2 text-xs text-muted-foreground">
                    Published {formatDate(course.publishedAt)}
                  </p>
                </article>
              );
            })}
            {paginationBar}
          </div>

          <div
            className={cn(
              "hidden min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-border bg-card md:flex",
              isFetching && "pointer-events-none opacity-50",
            )}
          >
            <Table
              containerClassName="min-h-0 flex-1 overflow-auto overflow-x-auto"
            >
              <TableHeader className="sticky top-0 z-10 bg-card [&_tr]:border-b [&_tr]:border-border/70">
                <TableRow>
                    <TableHead>Course</TableHead>
                    <TableHead>Review</TableHead>
                    <TableHead>Availability</TableHead>
                    <TableHead className="hidden md:table-cell">Schedule</TableHead>
                    <TableHead className="hidden lg:table-cell">Published</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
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
                          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <span>{DELIVERY_LABEL[course.deliveryMode]}</span>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">
                              {course.targetExam ?? course.language}
                            </span>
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
                          <CourseActionsMenu
                            course={course}
                            isAdmin={isAdmin}
                            published={published}
                            onSubmit={() => setSubmitting(course)}
                            onPending={setPending}
                          />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
            </Table>
            {paginationBar}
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

function CourseActionsMenu({
  course,
  isAdmin,
  published,
  onSubmit,
  onPending,
}: {
  course: Batch;
  isAdmin: boolean;
  published: boolean;
  onSubmit: () => void;
  onPending: (action: PendingAction) => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="size-9 shrink-0"
          aria-label={`Actions for ${course.title}`}
        >
          <MoreHorizontal className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuItem asChild>
          <Link href={`/admin/courses/${course.batchId}/edit`}>
            <Pencil className="mr-2 size-3.5" />
            Edit course
          </Link>
        </DropdownMenuItem>

        {course.deliveryMode !== "RECORDED" && (
          <DropdownMenuItem asChild>
            <Link href={`/admin/batches/${course.batchId}`}>
              <Radio className="mr-2 size-3.5" />
              Run the batch
            </Link>
          </DropdownMenuItem>
        )}

        {course.reviewState === "PENDING_REVIEW" ? (
          <>
            <DropdownMenuItem asChild>
              <Link href={`/admin/courses/review/${course.batchId}`}>
                <Eye className="mr-2 size-3.5" />
                Open review
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => onPending({ kind: "withdraw", course })}
            >
              <Undo2 className="mr-2 size-3.5" />
              Withdraw from review
            </DropdownMenuItem>
          </>
        ) : (
          <DropdownMenuItem onClick={onSubmit}>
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
                onClick={() => onPending({ kind: "publish", course })}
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
                      onPending({ kind: "deactivate", course })
                    }
                  >
                    <PowerOff className="mr-2 size-3.5" />
                    Make inactive
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuItem
                    onClick={() => onPending({ kind: "activate", course })}
                  >
                    <Power className="mr-2 size-3.5" />
                    Make active
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem
                  onClick={() => onPending({ kind: "unpublish", course })}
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
  );
}
