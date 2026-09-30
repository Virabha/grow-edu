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
  FileAvailability,
  LessonDetail,
  LessonProgressRow,
  LessonType,
} from "@/lib/api/services/course-player";
import { useResolvedFile } from "@/lib/hooks/use-course-player";
import {
  AssignmentContent,
  AudioContent,
  CodingContent,
  DocumentContent,
  LessonLoadingStage,
  LessonNotFoundStage,
  LiveSessionContent,
  QuizContent,
  RichContent,
  TextContent,
  UnsupportedLessonStage,
  VideoContent,
} from "./lesson-content";
import { formatLessonDuration } from "../lib/learn-helpers";
import { playerCardClass, playerEyebrowClass } from "../lib/player-ui";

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
  lessonUnavailable?: boolean;
  resumeLessonId?: string | null;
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
  CODING: "Coding",
  ASSIGNMENT: "Assignment",
};

function lessonMetaLine(
  lesson: LessonDetail,
  lessonMeta: ContentLesson | null,
  lessonType: LessonType | null,
): string | null {
  const parts: string[] = [];
  if (lessonType) parts.push(TYPE_LABELS[lessonType] ?? lessonType);
  const duration =
    formatLessonDuration(lesson.duration) ||
    formatLessonDuration(lesson.audioDuration) ||
    formatLessonDuration(lessonMeta?.duration) ||
    formatLessonDuration(lessonMeta?.audioDuration);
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
  lessonUnavailable = false,
  resumeLessonId = null,
  onMarkComplete,
  isMarkingComplete,
  onSelectLesson,
  onOpenNotes,
  onOpenQA,
}: LessonViewerProps) {
  const isComplete = progress?.completed === true;
  const lessonType = lesson?.type ?? lessonMeta?.type ?? null;
  const documentKey =
    lessonType === "DOCUMENT"
      ? lesson?.documentFileKey ?? lessonMeta?.documentFileKey ?? null
      : null;

  const {
    data: resolvedDocument,
    isLoading: documentLoading,
    isError: documentError,
  } = useResolvedFile(documentKey);

  const documentUrl = resolvedDocument?.url ?? null;
  const documentResolving =
    lessonType === "DOCUMENT" && documentKey !== null && documentLoading;
  const documentAvailability: FileAvailability = documentError
    ? "unknown"
    : (resolvedDocument?.fileAvailability ??
      (resolvedDocument ? "available" : "unknown"));
  const documentMissing =
    lessonType === "DOCUMENT" &&
    !documentResolving &&
    (documentKey === null ||
      (!documentError && documentAvailability === "missing"));
  const documentUnverified =
    lessonType === "DOCUMENT" &&
    !documentResolving &&
    !documentMissing &&
    documentAvailability === "unknown";

  if (lessonUnavailable) {
    return (
      <div className="flex h-full flex-col overflow-hidden bg-background">
        <LessonNotFoundStage
          onGoToResume={
            resumeLessonId !== null ? () => onSelectLesson(resumeLessonId) : null
          }
        />
      </div>
    );
  }

  if (lessonType === "CODING") {
    if (!lesson) return <LessonLoadingStage />;
    return (
      <div className="flex h-full min-h-0 flex-col overflow-hidden bg-background">
        <div className="min-h-0 flex-1 overflow-hidden">
          <CodingContent lesson={lesson} onSolved={onMarkComplete} />
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2 border-t border-border/70 px-3.5 py-2">
          {isComplete ? (
            <span className="mr-auto inline-flex h-8 items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-2.5 text-[11px] font-medium text-primary">
              <CheckCircle2 className="size-3.5" />
              Completed
            </span>
          ) : (
            <span className="mr-auto text-[13px] text-muted-foreground">
              An accepted submission completes this lesson.
            </span>
          )}
          {!isComplete ? (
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
              variant={isComplete ? "default" : "outline"}
              onClick={() => onSelectLesson(nextLesson.lessonId)}
              className={cn(
                "h-8 gap-1 rounded-full text-xs",
                !isComplete &&
                  "border-primary/30 text-primary hover:bg-primary/10 hover:text-primary",
              )}
            >
              Continue
              <ChevronRight className="size-3.5" />
            </Button>
          ) : null}
        </div>
      </div>
    );
  }

  const sessionStartAt = lesson?.session?.scheduledStartAt
    ? new Date(lesson.session.scheduledStartAt)
    : null;
  const sessionIsFuture = sessionStartAt !== null && sessionStartAt > new Date();

  const skipToNext = nextLesson
    ? () => onSelectLesson(nextLesson.lessonId)
    : null;

  const renderContent = () => {
    if (!lesson) return <LessonLoadingStage />;
    if (lessonType === "VIDEO")
      return (
        <VideoContent
          lesson={lesson}
          batchId={batchId}
          onSkip={skipToNext}
          onAskInstructor={onOpenQA ?? null}
        />
      );
    if (lessonType === "AUDIO")
      return (
        <AudioContent
          lesson={lesson}
          onSkip={skipToNext}
          onAskInstructor={onOpenQA ?? null}
        />
      );
    if (lessonType === "TEXT")
      return <TextContent batchId={batchId} lesson={lesson} />;
    if (lessonType === "RICH")
      return <RichContent batchId={batchId} lesson={lesson} />;
    if (lessonType === "DOCUMENT")
      return (
        <DocumentContent
          lesson={lesson}
          documentUrl={documentUrl}
          isResolving={documentResolving}
          fileMissing={documentMissing}
          fileAvailability={documentAvailability}
          onSkip={skipToNext}
          onAskInstructor={onOpenQA ?? null}
        />
      );
    if (lessonType === "QUIZ")
      return <QuizContent batchId={batchId} lesson={lesson} />;
    if (lessonType === "LIVE_SESSION")
      return <LiveSessionContent batchId={batchId} lesson={lesson} />;
    if (lessonType === "ASSIGNMENT")
      return (
        <AssignmentContent
          lesson={lesson}
          nextLesson={nextLesson}
          onSelectLesson={onSelectLesson}
          onMarkComplete={onMarkComplete}
          isMarkingComplete={isMarkingComplete}
        />
      );
    return <UnsupportedLessonStage />;
  };

  const showMarkComplete =
    lesson !== null &&
    lessonType !== "VIDEO" &&
    lessonType !== "AUDIO" &&
    lessonType !== "ASSIGNMENT" &&
    !(lessonType === "LIVE_SESSION" && sessionIsFuture) &&
    !isComplete;

  const liveSessionPendingMessage =
    lessonType === "LIVE_SESSION" && sessionIsFuture && sessionStartAt !== null
      ? `Session starts ${sessionStartAt.toLocaleString(undefined, {
          day: "numeric",
          month: "short",
          hour: "numeric",
          minute: "2-digit",
        })}`
      : null;

  const description = lesson?.description?.trim() || null;
  const metaLine = lesson ? lessonMetaLine(lesson, lessonMeta, lessonType) : null;
  const showDescriptionCard = Boolean(description);
  const showQuickLinks = !description && Boolean(onOpenNotes || onOpenQA);
  const continueIsPrimary = (isComplete && !showMarkComplete) || documentMissing;

  return (
    <div className="flex h-full flex-col overflow-hidden bg-background">
      <div className="min-h-0 flex-1 overflow-y-auto">
        {renderContent()}

        {lesson && (
          <div className="border-t border-border/70">
            <div className="flex flex-col gap-2.5 px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
              <div className="min-w-0 flex-1 space-y-1">
                {documentMissing ? (
                  <p className="text-sm font-medium leading-snug text-destructive">
                    This file is no longer available, so there is nothing to read here.
                  </p>
                ) : documentUnverified ? (
                  <p className="text-sm font-medium leading-snug text-amber-600 dark:text-amber-500">
                    We could not check this file right now. It may still open.
                  </p>
                ) : metaLine ? (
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

                {liveSessionPendingMessage ? (
                  <span className="text-xs text-muted-foreground">
                    {liveSessionPendingMessage}
                  </span>
                ) : null}

                {showMarkComplete ? (
                  <Button
                    size="sm"
                    variant={documentMissing ? "ghost" : "default"}
                    onClick={onMarkComplete}
                    disabled={isMarkingComplete}
                    className={cn(
                      "h-8 gap-1.5 rounded-full text-xs",
                      documentMissing && "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {isMarkingComplete ? (
                      <Loader2 className="size-3 animate-spin" />
                    ) : (
                      <CheckCircle2 className="size-3" />
                    )}
                    {documentMissing ? "Mark done anyway" : "Mark complete"}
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
                    {documentMissing ? "Skip to next lesson" : "Continue"}
                    <ChevronRight className="size-3.5" />
                  </Button>
                ) : null}
              </div>
            </div>

            {showDescriptionCard ? (
              <div className="px-3.5 pb-3.5">
                <div className={cn(playerCardClass, "px-3.5 py-3")}>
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
