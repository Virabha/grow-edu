"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  BookOpen,
  ChevronUp,
  CheckCircle2,
  Clock,
  Code2,
  Cpu,
  History,
  Loader2,
  Play,
  RotateCcw,
  Send,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { getApiError } from "@/lib/api/errors";
import { Button } from "@/components/ui/button";
import type { LessonDetail } from "@/lib/api/services/course-player";
import type { CodeRun, ProblemDetail, Verdict } from "@/lib/api/services/coding";
import {
  useDraft,
  useJudgeSubmission,
  useProblem,
  useRunCode,
  useRunPolling,
  useSaveDraft,
  useSubmissions,
} from "@/lib/hooks/use-coding";
import { ContentBlockList } from "@/features/coding/components/content-block";
import { LessonLoadingStage, PlaceholderStage } from "./lesson-stages";

const LazyCodeEditor = dynamic(
  () => import("@/components/editor/code-editor").then((m) => m.CodeEditor),
  { ssr: false, loading: () => <div className="min-h-0 flex-1 bg-[#282c34]" /> },
);

const VERDICT_COPY: Record<Verdict, { label: string; tone: string }> = {
  ACCEPTED: { label: "Accepted", tone: "text-emerald-700 bg-emerald-50 border-emerald-200 dark:text-emerald-300 dark:bg-emerald-950 dark:border-emerald-800" },
  WRONG_ANSWER: { label: "Wrong Answer", tone: "text-red-700 bg-red-50 border-red-200 dark:text-red-300 dark:bg-red-950 dark:border-red-800" },
  TIME_LIMIT_EXCEEDED: { label: "Time Limit Exceeded", tone: "text-amber-700 bg-amber-50 border-amber-200 dark:text-amber-300 dark:bg-amber-950 dark:border-amber-800" },
  MEMORY_LIMIT_EXCEEDED: { label: "Memory Limit Exceeded", tone: "text-amber-700 bg-amber-50 border-amber-200 dark:text-amber-300 dark:bg-amber-950 dark:border-amber-800" },
  RUNTIME_ERROR: { label: "Runtime Error", tone: "text-red-700 bg-red-50 border-red-200 dark:text-red-300 dark:bg-red-950 dark:border-red-800" },
  COMPILATION_ERROR: { label: "Compilation Error", tone: "text-red-700 bg-red-50 border-red-200 dark:text-red-300 dark:bg-red-950 dark:border-red-800" },
  INTERNAL_ERROR: { label: "Judge Error", tone: "text-zinc-700 bg-zinc-50 border-zinc-200 dark:text-zinc-300 dark:bg-zinc-900 dark:border-zinc-700" },
};

function IoBlock({ label, value }: { label: string; value: string | null }) {
  return (
    <div>
      <p className="mb-1 font-mono text-[13px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
        {label}
      </p>
      <pre className="max-h-40 overflow-auto whitespace-pre-wrap break-words rounded-md border border-border bg-muted/40 px-2.5 py-2 font-mono text-sm">
        {value === null || value === "" ? "—" : value}
      </pre>
    </div>
  );
}

export function CodingContent({
  lesson,
  onSolved,
}: {
  lesson: LessonDetail;
  onSolved?: () => void;
}) {
  const problemId = lesson.problemId;
  const { data: problem, isLoading, isError } = useProblem(problemId);

  if (!problemId) {
    return (
      <PlaceholderStage
        icon={Code2}
        title={lesson.title}
        subtitle="No coding problem linked to this lesson."
      />
    );
  }
  if (isLoading) return <LessonLoadingStage />;
  if (isError || !problem) {
    return (
      <PlaceholderStage
        icon={Code2}
        title={lesson.title}
        subtitle="The coding challenge could not be loaded."
      />
    );
  }
  return (
    <CodingWorkspace
      problem={problem}
      problemId={problemId}
      onSolved={onSolved}
    />
  );
}

function CodingWorkspace({
  problem,
  problemId,
  onSolved,
}: {
  problem: ProblemDetail;
  problemId: string;
  onSolved?: () => void;
}) {
  const languages = problem.languages;
  const [language, setLanguage] = useState(languages[0]?.language ?? "");
  const [code, setCode] = useState("");
  const [consoleOpen, setConsoleOpen] = useState(true);
  const [leftTab, setLeftTab] = useState<"problem" | "submissions">("problem");
  const [consoleTab, setConsoleTab] = useState<"cases" | "result">("result");
  const [activeRunId, setActiveRunId] = useState<string | null>(null);
  const [lastKind, setLastKind] = useState<"run" | "submit">("run");
  const [selectedCase, setSelectedCase] = useState(0);
  const [runNotice, setRunNotice] = useState<string | null>(null);
  const loadedForLanguage = useRef<string | null>(null);
  const lastPersisted = useRef<string | null>(null);
  const resultTabRef = useRef<"cases" | "result">("result");
  const openRef = useRef(true);
  const solvedAnnounced = useRef(false);
  const { data: draft } = useDraft(problemId, language);
  const saveDraft = useSaveDraft(problemId);
  const runCode = useRunCode(problemId);
  const judge = useJudgeSubmission(problemId);
  const { data: run } = useRunPolling(activeRunId);
  const { data: submissions } = useSubmissions(problemId);

  useEffect(() => {
    if (draft === undefined) return;
    if (loadedForLanguage.current === language) return;
    loadedForLanguage.current = language;
    lastPersisted.current = draft.sourceCode;
    setCode(lastPersisted.current);
  }, [draft, language]);

  useEffect(() => {
    if (loadedForLanguage.current !== language) return;
    if (code === lastPersisted.current) return;
    const timer = setTimeout(() => {
      lastPersisted.current = code;
      saveDraft.mutate({ language, sourceCode: code });
    }, 1200);
    return () => clearTimeout(timer);
  }, [code, language, saveDraft]);

  useEffect(() => {
    if (run?.status === "COMPLETE") {
      setConsoleTab(resultTabRef.current);
      setConsoleOpen(openRef.current);
    }
  }, [run?.status]);

  useEffect(() => {
    if (run?.kind !== "JUDGE_SUBMISSION") return;
    if (run.status !== "COMPLETE" || run.verdict !== "ACCEPTED") return;
    if (solvedAnnounced.current) return;
    solvedAnnounced.current = true;
    onSolved?.();
  }, [run?.kind, run?.status, run?.verdict, onSolved]);

  const languageEntry = languages.find((l) => l.language === language);
  const starterCode = languageEntry?.starterCode ?? "";
  const hasStarter = starterCode.trim().length > 0;
  const busy =
    runCode.isPending ||
    judge.isPending ||
    (activeRunId !== null && run?.status !== "COMPLETE");
  const visibleCases = problem.cases;
  const runCases = run?.cases ?? [];
  const passedCount = runCases.filter((c) => c.passed).length;

  function sanitizeRunError(err: unknown): string {
    const { statusCode } = getApiError(err);
    if (statusCode === 503 || statusCode === 500) {
      return "Code execution is currently unavailable. Please try again later.";
    }
    return getApiError(err, "Could not run your code").message;
  }

  function refuse(kind: "run" | "submit", message: string) {
    setLastKind(kind);
    setActiveRunId(null);
    setRunNotice(message);
    setConsoleOpen(true);
    setConsoleTab("result");
    toast.error(message);
  }

  function start(kind: "run" | "submit") {
    if (!code.trim()) {
      refuse(
        kind,
        "The editor is empty, so there is nothing to run. Write a solution, or use the reset button for the starter code.",
      );
      return;
    }
    if (kind === "run" && visibleCases.length === 0) {
      refuse(
        kind,
        "This problem has no sample cases to run against — use Submit to be judged against its hidden cases.",
      );
      return;
    }
    setLastKind(kind);
    setActiveRunId(null);
    setRunNotice(null);
    solvedAnnounced.current = false;
    setConsoleOpen(true);
    setConsoleTab("result");
    const mutation = kind === "run" ? runCode : judge;
    mutation.mutate(
      { language, sourceCode: code },
      {
        onSuccess: (created: CodeRun) => setActiveRunId(created.runId),
        onError: (error) => {
          const message = sanitizeRunError(error);
          setRunNotice(message);
          toast.error(message);
        },
      },
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-border bg-card px-3 py-2">
        <h1 className="truncate text-[15px] font-semibold">{problem.title}</h1>
        <div className="ml-auto flex items-center gap-2">
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="h-8 rounded-md border border-input bg-background px-2 text-sm"
            aria-label="Language"
          >
            {languages.map((entry) => (
              <option key={entry.language} value={entry.language}>
                {entry.language}
              </option>
            ))}
          </select>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={() => setCode(starterCode)}
            disabled={!hasStarter}
            title={
              hasStarter
                ? "Reset to starter code"
                : "This language has no starter code to reset to"
            }
            aria-label="Reset to starter code"
          >
            <RotateCcw className="size-3.5" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => start("run")}
            disabled={busy}
            title={
              visibleCases.length === 0
                ? "This problem has no sample cases — use Submit"
                : "Run against the sample cases"
            }
            className="h-8 gap-1.5"
          >
            {busy && lastKind === "run" ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Play className="size-3.5" />
            )}
            Run
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => start("submit")}
            disabled={busy}
            className="h-8 gap-1.5 bg-emerald-600 text-white hover:bg-emerald-700"
          >
            {busy && lastKind === "submit" ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Send className="size-3.5" />
            )}
            Submit
          </Button>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <section className="flex min-h-0 min-w-0 flex-col border-border bg-card max-md:h-[min(42%,46svh)] max-md:border-b md:w-2/5 md:border-r">
          <div className="flex shrink-0 items-center gap-1 border-b border-border px-2">
            {(
              [
                ["problem", "Problem", BookOpen],
                ["submissions", "Submissions", History],
              ] as const
            ).map(([key, label, Icon]) => (
              <button
                key={key}
                type="button"
                onClick={() => setLeftTab(key)}
                className={cn(
                  "inline-flex items-center gap-1.5 border-b-2 px-2.5 py-2 text-sm font-medium transition-colors",
                  leftTab === key
                    ? "border-primary text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="size-3.5" />
                {label}
              </button>
            ))}
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
            {leftTab === "problem" && (
              <div className="space-y-4">
                <ContentBlockList blocks={problem.statement} rich={problem.statementRich} />
                {problem.constraints.length > 0 && (
                  <div>
                    <h2 className="mb-1.5 font-mono text-[13px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                      Constraints
                    </h2>
                    <ContentBlockList blocks={problem.constraints} rich={problem.constraintsRich} />
                  </div>
                )}
                {visibleCases.length > 0 && (
                  <div className="space-y-3">
                    <h2 className="font-mono text-[13px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                      Sample cases
                    </h2>
                    {visibleCases.map((tc) => (
                      <div
                        key={tc.ordinal}
                        className="space-y-2 rounded-lg border border-border p-2.5"
                      >
                        <p className="text-sm font-medium">Sample {tc.ordinal}</p>
                        <IoBlock label="Input" value={tc.input} />
                        <IoBlock label="Expected output" value={tc.expectedOutput} />
                        {tc.explanation ? (
                          <p className="text-sm text-muted-foreground">{tc.explanation}</p>
                        ) : null}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
            {leftTab === "submissions" && (
              <div className="space-y-2">
                {!submissions || submissions.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    You have not submitted this problem yet.
                  </p>
                ) : (
                  submissions.map((entry) => {
                    const copy = entry.verdict ? VERDICT_COPY[entry.verdict] : null;
                    return (
                      <button
                        key={entry.runId}
                        type="button"
                        onClick={() => {
                          setCode(entry.sourceCode);
                          setLanguage(entry.language);
                          toast.success("Loaded that submission into the editor");
                        }}
                        className="flex w-full items-center justify-between gap-2 rounded-md border border-border px-2.5 py-2 text-left hover:bg-muted/50"
                      >
                        <span
                          className={cn(
                            "rounded border px-1.5 py-0.5 text-xs font-medium",
                            copy?.tone ?? "border-zinc-200 bg-zinc-50 text-zinc-600",
                          )}
                        >
                          {copy?.label ?? entry.status}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {entry.language} {"·"} {new Date(entry.queuedAt).toLocaleString()}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </div>
        </section>

        <section className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 overflow-hidden">
            <LazyCodeEditor
              value={code}
              onChange={setCode}
              language={language}
              className="h-full text-sm"
            />
          </div>
          <div
            className={cn(
              "flex shrink-0 flex-col border-t border-border bg-card",
              consoleOpen ? "h-[42%]" : "h-9",
            )}
          >
            <div className="flex shrink-0 items-center gap-1 border-b border-border px-2">
              {(
                [
                  ["cases", "Test cases"],
                  ["result", "Result"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setConsoleTab(key);
                    setConsoleOpen(true);
                  }}
                  className={cn(
                    "border-b-2 px-2.5 py-2 text-sm font-medium transition-colors",
                    consoleTab === key && consoleOpen
                      ? "border-primary text-foreground"
                      : "border-transparent text-muted-foreground hover:text-foreground",
                  )}
                >
                  {label}
                </button>
              ))}
              {run?.status === "COMPLETE" && run.verdict && (
                <span
                  className={cn(
                    "ml-2 rounded border px-1.5 py-0.5 text-xs font-medium",
                    VERDICT_COPY[run.verdict].tone,
                  )}
                >
                  {VERDICT_COPY[run.verdict].label}
                </span>
              )}
              <button
                type="button"
                onClick={() => setConsoleOpen((o) => !o)}
                aria-label={consoleOpen ? "Collapse console" : "Expand console"}
                className="ml-auto inline-flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted"
              >
                <ChevronUp
                  className={cn(
                    "size-4 transition-transform",
                    consoleOpen && "rotate-180",
                  )}
                />
              </button>
            </div>
            {consoleOpen && (
              <div className="min-h-0 flex-1 overflow-y-auto p-3">
                {consoleTab === "cases" && (
                  <div className="space-y-3">
                    {visibleCases.length === 0 ? (
                      <p className="text-sm text-muted-foreground">
                        This problem has no visible sample cases.
                      </p>
                    ) : (
                      <>
                        <div className="flex flex-wrap gap-1.5">
                          {visibleCases.map((tc, index) => (
                            <button
                              key={tc.ordinal}
                              type="button"
                              onClick={() => setSelectedCase(index)}
                              className={cn(
                                "rounded-md border px-2.5 py-1 text-sm transition-colors",
                                selectedCase === index
                                  ? "border-primary bg-primary/10 text-foreground"
                                  : "border-border text-muted-foreground hover:bg-muted",
                              )}
                            >
                              Case {tc.ordinal}
                            </button>
                          ))}
                        </div>
                        {visibleCases[selectedCase] && (
                          <div className="grid gap-2 sm:grid-cols-2">
                            <IoBlock label="Input" value={visibleCases[selectedCase].input} />
                            <IoBlock
                              label="Expected output"
                              value={visibleCases[selectedCase].expectedOutput}
                            />
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}
                {consoleTab === "result" && (
                  <div className="space-y-3">
                    {runNotice !== null && (
                      <p
                        role="status"
                        className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200"
                      >
                        {runNotice}
                      </p>
                    )}
                    {!activeRunId && runNotice === null && (
                      <p className="text-sm text-muted-foreground">
                        {visibleCases.length === 0
                          ? "This problem has no sample cases, so Run has nothing to try. Use Submit to be judged against its hidden cases."
                          : "Press Run to try the sample cases, or Submit to be judged."}
                      </p>
                    )}
                    {activeRunId && run?.status !== "COMPLETE" && (
                      <p className="inline-flex items-center gap-2 text-sm text-muted-foreground">
                        <Loader2 className="size-3.5 animate-spin" />
                        {run?.status === "RUNNING" ? "Running your code…" : "Queued…"}
                      </p>
                    )}
                    {run?.status === "COMPLETE" && (
                      <>
                        <div className="flex flex-wrap items-center gap-3">
                          {run.verdict && (
                            <span
                              className={cn(
                                "rounded-md border px-2 py-1 text-sm font-semibold",
                                VERDICT_COPY[run.verdict].tone,
                              )}
                            >
                              {VERDICT_COPY[run.verdict].label}
                            </span>
                          )}
                          {runCases.length > 0 && (
                            <span className="text-sm text-muted-foreground">
                              {passedCount} / {runCases.length} passed
                            </span>
                          )}
                          {run.runtimeMs != null && (
                            <span className="inline-flex items-center gap-1 text-sm text-muted-foreground">
                              <Clock className="size-3.5" />
                              {run.runtimeMs} ms
                            </span>
                          )}
                          {run.memoryKb != null && run.memoryKb > 0 && (
                            <span className="inline-flex items-center gap-1 text-sm text-muted-foreground">
                              <Cpu className="size-3.5" />
                              {(run.memoryKb / 1024).toFixed(1)} MB
                            </span>
                          )}
                        </div>
                        {run.verdict === "INTERNAL_ERROR" ? (
                          <p className="rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2.5 text-sm text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
                            Code execution is temporarily unavailable, so this
                            run was not judged. Try again shortly.
                          </p>
                        ) : run.failureDetail ? (
                          <pre className="whitespace-pre-wrap break-words rounded-md border border-border bg-muted/40 px-2.5 py-2 font-mono text-sm">
                            {run.failureDetail}
                          </pre>
                        ) : null}
                        {runCases.length === 0 &&
                          run.verdict !== "INTERNAL_ERROR" && (
                            <p className="text-sm text-muted-foreground">
                              The judge returned no per-case detail for this
                              run.
                            </p>
                          )}
                        <div className="space-y-2">
                          {runCases.map((result) => (
                            <div
                              key={result.ordinal}
                              className={cn(
                                "rounded-lg border p-2.5",
                                result.passed
                                  ? "border-emerald-200 bg-emerald-50/50 dark:border-emerald-800 dark:bg-emerald-950/40"
                                  : "border-red-200 bg-red-50/50 dark:border-red-800 dark:bg-red-950/40",
                              )}
                            >
                              <div className="flex items-center gap-2">
                                {result.passed ? (
                                  <CheckCircle2 className="size-3.5 text-emerald-600" />
                                ) : (
                                  <XCircle className="size-3.5 text-red-600" />
                                )}
                                <span className="text-sm font-medium">
                                  Case {result.ordinal}
                                  {result.visibility === "HIDDEN" ? " (hidden)" : ""}
                                </span>
                                {result.runtimeMs != null && (
                                  <span className="ml-auto text-xs text-muted-foreground">
                                    {result.runtimeMs} ms
                                  </span>
                                )}
                              </div>
                              {result.visibility === "VISIBLE" && (
                                <div className="mt-2 grid gap-2 sm:grid-cols-3">
                                  <IoBlock label="Input" value={result.input} />
                                  <IoBlock label="Expected" value={result.expectedOutput} />
                                  <IoBlock label="Yours" value={result.actualOutput} />
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
