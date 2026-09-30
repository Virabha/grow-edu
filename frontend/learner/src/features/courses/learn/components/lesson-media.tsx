"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ClipboardList, ExternalLink, File, Radio, Volume2 } from "lucide-react";
import { SessionJoinButton } from "@/components/batches/session-join-button";
import { Button } from "@/components/ui/button";
import { SecureVideoPlayer } from "@/components/ui/secure-video-player";
import type { LessonDetail } from "@/lib/api/services/course-player";
import { playerStageClass } from "../lib/player-ui";
import { RichContentViewer } from "./rich-content";
import { MediaUnavailableStage, PlaceholderStage } from "./lesson-stages";

export function VideoContent({
  lesson,
  batchId,
  onSkip,
}: {
  lesson: LessonDetail;
  batchId: string;
  onSkip?: (() => void) | null;
}) {
  if (!lesson.playbackUrl) {
    return <MediaUnavailableStage kind="video" onSkip={onSkip} />;
  }
  return (
    <div className={playerStageClass}>
      <SecureVideoPlayer
        lessonId={lesson.lessonId}
        batchId={batchId}
        playbackUrl={lesson.playbackUrl}
        className="w-full rounded-none"
      />
    </div>
  );
}

export function AudioContent({
  lesson,
  onSkip,
}: {
  lesson: LessonDetail;
  onSkip?: (() => void) | null;
}) {
  const src = lesson.audioUrl ?? lesson.playbackUrl;
  if (!src) {
    return <MediaUnavailableStage kind="audio" onSkip={onSkip} />;
  }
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
      <audio controls src={src} className="w-full max-w-lg rounded-md" preload="metadata" />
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
        <div className="prose prose-sm max-w-none dark:prose-invert prose-headings:font-semibold prose-a:text-primary prose-code:rounded prose-code:bg-muted prose-code:px-1 prose-code:py-0.5 prose-pre:bg-muted">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{lesson.textContent}</ReactMarkdown>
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

export function DocumentContent({
  lesson,
  onSkip,
}: {
  lesson: LessonDetail;
  onSkip?: (() => void) | null;
}) {
  if (!lesson.documentFileKey && lesson.documentPageCount === null) {
    return <MediaUnavailableStage kind="document" onSkip={onSkip} />;
  }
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
