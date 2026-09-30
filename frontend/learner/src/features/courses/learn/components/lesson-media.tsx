"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  AlertTriangle,
  ClipboardList,
  Download,
  ExternalLink,
  File,
  Loader2,
  Radio,
  Volume2,
} from "lucide-react";
import { SessionJoinButton } from "@/components/batches/session-join-button";
import { Button } from "@/components/ui/button";
import { SecureVideoPlayer } from "@/components/ui/secure-video-player";
import type {
  FileAvailability,
  LessonDetail,
} from "@/lib/api/services/course-player";
import { formatLessonDuration } from "../lib/learn-helpers";
import { playerStageClass } from "../lib/player-ui";
import { RichContentViewer } from "./rich-content";
import { MediaUnavailableStage, PlaceholderStage } from "./lesson-stages";

export function VideoContent({
  lesson,
  batchId,
  onSkip,
  onAskInstructor,
}: {
  lesson: LessonDetail;
  batchId: string;
  onSkip?: (() => void) | null;
  onAskInstructor?: (() => void) | null;
}) {
  if (!lesson.playbackUrl) {
    return <MediaUnavailableStage kind="video" onSkip={onSkip} onAskInstructor={onAskInstructor} />;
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
  onAskInstructor,
}: {
  lesson: LessonDetail;
  onSkip?: (() => void) | null;
  onAskInstructor?: (() => void) | null;
}) {
  const src = lesson.audioUrl ?? lesson.playbackUrl;
  if (!src) {
    return <MediaUnavailableStage kind="audio" onSkip={onSkip} onAskInstructor={onAskInstructor} />;
  }
  const duration = formatLessonDuration(lesson.audioDuration);
  return (
    <PlaceholderStage
      icon={Volume2}
      title={lesson.title}
      subtitle={duration ? `Audio lesson · ${duration}` : "Audio lesson"}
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

function DocumentUnverifiedStage({
  title,
  onSkip,
  onAskInstructor,
}: {
  title: string;
  onSkip?: (() => void) | null;
  onAskInstructor?: (() => void) | null;
}) {
  return (
    <PlaceholderStage
      icon={AlertTriangle}
      title={title}
      subtitle="We could not check whether this document is available"
    >
      <p className="max-w-sm text-sm text-muted-foreground">
        This is a problem on our side, not a deleted file. Please try again in a
        moment.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-2">
        {onSkip ? (
          <Button type="button" size="sm" onClick={onSkip} className="gap-1.5">
            Skip to next lesson
          </Button>
        ) : null}
        {onAskInstructor ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={onAskInstructor}
          >
            Ask your instructor
          </Button>
        ) : null}
      </div>
    </PlaceholderStage>
  );
}

export function DocumentContent({
  lesson,
  documentUrl,
  isResolving,
  fileMissing,
  fileAvailability = "available",
  onSkip,
  onAskInstructor,
}: {
  lesson: LessonDetail;
  documentUrl: string | null;
  isResolving: boolean;
  fileMissing: boolean;
  fileAvailability?: FileAvailability;
  onSkip?: (() => void) | null;
  onAskInstructor?: (() => void) | null;
}) {
  if (isResolving) {
    return (
      <PlaceholderStage icon={File} title={lesson.title} subtitle="Opening document">
        <Loader2 className="size-5 animate-spin text-muted-foreground" />
      </PlaceholderStage>
    );
  }

  if (fileMissing) {
    return (
      <MediaUnavailableStage
        kind="document"
        onSkip={onSkip}
        onAskInstructor={onAskInstructor}
      />
    );
  }

  if (documentUrl === null) {
    return fileAvailability === "unknown" ? (
      <DocumentUnverifiedStage
        title={lesson.title}
        onSkip={onSkip}
        onAskInstructor={onAskInstructor}
      />
    ) : (
      <MediaUnavailableStage
        kind="document"
        onSkip={onSkip}
        onAskInstructor={onAskInstructor}
      />
    );
  }

  const pages = lesson.documentPageCount;
  return (
    <div className="flex w-full flex-col">
      {fileAvailability === "unknown" ? (
        <div className="flex items-center gap-2 border-b border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-700 dark:text-amber-400">
          <AlertTriangle className="size-3.5 shrink-0" />
          <span>
            We could not verify this document, so it may not open. It has not
            been deleted.
          </span>
        </div>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 px-3.5 py-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold leading-tight text-foreground">
            {lesson.title}
          </p>
          {pages !== null && pages > 0 ? (
            <p className="text-xs text-muted-foreground">{pages} pages</p>
          ) : null}
        </div>
        <Button asChild variant="outline" size="sm" className="h-8 gap-1.5 text-xs">
          <a href={documentUrl} target="_blank" rel="noopener noreferrer" download>
            <Download className="size-3.5" />
            Download
          </a>
        </Button>
      </div>
      <object
        data={documentUrl}
        type="application/pdf"
        title={lesson.title}
        className="h-[min(78vh,52rem)] w-full bg-muted/30"
      >
        <iframe
          src={documentUrl}
          title={lesson.title}
          className="h-[min(78vh,52rem)] w-full border-0 bg-muted/30"
        />
        <div className="flex flex-col items-center gap-3 px-4 py-10 text-center">
          <p className="text-sm text-muted-foreground">
            Your browser cannot display this file inline.
          </p>
          <Button asChild size="sm" className="gap-1.5">
            <a href={documentUrl} target="_blank" rel="noopener noreferrer" download>
              <Download className="size-3.5" />
              Download the file
            </a>
          </Button>
        </div>
      </object>
    </div>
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
