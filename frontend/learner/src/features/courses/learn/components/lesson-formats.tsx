"use client";

import { Headphones, ListChecks, Loader2, Radio } from "lucide-react";
import { SessionJoinButton } from "@/components/batches/session-join-button";
import { Button } from "@/components/ui/button";
import { SecureVideoPlayer } from "@/components/ui/secure-video-player";
import { useBatchQuiz } from "@/lib/hooks/use-batches";
import type { LessonDetail } from "@/lib/api/services/course-player";
import { formatLessonDuration } from "../lib/learn-helpers";
import { playerStageClass, playerVideoFrameClass } from "../lib/player-ui";
import { LessonAudioPlayer } from "./audio-player";
import { MediaUnavailableStage } from "./lesson-stages";

export function AudioContent({ lesson }: { lesson: LessonDetail }) {
  const src = lesson.audioUrl ?? lesson.playbackUrl;
  if (!src) {
    return <MediaUnavailableStage kind="audio" />;
  }
  const duration =
    formatLessonDuration(lesson.audioDuration) || formatLessonDuration(lesson.duration);

  return (
    <div className="flex min-h-[16rem] flex-1 items-center justify-center bg-muted/30 px-4 py-8">
      <div className="w-full max-w-lg rounded-xl border border-border bg-card p-5 shadow-xs">
        <div className="flex items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
            <Headphones className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Audio
            </p>
            <h2 className="truncate text-base font-semibold text-foreground">{lesson.title}</h2>
            {duration ? (
              <p className="text-xs text-muted-foreground">{duration}</p>
            ) : null}
          </div>
        </div>
        <LessonAudioPlayer src={src} />
      </div>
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
  const quizId = lesson.quizId;
  const { data: quiz, isLoading, isError } = useBatchQuiz(batchId, quizId);

  if (!quizId) {
    return (
      <FormatEmpty
        icon={ListChecks}
        title={lesson.title}
        message="No quiz is linked to this lesson."
      />
    );
  }

  if (isLoading) {
    return (
      <div className="flex min-h-[16rem] flex-1 items-center justify-center">
        <Loader2 className="size-6 animate-spin text-primary" />
      </div>
    );
  }

  if (isError || !quiz) {
    return (
      <FormatEmpty
        icon={ListChecks}
        title={lesson.title}
        message="This quiz could not be loaded."
      />
    );
  }

  const pass = Number(quiz.passingPercent);
  const passLabel = Number.isFinite(pass) ? `${Math.round(pass)}%` : `${quiz.passingPercent}%`;
  const questions = quiz.questions?.length ?? 0;
  const attempts =
    quiz.attemptsRemaining === null || quiz.attemptsRemaining === undefined
      ? "Unlimited attempts"
      : `${quiz.attemptsRemaining} attempt${quiz.attemptsRemaining === 1 ? "" : "s"} left`;
  const best = quiz.myBestAttempt?.score;
  const bestMax = quiz.myBestAttempt?.maxScore;

  return (
    <div className="flex min-h-[16rem] flex-1 items-center justify-center bg-muted/30 px-4 py-8">
      <div className="w-full max-w-lg rounded-xl border border-border bg-card p-5 shadow-xs">
        <div className="flex items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
            <ListChecks className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Quiz
            </p>
            <h2 className="line-clamp-2 text-base font-semibold text-foreground">
              {quiz.title || lesson.title}
            </h2>
          </div>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
          <Fact label="Questions" value={String(questions)} />
          <Fact label="Time" value={`${quiz.durationMinutes} min`} />
          <Fact label="To pass" value={passLabel} />
          <Fact label="Attempts" value={attempts} />
        </dl>
        {best !== null && best !== undefined && bestMax ? (
          <p className="mt-3 text-sm text-muted-foreground">
            Best score {best}/{bestMax}
          </p>
        ) : null}
        {quiz.description ? (
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{quiz.description}</p>
        ) : null}
        {quiz.canStart ? (
          <Button asChild className="mt-4">
            <a href={`/batches/${batchId}/quizzes/${quizId}`}>
              {quiz.attemptsUsed ? "Continue quiz" : "Start quiz"}
            </a>
          </Button>
        ) : (
          <p className="mt-4 text-sm text-muted-foreground">
            {QUIZ_REASON[quiz.reason ?? ""] ??
              "This quiz is not open right now."}
          </p>
        )}
      </div>
    </div>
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
          batchId={batchId}
          playbackUrl={lesson.playbackUrl}
          className={playerVideoFrameClass}
        />
      </div>
    );
  }

  const session = lesson.session;
  const start = session?.scheduledStartAt
    ? new Date(session.scheduledStartAt).toLocaleString(undefined, {
        weekday: "short",
        day: "numeric",
        month: "short",
        hour: "numeric",
        minute: "2-digit",
      })
    : null;
  const end = session?.scheduledEndAt
    ? new Date(session.scheduledEndAt).toLocaleTimeString(undefined, {
        hour: "numeric",
        minute: "2-digit",
      })
    : null;
  const status = session?.status ?? null;
  const isLive = status === "LIVE";
  const ended = status === "ENDED" || status === "CANCELLED";
  const canJoin = Boolean(session && !ended);

  return (
    <div className="flex min-h-[16rem] flex-1 items-center justify-center bg-muted/30 px-4 py-8">
      <div className="w-full max-w-lg rounded-xl border border-border bg-card p-5 shadow-xs">
        <div className="flex items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
            <Radio className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Live session
            </p>
            <h2 className="truncate text-base font-semibold text-foreground">{lesson.title}</h2>
          </div>
          <StatusPill status={status} />
        </div>
        <p className="mt-4 text-sm text-muted-foreground">
          {start ? `${start}${end ? ` – ${end}` : ""}` : "Time not scheduled yet."}
        </p>
        {isLive ? (
          <p className="mt-1 text-sm font-medium text-destructive">The class is live now.</p>
        ) : null}
        {status === "ENDED" ? (
          <p className="mt-1 text-sm text-muted-foreground">This session has ended.</p>
        ) : null}
        {status === "CANCELLED" ? (
          <p className="mt-1 text-sm text-muted-foreground">This session was cancelled.</p>
        ) : null}
        {canJoin && session ? (
          <div className="mt-4">
            <SessionJoinButton
              batchId={batchId}
              sessionId={session.sessionId}
              label={isLive ? "Join class" : "Open classroom"}
              variant={isLive ? "destructive" : "default"}
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}

const QUIZ_REASON: Record<string, string> = {
  not_published: "This quiz is not published yet.",
  not_yet_open: "This quiz has not opened yet.",
  quiz_closed: "This quiz has closed.",
  attempts_exhausted: "No attempts left.",
};

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-muted/50 px-2.5 py-2">
      <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-0.5 font-medium text-foreground">{value}</dd>
    </div>
  );
}

function StatusPill({ status }: { status: string | null }) {
  const label =
    status === "LIVE"
      ? "Live"
      : status === "ENDED"
        ? "Ended"
        : status === "CANCELLED"
          ? "Cancelled"
          : "Scheduled";
  const tone =
    status === "LIVE"
      ? "bg-destructive/10 text-destructive"
      : "bg-muted text-muted-foreground";
  return (
    <span className={`shrink-0 rounded-md px-2 py-1 text-[11px] font-semibold ${tone}`}>
      {label}
    </span>
  );
}

function FormatEmpty({
  icon: Icon,
  title,
  message,
}: {
  icon: typeof ListChecks;
  title: string;
  message: string;
}) {
  return (
    <div className="flex min-h-[16rem] flex-1 flex-col items-center justify-center gap-2 px-4 text-center">
      <Icon className="size-6 text-muted-foreground" />
      <p className="text-base font-semibold text-foreground">{title}</p>
      <p className="text-sm text-muted-foreground">{message}</p>
    </div>
  );
}
