"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import type { BatchQuizDetail, PriorAttempt, QuizAttempt } from "@/lib/api/services/batches";
import { describeAttemptsLeft } from "@/lib/attempts";
import { formatDateTime } from "@/lib/format";
import { formatCountdown } from "@/features/batches/lib/batch-helpers";
import { isAnswerGiven } from "@/features/batches/lib/quiz-answer-draft";

const REASON_LABELS: Record<string, string> = {
  not_published: "This quiz is not published yet.",
  not_yet_open: "This quiz has not opened yet.",
  quiz_closed: "This quiz has closed.",
  attempts_exhausted: "No attempts left.",
};

export function QuizOverview({
  quiz,
  questionCount,
  inProgress,
  starting,
  onStart,
  onResume,
}: {
  quiz: BatchQuizDetail;
  questionCount: number;
  inProgress: QuizAttempt | null;
  starting: boolean;
  onStart: () => void;
  onResume: (attempt: QuizAttempt) => void;
}) {
  const prior = [...quiz.priorAttempts].sort((a, b) => b.attemptNo - a.attemptNo);
  const best = bestAttempt(prior);
  const passMark = quiz.passMark ?? Number(quiz.passingPercent ?? 0);
  const blocked =
    REASON_LABELS[quiz.reason ?? ""] ??
    (quiz.reason ? quiz.reason : "This quiz is not open right now.");
  const attempts = describeAttemptsLeft(quiz.maxAttempts, quiz.attemptsRemaining);

  return (
    <div className="space-y-3">
      {inProgress ? (
        <ResumeRow
          attempt={inProgress}
          questionCount={questionCount}
          onResume={() => onResume(inProgress)}
        />
      ) : null}

      <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
        {best ? (
          <ScoreHeader attempt={best} />
        ) : (
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Quiz
            </p>
            <p className="mt-1 text-base font-semibold">Ready when you are</p>
          </div>
        )}
        <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Fact label="Questions" value={String(questionCount)} />
          <Fact label="Time" value={`${quiz.durationMinutes} min`} />
          <Fact label="To pass" value={`${passMark}%`} />
          <Fact label="Attempts" value={attempts} />
        </dl>
        {Number(quiz.negativeMarkPercent) > 0 ? (
          <p className="mt-3 text-xs text-muted-foreground">
            Wrong answers lose {quiz.negativeMarkPercent}%.
          </p>
        ) : null}
        <div className="mt-4">
          {quiz.canStart ? (
            <Button onClick={onStart} disabled={starting}>
              {starting ? "Starting…" : best ? "Try again" : "Start quiz"}
            </Button>
          ) : (
            <p className="text-sm text-muted-foreground">{blocked}</p>
          )}
        </div>
      </section>

      {prior.length > 0 ? (
        <section className="overflow-hidden rounded-xl border border-border bg-card">
          <h2 className="border-b border-border px-4 py-2.5 text-sm font-semibold">
            Attempts
          </h2>
          <ol>
            {prior.map((attempt) => (
              <li
                key={attempt.attemptId}
                className="flex items-center gap-3 border-b border-border px-4 py-3 last:border-b-0"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">Attempt {attempt.attemptNo}</p>
                  <p className="text-xs text-muted-foreground">
                    {attempt.submittedAt ? formatDateTime(attempt.submittedAt) : "Not submitted"}
                  </p>
                </div>
                <p className="text-sm tabular-nums text-foreground">
                  {attempt.score} / {attempt.maxScore}
                </p>
                <p
                  className={`w-20 text-right text-xs font-medium ${
                    attempt.passed ? "text-primary" : "text-muted-foreground"
                  }`}
                >
                  {attempt.passed ? "Passed" : "Below pass"}
                </p>
              </li>
            ))}
          </ol>
        </section>
      ) : null}
    </div>
  );
}

function ScoreHeader({ attempt }: { attempt: PriorAttempt }) {
  return (
    <div className="flex items-end justify-between gap-3">
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Best score
        </p>
        <p className="mt-1 font-display text-3xl font-semibold tabular-nums leading-none">
          {attempt.score}
          <span className="text-lg font-medium text-muted-foreground">
            {" "}
            / {attempt.maxScore}
          </span>
        </p>
      </div>
      <p
        className={`text-sm font-medium ${
          attempt.passed ? "text-primary" : "text-muted-foreground"
        }`}
      >
        {attempt.passed ? "Passed" : "Below pass"}
      </p>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-muted/50 px-2.5 py-2">
      <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-0.5 text-sm font-medium text-foreground">{value}</dd>
    </div>
  );
}

function bestAttempt(attempts: PriorAttempt[]): PriorAttempt | null {
  if (attempts.length === 0) return null;
  return attempts.reduce((best, attempt) => {
    if (attempt.score !== best.score) return attempt.score > best.score ? attempt : best;
    if (attempt.passed !== best.passed) return attempt.passed ? attempt : best;
    return attempt.attemptNo > best.attemptNo ? attempt : best;
  });
}

function ResumeRow({
  attempt,
  questionCount,
  onResume,
}: {
  attempt: QuizAttempt;
  questionCount: number;
  onResume: () => void;
}) {
  const [remainingMs, setRemainingMs] = useState(
    () => new Date(attempt.expiresAt).getTime() - Date.now(),
  );

  useEffect(() => {
    const id = setInterval(() => {
      setRemainingMs(new Date(attempt.expiresAt).getTime() - Date.now());
    }, 1000);
    return () => clearInterval(id);
  }, [attempt.expiresAt]);

  const answered = Object.values(attempt.answers).filter((value) =>
    isAnswerGiven(value),
  ).length;
  const expired = remainingMs <= 0;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3">
      <div>
        <p className="text-sm font-medium">
          {expired ? "Time is up" : "Attempt in progress"}
        </p>
        <p className="text-xs text-muted-foreground">
          {expired ? "Submit what you have." : `${formatCountdown(remainingMs)} left`}
          {questionCount > 0 ? ` · ${answered} of ${questionCount} answered` : ""}
        </p>
      </div>
      <Button size="sm" onClick={onResume}>
        {expired ? "Submit" : "Resume"}
      </Button>
    </div>
  );
}
