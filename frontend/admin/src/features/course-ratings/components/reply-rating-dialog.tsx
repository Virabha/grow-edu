"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

interface ReplyRatingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (body: string) => void;
  isPending: boolean;
  initialBody?: string | null;
}

export function ReplyRatingDialog({
  open,
  onOpenChange,
  onConfirm,
  isPending,
  initialBody,
}: ReplyRatingDialogProps) {
  const [body, setBody] = useState("");

  useEffect(() => {
    if (open) setBody(initialBody ?? "");
  }, [open, initialBody]);

  function handleOpenChange(next: boolean) {
    if (!next) setBody("");
    onOpenChange(next);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {initialBody ? "Edit instructor reply" : "Reply to review"}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-1.5">
          <p className="text-sm text-muted-foreground">
            This reply is shown publicly with the review.
          </p>
          <Textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Thank the learner or address their feedback…"
            rows={4}
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => handleOpenChange(false)}>
            Cancel
          </Button>
          <Button
            disabled={body.trim().length === 0 || isPending}
            onClick={() => onConfirm(body)}
          >
            {initialBody ? "Save reply" : "Post reply"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
