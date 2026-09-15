"use client";

import { useMemo, useState } from "react";
import { MessageSquareText } from "lucide-react";

import { PageLayout } from "@/components/layout/page-layout";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { PaginationBar } from "@/components/ui/pagination";
import { useBatches } from "@/features/batches/hooks/use-batches";
import { HideRatingDialog } from "@/features/course-ratings/components/hide-rating-dialog";
import { RATING_COLUMNS } from "@/features/course-ratings/components/rating-columns";
import {
  RatingsFilters,
  type RatingFilter,
  type StatusFilter,
} from "@/features/course-ratings/components/ratings-filters";
import { RatingsSummary } from "@/features/course-ratings/components/ratings-summary";
import { ReplyRatingDialog } from "@/features/course-ratings/components/reply-rating-dialog";
import {
  useCourseRatings,
  useHideRating,
  usePublishRating,
  useReplyToRating,
} from "@/features/course-ratings/hooks";
import type { CourseRatingItem } from "@/features/course-ratings/api";
import { useDebounce } from "@/hooks/use-debounce";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 25;

export default function CourseRatingsPage() {
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [courseFilter, setCourseFilter] = useState("all");
  const [ratingFilter, setRatingFilter] = useState<RatingFilter>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);
  const [hiding, setHiding] = useState<CourseRatingItem | null>(null);
  const [replying, setReplying] = useState<CourseRatingItem | null>(null);

  const hide = useHideRating();
  const publish = usePublishRating();
  const reply = useReplyToRating();

  const { data: batchesData } = useBatches({ limit: 100, orderBy: "title_asc" });

  const params = {
    batchId: courseFilter === "all" ? undefined : courseFilter,
    rating: ratingFilter === "all" ? undefined : Number(ratingFilter),
    status: statusFilter === "all" ? undefined : statusFilter,
    q: debouncedSearch.trim() || undefined,
    page,
    limit: PAGE_SIZE,
  };

  const { data, isLoading, isFetching, isError, error, refetch } =
    useCourseRatings(params);

  const items = data?.items ?? [];
  const totalItems = data?.pagination?.total ?? items.length;
  const totalPages = data?.pagination?.totalPages ?? 1;
  const safePage = Math.min(page, totalPages);

  const activeFilterCount =
    (courseFilter !== "all" ? 1 : 0) +
    (ratingFilter !== "all" ? 1 : 0) +
    (statusFilter !== "all" ? 1 : 0) +
    (debouncedSearch.trim() ? 1 : 0);

  function resetFilters() {
    setSearch("");
    setCourseFilter("all");
    setRatingFilter("all");
    setStatusFilter("all");
    setPage(1);
  }

  const courses = useMemo(() => {
    const fromBatches = (batchesData?.data ?? []).map((course) => ({
      batchId: course.batchId,
      title: course.title,
    }));
    const seen = new Set(fromBatches.map((c) => c.batchId));
    for (const item of items) {
      if (!seen.has(item.batchId)) {
        seen.add(item.batchId);
        fromBatches.push({
          batchId: item.batchId,
          title: item.batchTitle ?? item.batchId,
        });
      }
    }
    return fromBatches.sort((a, b) => a.title.localeCompare(b.title));
  }, [batchesData?.data, items]);

  return (
    <PageLayout
      scrollable={false}
      className="flex min-h-0 flex-1 flex-col gap-2.5"
      header="Reviews and ratings"
      description="Moderate learner reviews across courses."
      filters={
        <RatingsFilters
          search={search}
          onSearchChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          courseFilter={courseFilter}
          onCourseChange={(value) => {
            setCourseFilter(value);
            setPage(1);
          }}
          ratingFilter={ratingFilter}
          onRatingChange={(value) => {
            setRatingFilter(value);
            setPage(1);
          }}
          statusFilter={statusFilter}
          onStatusChange={(value) => {
            setStatusFilter(value);
            setPage(1);
          }}
          courses={courses}
          activeCount={activeFilterCount}
        />
      }
      pagination={
        !isLoading && totalItems > 0 ? (
          <PaginationBar
            currentPage={safePage}
            totalPages={totalPages}
            totalItems={totalItems}
            itemLabel="reviews"
            onPageChange={setPage}
            disabled={isFetching}
          />
        ) : undefined
      }
    >
      {data && !isError ? <RatingsSummary data={data} /> : null}

      <DataTable
        data={items}
        columns={RATING_COLUMNS}
        rowKey={(item) => item.ratingId}
        rowClassName={() => "align-top"}
        isLoading={isLoading && !isFetching}
        isError={isError}
        error={error}
        onRetry={() => void refetch()}
        fillHeight
        className={cn(isFetching && "pointer-events-none opacity-50")}
        empty={{
          title:
            activeFilterCount > 0
              ? "No reviews match this view"
              : "No reviews yet",
          description:
            activeFilterCount > 0
              ? "Change or clear the filters to see more reviews."
              : "Learner ratings will show up here once courses start collecting them.",
          icon: <MessageSquareText className="h-12 w-12" />,
          action:
            activeFilterCount > 0
              ? { label: "Clear filters", onClick: resetFilters }
              : undefined,
        }}
        rowActions={(item) => (
          <>
            <Button
              size="sm"
              variant="ghost"
              className="h-7 text-xs"
              onClick={() => setReplying(item)}
            >
              {item.instructorReply ? "Edit reply" : "Reply"}
            </Button>
            {item.status === "PUBLISHED" ? (
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs"
                onClick={() => setHiding(item)}
              >
                Hide
              </Button>
            ) : (
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs"
                disabled={publish.isLoading}
                onClick={() => publish.mutate(item.ratingId)}
              >
                Publish
              </Button>
            )}
          </>
        )}
        actionsHeader="Moderate"
      />

      <HideRatingDialog
        open={hiding !== null}
        onOpenChange={(open) => !open && setHiding(null)}
        onConfirm={(reason) => {
          if (!hiding) return;
          hide.mutate(
            { ratingId: hiding.ratingId, reason },
            { onSuccess: () => setHiding(null) },
          );
        }}
        isPending={hide.isLoading}
      />

      <ReplyRatingDialog
        open={replying !== null}
        onOpenChange={(open) => !open && setReplying(null)}
        onConfirm={(body) => {
          if (!replying) return;
          reply.mutate(
            {
              ratingId: replying.ratingId,
              body,
            },
            { onSuccess: () => setReplying(null) },
          );
        }}
        isPending={reply.isLoading}
        initialBody={replying?.instructorReply}
      />
    </PageLayout>
  );
}
