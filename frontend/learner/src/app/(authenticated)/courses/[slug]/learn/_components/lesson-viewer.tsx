"use client";

import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  ExternalLink,
  File,
  Loader2,
  Radio,
  Volume2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { SecureVideoPlayer } from "@/components/ui/secure-video-player";
import { useRichContent } from "@/lib/hooks/use-course-player";
import type {
  ContentLesson,
  LessonDetail,
  LessonProgressRow,
  RichBlock,
} from "@/lib/api/services/course-player";

interface NavLesson {
  lessonId: string;
  title: string;
}

interface LessonViewerProps {
  batchId: string;
  lesson: LessonDetail | null;
  lessonMeta: ContentLesson | null;
  progress: LessonProgressRow | undefined;
  prevLesson: NavLesson | null;
  nextLesson: NavLesson | null;
  onNavigate: (lessonId: string) => void;
  onMarkComplete: () => void;
  isMarkingComplete: boolean;
}

function RichBlockRenderer({ block }: { block: RichBlock }) {
  const type = block.type;

  if (type === "HEADING") {
    const text = typeof block.text === "string" ? block.text : "";
    const level = typeof block.level === "number" ? block.level : 2;
    if (level === 1)
      return <h1 className="mb-4 font-display text-3xl font-bold text-foreground">{text}</h1>;
    if (level === 2)
      return <h2 className="mb-3 font-display text-2xl font-semibold text-foreground">{text}</h2>;
    return <h3 className="mb-2 font-display text-xl font-semibold text-foreground">{text}</h3>;
  }

  if (type === "PARAGRAPH") {
    const text = typeof block.text === "string" ? block.text : "";
    return <p className="mb-4 leading-relaxed text-foreground/85">{text}</p>;
  }

  if (type === "BULLET_LIST" || type === "NUMBERED_LIST") {
    const items = Array.isArray(block.items) ? block.items : [];
    const Tag = type === "NUMBERED_LIST" ? "ol" : "ul";
    return (
      <Tag
        className={cn(
          "mb-4 space-y-1 pl-6",
          type === "NUMBERED_LIST" ? "list-decimal" : "list-disc",
        )}
      >
        {items.map((item, i) => (
          <li key={i} className="leading-relaxed text-foreground/85">
            {typeof item === "string" ? item : ""}
          </li>
        ))}
      </Tag>
    );
  }

  if (type === "CODE") {
    const code = typeof block.code === "string" ? block.code : "";
    return (
      <pre className="mb-4 overflow-x-auto rounded-lg bg-muted p-4 font-mono text-sm text-foreground/90">
        <code>{code}</code>
      </pre>
    );
  }

  if (type === "IMAGE") {
    const url = typeof block.url === "string" ? block.url : "";
    const alt = typeof block.alt === "string" ? block.alt : "";
    if (!url) return null;
    return (
      <figure className="mb-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={url}
          alt={alt}
          className="mx-auto max-w-full rounded-lg border border-border"
        />
        {alt && (
          <figcaption className="mt-2 text-center text-xs text-muted-foreground">
            {alt}
          </figcaption>
        )}
      </figure>
    );
  }

  if (type === "QUOTE") {
    const text = typeof block.text === "string" ? block.text : "";
    return (
      <blockquote className="mb-4 border-l-4 border-primary pl-4 italic text-muted-foreground">
        {text}
      </blockquote>
    );
  }

  if (type === "DIVIDER") {
    return <hr className="mb-4 border-border" />;
  }

  if (type === "TABLE") {
    const headers = Array.isArray(block.headers) ? block.headers : [];
    const rows = Array.isArray(block.rows) ? block.rows : [];
    return (
      <div className="mb-4 overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-muted">
              {headers.map((h, i) => (
                <th
                  key={i}
                  className="px-3 py-2 text-left font-medium text-foreground"
                >
                  {typeof h === "string" ? h : ""}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, ri) => (
              <tr key={ri} className="border-t border-border">
                {Array.isArray(row)
                  ? row.map((cell, ci) => (
                      <td key={ci} className="px-3 py-2 text-foreground/85">
                        {typeof cell === "string" ? cell : ""}
                      </td>
                    ))
                  : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return null;
}

function RichContentViewer({
  batchId,
  lessonId,
}: {
  batchId: string;
  lessonId: string;
}) {
  const { data, isLoading, isError } = useRichContent(batchId, lessonId, true);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="size-6 animate-spin text-primary" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="flex flex-col items-center gap-2 py-12 text-center">
        <AlertCircle className="size-8 text-destructive/60" />
        <p className="text-sm text-muted-foreground">Content could not be loaded.</p>
      </div>
    );
  }

  if (data.blocks.length === 0) {
    return (
      <p className="py-12 text-center text-sm text-muted-foreground">
        This lesson has no content yet.
      </p>
    );
  }

  return (
    <article className="prose-custom mx-auto max-w-2xl pb-16 pt-8">
      {data.blocks.map((block, i) => (
        <RichBlockRenderer key={i} block={block} />
      ))}
    </article>
  );
}

function VideoContent({ lesson }: { lesson: LessonDetail }) {
  return (
    <div className="w-full bg-black">
      <SecureVideoPlayer
        lessonId={lesson.lessonId}
        playbackUrl={lesson.playbackUrl}
        className="w-full rounded-none"
      />
    </div>
  );
}

function AudioContent({ lesson }: { lesson: LessonDetail }) {
  return (
    <div
      className="flex aspect-video w-full flex-col items-center justify-center gap-6"
      style={{ background: "oklch(0.14 0.012 60)" }}
    >
      <div
        className="flex h-24 w-24 items-center justify-center rounded-full"
        style={{ background: "oklch(0.58 0.13 72 / 0.15)" }}
      >
        <Volume2 className="size-10" style={{ color: "oklch(0.78 0.14 75)" }} />
      </div>
      <div className="text-center">
        <p className="font-display text-xl font-semibold text-white">
          {lesson.title}
        </p>
        {lesson.audioDuration !== null && (
          <p className="mt-1 text-sm text-white/50">
            {Math.floor(lesson.audioDuration / 60)} min audio lesson
          </p>
        )}
      </div>
      <SecureVideoPlayer lessonId={lesson.lessonId} className="w-full max-w-lg rounded-xl" />
    </div>
  );
}

function TextContent({
  batchId,
  lesson,
}: {
  batchId: string;
  lesson: LessonDetail;
}) {
  if (lesson.textContent) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-8 pb-16">
        <div className="whitespace-pre-wrap leading-relaxed text-foreground/85">
          {lesson.textContent}
        </div>
      </div>
    );
  }
  return <RichContentViewer batchId={batchId} lessonId={lesson.lessonId} />;
}

function RichContent({
  batchId,
  lesson,
}: {
  batchId: string;
  lesson: LessonDetail;
}) {
  return (
    <div className="mx-auto max-w-2xl px-4">
      <RichContentViewer batchId={batchId} lessonId={lesson.lessonId} />
    </div>
  );
}

function DocumentContent({ lesson }: { lesson: LessonDetail }) {
  return (
    <div
      className="flex aspect-video w-full flex-col items-center justify-center gap-6"
      style={{ background: "oklch(0.14 0.012 60)" }}
    >
      <div
        className="flex h-24 w-24 items-center justify-center rounded-full"
        style={{ background: "oklch(0.58 0.13 72 / 0.15)" }}
      >
        <File className="size-10" style={{ color: "oklch(0.78 0.14 75)" }} />
      </div>
      <div className="text-center">
        <p className="font-display text-xl font-semibold text-white">
          {lesson.title}
        </p>
        {lesson.documentPageCount !== null && (
          <p className="mt-1 text-sm text-white/50">
            {lesson.documentPageCount} pages
          </p>
        )}
      </div>
      <p className="max-w-xs text-center text-sm text-white/40">
        Document viewer is available through the resources panel. Download via
        the Resources tab.
      </p>
    </div>
  );
}

function QuizContent({ lesson }: { lesson: LessonDetail }) {
  return (
    <div
      className="flex aspect-video w-full flex-col items-center justify-center gap-6"
      style={{ background: "oklch(0.14 0.012 60)" }}
    >
      <div
        className="flex h-24 w-24 items-center justify-center rounded-full"
        style={{ background: "oklch(0.58 0.13 72 / 0.15)" }}
      >
        <ClipboardList className="size-10" style={{ color: "oklch(0.78 0.14 75)" }} />
      </div>
      <div className="text-center">
        <p className="font-display text-xl font-semibold text-white">
          {lesson.title}
        </p>
        <p className="mt-1 text-sm text-white/50">Quiz lesson</p>
      </div>
      {lesson.quizId && (
        <Button
          asChild
          className="gap-2"
          style={{
            background: "oklch(0.58 0.13 72)",
            color: "oklch(0.99 0.005 75)",
          }}
        >
          <a href={`/batches/${lesson.subjectId}/quizzes/${lesson.quizId}`}>
            <ExternalLink className="size-4" />
            Open Quiz
          </a>
        </Button>
      )}
    </div>
  );
}

function LiveSessionContent({ lesson }: { lesson: LessonDetail }) {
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

  return (
    <div
      className="flex aspect-video w-full flex-col items-center justify-center gap-6"
      style={{ background: "oklch(0.14 0.012 60)" }}
    >
      <div
        className="flex h-24 w-24 items-center justify-center rounded-full"
        style={{
          background:
            status === "LIVE"
              ? "oklch(0.65 0.2 28 / 0.2)"
              : "oklch(0.58 0.13 72 / 0.15)",
        }}
      >
        <Radio
          className="size-10"
          style={{
            color:
              status === "LIVE" ? "oklch(0.65 0.2 28)" : "oklch(0.78 0.14 75)",
          }}
        />
      </div>
      <div className="text-center">
        <p className="font-display text-xl font-semibold text-white">
          {lesson.title}
        </p>
        {start && (
          <p className="mt-1 text-sm text-white/50">Scheduled: {start}</p>
        )}
        {status === "LIVE" && (
          <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-red-500/20 px-3 py-1 text-xs font-medium text-red-400">
            <span className="size-1.5 animate-pulse rounded-full bg-red-400" />
            LIVE NOW
          </span>
        )}
      </div>
      {joinUrl && status !== "ENDED" && (
        <Button
          asChild
          className="gap-2"
          style={{
            background: status === "LIVE" ? "oklch(0.65 0.2 28)" : "oklch(0.58 0.13 72)",
            color: "oklch(0.99 0.005 75)",
          }}
        >
          <a href={joinUrl} target="_blank" rel="noopener noreferrer">
            <ExternalLink className="size-4" />
            {status === "LIVE" ? "Join Live Session" : "Open Session Link"}
          </a>
        </Button>
      )}
      {status === "ENDED" && (
        <p className="text-sm text-white/40">This session has ended.</p>
      )}
    </div>
  );
}

export function LessonViewer({
  batchId,
  lesson,
  lessonMeta,
  progress,
  prevLesson,
  nextLesson,
  onNavigate,
  onMarkComplete,
  isMarkingComplete,
}: LessonViewerProps) {
  const isComplete = progress?.completed === true;
  const lessonType = lesson?.type ?? lessonMeta?.type ?? null;

  const renderContent = () => {
    if (!lesson) {
      return (
        <div
          className="flex aspect-video w-full items-center justify-center"
          style={{ background: "oklch(0.10 0.01 60)" }}
        >
          <Loader2 className="size-8 animate-spin text-white/30" />
        </div>
      );
    }

    if (lessonType === "VIDEO") return <VideoContent lesson={lesson} />;
    if (lessonType === "AUDIO") return <AudioContent lesson={lesson} />;
    if (lessonType === "TEXT") return <TextContent batchId={batchId} lesson={lesson} />;
    if (lessonType === "RICH") return <RichContent batchId={batchId} lesson={lesson} />;
    if (lessonType === "DOCUMENT") return <DocumentContent lesson={lesson} />;
    if (lessonType === "QUIZ") return <QuizContent lesson={lesson} />;
    if (lessonType === "LIVE_SESSION") return <LiveSessionContent lesson={lesson} />;

    return (
      <div
        className="flex aspect-video w-full items-center justify-center"
        style={{ background: "oklch(0.10 0.01 60)" }}
      >
        <div className="text-center">
          <BookOpen className="mx-auto size-10 text-white/20" />
          <p className="mt-3 text-sm text-white/40">
            Lesson type not supported in this viewer.
          </p>
        </div>
      </div>
    );
  };

  const showMarkComplete =
    lesson !== null &&
    lessonType !== "VIDEO" &&
    lessonType !== "AUDIO" &&
    !isComplete;

  return (
    <div className="flex h-full flex-col overflow-hidden" style={{ background: "oklch(0.08 0.009 60)" }}>
      <div className="flex-1 overflow-y-auto">
        {renderContent()}

        {lesson && (
          <div className="mx-auto max-w-4xl px-4 py-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <h1 className="font-display text-xl font-semibold leading-snug text-white/90 sm:text-2xl">
                  {lesson.title}
                </h1>
                {lesson.description && (
                  <p className="mt-2 text-sm leading-relaxed text-white/50">
                    {lesson.description}
                  </p>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {isComplete && (
                  <span className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium" style={{ background: "oklch(0.72 0.17 148 / 0.15)", color: "oklch(0.72 0.17 148)" }}>
                    <CheckCircle2 className="size-3.5" />
                    Complete
                  </span>
                )}
                {showMarkComplete && (
                  <Button
                    size="sm"
                    onClick={onMarkComplete}
                    disabled={isMarkingComplete}
                    className="gap-1.5 text-xs"
                    style={{
                      background: "oklch(0.58 0.13 72 / 0.15)",
                      color: "oklch(0.78 0.14 75)",
                      border: "1px solid oklch(0.58 0.13 72 / 0.3)",
                    }}
                  >
                    {isMarkingComplete ? (
                      <Loader2 className="size-3 animate-spin" />
                    ) : (
                      <CheckCircle2 className="size-3" />
                    )}
                    Mark complete
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      <div
        className="shrink-0 border-t px-4 py-3"
        style={{
          background: "oklch(0.10 0.01 60)",
          borderColor: "oklch(1 0 0 / 0.07)",
        }}
      >
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4">
          <Button
            variant="ghost"
            size="sm"
            disabled={!prevLesson}
            onClick={() => prevLesson && onNavigate(prevLesson.lessonId)}
            className="gap-1.5 text-white/50 hover:text-white/80 disabled:opacity-30"
          >
            <ChevronLeft className="size-4" />
            <span className="hidden sm:inline">
              {prevLesson ? prevLesson.title : "Previous"}
            </span>
            <span className="sm:hidden">Prev</span>
          </Button>

          {nextLesson && (
            <Button
              size="sm"
              onClick={() => onNavigate(nextLesson.lessonId)}
              className="gap-1.5 text-xs"
              style={{
                background: "oklch(0.58 0.13 72)",
                color: "oklch(0.99 0.005 75)",
              }}
            >
              <span className="max-w-[160px] truncate hidden sm:inline">
                {nextLesson.title}
              </span>
              <span className="sm:hidden">Next</span>
              <ChevronRight className="size-4" />
            </Button>
          )}

          {!nextLesson && (
            <span className="text-xs text-white/30">End of course</span>
          )}
        </div>
      </div>
    </div>
  );
}
