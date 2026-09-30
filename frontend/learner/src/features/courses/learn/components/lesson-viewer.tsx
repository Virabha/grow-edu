"use client";

import { CheckCircle2, ChevronRight, Loader2 } from "lucide-react";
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
        <LessonActionBar
          metaLine={isComplete ? "Completed" : "An accepted submission completes this lesson."}
          showMarkComplete={!isComplete}
          isMarkingComplete={isMarkingComplete}
          onMarkComplete={onMarkComplete}
          nextLesson={nextLesson}
          onSelectLesson={onSelectLesson}
          continueLabel="Continue"
        />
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
        <AudioContent lesson={lesson} />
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
  const statusLine = documentMissing
    ? "This file is no longer available."
    : documentUnverified
      ? "We could not check this file. It may still open."
      : liveSessionPendingMessage ?? metaLine;

  const framed =
    lessonType === "TEXT" ||
    lessonType === "RICH" ||
    lessonType === "QUIZ" ||
    lessonType === "AUDIO" ||
    lessonType === "LIVE_SESSION" ||
    lessonType === "ASSIGNMENT" ||
    documentMissing ||
    documentUnverified;

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-background">
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <div className={cn("flex flex-col", framed && "my-auto py-6")}>
          {renderContent()}
          {description && lessonType !== "ASSIGNMENT" ? (
            <div
              className={cn(
                "mx-auto w-full px-4 pt-3",
                lessonType === "VIDEO" ? "max-w-none" : "max-w-2xl",
              )}
            >
              <div className={cn(playerCardClass, "px-4 py-3")}>
                <p className={playerEyebrowClass}>About this lesson</p>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{description}</p>
              </div>
            </div>
          ) : null}
        </div>
      </div>
      {lesson ? (
        <LessonActionBar
          metaLine={statusLine}
          nextLesson={nextLesson}
          showMarkComplete={showMarkComplete}
          markLabel={documentMissing ? "Mark done anyway" : "Mark complete"}
          continueLabel={documentMissing ? "Skip" : "Continue"}
          isMarkingComplete={isMarkingComplete}
          onMarkComplete={onMarkComplete}
          onSelectLesson={onSelectLesson}
          tone={documentMissing ? "warning" : documentUnverified ? "caution" : "default"}
        />
      ) : null}
    </div>
  );
}

function LessonActionBar({
  metaLine,
  nextLesson,
  showMarkComplete,
  markLabel = "Mark complete",
  continueLabel,
  isMarkingComplete,
  onMarkComplete,
  onSelectLesson,
  tone = "default",
}: {
  metaLine: string | null;
  nextLesson: LessonNav | null;
  showMarkComplete: boolean;
  markLabel?: string;
  continueLabel: string;
  isMarkingComplete: boolean;
  onMarkComplete: () => void;
  onSelectLesson: (id: string) => void;
  tone?: "default" | "warning" | "caution";
}) {
  return (
    <div className="flex shrink-0 items-center gap-2 border-t border-border bg-card px-2.5 py-2 sm:px-3">
      <div className="min-w-0 flex-1">
        {metaLine ? (
          <p
            className={cn(
              "truncate text-xs",
              tone === "warning" && "font-medium text-destructive",
              tone === "caution" && "font-medium text-amber-600 dark:text-amber-500",
              tone === "default" && "text-muted-foreground",
            )}
          >
            {metaLine}
          </p>
        ) : null}
        {nextLesson ? (
          <p className="truncate text-xs text-foreground">
            <span className="text-muted-foreground">Next · </span>
            {nextLesson.title}
          </p>
        ) : null}
      </div>
      {showMarkComplete ? (
        <Button
          size="sm"
          variant="outline"
          onClick={onMarkComplete}
          disabled={isMarkingComplete}
          className="h-8 shrink-0 gap-1.5 shadow-xs"
        >
          {isMarkingComplete ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <CheckCircle2 className="size-3.5" />
          )}
          <span className="hidden sm:inline">{markLabel}</span>
        </Button>
      ) : null}
      {nextLesson ? (
        <Button
          type="button"
          size="sm"
          onClick={() => onSelectLesson(nextLesson.lessonId)}
          className="h-8 shrink-0 gap-1 shadow-xs"
        >
          {continueLabel}
          <ChevronRight className="size-3.5" />
        </Button>
      ) : null}
    </div>
  );
}
