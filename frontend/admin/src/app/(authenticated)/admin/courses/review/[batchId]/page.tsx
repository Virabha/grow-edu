"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  History,
  IndianRupee,
  MessageSquareWarning,
  Users,
} from "lucide-react";

import { PageLayout } from "@/components/layout/page-layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useBatch } from "@/features/batches/hooks/use-batches";
import { useCurriculum } from "@/features/courses/hooks/use-courses";
import {
  LiveStateBadge,
  ReviewStateBadge,
} from "@/features/course-review/components/review-state-badge";
import { SectionReview } from "@/features/course-review/components/section-review";
import {
  useReviewComments,
  useReviewDecision,
  useReviewHistory,
} from "@/features/course-review/hooks/use-course-review";
import { REVIEW_EVENT_LABELS } from "@/features/course-review/types";

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatMoment(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function CourseReviewDetailPage({
  params,
}: {
  params: Promise<{ batchId: string }>;
}) {
  const { batchId } = use(params);
  const router = useRouter();
  const [notes, setNotes] = useState("");

  const { data: course, isLoading } = useBatch(batchId);
  const { data: curriculum } = useCurriculum(batchId);
  const { data: history } = useReviewHistory(batchId);
  const { data: comments } = useReviewComments(batchId);
  const decide = useReviewDecision();

  const openNotes = (comments ?? []).filter((note) => !note.resolvedAt).length;

  const lessonCount =
    curriculum?.reduce((total, subject) => total + subject.lessons.length, 0) ??
    0;

  function submitDecision(
    decision: "APPROVE" | "REQUEST_CHANGES",
    publishNow = false,
  ) {
    decide.mutate(
      { batchId, payload: { decision, notes: notes.trim() || undefined, publishNow } },
      { onSuccess: () => router.push("/admin/courses/review") },
    );
  }

  if (isLoading || !course) {
    return (
      <PageLayout subtitle="Catalogue" header="Review course">
        <div className="grid gap-4 lg:grid-cols-3">
          <Skeleton className="h-96 rounded-xl lg:col-span-2" />
          <Skeleton className="h-96 rounded-xl" />
        </div>
      </PageLayout>
    );
  }

  const pending = course.reviewState === "PENDING_REVIEW";

  return (
    <PageLayout
      subtitle="Catalogue"
      header={course.title}
      description="Read the course as a reviewer, then approve it or send it back with notes."
      actions={
        <div className="flex items-center gap-2">
          <Button asChild variant="ghost" size="sm">
            <Link href="/admin/courses/review">
              <ArrowLeft className="mr-1.5 size-3.5" />
              Queue
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href={`/admin/courses/${batchId}/edit`}>Open editor</Link>
          </Button>
        </div>
      }
    >
      <div className="grid gap-4 [&>*]:min-w-0 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle className="text-sm">The course</CardTitle>
                <ReviewStateBadge state={course.reviewState} />
                <LiveStateBadge
                  publishedAt={course.publishedAt}
                  isActive={course.isActive}
                />
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                {course.description ??
                  course.shortDescription ??
                  "No description was written for this course."}
              </p>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex items-center gap-2 rounded-lg border border-border px-3 py-2">
                  <CalendarDays className="size-4 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Runs</p>
                    <p className="text-sm">
                      {formatDate(course.startDate)} –{" "}
                      {formatDate(course.endDate)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 rounded-lg border border-border px-3 py-2">
                  <IndianRupee className="size-4 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Price</p>
                    <p className="text-sm">
                      {course.price === 0
                        ? "Free"
                        : `${course.currency} ${course.price}`}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Users className="size-4 text-muted-foreground" />
                {course.teachers.length === 0 ? (
                  <span className="text-sm text-muted-foreground">
                    No instructor assigned
                  </span>
                ) : (
                  course.teachers.map((teacher) => (
                    <Badge key={teacher.userId} variant="outline">
                      {[teacher.firstName, teacher.lastName]
                        .filter(Boolean)
                        .join(" ") || teacher.email}
                    </Badge>
                  ))
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-1.5 text-sm">
                <BookOpen className="size-4" />
                Curriculum
                <span className="ml-1 text-xs font-normal text-muted-foreground">
                  {curriculum?.length ?? 0} sections · {lessonCount} lessons
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <SectionReview batchId={batchId} curriculum={curriculum} />
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Your decision</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {!pending && (
                <p className="rounded-md bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
                  This course is not waiting for a decision right now.
                </p>
              )}

              {openNotes > 0 && (
                <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  {openNotes} note{openNotes === 1 ? "" : "s"} on the curriculum
                  {openNotes === 1 ? " is" : " are"} still open. Approving now
                  publishes the course with those unresolved.
                </p>
              )}

              {course.reviewNotes && (
                <div className="rounded-md border border-border px-3 py-2">
                  <p className="text-xs font-medium">Note from the author</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {course.reviewNotes}
                  </p>
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="decision-notes">Notes</Label>
                <Textarea
                  id="decision-notes"
                  rows={4}
                  placeholder="Required when you ask for changes. Say exactly what needs fixing."
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  disabled={!pending}
                />
              </div>

              <Separator />

              <div className="space-y-2">
                <Button
                  className="w-full"
                  disabled={!pending || decide.isPending}
                  onClick={() => submitDecision("APPROVE", true)}
                >
                  <CheckCircle2 className="mr-1.5 size-3.5" />
                  Approve and publish
                </Button>
                <Button
                  variant="outline"
                  className="w-full"
                  disabled={!pending || decide.isPending}
                  onClick={() => submitDecision("APPROVE", false)}
                >
                  Approve without publishing
                </Button>
                <Button
                  variant="outline"
                  className="w-full border-rose-200 text-rose-700 hover:bg-rose-50 hover:text-rose-800"
                  disabled={!pending || decide.isPending || !notes.trim()}
                  onClick={() => submitDecision("REQUEST_CHANGES")}
                >
                  <MessageSquareWarning className="mr-1.5 size-3.5" />
                  Send back for changes
                </Button>
                {pending && !notes.trim() && (
                  <p className="text-[11px] text-muted-foreground">
                    Add a note to enable &ldquo;send back for changes&rdquo;.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-1.5 text-sm">
                <History className="size-4" />
                Review trail
              </CardTitle>
            </CardHeader>
            <CardContent>
              {!history || history.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  Nothing has happened to this course yet.
                </p>
              ) : (
                <ol className="space-y-3">
                  {history.map((entry) => (
                    <li key={entry.reviewEventId} className="text-xs">
                      <p>
                        <span className="font-medium">
                          {entry.actorName ?? "Someone"}
                        </span>{" "}
                        {REVIEW_EVENT_LABELS[entry.event]}
                      </p>
                      <p className="text-muted-foreground">
                        {formatMoment(entry.createdAt)}
                      </p>
                      {entry.notes && (
                        <p className="mt-1 rounded bg-muted/60 px-2 py-1">
                          {entry.notes}
                        </p>
                      )}
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </PageLayout>
  );
}
