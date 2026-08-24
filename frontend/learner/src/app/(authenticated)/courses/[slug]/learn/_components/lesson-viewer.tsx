"use client";

import {
  CheckCircle2,
  ChevronRight,
  Loader2,
  MessageCircle,
  PenLine,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type {
  ContentLesson,
  LessonDetail,
  LessonProgressRow,
  LessonType,
} from "@/lib/api/services/course-player";
import {
  AudioContent,
  DocumentContent,
  LessonLoadingStage,
  LiveSessionContent,
  QuizContent,
  RichContent,
  TextContent,
  UnsupportedLessonStage,
  VideoContent,
} from "./lesson-content";
import { playerCardClass, playerEyebrowClass } from "./player-ui";

interface LessonNav {
  lessonId: string;
  title: string;
}

interface LessonViewerProps {
  batchId: string;
  lesson: LessonDetail | null;
  lessonMeta: ContentLesson | null;
  progress: LessonProgressRow | undefined;
  nextLesson: LessonNav | null;
  onMarkComplete: () => void;
  isMarkingComplete: boolean;
  onSelectLesson: (id: string) => void;
  onOpenNotes?: () => void;
  onOpenQA?: () => void;
}

const TYPE_LABELS: Record<LessonType, string> = {
  VIDEO: "Video",
  AUDIO: "Audio",
  TEXT: "Reading",
  RICH: "Lesson",
  DOCUMENT: "Document",
  QUIZ: "Quiz",
  LIVE_SESSION: "Live",
};

function formatDuration(seconds: number | null | undefined): string | null {
  if (seconds == null || seconds <= 0) return null;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  if (m === 0) return `${s}s`;
  if (s === 0) return `${m} min`;
  return `${m}m ${s}s`;
}

function lessonMetaLine(
  lesson: LessonDetail,
  lessonMeta: ContentLesson | null,
  lessonType: LessonType | null,
): string | null {
  const parts: string[] = [];
  if (lessonType) parts.push(TYPE_LABELS[lessonType] ?? lessonType);
  const duration =
    formatDuration(lesson.duration) ??
    formatDuration(lesson.audioDuration) ??
    formatDuration(lessonMeta?.duration) ??
    formatDuration(lessonMeta?.audioDuration);
  if (duration) parts.push(duration);
  if (lessonType === "DOCUMENT") {
    const pages = lesson.documentPageCount ?? lessonMeta?.documentPageCount;
    if (pages != null && pages > 0) parts.push(`${pages} pages`);
  }
  return parts.length > 0 ? parts.join(" · ") : null;
}

export function LessonViewer({
  batchId,
  lesson,
  lessonMeta,
  progress,
  nextLesson,
  onMarkComplete,
  isMarkingComplete,
  onSelectLesson,
  onOpenNotes,
  onOpenQA,
}: LessonViewerProps) {
  const isComplete = progress?.completed === true;
  const lessonType = lesson?.type ?? lessonMeta?.type ?? null;

  const renderContent = () => {
    if (!lesson) return <LessonLoadingStage />;
    if (lessonType === "VIDEO") return <VideoContent lesson={lesson} />;
    if (lessonType === "AUDIO") return <AudioContent lesson={lesson} />;
    if (lessonType === "TEXT") return <TextContent batchId={batchId} lesson={lesson} />;
    if (lessonType === "RICH") return <RichContent batchId={batchId} lesson={lesson} />;
    if (lessonType === "DOCUMENT") return <DocumentContent lesson={lesson} />;
    if (lessonType === "QUIZ") return <QuizContent batchId={batchId} lesson={lesson} />;
    if (lessonType === "LIVE_SESSION") {
      return <LiveSessionContent batchId={batchId} lesson={lesson} />;
    }
    return <UnsupportedLessonStage />;
  };

  const showMarkComplete =
    lesson !== null &&
    lessonType !== "VIDEO" &&
    lessonType !== "AUDIO" &&
    !isComplete;

  const description = lesson?.description?.trim() || null;
  const metaLine = lesson ? lessonMetaLine(lesson, lessonMeta, lessonType) : null;
  const showDescriptionCard = Boolean(description);
  const showQuickLinks = !description && Boolean(onOpenNotes || onOpenQA);
  const continueIsPrimary = isComplete && !showMarkComplete;

  return (
    <div className="flex h-full flex-col overflow-hidden bg-background">
      <div className="min-h-0 flex-1 overflow-y-auto">
        {renderContent()}

        {lesson && (
          <div className="border-t border-border/70">
            <div className="flex flex-col gap-2.5 px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
              <div className="min-w-0 flex-1 space-y-1">
                {metaLine ? (
                  <p className="text-sm leading-snug text-muted-foreground">{metaLine}</p>
                ) : (
                  <p className={playerEyebrowClass}>Keep learning</p>
                )}

                {nextLesson ? (
                  <button
                    type="button"
                    onClick={() => onSelectLesson(nextLesson.lessonId)}
                    className="group flex max-w-full items-center gap-1 text-left text-[13px] text-muted-foreground transition-colors hover:text-primary"
                  >
                    <span className="shrink-0 font-medium text-foreground/80 group-hover:text-primary">
                      Up next:
                    </span>
                    <span className="truncate">{nextLesson.title}</span>
                    <ChevronRight className="size-3.5 shrink-0 opacity-60 transition-transform group-hover:translate-x-0.5" />
                  </button>
                ) : null}

                {showQuickLinks ? (
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    {onOpenNotes ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={onOpenNotes}
                        className="h-7 gap-1.5 rounded-full px-2.5 text-[11px] font-medium text-muted-foreground hover:text-foreground"
                      >
                        <PenLine className="size-3.5" />
                        Notes
                      </Button>
                    ) : null}
                    {onOpenQA ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={onOpenQA}
                        className="h-7 gap-1.5 rounded-full px-2.5 text-[11px] font-medium text-muted-foreground hover:text-foreground"
                      >
                        <MessageCircle className="size-3.5" />
                        Q&A
                      </Button>
                    ) : null}
                  </div>
                ) : null}
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
                {isComplete ? (
                  <span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-2.5 text-[11px] font-medium text-primary">
                    <CheckCircle2 className="size-3.5" />
                    Completed
                  </span>
                ) : null}

                {showMarkComplete ? (
                  <Button
                    size="sm"
                    onClick={onMarkComplete}
                    disabled={isMarkingComplete}
                    className="h-8 gap-1.5 rounded-full text-xs"
                  >
                    {isMarkingComplete ? (
                      <Loader2 className="size-3 animate-spin" />
                    ) : (
                      <CheckCircle2 className="size-3" />
                    )}
                    Mark complete
                  </Button>
                ) : null}

                {nextLesson ? (
                  <Button
                    type="button"
                    size="sm"
                    variant={continueIsPrimary ? "default" : "outline"}
                    onClick={() => onSelectLesson(nextLesson.lessonId)}
                    className={cn(
                      "h-8 gap-1 rounded-full text-xs",
                      !continueIsPrimary &&
                        "border-primary/30 text-primary hover:bg-primary/10 hover:text-primary",
                    )}
                  >
                    Continue
                    <ChevronRight className="size-3.5" />
                  </Button>
                ) : null}
              </div>
            </div>

            {showDescriptionCard ? (
              <div className="px-3.5 pb-3.5">
                <div className={cn(playerCardClass, "relative overflow-hidden px-3.5 py-3")}>
                  <div
                    aria-hidden
                    className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/70 to-transparent"
                  />
                  <p className={playerEyebrowClass}>About this lesson</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    {description}
                  </p>
                </div>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
