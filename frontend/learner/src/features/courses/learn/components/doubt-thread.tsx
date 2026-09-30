"use client";

import { useState } from "react";
import { ChevronLeft, Loader2, Send } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { useBatchDoubt, useReplyToDoubt } from "@/lib/hooks/use-batches";
import { learnerMessage } from "../lib/learn-helpers";
import { playerCardClass, playerEmptyClass } from "../lib/player-ui";

export function formatTimeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return new Date(iso).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
  });
}

function authorName(author: {
  firstName: string | null;
  lastName: string | null;
}): string {
  return [author.firstName, author.lastName].filter(Boolean).join(" ") || "Student";
}

interface DoubtThreadProps {
  batchId: string;
  doubtId: string;
  onBack: () => void;
}

export function DoubtThread({ batchId, doubtId, onBack }: DoubtThreadProps) {
  const { data: doubt, isLoading, isError, error } = useBatchDoubt(batchId, doubtId);
  const reply = useReplyToDoubt(batchId, doubtId);
  const [body, setBody] = useState("");

  const handleReply = async () => {
    const trimmed = body.trim();
    if (!trimmed) return;
    try {
      await reply.mutateAsync(trimmed);
      setBody("");
    } catch (err) {
      toast.error(learnerMessage(err, "We could not post your reply."));
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-2 p-3.5">
        {[1, 2, 3].map((n) => (
          <Skeleton key={n} className="h-16 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  if (isError || !doubt) {
    return (
      <div className="flex h-full flex-col">
        <div className="px-3.5 pt-2.5">
          <Button
            variant="ghost"
            size="sm"
            onClick={onBack}
            className="h-7 gap-1 px-1 text-xs text-muted-foreground"
          >
            <ChevronLeft className="size-3.5" />
            Back
          </Button>
        </div>
        <div className="px-3.5 py-3">
          <div className={playerEmptyClass}>
            <p className="font-display text-sm font-medium">Thread unavailable</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {isError
                ? learnerMessage(error, "This question could not be opened.")
                : "This question could not be opened."}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="shrink-0 px-3.5 py-2.5">
        <Button
          variant="ghost"
          size="sm"
          onClick={onBack}
          className="mb-1.5 h-7 gap-1 px-1 text-xs text-muted-foreground"
        >
          <ChevronLeft className="size-3.5" />
          Back
        </Button>
        <h4 className="font-display text-sm font-medium leading-snug">{doubt.title}</h4>
        <p className="mt-1 text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
          {authorName(doubt.author)} · {formatTimeAgo(doubt.createdAt)}
        </p>
      </div>

      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-3.5 pb-3">
        <div className={`${playerCardClass} bg-muted/40 p-3`}>
          <p className="text-sm leading-relaxed">{doubt.body}</p>
        </div>

        {doubt.replies.length === 0 ? (
          <div className={playerEmptyClass}>
            <p className="font-display text-sm font-medium">No replies yet</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Add a follow-up if you have more context.
            </p>
          </div>
        ) : (
          doubt.replies.map((r) => (
            <div
              key={r.replyId}
              className={cn(
                playerCardClass,
                "p-3",
                r.isOfficial ? "border-primary/25 bg-primary/5" : "bg-muted/30",
              )}
            >
              <div className="flex flex-wrap items-center gap-1.5">
                <p className="text-xs text-muted-foreground">{authorName(r.author)}</p>
                {r.isOfficial && (
                  <span className="inline-flex rounded-full border border-primary/30 bg-primary/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-primary">
                    Official
                  </span>
                )}
                <span className="text-[10px] text-muted-foreground/60">
                  · {formatTimeAgo(r.createdAt)}
                </span>
              </div>
              <p className="mt-1.5 text-sm leading-relaxed">{r.body}</p>
            </div>
          ))
        )}
      </div>

      <div className="shrink-0 border-t border-border/80 p-3">
        <div className="flex gap-2">
          <Textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Write a reply…"
            className="min-h-[56px] resize-none rounded-xl text-sm"
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                void handleReply();
              }
            }}
          />
          <Button
            size="icon"
            disabled={!body.trim() || reply.isPending}
            onClick={() => void handleReply()}
            className="size-8 shrink-0 self-end rounded-full"
            aria-label="Send reply"
          >
            {reply.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Send className="size-4" />
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
