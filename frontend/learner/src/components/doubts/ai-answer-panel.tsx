"use client";

import Link from "next/link";
import {
  AlertTriangle,
  BookOpen,
  BotMessageSquare,
  Clock,
  ExternalLink,
  ThumbsDown,
  UserRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { AiDoubtAnswer, DoubtCitation } from "@/lib/api/services/batches";

interface AiAnswerPanelProps {
  aiAnswer: AiDoubtAnswer;
  batchSlug: string;
  onEscalate: () => void;
  isEscalating: boolean;
}

function CitationList({
  citations,
  batchSlug,
}: {
  citations: DoubtCitation[];
  batchSlug: string;
}) {
  if (citations.length === 0) return null;
  return (
    <div className="mt-4 space-y-1">
      <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
        Sources
      </p>
      <ul className="space-y-1">
        {citations.map((c) => (
          <li key={c.lessonId}>
            <Link
              href={`/courses/${batchSlug}/learn?lesson=${c.lessonId}`}
              className="inline-flex items-center gap-1.5 text-xs text-primary underline-offset-2 hover:underline"
            >
              <BookOpen className="size-3 shrink-0" />
              {c.title}
              <ExternalLink className="size-2.5 shrink-0 opacity-60" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function AutomationBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-violet-500/30 bg-violet-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-violet-700 dark:text-violet-300">
      <BotMessageSquare className="size-3" />
      AI generated
    </span>
  );
}

export function AiAnswerPanel({
  aiAnswer,
  batchSlug,
  onEscalate,
  isEscalating,
}: AiAnswerPanelProps) {
  const { status, answerText, citations, markedUnhelpfulAt } = aiAnswer;

  if (status === "PENDING") {
    return (
      <div className="mt-4 rounded-xl border border-border bg-muted/30 p-4">
        <div className="flex items-center gap-2.5">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-violet-500/10">
            <Clock className="size-4 text-violet-600 dark:text-violet-400" />
          </div>
          <div>
            <p className="text-sm font-medium text-foreground">
              Generating an answer&hellip;
            </p>
            <p className="text-xs text-muted-foreground">
              Our AI is working on a response. This usually takes under a minute.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (status === "FAILED" || status === "REJECTED") {
    return (
      <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/[0.06] p-4">
        <div className="flex items-start gap-2.5">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-amber-500/10">
            <UserRound className="size-4 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-foreground">
              This doubt has been sent to an instructor
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Our AI could not produce a reliable answer. An instructor has been
              notified and will reply soon.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (status === "ESCALATED") {
    return (
      <div className="mt-4 rounded-xl border border-sky-500/30 bg-sky-500/[0.06] p-4">
        <div className="flex items-start gap-2.5">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-sky-500/10">
            <UserRound className="size-4 text-sky-600 dark:text-sky-400" />
          </div>
          <div className="min-w-0 flex-1">
            <AutomationBadge />
            <p className="mt-2 text-sm font-medium text-foreground">
              Escalated to an instructor
            </p>
            {answerText ? (
              <>
                <p className="mt-1 text-[11px] uppercase tracking-widest text-muted-foreground">
                  The AI answer you marked unhelpful
                </p>
                <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-foreground/80 line-through decoration-muted-foreground/40">
                  {answerText}
                </p>
              </>
            ) : null}
            <p className="mt-2 text-xs text-muted-foreground">
              An instructor has been notified and will reply in the thread below.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (status === "ANSWERED" && answerText !== null) {
    const alreadyEscalated = markedUnhelpfulAt !== null;
    return (
      <div
        className={cn(
          "mt-4 rounded-xl border p-4",
          alreadyEscalated
            ? "border-border bg-muted/20"
            : "border-violet-500/20 bg-violet-500/[0.04]",
        )}
      >
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <AutomationBadge />
          {alreadyEscalated && (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300">
              <AlertTriangle className="size-2.5" />
              Escalated
            </span>
          )}
        </div>

        <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
          {answerText}
        </p>

        <CitationList citations={citations} batchSlug={batchSlug} />

        {!alreadyEscalated && (
          <div className="mt-4 flex items-center justify-between gap-3 border-t border-border/50 pt-3">
            <p className="text-xs text-muted-foreground">
              Did this answer help you?
            </p>
            <Button
              variant="outline"
              size="sm"
              className="h-7 gap-1.5 text-xs"
              onClick={onEscalate}
              disabled={isEscalating}
            >
              <ThumbsDown className="size-3" />
              {isEscalating ? "Sending…" : "Ask an instructor"}
            </Button>
          </div>
        )}
      </div>
    );
  }

  return null;
}
