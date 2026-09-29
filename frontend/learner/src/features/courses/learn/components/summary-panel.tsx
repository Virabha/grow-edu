"use client";

import { AlertCircle, BookOpen, Loader2 } from "lucide-react";
import { useLectureSummary } from "@/lib/hooks/use-lecture-summary";
import { seekBunnyPlayer } from "@/components/player/seek";

function formatSeconds(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  if (h > 0) {
    return `${String(h)}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  return `${String(m)}:${String(s).padStart(2, "0")}`;
}

export function SummaryPanel({ lessonId }: { lessonId: string }) {
  const { data: summary, isLoading, isError } = useLectureSummary(lessonId);

  if (isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center p-4">
        <Loader2 className="size-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 p-4 text-center">
        <AlertCircle className="size-5 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">Summary could not be loaded.</p>
      </div>
    );
  }

  if (summary === null || summary === undefined) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 p-4 text-center">
        <BookOpen className="size-5 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">Summary not generated yet.</p>
      </div>
    );
  }

  if (summary.status === "PENDING" || summary.status === "PROCESSING") {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 p-4 text-center">
        <Loader2 className="size-5 animate-spin text-muted-foreground" />
        <p className="text-sm text-muted-foreground">Summary is being generated…</p>
      </div>
    );
  }

  if (summary.status === "FAILED") {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 p-4 text-center">
        <AlertCircle className="size-5 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">Summary generation failed.</p>
      </div>
    );
  }

  const hasKeyPoints = summary.keyPoints !== null && summary.keyPoints.length > 0;
  const hasChapters = summary.chapters !== null && summary.chapters.length > 0;

  if (!summary.summary && !hasKeyPoints && !hasChapters) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 p-4 text-center">
        <BookOpen className="size-5 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">Summary not generated yet.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 overflow-y-auto p-3.5">
      {summary.summary !== null && (
        <div>
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Summary
          </p>
          <p className="text-sm leading-relaxed text-foreground/80">
            {summary.summary}
          </p>
        </div>
      )}

      {hasKeyPoints && summary.keyPoints !== null && (
        <div>
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Key Points
          </p>
          <ul className="space-y-1.5">
            {summary.keyPoints.map((point, idx) => (
              <li key={idx} className="flex items-start gap-2 text-sm text-foreground/80">
                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" />
                {point}
              </li>
            ))}
          </ul>
        </div>
      )}

      {hasChapters && summary.chapters !== null && (
        <div>
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Chapters
          </p>
          <ul className="space-y-0.5">
            {summary.chapters.map((chapter, idx) => (
              <li key={idx}>
                <button
                  type="button"
                  onClick={() => seekBunnyPlayer(chapter.startSeconds)}
                  className="flex w-full items-center gap-2.5 rounded-md px-1.5 py-1.5 text-left text-sm transition-colors hover:bg-accent"
                >
                  <span className="shrink-0 font-mono text-[11px] text-primary">
                    {formatSeconds(chapter.startSeconds)}
                  </span>
                  <span className="text-foreground/80">{chapter.title}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
