"use client";

import { Suspense, use, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  CheckCircle2,
  Circle,
  ClipboardList,
  Clock,
  History,
  Trophy,
  XCircle,
} from "lucide-react";
import { BackLink } from "@/components/layout/back-link";
import { PageLayout } from "@/components/layout/page-layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  useBatchBySlug,
  useBatchQuiz,
  useQuizAttemptSolutions,
  useQuizLeaderboard,
  useStartQuizAttempt,
  useSubmitQuizAttempt,
} from "@/lib/hooks/use-batches";
import type { QuizAttempt, QuizQuestion, QuizQuestionType } from "@/lib/api/services/batches";
import { getApiError } from "@/lib/api/errors";
import { describeAttemptLimit, describeAttemptsLeft, isUnlimitedAttempts } from "@/lib/attempts";
import { formatDateTime } from "@/lib/format";

const QUESTION_TYPE_LABELS: Record<QuizQuestionType, string> = {
  MCQ_SINGLE: "Single choice",
  MCQ_MULTI: "Multiple choice",
  NUMERICAL: "Numerical",
  TRUE_FALSE: "True / False",
  SHORT_ANSWER: "Short answer",
  FILL_BLANK: "Fill in the blank",
};

const REASON_LABELS: Record<string, string> = {
  not_published: "This quiz is not yet published",
  not_yet_open: "This quiz has not opened yet",
  quiz_closed: "This quiz has closed",
  attempts_exhausted: "No attempts remaining",
};

function normaliseTF(value: unknown): boolean | null {
  if (value === true || value === "true") return true;
  if (value === false || value === "false") return false;
  return null;
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function formatTimer(ms: number): string {
  if (ms <= 0) return "00:00";
  const total = Math.floor(ms / 1000);
  const min = Math.floor(total / 60);
  const sec = total % 60;
  return `${pad(min)}:${pad(sec)}`;
}

interface AttemptViewProps {
  batchId: string;
  attempt: QuizAttempt;
  questions: QuizQuestion[];
  onSubmitted: (a: QuizAttempt) => void;
}

function AttemptView({ batchId, attempt, questions, onSubmitted }: AttemptViewProps) {
  const submit = useSubmitQuizAttempt(batchId, attempt.quizId);
  const [answers, setAnswers] = useState<Record<string, unknown>>(attempt.answers);
  const [remainingMs, setRemainingMs] = useState<number>(
    () => new Date(attempt.expiresAt).getTime() - Date.now()
  );

  useEffect(() => {
    const id = setInterval(() => {
      setRemainingMs(new Date(attempt.expiresAt).getTime() - Date.now());
    }, 1000);
    return () => clearInterval(id);
  }, [attempt.expiresAt]);

  const doSubmit = useCallback(async () => {
    try {
      const result = await submit.mutateAsync({
        attemptId: attempt.attemptId,
        answers,
      });
      onSubmitted(result);
      toast.success("Submitted");
    } catch (err) {
      toast.error(getApiError(err, "Failed to submit").message);
    }
  }, [answers, attempt.attemptId, submit, onSubmitted]);

  useEffect(() => {
    if (remainingMs <= 0 && attempt.status === "IN_PROGRESS") {
      void doSubmit();
    }
  }, [remainingMs, attempt.status, doSubmit]);

  return (
    <div className="space-y-4">
      <div className="sticky top-4 z-10 flex items-center justify-between rounded-2xl border border-border bg-card/95 p-3 backdrop-blur">
        <p className="flex items-center gap-2 text-sm">
          <Clock className="size-4 text-amber-500" />
          <span
            className={
              remainingMs < 60_000
                ? "font-mono font-bold text-destructive"
                : "font-mono"
            }
          >
            {formatTimer(remainingMs)}
          </span>
        </p>
        <Button size="sm" onClick={doSubmit} disabled={submit.isPending}>
          Submit
        </Button>
      </div>

      <ol className="space-y-3">
        {questions.map((q, idx) => (
          <li
            key={q.questionId}
            className="rounded-2xl border border-border bg-card p-4"
          >
            <div className="mb-2 flex items-center gap-2">
              <Badge variant="outline">Q{idx + 1}</Badge>
              <Badge variant="secondary">{QUESTION_TYPE_LABELS[q.type] ?? q.type}</Badge>
              <span className="text-xs text-muted-foreground">
                {Number(q.marks)} mark{Number(q.marks) === 1 ? "" : "s"}
              </span>
            </div>
            <p className="font-medium">{q.prompt}</p>

            {q.type === "MCQ_SINGLE" && (
              <RadioGroup
                className="mt-3 space-y-2"
                value={(answers[q.questionId] as string) ?? ""}
                onValueChange={(value) =>
                  setAnswers((p) => ({ ...p, [q.questionId]: value }))
                }
              >
                {q.options.map((o) => (
                  <label
                    key={o.id}
                    className="flex cursor-pointer items-center gap-2 rounded-lg border border-border p-2 transition-colors hover:bg-muted/40"
                  >
                    <RadioGroupItem value={o.id} />
                    <span className="text-sm">{o.text}</span>
                  </label>
                ))}
              </RadioGroup>
            )}

            {q.type === "MCQ_MULTI" && (
              <div className="mt-3 space-y-2">
                {q.options.map((o) => {
                  const current = (answers[q.questionId] as string[]) ?? [];
                  const checked = current.includes(o.id);
                  return (
                    <label
                      key={o.id}
                      className="flex cursor-pointer items-center gap-2 rounded-lg border border-border p-2 transition-colors hover:bg-muted/40"
                    >
                      <Checkbox
                        checked={checked}
                        onCheckedChange={(next) => {
                          setAnswers((p) => {
                            const list = (
                              (p[q.questionId] as string[]) ?? []
                            ).filter((id) => id !== o.id);
                            return {
                              ...p,
                              [q.questionId]:
                                next === true ? [...list, o.id] : list,
                            };
                          });
                        }}
                      />
                      <span className="text-sm">{o.text}</span>
                    </label>
                  );
                })}
              </div>
            )}

            {q.type === "NUMERICAL" && (
              <div className="mt-3">
                <Input
                  type="number"
                  step="any"
                  value={(answers[q.questionId] as number | string) ?? ""}
                  onChange={(e) =>
                    setAnswers((p) => ({
                      ...p,
                      [q.questionId]:
                        e.target.value === "" ? "" : Number(e.target.value),
                    }))
                  }
                  placeholder="Numeric answer"
                />
              </div>
            )}

            {q.type === "TRUE_FALSE" && (
              <RadioGroup
                className="mt-3 space-y-2"
                value={
                  answers[q.questionId] === undefined
                    ? ""
                    : String(answers[q.questionId])
                }
                onValueChange={(value) =>
                  setAnswers((p) => ({ ...p, [q.questionId]: value }))
                }
              >
                {(["true", "false"] as const).map((val) => (
                  <label
                    key={val}
                    className="flex cursor-pointer items-center gap-2 rounded-lg border border-border p-2 transition-colors hover:bg-muted/40"
                  >
                    <RadioGroupItem value={val} />
                    <span className="text-sm">
                      {val === "true" ? "True" : "False"}
                    </span>
                  </label>
                ))}
              </RadioGroup>
            )}

            {(q.type === "SHORT_ANSWER" || q.type === "FILL_BLANK") && (
              <div className="mt-3">
                <Input
                  type="text"
                  value={(answers[q.questionId] as string) ?? ""}
                  onChange={(e) =>
                    setAnswers((p) => ({ ...p, [q.questionId]: e.target.value }))
                  }
                  placeholder="Your answer"
                />
              </div>
            )}
          </li>
        ))}
      </ol>

      <div className="flex justify-end">
        <Button onClick={doSubmit} disabled={submit.isPending}>
          Submit
        </Button>
      </div>
    </div>
  );
}

function ResultView(props: {
  batchId: string;
  quizId: string;
  attempt: QuizAttempt;
  passingPercent: number;
  showLeaderboard: boolean;
  showSolutions: boolean;
  maxAttempts: number;
  attemptsRemaining: number | null | undefined;
  onRetake: () => void;
  retakePending: boolean;
}) {
  const {
    batchId,
    quizId,
    attempt,
    passingPercent,
    showLeaderboard,
    showSolutions,
    maxAttempts,
    attemptsRemaining,
    onRetake,
    retakePending,
  } = props;
  const { data: leaderboard = [] } = useQuizLeaderboard(
    showLeaderboard ? batchId : null,
    showLeaderboard ? quizId : null
  );
  const {
    data: solutions,
    isPending: solutionsPending,
    isError: solutionsError,
    error: solutionsRawError,
  } = useQuizAttemptSolutions(
    batchId,
    quizId,
    attempt.attemptId,
    showSolutions && attempt.status !== "IN_PROGRESS"
  );

  const score = attempt.score ? Number(attempt.score) : 0;
  const max = attempt.maxScore ? Number(attempt.maxScore) : 0;
  const pct = max > 0 ? (score / max) * 100 : 0;
  const passed = pct >= passingPercent;
  const canRetake =
    isUnlimitedAttempts(maxAttempts) ||
    (typeof attemptsRemaining === "number" && attemptsRemaining > 0);

  const solutionsStatus =
    (solutionsRawError as { response?: { status?: number } })?.response?.status;

  return (
    <div className="space-y-4">
      <section
        className={`rounded-2xl border-2 p-6 text-center ${
          passed
            ? "border-emerald-500/30 bg-emerald-500/5"
            : "border-amber-500/30 bg-amber-500/5"
        }`}
      >
        {passed ? (
          <CheckCircle2 className="mx-auto size-12 text-emerald-600" />
        ) : (
          <XCircle className="mx-auto size-12 text-amber-600" />
        )}
        <p className="mt-3 font-display text-3xl font-semibold">
          {score} / {max}
        </p>
        <p className="text-sm text-muted-foreground">
          {pct.toFixed(1)}% · {passed ? "Passed" : "Below passing"}
        </p>
        <p className="text-xs text-muted-foreground">Pass mark: {passingPercent}%</p>
        <div className="mt-4 grid grid-cols-3 gap-3 text-center">
          <div>
            <p className="text-xs text-muted-foreground">Correct</p>
            <p className="font-display text-lg font-semibold text-emerald-600">
              {attempt.correctCount ?? 0}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Wrong</p>
            <p className="font-display text-lg font-semibold text-destructive">
              {attempt.wrongCount ?? 0}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Skipped</p>
            <p className="font-display text-lg font-semibold">
              {attempt.skippedCount ?? 0}
            </p>
          </div>
        </div>
        {canRetake && (
          <Button
            className="mt-4"
            onClick={onRetake}
            disabled={retakePending}
          >
            {retakePending ? "Starting…" : "Retake"}
          </Button>
        )}
      </section>

      {showSolutions && (
        <section>
          <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            Solutions
          </h3>
          {solutionsStatus === 403 ? (
            <p className="rounded-xl border border-border bg-muted/40 p-4 text-sm text-muted-foreground">
              Solutions are not available for this quiz.
            </p>
          ) : solutionsError ? (
            <p className="rounded-xl border border-border bg-muted/40 p-4 text-sm text-muted-foreground">
              Could not load solutions.
            </p>
          ) : solutionsPending ? (
            <Skeleton className="h-48 w-full" />
          ) : solutions ? (
            <ol className="space-y-3">
              {solutions.questions.map((q, idx) => {
                const userAnswer = q.userAnswer;
                const hasAnswer =
                  q.correctAnswer !== null && q.correctAnswer !== undefined;
                return (
                  <li
                    key={q.questionId}
                    className="rounded-2xl border border-border bg-card p-4"
                  >
                    <p className="mb-2 font-medium">
                      Q{idx + 1}. {q.prompt}
                    </p>
                    {(q.type === "MCQ_SINGLE" || q.type === "MCQ_MULTI") && (
                      <ul className="space-y-1 text-sm">
                        {q.options.map((o) => {
                          const isCorrect = hasAnswer
                            ? q.type === "MCQ_SINGLE"
                              ? q.correctAnswer === o.id
                              : Array.isArray(q.correctAnswer) &&
                                (q.correctAnswer as string[]).includes(o.id)
                            : false;
                          const isUserSel =
                            q.type === "MCQ_SINGLE"
                              ? userAnswer === o.id
                              : Array.isArray(userAnswer) &&
                                (userAnswer as string[]).includes(o.id);
                          const isUserCorrect = isUserSel && isCorrect;
                          const isUserWrong = isUserSel && hasAnswer && !isCorrect;
                          return (
                            <li
                              key={o.id}
                              className={`flex items-center gap-2 rounded-md px-2 py-1 ${
                                isCorrect
                                  ? "bg-emerald-500/10"
                                  : isUserWrong
                                    ? "bg-destructive/10"
                                    : ""
                              }`}
                            >
                              {isUserCorrect ? (
                                <CheckCircle2 className="size-4 shrink-0 text-emerald-600" aria-hidden="true" />
                              ) : isUserWrong ? (
                                <XCircle className="size-4 shrink-0 text-destructive" aria-hidden="true" />
                              ) : isCorrect ? (
                                <CheckCircle2 className="size-4 shrink-0 text-emerald-600" aria-hidden="true" />
                              ) : (
                                <Circle className="size-4 shrink-0 text-muted-foreground/30" aria-hidden="true" />
                              )}
                              <span>{o.text}</span>
                              {isUserCorrect && (
                                <span className="ml-auto text-[10px] font-semibold uppercase tracking-wide text-emerald-600">
                                  Your answer (correct)
                                </span>
                              )}
                              {isUserWrong && (
                                <span className="ml-auto text-[10px] font-semibold uppercase tracking-wide text-destructive">
                                  Your answer (wrong)
                                </span>
                              )}
                              {isCorrect && !isUserSel && hasAnswer && (
                                <span className="ml-auto text-[10px] font-semibold uppercase tracking-wide text-emerald-600">
                                  Correct answer
                                </span>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                    {q.type === "TRUE_FALSE" && (() => {
                      const userBool = normaliseTF(userAnswer);
                      const correctBool = normaliseTF(q.correctAnswer);
                      return (
                        <ul className="space-y-1 text-sm">
                          {([true, false] as const).map((val) => {
                            const label = val ? "True" : "False";
                            const isUserSel = userBool === val;
                            const isCorrect =
                              correctBool !== null && correctBool === val;
                            const isUserCorrect = isUserSel && isCorrect;
                            const isUserWrong =
                              isUserSel && correctBool !== null && !isCorrect;
                            return (
                              <li
                                key={label}
                                className={`flex items-center gap-2 rounded-md px-2 py-1 ${
                                  isCorrect
                                    ? "bg-emerald-500/10"
                                    : isUserWrong
                                      ? "bg-destructive/10"
                                      : ""
                                }`}
                              >
                                {isUserCorrect ? (
                                  <CheckCircle2 className="size-4 shrink-0 text-emerald-600" aria-hidden="true" />
                                ) : isUserWrong ? (
                                  <XCircle className="size-4 shrink-0 text-destructive" aria-hidden="true" />
                                ) : isCorrect ? (
                                  <CheckCircle2 className="size-4 shrink-0 text-emerald-600" aria-hidden="true" />
                                ) : (
                                  <Circle className="size-4 shrink-0 text-muted-foreground/30" aria-hidden="true" />
                                )}
                                <span>{label}</span>
                                {isUserCorrect && (
                                  <span className="ml-auto text-[10px] font-semibold uppercase tracking-wide text-emerald-600">
                                    Your answer (correct)
                                  </span>
                                )}
                                {isUserWrong && (
                                  <span className="ml-auto text-[10px] font-semibold uppercase tracking-wide text-destructive">
                                    Your answer (wrong)
                                  </span>
                                )}
                                {isCorrect && !isUserSel && correctBool !== null && (
                                  <span className="ml-auto text-[10px] font-semibold uppercase tracking-wide text-emerald-600">
                                    Correct answer
                                  </span>
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      );
                    })()}
                    {q.type === "NUMERICAL" && (
                      <p className="text-sm">
                        Your answer:{" "}
                        <span className="font-medium">
                          {String(userAnswer ?? "—")}
                        </span>
                        {hasAnswer && (
                          <>
                            {" · "}
                            Correct:{" "}
                            <span className="font-medium text-emerald-600">
                              {(q.correctAnswer as { value: number }).value}
                            </span>
                          </>
                        )}
                      </p>
                    )}
                    {(q.type === "SHORT_ANSWER" || q.type === "FILL_BLANK") && (
                      <p className="text-sm">
                        Your answer:{" "}
                        <span className="font-medium">
                          {String(userAnswer ?? "—")}
                        </span>
                      </p>
                    )}
                    {q.explanation && (
                      <p className="mt-2 text-xs text-muted-foreground italic">
                        {q.explanation}
                      </p>
                    )}
                  </li>
                );
              })}
            </ol>
          ) : null}
        </section>
      )}

      {showLeaderboard && leaderboard.length > 0 && (
        <section className="rounded-2xl border border-border bg-card p-4">
          <h3 className="mb-3 flex items-center gap-2 font-display text-base font-medium">
            <Trophy className="size-4 text-amber-500" />
            Leaderboard
          </h3>
          <ol className="space-y-2">
            {leaderboard.map((row) => (
              <li
                key={row.userId}
                className="flex items-center justify-between rounded-lg border border-border/60 p-2"
              >
                <div className="flex items-center gap-3">
                  <span className="w-6 text-center font-mono text-sm font-semibold">
                    {row.rank}
                  </span>
                  <span className="text-sm">{row.name}</span>
                </div>
                <span className="font-mono text-sm">
                  {row.score} / {row.maxScore}
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}

function QuizPageContent({ slug, quizId }: { slug: string; quizId: string }) {
  const searchParams = useSearchParams();
  const lessonId = searchParams.get("lesson");
  const backHref = lessonId
    ? `/courses/${slug}/learn?lesson=${lessonId}`
    : `/batches/${slug}`;
  const backLabel = lessonId ? "Back to lesson" : "Back to batch";

  const { data: batch } = useBatchBySlug(slug);
  const { data: quiz, isPending: isLoading } = useBatchQuiz(
    batch?.batchId ?? null,
    quizId
  );
  const startAttempt = useStartQuizAttempt(batch?.batchId ?? "", quizId);
  const [attempt, setAttempt] = useState<QuizAttempt | null>(null);

  const start = useCallback(async () => {
    if (!batch) return;
    try {
      const a = await startAttempt.mutateAsync();
      setAttempt(a);
    } catch (e) {
      toast.error(getApiError(e, "Failed to start").message);
    }
  }, [batch, startAttempt]);

  const sortedQuestions = useMemo(
    () => (quiz ? [...quiz.questions].sort((a, b) => a.order - b.order) : []),
    [quiz]
  );

  const passingPercent = quiz?.passMark ?? Number(quiz?.passingPercent ?? 0);
  const priorAttempts = quiz?.priorAttempts ?? [];

  if (isLoading || !batch) {
    return (
      <PageLayout header="Loading quiz…">
        <Skeleton className="h-48 w-full" />
      </PageLayout>
    );
  }

  if (!quiz) {
    return (
      <PageLayout header="Not found">
        <EmptyState title="Quiz not found" />
      </PageLayout>
    );
  }

  return (
    <PageLayout
      subtitle="Test"
      header={quiz.title}
      description={
        quiz.description ??
        `${quiz.durationMinutes} min, ${describeAttemptLimit(quiz.maxAttempts)}`
      }
      back={<BackLink href={backHref}>{backLabel}</BackLink>}
    >
      {!attempt ? (
        <div className="space-y-4">
          {priorAttempts.length > 0 ? (
            <div className="rounded-2xl border border-border bg-card p-6 text-center">
              <p className="text-sm text-muted-foreground">Your best score</p>
              <p className="mt-1 font-display text-3xl font-semibold">
                {quiz.bestScore ?? 0}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Pass mark: {passingPercent}%
              </p>
              <p className="mt-2 text-xs text-muted-foreground">
                {describeAttemptsLeft(quiz.maxAttempts, quiz.attemptsRemaining)}
              </p>
              {quiz.canStart ? (
                <Button
                  className="mt-4"
                  onClick={start}
                  disabled={startAttempt.isPending}
                >
                  {startAttempt.isPending ? "Starting…" : "Re-attempt"}
                </Button>
              ) : (
                <p className="mt-4 text-xs font-medium text-destructive">
                  {REASON_LABELS[quiz.reason ?? ""] ?? quiz.reason ?? "Cannot start"}
                </p>
              )}
            </div>
          ) : (
            <div className="rounded-2xl border border-border bg-card p-6 text-center">
              <ClipboardList className="mx-auto size-10 text-muted-foreground" />
              <p className="mt-3 font-display text-base font-medium">Ready to start?</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {sortedQuestions.length} questions · {quiz.durationMinutes} minutes ·{" "}
                {Number(quiz.negativeMarkPercent) > 0
                  ? `−${quiz.negativeMarkPercent}% per wrong`
                  : "no negative marking"}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Pass mark: {passingPercent}%
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {describeAttemptsLeft(quiz.maxAttempts, quiz.attemptsRemaining)}
              </p>
              {quiz.canStart ? (
                <Button
                  className="mt-4"
                  onClick={start}
                  disabled={startAttempt.isPending}
                >
                  {startAttempt.isPending ? "Starting…" : "Start attempt"}
                </Button>
              ) : (
                <>
                  <Button className="mt-4" disabled>
                    Start attempt
                  </Button>
                  <p className="mt-2 text-xs text-destructive">
                    {REASON_LABELS[quiz.reason ?? ""] ?? quiz.reason ?? "Cannot start"}
                  </p>
                </>
              )}
            </div>
          )}

          {priorAttempts.length > 0 && (
            <section className="rounded-2xl border border-border bg-card p-4">
              <h3 className="mb-3 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                <History className="size-3.5" />
                Attempt history
              </h3>
              <ol className="space-y-2">
                {priorAttempts.map((a, i) => (
                  <li
                    key={a.attemptId}
                    className="flex items-center justify-between rounded-lg border border-border/60 px-3 py-2"
                  >
                    <div>
                      <p className="text-sm font-medium">Attempt {i + 1}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {a.submittedAt ? formatDateTime(a.submittedAt) : "Expired"}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono text-sm">
                        {a.score} / {a.maxScore}
                      </p>
                      <Badge
                        variant={a.passed ? "default" : "destructive"}
                        className="mt-0.5 text-[10px]"
                      >
                        {a.passed ? "Passed" : "Below pass"}
                      </Badge>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          )}
        </div>
      ) : attempt.status === "IN_PROGRESS" ? (
        <AttemptView
          batchId={batch.batchId}
          attempt={attempt}
          questions={sortedQuestions}
          onSubmitted={setAttempt}
        />
      ) : (
        <ResultView
          batchId={batch.batchId}
          quizId={quizId}
          attempt={attempt}
          passingPercent={passingPercent}
          showLeaderboard={quiz.showLeaderboard}
          showSolutions={quiz.showSolutions}
          maxAttempts={quiz.maxAttempts}
          attemptsRemaining={quiz.attemptsRemaining}
          onRetake={start}
          retakePending={startAttempt.isPending}
        />
      )}
    </PageLayout>
  );
}

export default function LearnerQuizPage(props: {
  params: Promise<{ slug: string; quizId: string }>;
}) {
  const { slug, quizId } = use(props.params);
  return (
    <Suspense
      fallback={
        <PageLayout header="Loading quiz…">
          <Skeleton className="h-48 w-full" />
        </PageLayout>
      }
    >
      <QuizPageContent slug={slug} quizId={quizId} />
    </Suspense>
  );
}
