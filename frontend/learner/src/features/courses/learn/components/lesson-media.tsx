"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { AlertTriangle, Download, File, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SecureVideoPlayer } from "@/components/ui/secure-video-player";
import type {
  FileAvailability,
  LessonDetail,
} from "@/lib/api/services/course-player";
import { playerStageClass, playerVideoFrameClass } from "../lib/player-ui";
import { RichContentViewer } from "./rich-content";
import { MediaUnavailableStage, PlaceholderStage } from "./lesson-stages";

export function VideoContent({
  lesson,
  batchId,
}: {
  lesson: LessonDetail;
  batchId: string;
  onSkip?: (() => void) | null;
  onAskInstructor?: (() => void) | null;
}) {
  if (!lesson.playbackUrl) {
    return <MediaUnavailableStage kind="video" />;
  }
  return (
    <div className={playerStageClass}>
      <SecureVideoPlayer
        lessonId={lesson.lessonId}
        batchId={batchId}
        playbackUrl={lesson.playbackUrl}
        className={playerVideoFrameClass}
      />
    </div>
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
      <div className="mx-auto w-full max-w-2xl px-4 pt-6">
        <div className="rounded-xl border border-border bg-card px-5 py-5 prose prose-sm max-w-none dark:prose-invert prose-headings:font-semibold prose-a:text-primary prose-code:rounded prose-code:bg-muted prose-code:px-1 prose-code:py-0.5 prose-pre:bg-muted">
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

function DocumentUnverifiedStage({ title }: { title: string }) {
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
    </PlaceholderStage>
  );
}

export function DocumentContent({
  lesson,
  documentUrl,
  isResolving,
  fileMissing,
  fileAvailability = "available",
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
    return <MediaUnavailableStage kind="document" />;
  }

  if (documentUrl === null) {
    return fileAvailability === "unknown" ? (
      <DocumentUnverifiedStage title={lesson.title} />
    ) : (
      <MediaUnavailableStage kind="document" />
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

export { AudioContent, LiveSessionContent, QuizContent } from "./lesson-formats";
