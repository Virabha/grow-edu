"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2,
  Send,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { getApiError } from "@/lib/api/errors";
import { useUpdateBatch } from "@/features/batches/hooks/use-batches";
import type { Batch } from "@/features/batches/types";
import {
  useMySubmissions,
  useApprovalQueue,
  useApproveLesson,
  useRejectLesson,
  useSubmitLessonForApproval,
  useCurriculum,
} from "../hooks/use-courses";
import type { LessonStatus } from "../types";

const STATUS_BADGE: Record<LessonStatus, string> = {
  DRAFT: "bg-zinc-500",
  PENDING_APPROVAL: "bg-amber-500",
  PROCESSING: "bg-blue-500",
  SCHEDULED: "bg-purple-500",
  READY: "bg-emerald-600",
};

const STATUS_LABELS: Record<LessonStatus, string> = {
  DRAFT: "Draft",
  PENDING_APPROVAL: "Awaiting approval",
  PROCESSING: "Processing",
  SCHEDULED: "Scheduled",
  READY: "Published",
};

interface InstructorViewProps {
  batch: Batch;
  onPrev: () => void;
}

function InstructorView({ batch, onPrev }: InstructorViewProps) {
  const { data: curriculum = [], isLoading } = useCurriculum(batch.batchId);
  const submitForApproval = useSubmitLessonForApproval(batch.batchId);
  const { data: submissions = [] } = useMySubmissions();

  const allLessons = curriculum.flatMap((s) => s.lessons);
  const draftLessons = allLessons.filter((l) => l.status === "DRAFT");
  const pendingLessons = allLessons.filter(
    (l) => l.status === "PENDING_APPROVAL",
  );
  const readyLessons = allLessons.filter((l) => l.status === "READY");

  const submitAll = async () => {
    if (draftLessons.length === 0) {
      toast.info("No draft lessons to submit");
      return;
    }
    for (const lesson of draftLessons) {
      try {
        await submitForApproval.mutateAsync(lesson.lessonId);
      } catch (err: unknown) {
        toast.error(
          getApiError(err, `Failed to submit "${lesson.title}"`).message,
        );
      }
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-20 w-full" />
      </div>
    );
  }

  const batchSubmissions = submissions.filter(
    (s) => s.batchId === batch.batchId,
  );
  const rejectedLessons = batchSubmissions.filter(
    (s) => s.status === "DRAFT" && s.comment,
  );

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-border bg-card p-3 text-center">
          <p className="text-lg font-semibold">{draftLessons.length}</p>
          <p className="text-[10px] uppercase tracking-widest text-muted-foreground">
            Draft
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-3 text-center">
          <p className="text-lg font-semibold text-amber-600">
            {pendingLessons.length}
          </p>
          <p className="text-[10px] uppercase tracking-widest text-muted-foreground">
            Pending
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-3 text-center">
          <p className="text-lg font-semibold text-emerald-600">
            {readyLessons.length}
          </p>
          <p className="text-[10px] uppercase tracking-widest text-muted-foreground">
            Published
          </p>
        </div>
      </div>

      {rejectedLessons.length > 0 && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 space-y-2">
          <div className="flex items-center gap-2 text-sm font-medium text-destructive">
            <AlertCircle className="size-4" />
            Lessons returned for revision
          </div>
          <ul className="space-y-1.5 text-sm">
            {rejectedLessons.map((s) => (
              <li key={s.itemId} className="space-y-0.5">
                <span className="font-medium">{s.title}</span>
                {s.comment && (
                  <p className="text-xs text-muted-foreground">{s.comment}</p>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {allLessons.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
            Lesson status
          </p>
          {curriculum.map((section) => (
            <div key={section.subjectId} className="space-y-1">
              <p className="text-xs font-medium text-foreground">
                {section.name}
              </p>
              {section.lessons.map((lesson) => (
                <div
                  key={lesson.lessonId}
                  className="flex items-center gap-3 rounded-lg border border-border/60 px-3 py-2"
                >
                  <span className="flex-1 text-sm truncate">{lesson.title}</span>
                  <Badge className={STATUS_BADGE[lesson.status]}>
                    {STATUS_LABELS[lesson.status]}
                  </Badge>
                  {lesson.status === "DRAFT" && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-6 px-2 text-xs"
                      onClick={() =>
                        submitForApproval.mutate(lesson.lessonId)
                      }
                      disabled={submitForApproval.isPending}
                    >
                      <Send className="mr-1 size-3" />
                      Submit
                    </Button>
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}

      {pendingLessons.length > 0 && (
        <div className="flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-700">
          <Clock className="size-4 shrink-0" />
          <span>
            {pendingLessons.length} lesson
            {pendingLessons.length !== 1 ? "s" : ""} waiting for admin
            approval.
          </span>
        </div>
      )}

      <div className="flex flex-col gap-2 sm:flex-row sm:justify-between pt-2">
        <Button variant="outline" onClick={onPrev}>
          Back
        </Button>
        {draftLessons.length > 0 && (
          <Button
            onClick={submitAll}
            disabled={submitForApproval.isPending}
          >
            {submitForApproval.isPending && (
              <Loader2 className="mr-2 size-4 animate-spin" />
            )}
            <Send className="mr-2 size-4" />
            Submit all {draftLessons.length} draft
            {draftLessons.length !== 1 ? "s" : ""} for approval
          </Button>
        )}
      </div>
    </div>
  );
}

interface AdminViewProps {
  batch: Batch;
  onUpdated: (batch: Batch) => void;
  onPrev: () => void;
}

function AdminView({ batch, onUpdated, onPrev }: AdminViewProps) {
  const { data: curriculum = [], isLoading: curriculumLoading } =
    useCurriculum(batch.batchId);
  const { data: queue = [], isLoading: queueLoading } = useApprovalQueue();
  const approveLesson = useApproveLesson();
  const rejectLesson = useRejectLesson();
  const updateBatch = useUpdateBatch();

  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectComment, setRejectComment] = useState("");
  const [publishing, setPublishing] = useState(false);

  const batchQueue = queue.filter((item) => item.batchId === batch.batchId);
  const allLessons = curriculum.flatMap((s) => s.lessons);
  const readyCount = allLessons.filter((l) => l.status === "READY").length;

  const publishBatch = async () => {
    setPublishing(true);
    try {
      const updated = await updateBatch.mutateAsync({
        batchId: batch.batchId,
        dto: { status: "ONGOING" },
      });
      onUpdated(updated);
      toast.success("Course published!");
    } catch (err: unknown) {
      toast.error(getApiError(err, "Failed to publish").message);
    } finally {
      setPublishing(false);
    }
  };

  const submitReject = async () => {
    if (!rejectingId) return;
    await rejectLesson.mutateAsync({ lessonId: rejectingId, comment: rejectComment });
    setRejectingId(null);
    setRejectComment("");
  };

  const isLoading = curriculumLoading || queueLoading;

  if (isLoading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-20 w-full" />
      </div>
    );
  }

  const isPublished = batch.status === "ONGOING" || batch.status === "UPCOMING";

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-border bg-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-medium">{batch.title}</p>
            <p className="text-xs text-muted-foreground">
              {readyCount} of {allLessons.length} lesson
              {allLessons.length !== 1 ? "s" : ""} published
            </p>
          </div>
          <Badge
            className={
              isPublished
                ? "bg-emerald-600"
                : batch.status === "DRAFT"
                  ? "bg-zinc-500"
                  : "bg-amber-500"
            }
          >
            {batch.status}
          </Badge>
        </div>

        {!isPublished && (
          <Button
            className="w-full"
            onClick={publishBatch}
            disabled={publishing || allLessons.length === 0}
          >
            {publishing && <Loader2 className="mr-2 size-4 animate-spin" />}
            <ShieldCheck className="mr-2 size-4" />
            Publish course to students
          </Button>
        )}

        {isPublished && (
          <div className="flex items-center gap-2 text-sm text-emerald-600">
            <CheckCircle2 className="size-4" />
            Course is live for enrolled students
          </div>
        )}
      </div>

      {batchQueue.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Pending approvals ({batchQueue.length})
          </p>
          {batchQueue.map((item) => (
            <div
              key={item.itemId}
              className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 space-y-2"
            >
              {rejectingId === item.itemId ? (
                <div className="space-y-2">
                  <p className="text-sm font-medium">{item.title}</p>
                  <div className="space-y-1">
                    <Label className="text-xs">Rejection reason</Label>
                    <Input
                      value={rejectComment}
                      onChange={(e) => setRejectComment(e.target.value)}
                      className="h-8 text-sm"
                      placeholder="Explain what the instructor should fix…"
                      autoFocus
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      className="h-7"
                      variant="destructive"
                      onClick={submitReject}
                      disabled={rejectLesson.isPending || !rejectComment.trim()}
                    >
                      {rejectLesson.isPending && (
                        <Loader2 className="mr-1 size-3 animate-spin" />
                      )}
                      Send back
                    </Button>
                    <Button
                      size="sm"
                      className="h-7"
                      variant="ghost"
                      onClick={() => {
                        setRejectingId(null);
                        setRejectComment("");
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium truncate">{item.title}</p>
                    {item.submittedByName && (
                      <p className="text-xs text-muted-foreground">
                        by {item.submittedByName}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 gap-1.5">
                    <Button
                      size="sm"
                      className="h-7 bg-emerald-600 hover:bg-emerald-700 text-white"
                      onClick={() => approveLesson.mutate(item.itemId)}
                      disabled={approveLesson.isPending}
                    >
                      <CheckCircle2 className="mr-1 size-3" />
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 border-destructive/40 text-destructive hover:bg-destructive/5"
                      onClick={() => setRejectingId(item.itemId)}
                    >
                      Reject
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {batchQueue.length === 0 && allLessons.length > 0 && (
        <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/30 px-3 py-2 text-sm text-muted-foreground">
          <CheckCircle2 className="size-4 text-emerald-600" />
          No lessons pending approval
        </div>
      )}

      <div className="flex justify-between pt-2">
        <Button variant="outline" onClick={onPrev}>
          Back
        </Button>
      </div>
    </div>
  );
}

interface StepPublishProps {
  batch: Batch;
  isAdmin: boolean;
  onUpdated: (batch: Batch) => void;
  onPrev: () => void;
}

export function StepPublish({
  batch,
  isAdmin,
  onUpdated,
  onPrev,
}: StepPublishProps) {
  if (isAdmin) {
    return <AdminView batch={batch} onUpdated={onUpdated} onPrev={onPrev} />;
  }
  return <InstructorView batch={batch} onPrev={onPrev} />;
}
