"use client";

import { useState } from "react";
import { Lock, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { apiClient } from "@/lib/api/client";
import { getApiError } from "@/lib/api/errors";
import type { Batch } from "@/features/batches/types";

interface ReopenForEditingBannerProps {
  batch: Batch;
  onReopened: (batch: Batch) => void;
}

export function ReopenForEditingBanner({
  batch,
  onReopened,
}: ReopenForEditingBannerProps) {
  const [confirming, setConfirming] = useState(false);
  const [working, setWorking] = useState(false);

  const underReview = batch.reviewState === "PENDING_REVIEW";

  async function reopen() {
    setWorking(true);
    try {
      const { data } = await apiClient.post<Batch>(
        `/batches/${batch.batchId}/reopen-for-editing`,
        {},
      );
      onReopened(data);
      toast.success("Reopened for editing. This course has left the catalogue.");
    } catch (error) {
      toast.error(getApiError(error, "Could not reopen this course").message);
    } finally {
      setWorking(false);
      setConfirming(false);
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-3 border-b border-border bg-muted/40 px-4 py-3 sm:px-6">
        <Lock className="size-4 shrink-0 text-muted-foreground" />
        <p className="min-w-0 flex-1 text-xs text-muted-foreground">
          {underReview
            ? "This course is locked while it is under review. Withdraw the submission to keep editing."
            : batch.publishedAt
              ? "This course is approved and visible to learners. Reopen it to make changes."
              : "This course is approved but not yet published. Reopen it to edit before publishing."}
        </p>
        {!underReview && (
          <Button className="h-9" variant="outline" onClick={() => setConfirming(true)}>
            {working && <Loader2 className="animate-spin" />}
            Edit
          </Button>
        )}
      </div>

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Reopen this course for editing?"
        description="It will be removed from the catalogue and returned to changes requested until it is approved again. Learners already enrolled keep their access."
        confirmText="Reopen for editing"
        onConfirm={reopen}
      />
    </>
  );
}
