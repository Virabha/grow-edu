"use client";

import { useState } from "react";
import { MessageSquare, Star } from "lucide-react";

import { PageLayout } from "@/components/layout/page-layout";
import { PageFilters } from "@/components/layout/page-filters";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { DataTableSkeleton } from "@/components/ui/data-table-skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import {
  useCourseRatings,
  useHideRating,
  usePublishRating,
} from "@/features/course-ratings/hooks";
import type { CourseRatingItem, RatingStatus } from "@/features/course-ratings/api";

type RatingFilter = "all" | "1" | "2" | "3" | "4" | "5";
type StatusFilter = "all" | RatingStatus;

function StarRow({ value }: { value: number }) {
  return (
    <span className="flex items-center gap-0.5" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={
            n <= value
              ? "size-3.5 fill-amber-400 text-amber-400"
              : "size-3.5 fill-none text-muted-foreground/40"
          }
        />
      ))}
    </span>
  );
}

function DistributionBar({
  label,
  value,
  max,
}: {
  label: string;
  value: number;
  max: number;
}) {
  const pct = max === 0 ? 0 : Math.round((value / max) * 100);
  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="w-3 shrink-0 text-right text-muted-foreground">{label}</span>
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-amber-400 transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="w-6 shrink-0 text-muted-foreground">{value}</span>
    </div>
  );
}

interface HideDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (reason: string) => void;
  isPending: boolean;
}

function HideDialog({ open, onOpenChange, onConfirm, isPending }: HideDialogProps) {
  const [reason, setReason] = useState("");

  function handleConfirm() {
    onConfirm(reason);
    setReason("");
  }

  function handleOpenChange(next: boolean) {
    if (!next) setReason("");
    onOpenChange(next);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Hide this review</DialogTitle>
        </DialogHeader>
        <div className="space-y-1.5">
          <p className="text-sm text-muted-foreground">
            Explain why you are hiding this review. The reason is stored for
            accountability and is not shown to the learner.
          </p>
          <Textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. contains personal information"
            rows={3}
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => handleOpenChange(false)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            disabled={reason.trim().length === 0 || isPending}
            onClick={handleConfirm}
          >
            Hide review
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function CourseRatingsPage() {
  const [ratingFilter, setRatingFilter] = useState<RatingFilter>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [hiding, setHiding] = useState<CourseRatingItem | null>(null);

  const hide = useHideRating();
  const publish = usePublishRating();

  const params = {
    rating: ratingFilter === "all" ? undefined : Number(ratingFilter),
    status: statusFilter === "all" ? undefined : statusFilter,
  };

  const { data, isLoading } = useCourseRatings(params);

  const totalForBars = data
    ? Math.max(...Object.values(data.distribution))
    : 0;

  function handleHideConfirm(reason: string) {
    if (!hiding) return;
    hide.mutate(
      { ratingId: hiding.ratingId, reason },
      { onSuccess: () => setHiding(null) },
    );
  }

  return (
    <PageLayout
      header="Reviews and ratings"
      description="Moderate learner reviews."
      filters={
        <PageFilters
          activeCount={
            (ratingFilter !== "all" ? 1 : 0) + (statusFilter !== "all" ? 1 : 0)
          }
        >
          <Select
            value={ratingFilter}
            onValueChange={(v) => setRatingFilter(v as RatingFilter)}
          >
            <SelectTrigger className="h-8 w-full text-xs">
              <SelectValue placeholder="Any rating" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Any rating</SelectItem>
              <SelectItem value="5">5 stars</SelectItem>
              <SelectItem value="4">4 stars</SelectItem>
              <SelectItem value="3">3 stars</SelectItem>
              <SelectItem value="2">2 stars</SelectItem>
              <SelectItem value="1">1 star</SelectItem>
            </SelectContent>
          </Select>
          <Select
            value={statusFilter}
            onValueChange={(v) => setStatusFilter(v as StatusFilter)}
          >
            <SelectTrigger className="h-8 w-full text-xs">
              <SelectValue placeholder="Any status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Any status</SelectItem>
              <SelectItem value="PUBLISHED">Published</SelectItem>
              <SelectItem value="HIDDEN">Hidden</SelectItem>
            </SelectContent>
          </Select>
        </PageFilters>
      }
    >
      {data && (
        <div className="flex flex-wrap items-start gap-4 rounded-2xl border border-border bg-card p-4">
          <div className="flex flex-col items-center justify-center px-4">
            <span className="font-display text-4xl font-semibold tabular-nums text-foreground">
              {data.average !== null ? data.average.toFixed(1) : "—"}
            </span>
            <StarRow value={Math.round(data.average ?? 0)} />
            <span className="mt-1 text-xs text-muted-foreground">
              {data.count} {data.count === 1 ? "review" : "reviews"}
            </span>
          </div>
          <div className="flex min-w-[180px] flex-1 flex-col gap-1">
            {(["5", "4", "3", "2", "1"] as const).map((k) => (
              <DistributionBar
                key={k}
                label={k}
                value={data.distribution[k]}
                max={totalForBars}
              />
            ))}
          </div>
        </div>
      )}

      {isLoading ? (
        <DataTableSkeleton columnCount={5} rowCount={6} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          title="No reviews match this view"
          description="Change the filters to see more reviews."
          icon={<MessageSquare className="h-12 w-12" />}
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-card">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-b-border/70">
                  <TableHead className="font-display text-xs">Course</TableHead>
                  <TableHead className="font-display text-xs">Author</TableHead>
                  <TableHead className="font-display text-xs">Rating</TableHead>
                  <TableHead className="font-display text-xs">Review</TableHead>
                  <TableHead className="hidden font-display text-xs lg:table-cell">
                    Date
                  </TableHead>
                  <TableHead className="font-display text-xs">Status</TableHead>
                  <TableHead className="text-right font-display text-xs">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map((item) => (
                  <TableRow
                    key={item.ratingId}
                    className="border-b-border/60 align-top transition-colors hover:bg-muted/40"
                  >
                    <TableCell className="max-w-[160px]">
                      <span className="line-clamp-2 text-sm font-medium">
                        {item.batchTitle ?? item.batchId}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm">
                      {item.author?.name ?? "Deleted user"}
                    </TableCell>
                    <TableCell>
                      <StarRow value={item.rating} />
                    </TableCell>
                    <TableCell className="max-w-[300px]">
                      {item.title && (
                        <p className="text-sm font-medium">{item.title}</p>
                      )}
                      {item.body && (
                        <p className="line-clamp-3 text-xs text-muted-foreground">
                          {item.body}
                        </p>
                      )}
                      {item.instructorReply && (
                        <p className="mt-1 line-clamp-2 rounded-md bg-muted px-2 py-1 text-xs text-muted-foreground">
                          <span className="font-medium text-foreground">
                            Instructor reply:{" "}
                          </span>
                          {item.instructorReply}
                        </p>
                      )}
                      {item.status === "HIDDEN" && item.hiddenReason && (
                        <p className="mt-1 line-clamp-2 rounded-md border border-destructive/20 bg-destructive/5 px-2 py-1 text-xs text-destructive">
                          <span className="font-medium">Hidden: </span>
                          {item.hiddenReason}
                        </p>
                      )}
                    </TableCell>
                    <TableCell className="hidden text-xs text-muted-foreground lg:table-cell">
                      {formatDate(item.createdAt)}
                    </TableCell>
                    <TableCell>
                      {item.status === "PUBLISHED" ? (
                        <Badge className="bg-emerald-600 text-white hover:bg-emerald-600">
                          Published
                        </Badge>
                      ) : (
                        <Badge variant="destructive">Hidden</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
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
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      <HideDialog
        open={hiding !== null}
        onOpenChange={(open) => !open && setHiding(null)}
        onConfirm={handleHideConfirm}
        isPending={hide.isLoading}
      />
    </PageLayout>
  );
}
