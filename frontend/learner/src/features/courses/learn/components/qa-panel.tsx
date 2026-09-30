"use client";

import { useState } from "react";
import { Loader2, MessageCircle, Send } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useBatchDoubts, useCreateDoubt } from "@/lib/hooks/use-batches";
import type { BatchDoubt, BatchDoubtStatus } from "@/lib/api/services/batches";
import { learnerMessage } from "../lib/learn-helpers";
import { playerCardClass, playerEmptyClass } from "../lib/player-ui";
import { DoubtThread, formatTimeAgo } from "./doubt-thread";

interface QAPanelProps {
  batchId: string;
  lessonId: string;
  subjectId?: string | null;
}

const STATUS_CLASS: Record<BatchDoubtStatus, string> = {
  ANSWERED: "border-primary/30 bg-primary/10 text-primary",
  OPEN: "border-border/80 bg-muted/60 text-muted-foreground",
  CLOSED: "border-border/80 bg-background text-muted-foreground",
};

function StatusPill({ status }: { status: BatchDoubtStatus }) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full border px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.12em]",
        STATUS_CLASS[status],
      )}
    >
      {status === "ANSWERED" ? "Answered" : status === "OPEN" ? "Open" : "Closed"}
    </span>
  );
}

function ThreadCard({
  doubt,
  onOpen,
}: {
  doubt: BatchDoubt;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      className={cn(
        playerCardClass,
        "w-full p-3 text-left transition-colors hover:border-primary/45 hover:bg-muted/40",
      )}
      onClick={onOpen}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 font-display text-sm font-medium leading-snug line-clamp-2">
          {doubt.title}
        </p>
        <StatusPill status={doubt.status} />
      </div>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground line-clamp-2">
        {doubt.body}
      </p>
      <p className="mt-2 text-[10px] uppercase tracking-[0.12em] text-muted-foreground/80">
        {doubt.replyCount} {doubt.replyCount === 1 ? "reply" : "replies"}
        {" · "}
        {formatTimeAgo(doubt.createdAt)}
      </p>
    </button>
  );
}

export function QAPanel({ batchId, lessonId, subjectId }: QAPanelProps) {
  const { data: doubts = [], isLoading, isError, error } = useBatchDoubts(
    batchId,
    { anchorId: lessonId },
    Boolean(batchId && lessonId),
  );
  const createDoubt = useCreateDoubt(batchId);
  const [openDoubtId, setOpenDoubtId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");

  const handleCreate = async () => {
    const t = title.trim();
    const b = body.trim();
    if (!t || !b) return;
    try {
      await createDoubt.mutateAsync({
        title: t,
        body: b,
        subjectId: subjectId ?? undefined,
        anchorType: "LESSON",
        anchorId: lessonId,
      });
      setTitle("");
      setBody("");
      toast.success("Question posted");
    } catch (err) {
      toast.error(learnerMessage(err, "We could not post your question."));
    }
  };

  if (openDoubtId) {
    return (
      <DoubtThread
        batchId={batchId}
        doubtId={openDoubtId}
        onBack={() => setOpenDoubtId(null)}
      />
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-3.5 pt-3 pb-3">
        {isLoading ? (
          <div className="space-y-2">
            {[1, 2, 3].map((n) => (
              <Skeleton key={n} className="h-20 w-full rounded-xl" />
            ))}
          </div>
        ) : isError ? (
          <div className={playerEmptyClass}>
            <p className="font-display text-sm font-medium">Couldn’t load Q&amp;A</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {learnerMessage(error, "Please try again in a moment.")}
            </p>
          </div>
        ) : doubts.length === 0 ? (
          <div className={playerEmptyClass}>
            <MessageCircle className="size-5 text-primary" />
            <p className="mt-2.5 font-display text-sm font-medium">No questions yet</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Ask about this lesson — replies show up here.
            </p>
          </div>
        ) : (
          <ul className="space-y-2">
            {doubts.map((doubt) => (
              <li key={doubt.doubtId}>
                <ThreadCard
                  doubt={doubt}
                  onOpen={() => setOpenDoubtId(doubt.doubtId)}
                />
              </li>
            ))}
          </ul>
        )}
      </div>

      <form
        className="shrink-0 space-y-2 border-t border-border/80 px-3.5 py-3"
        onSubmit={(e) => {
          e.preventDefault();
          void handleCreate();
        }}
      >
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Question title"
          className="h-8 rounded-xl text-sm"
        />
        <Textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Add a bit more detail…"
          className="min-h-[72px] resize-none rounded-xl text-sm"
        />
        <Button
          type="submit"
          size="sm"
          disabled={!title.trim() || !body.trim() || createDoubt.isPending}
          className="h-8 w-full gap-1.5 rounded-full text-xs"
        >
          {createDoubt.isPending ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <Send className="size-3.5" />
          )}
          Post question
        </Button>
      </form>
    </div>
  );
}
