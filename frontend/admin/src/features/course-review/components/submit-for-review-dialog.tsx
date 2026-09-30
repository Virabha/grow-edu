"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ExternalLink, Users } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { useUsers } from "@/features/users/hooks/use-users";
import type { Batch } from "@/features/batches/types";
import { apiErrorCode } from "@/features/courses/lib/course-not-ready";
import { ReadinessChecklist } from "@/features/courses/components/readiness-checklist";
import { useCourseReadiness } from "@/features/courses/hooks/use-course-readiness";
import { useSubmitForReview } from "../hooks/use-course-review";

export function SubmitForReviewDialog({
  course,
  onClose,
}: {
  course: Batch | null;
  onClose: () => void;
}) {
  const [notes, setNotes] = useState("");
  const [noChanges, setNoChanges] = useState(false);
  const [reviewerIds, setReviewerIds] = useState<string[]>([]);
  const submit = useSubmitForReview();
  const { data: readiness, isLoading: readinessLoading, isError: readinessFailed } =
    useCourseReadiness(course?.batchId ?? null);

  const { data: admins, isLoading } = useUsers({
    enabled: course !== null,
    filters: { role: "PLATFORM_ADMIN", limit: 100 },
  });

  useEffect(() => {
    if (course) {
      setNotes("");
      setReviewerIds([]);
      setNoChanges(false);
    }
  }, [course]);

  function toggle(userId: string) {
    setReviewerIds((current) =>
      current.includes(userId)
        ? current.filter((id) => id !== userId)
        : [...current, userId],
    );
  }

  function onSubmit(confirmNoChanges = false) {
    if (!course || readiness?.submittable === false) return;
    submit.mutate(
      {
        batchId: course.batchId,
        payload: {
          notes: notes.trim() || undefined,
          reviewerIds: reviewerIds.length > 0 ? reviewerIds : undefined,
          ...(confirmNoChanges ? { confirmNoChanges: true } : {}),
        },
      },
      {
        onSuccess: () => {
          setNoChanges(false);
          onClose();
        },
        onError: (error) => {
          setNoChanges(apiErrorCode(error) === "NO_CHANGES_SINCE_REVIEW");
        },
      },
    );
  }

  const reviewers = admins?.data ?? [];
  // If readiness cannot be loaded, allow submit and let the API return checklist errors.
  const canSubmit =
    readinessFailed || (!readinessLoading && readiness?.submittable === true);

  return (
    <Dialog open={course !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Send &ldquo;{course?.title}&rdquo; for review</DialogTitle>
          <DialogDescription>
            A reviewer will read the course and either approve it or send it
            back with notes.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {course && (
            <div className="space-y-2 rounded-lg border border-border p-3">
              <ReadinessChecklist batchId={course.batchId} />
              {!readinessLoading && !canSubmit && (
                <Button variant="outline" size="sm" className="h-8" asChild>
                  <Link href={`/admin/courses/${course.batchId}/edit`}>
                    <ExternalLink className="size-3.5" />
                    Open course editor
                  </Link>
                </Button>
              )}
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="review-notes">Note for the reviewer</Label>
            <Textarea
              id="review-notes"
              rows={3}
              placeholder="What changed, and anything they should look at first."
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              disabled={!canSubmit}
            />
          </div>

          <div className="space-y-1.5">
            <Label className="flex items-center gap-1.5">
              <Users className="size-3.5" />
              Who should review it
            </Label>
            <p className="text-xs text-muted-foreground">
              Leave everything unticked to put it in the shared queue that every
              admin can see.
            </p>
            <div className="rounded-lg border border-border">
              <ScrollArea className="h-44">
                <div className="space-y-0.5 p-2">
                  {isLoading ? (
                    <p className="p-2 text-xs text-muted-foreground">
                      Loading reviewers…
                    </p>
                  ) : reviewers.length === 0 ? (
                    <p className="p-2 text-xs text-muted-foreground">
                      No platform admins found.
                    </p>
                  ) : (
                    reviewers.map((reviewer) => (
                      <label
                        key={reviewer.id}
                        className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 hover:bg-muted/60"
                      >
                        <Checkbox
                          checked={reviewerIds.includes(reviewer.id)}
                          disabled={!canSubmit}
                          onCheckedChange={() => toggle(reviewer.id)}
                        />
                        <span className="text-sm">
                          {[reviewer.firstName, reviewer.lastName]
                            .filter(Boolean)
                            .join(" ") || reviewer.email}
                        </span>
                        <span className="ml-auto text-xs text-muted-foreground">
                          {reviewer.email}
                        </span>
                      </label>
                    ))
                  )}
                </div>
              </ScrollArea>
            </div>
          </div>
        </div>

        {noChanges && (
          <div
            role="alert"
            className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-xs"
          >
            <p className="font-medium text-foreground">
              Nothing has changed since the reviewer asked for changes
            </p>
            <p className="mt-0.5 text-muted-foreground">
              Make the edits they asked for, or send it back unchanged — the
              review history will record that no changes were made.
            </p>
          </div>
        )}

        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={() => onSubmit(noChanges)}
            disabled={
              submit.isLoading || readinessLoading || !canSubmit
            }
          >
            {submit.isLoading
              ? "Sending…"
              : noChanges
                ? "Send it unchanged"
                : "Send for review"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
