"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, CircleDashed, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { getApiError } from "@/lib/api/errors";
import type {
  QuizAnswerEntry,
  QuizAttempt,
  QuizQuestion,
  QuizQuestionType,
} from "@/lib/api/services/batches";
import { useSaveQuizAnswers, useSubmitQuizAttempt } from "@/lib/hooks/use-batches";
import { cn } from "@/lib/utils";
import { formatCountdown } from "../lib/batch-helpers";
import {
  clearAnswerDraft,
  isAnswerGiven,
  resolveInitialAnswers,
  writeAnswerDraft,
} from "../lib/quiz-answer-draft";

const SAVE_DEBOUNCE_MS = 700;

const QUESTION_TYPE_LABELS: Record<QuizQuestionType, string> = {
  MCQ_SINGLE: "Single choice",
  MCQ_MULTI: "Multiple choice",
  NUMERICAL: "Numerical",
  TRUE_FALSE: "True / False",
  SHORT_ANSWER: "Short answer",
  FILL_BLANK: "Fill in the blank",
};

function questionDomId(questionId: string): string {
  return `quiz-question-${questionId}`;
}

function toSavePayload(
  answers: Record<string, unknown>,
  questionIds: string[],
): QuizAnswerEntry[] {
  return questionIds.map((questionId) => {
    const value = answers[questionId];
    return { questionId, response: value === undefined ? null : value };
  });
}

interface QuizAttemptViewProps {
  batchId: string;
  attempt: QuizAttempt;
  questions: QuizQuestion[];
  onSubmitted: (attempt: QuizAttempt) => void;
}

export function QuizAttemptView({
  batchId,
  attempt,
  questions,
  onSubmitted,
}: QuizAttemptViewProps) {
  const submit = useSubmitQuizAttempt(batchId, attempt.quizId);
  const saveAnswers = useSaveQuizAnswers(batchId, attempt.quizId);

  const [answers, setAnswers] = useState<Record<string, unknown>>(() =>
    resolveInitialAnswers(attempt.attemptId, attempt.answers, attempt.updatedAt),
  );
  const [editSeq, setEditSeq] = useState(0);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [remainingMs, setRemainingMs] = useState<number>(
    () => new Date(attempt.expiresAt).getTime() - Date.now(),
  );

  const answersRef = useRef(answers);
  const pendingRef = useRef<Set<string>>(new Set());
  const saveRef = useRef(saveAnswers.mutateAsync);
  const submitRef = useRef(submit.mutateAsync);
  const submittedRef = useRef(false);

  useEffect(() => {
    saveRef.current = saveAnswers.mutateAsync;
    submitRef.current = submit.mutateAsync;
  }, [saveAnswers.mutateAsync, submit.mutateAsync]);

  useEffect(() => {
    answersRef.current = answers;
    writeAnswerDraft(attempt.attemptId, answers);
  }, [answers, attempt.attemptId]);

  useEffect(() => {
    const id = setInterval(() => {
      setRemainingMs(new Date(attempt.expiresAt).getTime() - Date.now());
    }, 1000);
    return () => clearInterval(id);
  }, [attempt.expiresAt]);

  const flush = useCallback(async () => {
    const ids = [...pendingRef.current];
    if (ids.length === 0) return;
    pendingRef.current.clear();
    try {
      await saveRef.current({
        attemptId: attempt.attemptId,
        answers: toSavePayload(answersRef.current, ids),
      });
    } catch {
      for (const id of ids) pendingRef.current.add(id);
    }
  }, [attempt.attemptId]);

  useEffect(() => {
    if (editSeq === 0) return;
    const timer = setTimeout(() => {
      void flush();
    }, SAVE_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [editSeq, flush]);

  useEffect(() => {
    function onVisibilityChange() {
      if (document.visibilityState === "hidden") void flush();
    }
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      void flush();
    };
  }, [flush]);

  const setAnswer = useCallback((questionId: string, value: unknown) => {
    setAnswers((previous) => ({ ...previous, [questionId]: value }));
    pendingRef.current.add(questionId);
    setEditSeq((seq) => seq + 1);
  }, []);

  const unansweredIds = useMemo(
    () =>
      questions
        .filter((question) => !isAnswerGiven(answers[question.questionId]))
        .map((question) => question.questionId),
    [questions, answers],
  );

  const doSubmit = useCallback(async () => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    pendingRef.current.clear();
    try {
      const result = await submitRef.current({
        attemptId: attempt.attemptId,
        answers: answersRef.current,
      });
      clearAnswerDraft(attempt.attemptId);
      onSubmitted(result);
      toast.success("Submitted");
    } catch (err) {
      submittedRef.current = false;
      toast.error(getApiError(err, "Failed to submit").message);
    }
  }, [attempt.attemptId, onSubmitted]);

  useEffect(() => {
    if (remainingMs > 0) return;
    if (attempt.status !== "IN_PROGRESS") return;
    void doSubmit();
  }, [remainingMs, attempt.status, doSubmit]);

  const requestSubmit = useCallback(() => {
    if (unansweredIds.length > 0) {
      setConfirmOpen(true);
      return;
    }
    void doSubmit();
  }, [unansweredIds.length, doSubmit]);

  function jumpToQuestion(questionId: string) {
    document
      .getElementById(questionDomId(questionId))
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  const answeredCount = questions.length - unansweredIds.length;

  return (
    <div className="space-y-4">
      <div className="sticky top-4 z-10 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-card/95 p-3 backdrop-blur">
        <p className="flex items-center gap-2 text-sm">
          <Clock className="size-4 text-amber-500" />
          <span
            className={
              remainingMs < 60_000
                ? "font-mono font-bold text-destructive"
                : "font-mono"
            }
          >
            {formatCountdown(remainingMs)}
          </span>
        </p>
        <p className="text-xs text-muted-foreground">
          {answeredCount} of {questions.length} answered
          {unansweredIds.length > 0
            ? ` · ${unansweredIds.length} left`
            : ""}
        </p>
        <Button size="sm" onClick={requestSubmit} disabled={submit.isPending}>
          Submit
        </Button>
      </div>

      {questions.length > 0 ? (
        <nav
          aria-label="Question navigator"
          className="rounded-2xl border border-border bg-card p-3"
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              Questions
            </p>
            <p className="flex items-center gap-3 text-[11px] text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="size-3 text-emerald-600" aria-hidden="true" />
                Answered
              </span>
              <span className="inline-flex items-center gap-1">
                <CircleDashed className="size-3 text-amber-600" aria-hidden="true" />
                Unanswered
              </span>
            </p>
          </div>
          <ul className="flex flex-wrap gap-2">
            {questions.map((question, index) => {
              const answered = isAnswerGiven(answers[question.questionId]);
              return (
                <li key={question.questionId}>
                  <button
                    type="button"
                    onClick={() => jumpToQuestion(question.questionId)}
                    aria-label={`Question ${index + 1}${answered ? ", answered" : ", not answered yet"}`}
                    className={cn(
                      "flex size-8 items-center justify-center rounded-lg border font-mono text-xs transition-colors",
                      answered
                        ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                        : "border-amber-500/50 bg-amber-500/5 text-amber-700 dark:text-amber-400",
                    )}
                  >
                    {index + 1}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      ) : null}

      <ol className="space-y-3">
        {questions.map((q, idx) => {
          const answered = isAnswerGiven(answers[q.questionId]);
          return (
            <li
              key={q.questionId}
              id={questionDomId(q.questionId)}
              className="scroll-mt-28 rounded-2xl border border-border bg-card p-4"
            >
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <Badge variant="outline">Q{idx + 1}</Badge>
                <Badge variant="secondary">
                  {QUESTION_TYPE_LABELS[q.type] ?? q.type}
                </Badge>
                <span className="text-xs text-muted-foreground">
                  {Number(q.marks)} mark{Number(q.marks) === 1 ? "" : "s"}
                </span>
                {answered ? null : (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-amber-700 dark:text-amber-400">
                    <CircleDashed className="size-3" aria-hidden="true" />
                    Unanswered
                  </span>
                )}
              </div>
              <p className="font-medium">{q.prompt}</p>

              {q.type === "MCQ_SINGLE" && (
                <RadioGroup
                  className="mt-3 space-y-2"
                  value={
                    typeof answers[q.questionId] === "string"
                      ? String(answers[q.questionId])
                      : ""
                  }
                  onValueChange={(value) => setAnswer(q.questionId, value)}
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
                    const current = answers[q.questionId];
                    const selected = Array.isArray(current)
                      ? current.filter(
                          (entry): entry is string => typeof entry === "string",
                        )
                      : [];
                    return (
                      <label
                        key={o.id}
                        className="flex cursor-pointer items-center gap-2 rounded-lg border border-border p-2 transition-colors hover:bg-muted/40"
                      >
                        <Checkbox
                          checked={selected.includes(o.id)}
                          onCheckedChange={(next) => {
                            const without = selected.filter((id) => id !== o.id);
                            setAnswer(
                              q.questionId,
                              next === true ? [...without, o.id] : without,
                            );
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
                    value={
                      typeof answers[q.questionId] === "number" ||
                      typeof answers[q.questionId] === "string"
                        ? String(answers[q.questionId])
                        : ""
                    }
                    onChange={(e) =>
                      setAnswer(
                        q.questionId,
                        e.target.value === "" ? "" : Number(e.target.value),
                      )
                    }
                    placeholder="Numeric answer"
                  />
                </div>
              )}

              {q.type === "TRUE_FALSE" && (
                <RadioGroup
                  className="mt-3 space-y-2"
                  value={
                    answers[q.questionId] === undefined ||
                    answers[q.questionId] === null
                      ? ""
                      : String(answers[q.questionId])
                  }
                  onValueChange={(value) => setAnswer(q.questionId, value)}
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
                    value={
                      typeof answers[q.questionId] === "string"
                        ? String(answers[q.questionId])
                        : ""
                    }
                    onChange={(e) => setAnswer(q.questionId, e.target.value)}
                    placeholder="Your answer"
                  />
                </div>
              )}
            </li>
          );
        })}
      </ol>

      <div className="flex justify-end">
        <Button onClick={requestSubmit} disabled={submit.isPending}>
          Submit
        </Button>
      </div>

      <Dialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        className="max-w-md"
      >
        <DialogHeader>
          <DialogTitle className="text-xl">Submit with gaps?</DialogTitle>
          <DialogDescription>
            {unansweredIds.length === 1
              ? "1 question is unanswered. Submit anyway?"
              : `${unansweredIds.length} questions are unanswered. Submit anyway?`}
          </DialogDescription>
        </DialogHeader>
        <DialogContent>
          <p className="text-sm text-muted-foreground">
            Unanswered questions score nothing. You can close this and use the
            navigator to jump to the ones still open.
          </p>
        </DialogContent>
        <DialogFooter>
          <Button variant="outline" onClick={() => setConfirmOpen(false)}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              setConfirmOpen(false);
              void doSubmit();
            }}
            disabled={submit.isPending}
          >
            {submit.isPending ? "Submitting…" : "Submit"}
          </Button>
        </DialogFooter>
      </Dialog>
    </div>
  );
}
