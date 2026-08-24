"use client";

import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import {
  BookOpen,
  ClipboardList,
  ExternalLink,
  File,
  Loader2,
  Radio,
  Volume2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { SessionJoinButton } from "@/components/batches/session-join-button";
import { Button } from "@/components/ui/button";
import { SecureVideoPlayer } from "@/components/ui/secure-video-player";
import type { LessonDetail } from "@/lib/api/services/course-player";
import { playerGoldEdgeClass, playerStageClass } from "./player-ui";
import { RichContentViewer } from "./rich-content";

function StageOrbs() {
  return (
    <>
      <div className={playerGoldEdgeClass} aria-hidden />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-10 -top-12 size-40 rounded-full bg-primary/35 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-16 -left-8 size-44 rounded-full bg-primary/15 blur-3xl"
      />
    </>
  );
}

function PlaceholderStage({
  icon: Icon,
  title,
  subtitle,
  children,
  live = false,
}: {
  icon: LucideIcon;
  title: string;
  subtitle?: string | null;
  children?: ReactNode;
  live?: boolean;
}) {
  return (
    <div
      className={cn(
        playerStageClass,
        "flex aspect-video w-full flex-col items-center justify-center gap-4 px-4",
      )}
    >
      <StageOrbs />
      <div
        className={cn(
          "relative flex size-16 items-center justify-center rounded-full",
          live ? "bg-destructive/20" : "bg-primary/15",
        )}
      >
        <Icon className={cn("size-7", live ? "text-destructive" : "text-primary")} />
      </div>
      <div className="relative text-center">
        <p className="font-display text-lg font-medium leading-snug text-white sm:text-xl">
          {title}
        </p>
        {subtitle ? (
          <p className="mt-1 text-sm text-white/60">{subtitle}</p>
        ) : null}
      </div>
      {children ? (
        <div className="relative flex w-full max-w-lg flex-col items-center gap-3">
          {children}
        </div>
      ) : null}
    </div>
  );
}

export function VideoContent({ lesson }: { lesson: LessonDetail }) {
  return (
    <div className={playerStageClass}>
      <div className={cn(playerGoldEdgeClass, "hidden sm:block")} aria-hidden />
      <SecureVideoPlayer
        lessonId={lesson.lessonId}
        playbackUrl={lesson.playbackUrl}
        className="w-full rounded-none"
      />
    </div>
  );
}

export function AudioContent({ lesson }: { lesson: LessonDetail }) {
  return (
    <PlaceholderStage
      icon={Volume2}
      title={lesson.title}
      subtitle={
        lesson.audioDuration !== null
          ? `${Math.floor(lesson.audioDuration / 60)} min audio lesson`
          : null
      }
    >
      <SecureVideoPlayer
        lessonId={lesson.lessonId}
        className="w-full max-w-lg rounded-xl"
      />
    </PlaceholderStage>
  );
}

export function TextContent({
  batchId,
  lesson,
}: {
  batchId: string;
  lesson: LessonDetail;
}) {
  if (lesson.textContent) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-6 md:py-8">
        <div className="whitespace-pre-wrap leading-relaxed text-foreground/85">
          {lesson.textContent}
        </div>
      </div>
    );
  }
  return (
    <div className="px-4 py-6 md:py-8">
      <RichContentViewer batchId={batchId} lessonId={lesson.lessonId} />
    </div>
  );
}

export function RichContent({
  batchId,
  lesson,
}: {
  batchId: string;
  lesson: LessonDetail;
}) {
  return (
    <div className="px-4 py-6 md:py-8">
      <RichContentViewer batchId={batchId} lessonId={lesson.lessonId} />
    </div>
  );
}

export function DocumentContent({ lesson }: { lesson: LessonDetail }) {
  return (
    <PlaceholderStage
      icon={File}
      title={lesson.title}
      subtitle={
        lesson.documentPageCount !== null
          ? `${lesson.documentPageCount} pages`
          : null
      }
    >
      <p className="max-w-xs text-center text-sm text-white/50">
        Document viewer is available through the resources panel. Download via
        the Resources tab.
      </p>
    </PlaceholderStage>
  );
}

export function QuizContent({
  batchId,
  lesson,
}: {
  batchId: string;
  lesson: LessonDetail;
}) {
  return (
    <PlaceholderStage icon={ClipboardList} title={lesson.title} subtitle="Quiz lesson">
      {lesson.quizId ? (
        <Button asChild className="gap-2">
          <a href={`/batches/${batchId}/quizzes/${lesson.quizId}`}>
            <ExternalLink className="size-4" />
            Open Quiz
          </a>
        </Button>
      ) : null}
    </PlaceholderStage>
  );
}

export function LiveSessionContent({
  batchId,
  lesson,
}: {
  batchId: string;
  lesson: LessonDetail;
}) {
  if (lesson.playbackUrl) {
    return (
      <div className={playerStageClass}>
        <div className={cn(playerGoldEdgeClass, "hidden sm:block")} aria-hidden />
        <SecureVideoPlayer
          lessonId={lesson.lessonId}
          playbackUrl={lesson.playbackUrl}
          className="w-full rounded-none"
        />
      </div>
    );
  }

  const session = lesson.session;
  const joinUrl = session?.joinUrl ?? null;
  const start = session?.scheduledStartAt
    ? new Date(session.scheduledStartAt).toLocaleString(undefined, {
        day: "numeric",
        month: "short",
        hour: "numeric",
        minute: "2-digit",
      })
    : null;
  const status = session?.status ?? null;
  const isLive = status === "LIVE";

  return (
    <PlaceholderStage
      icon={Radio}
      title={lesson.title}
      subtitle={start ? `Scheduled: ${start}` : null}
      live={isLive}
    >
      {isLive ? (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-destructive/20 px-3 py-1 text-xs font-medium text-destructive">
          <span className="size-1.5 animate-pulse rounded-full bg-destructive" />
          LIVE NOW
        </span>
      ) : null}
      {joinUrl && status !== "ENDED" && status !== "CANCELLED" && session ? (
        <SessionJoinButton
          batchId={batchId}
          sessionId={session.sessionId}
          label={isLive ? "Join Live Session" : "Open Session Link"}
          variant={isLive ? "destructive" : "default"}
          className="gap-2"
        />
      ) : null}
      {status === "ENDED" ? (
        <p className="text-sm text-white/50">This session has ended.</p>
      ) : null}
      {status === "CANCELLED" ? (
        <p className="text-sm text-white/50">This session was cancelled.</p>
      ) : null}
    </PlaceholderStage>
  );
}

export function LessonLoadingStage() {
  return (
    <div className={cn(playerStageClass, "flex aspect-video w-full items-center justify-center")}>
      <Loader2 className="size-8 animate-spin text-white/40" />
    </div>
  );
}

export function UnsupportedLessonStage() {
  return (
    <PlaceholderStage
      icon={BookOpen}
      title="Lesson type not supported"
      subtitle="This lesson cannot be opened in this viewer."
    />
  );
}
