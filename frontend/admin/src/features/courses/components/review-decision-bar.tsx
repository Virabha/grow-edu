"use client";

import { useState } from "react";
import { Check, Loader2, MessageSquare } from "lucide-react";
import { toast } from "sonner";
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
import type { Batch } from "@/features/batches/types";
import { ReadinessChecklist } from "./readiness-checklist";
import type { ReadinessStep } from "../hooks/use-course-readiness";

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
  const [asking, setAsking] = useState(false);
  const [notes, setNotes] = useState("");
  const [working, setWorking] = useState(false);

  const pending = batch.reviewState === "PENDING_REVIEW";

  async function decide(decision: "APPROVE" | "REQUEST_CHANGES") {
    setWorking(true);
    try {
      const { data } = await apiClient.post<Batch>(
        `/admin/courses/${batch.batchId}/review-decision`,
        { decision, ...(decision === "REQUEST_CHANGES" ? { notes } : {}) },
      );
      onDecided(data);
      setAsking(false);
      setNotes("");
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

  return (
    <>
      <div className="sticky bottom-0 z-10 space-y-2 border-t border-border bg-card/95 px-3 py-3 backdrop-blur sm:px-4 md:px-5">
        <ReadinessChecklist batchId={batch.batchId} onGoToStep={onGoToStep} />

        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          <Button
            variant="outline"
            className="h-9 w-full sm:w-auto"
            disabled={!pending || working}
            onClick={() => setAsking(true)}
          >
            <MessageSquare />
            Request changes
          </Button>
          <Button
            className="h-9 w-full sm:w-auto"
            disabled={!pending || working}
            onClick={() => void decide("APPROVE")}
          >
            {working ? (
              <Loader2 className="animate-spin" />
            ) : (
              <Check />
            )}
            Approve
          </Button>
          {!pending && (
            <span className="text-xs text-muted-foreground">
              This course is not waiting for a decision.
            </span>
          )}
        </div>
      </div>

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
              placeholder="The second section has no assessment, and the intro video cuts off at 3:40."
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
