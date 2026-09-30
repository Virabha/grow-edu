"use client";

import { useState } from "react";
import { Check, Loader2, MessageSquare } from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { apiClient } from "@/lib/api/client";
import { getApiError } from "@/lib/api/errors";
import { queryKeys } from "@/lib/query-keys";
import { useAuthStore } from "@/lib/store/auth-store";
import type { Batch } from "@/features/batches/types";
import { ReadinessChecklist } from "./readiness-checklist";
import {
  readinessKeys,
  type ReadinessStep,
} from "../hooks/use-course-readiness";

interface ReviewDecisionBarProps {
  batch: Batch;
  onDecided: (batch: Batch) => void;
  onGoToStep: (step: ReadinessStep) => void;
}

export function ReviewDecisionBar({
  batch,
  onDecided,
  onGoToStep,
}: ReviewDecisionBarProps) {
  const qc = useQueryClient();
  const [asking, setAsking] = useState(false);
  const [approving, setApproving] = useState(false);
  const [notes, setNotes] = useState("");
  const [approveNotes, setApproveNotes] = useState("");
  const [working, setWorking] = useState(false);

  const viewerId = useAuthStore((state) => state.user?.id ?? null);
  const pending = batch.reviewState === "PENDING_REVIEW";
  const isOwnCourse =
    viewerId !== null &&
    (batch.createdBy === viewerId ||
      batch.submittedBy === viewerId ||
      (batch.teachers ?? []).some((teacher) => teacher.userId === viewerId));
  const blockedReason = isOwnCourse
    ? "You authored this course, so you cannot review your own work. Ask another platform admin to decide on it."
    : !pending
      ? "This course is not waiting for a decision."
      : null;

  async function decide(decision: "APPROVE" | "REQUEST_CHANGES", overrideNotes?: string) {
    setWorking(true);
    try {
      const payload: Record<string, unknown> = { decision };
      if (decision === "REQUEST_CHANGES") {
        payload.notes = notes;
      } else if (overrideNotes?.trim()) {
        payload.notes = overrideNotes.trim();
      }
      const { data } = await apiClient.post<Batch>(
        `/admin/courses/${batch.batchId}/review-decision`,
        payload,
      );
      onDecided(data);
      void qc.invalidateQueries({ queryKey: queryKeys.batches.all() });
      void qc.invalidateQueries({
        queryKey: queryKeys.batches.detail(batch.batchId),
      });
      void qc.invalidateQueries({ queryKey: ["course-review"] });
      void qc.invalidateQueries({
        queryKey: readinessKeys.detail(batch.batchId),
      });
      setAsking(false);
      setApproving(false);
      setNotes("");
      setApproveNotes("");
      toast.success(
        decision === "APPROVE" ? "Course approved" : "Changes requested",
      );
    } catch (error) {
      toast.error(
        getApiError(error, "Could not record that decision").message,
      );
    } finally {
      setWorking(false);
    }
  }

  const pricingLabel =
    batch.price === 0
      ? "Free"
      : `${batch.currency} ${batch.price}`;

  const visibilityLabel =
    batch.visibility === "PUBLIC"
      ? "Public — listed in catalogue"
      : batch.visibility === "UNLISTED"
        ? "Unlisted — direct link only"
        : "Corporate only";

  return (
    <>
      <div className="sticky bottom-0 z-10 space-y-2 border-t border-border bg-card/95 px-3 py-3 backdrop-blur sm:px-4 md:px-5">
        <ReadinessChecklist batchId={batch.batchId} onGoToStep={onGoToStep} />

        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          <Button
            variant="outline"
            className="h-9 w-full sm:w-auto"
            disabled={blockedReason !== null || working}
            title={blockedReason ?? undefined}
            onClick={() => setAsking(true)}
          >
            <MessageSquare />
            Request changes
          </Button>
          <Button
            className="h-9 w-full sm:w-auto"
            disabled={blockedReason !== null || working}
            title={blockedReason ?? undefined}
            onClick={() => setApproving(true)}
          >
            {working ? (
              <Loader2 className="animate-spin" />
            ) : (
              <Check />
            )}
            Approve
          </Button>
          {blockedReason !== null && (
            <span className="text-xs text-muted-foreground">
              {blockedReason}
            </span>
          )}
        </div>
      </div>

      <Dialog open={approving} onOpenChange={(open) => {
        setApproving(open);
        if (!open) setApproveNotes("");
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Approve this course?</DialogTitle>
            <DialogDescription>
              It will be marked as approved. Publish it separately to make it visible to learners.
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-md border bg-muted/40 p-3 text-xs space-y-1">
            <p>
              <span className="font-medium">Pricing: </span>
              {pricingLabel}
            </p>
            <p>
              <span className="font-medium">Visibility: </span>
              {visibilityLabel}
            </p>
          </div>
          <div className="space-y-1.5">
            <Textarea
              rows={3}
              value={approveNotes}
              placeholder="Optional note to the author…"
              className="placeholder:text-muted-foreground"
              onChange={(e) => setApproveNotes(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" className="h-9" onClick={() => {
              setApproving(false);
              setApproveNotes("");
            }}>
              Cancel
            </Button>
            <Button
              className="h-9"
              disabled={working}
              onClick={() => void decide("APPROVE", approveNotes)}
            >
              {working && <Loader2 className="animate-spin" />}
              Approve
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={asking} onOpenChange={(open) => {
        setAsking(open);
        if (!open) setNotes("");
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>What needs changing?</DialogTitle>
            <DialogDescription>
              The author sees this, so be specific enough to act on.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Textarea
              rows={5}
              value={notes}
              autoFocus
              placeholder="e.g. Section 2 needs an assessment, and the intro video cuts off early."
              className="placeholder:text-muted-foreground"
              onChange={(e) => setNotes(e.target.value)}
            />
            {notes.trim().length > 0 && notes.trim().length < 20 && (
              <p className="text-xs text-muted-foreground">
                {20 - notes.trim().length} more character{20 - notes.trim().length === 1 ? "" : "s"} needed.
              </p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" className="h-9" onClick={() => {
              setAsking(false);
              setNotes("");
            }}>
              Cancel
            </Button>
            <Button
              className="h-9"
              disabled={notes.trim().length < 20 || working}
              onClick={() => void decide("REQUEST_CHANGES")}
            >
              {working && <Loader2 className="animate-spin" />}
              Send back for changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
