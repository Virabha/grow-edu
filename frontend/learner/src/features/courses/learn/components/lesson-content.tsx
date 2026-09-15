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
import { playerStageClass } from "../lib/player-ui";
import { RichContentViewer } from "./rich-content";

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
    <div className="flex min-h-[12rem] w-full flex-col items-center justify-center gap-3 bg-muted/40 px-4 py-10">
      <div
        className={cn(
          "flex size-12 items-center justify-center rounded-md",
          live ? "bg-destructive/15 text-destructive" : "bg-primary/10 text-primary",
        )}
      >
        <Icon className="size-6" />
      </div>
      <div className="text-center">
        <p className="text-base font-semibold leading-snug text-foreground sm:text-lg">{title}</p>
        {subtitle ? <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p> : null}
      </div>
      {children ? (
        <div className="flex w-full max-w-lg flex-col items-center gap-3">{children}</div>
      ) : null}
    </div>
  );
}

export function VideoContent({ lesson }: { lesson: LessonDetail }) {
  return (
    <div className={playerStageClass}>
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
      <SecureVideoPlayer lessonId={lesson.lessonId} className="w-full max-w-lg rounded-md" />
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
        lesson.documentPageCount !== null ? `${lesson.documentPageCount} pages` : null
      }
    >
      <p className="max-w-xs text-center text-sm text-muted-foreground">
        Open this file from the Resources panel.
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
            Open quiz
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
        <span className="inline-flex items-center gap-1.5 rounded-md bg-destructive/15 px-2.5 py-1 font-mono text-[11px] font-medium text-destructive">
          <span className="size-1.5 rounded-full bg-destructive" />
          Live now
        </span>
      ) : null}
      {joinUrl && status !== "ENDED" && status !== "CANCELLED" && session ? (
        <SessionJoinButton
          batchId={batchId}
          sessionId={session.sessionId}
          label={isLive ? "Join live session" : "Open session link"}
          variant={isLive ? "destructive" : "default"}
          className="gap-2"
        />
      ) : null}
      {status === "ENDED" ? (
        <p className="text-sm text-muted-foreground">This session has ended.</p>
      ) : null}
      {status === "CANCELLED" ? (
        <p className="text-sm text-muted-foreground">This session was cancelled.</p>
      ) : null}
    </PlaceholderStage>
  );
}

export function LessonLoadingStage() {
  return (
    <div className={cn(playerStageClass, "flex items-center justify-center")}>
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
