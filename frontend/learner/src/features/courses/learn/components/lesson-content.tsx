"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import dynamic from "next/dynamic";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  AlertCircle,
  BookOpen,
  ChevronUp,
  CheckCircle2,
  ClipboardList,
  Clock,
  Code2,
  Cpu,
  ExternalLink,
  File,
  FileText,
  FileUp,
  History,
  Link2,
  Loader2,
  Play,
  Radio,
  RotateCcw,
  Send,
  Volume2,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { getApiError } from "@/lib/api/errors";
import { SessionJoinButton } from "@/components/batches/session-join-button";
import { Button } from "@/components/ui/button";
import { SecureVideoPlayer } from "@/components/ui/secure-video-player";
import type { LessonDetail } from "@/lib/api/services/course-player";
import { coursePlayerApi } from "@/lib/api/services/course-player";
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
import { playerStageClass } from "../lib/player-ui";
import { RichContentViewer } from "./rich-content";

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

export function MediaUnavailableStage({
  kind,
  onSkip,
}: {
  kind: "video" | "audio" | "document";
  onSkip?: (() => void) | null;
}) {
  const [reported, setReported] = useState(false);
  const label = kind === "audio" ? "audio file" : kind === "document" ? "document" : "video";
  return (
    <div className="flex min-h-[12rem] w-full flex-col items-center justify-center gap-4 bg-muted/40 px-4 py-10 text-center">
      <div className="flex size-12 items-center justify-center rounded-md bg-destructive/10 text-destructive">
        <AlertCircle className="size-6" />
      </div>
      <div className="space-y-1">
        <p className="text-base font-semibold text-foreground">This {label} is unavailable</p>
        <p className="text-sm text-muted-foreground">{"We've notified your instructor."}</p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        {!reported ? (
          <Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={() => setReported(true)}>
            <AlertCircle className="size-3.5" />
            Report issue
          </Button>
        ) : (
          <span className="text-sm text-muted-foreground">Issue reported.</span>
        )}
        {onSkip ? (
          <Button type="button" size="sm" onClick={onSkip} className="gap-1.5">
            Skip to next lesson
          </Button>
        ) : null}
      </div>
    </div>
  );
}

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

function IoBlock({ label, value }: { label: string; value: string | null }) {
  return (
    <div>
      <p className="mb-1 font-mono text-[13px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
        {label}
      </p>
      <pre className="max-h-40 overflow-auto whitespace-pre-wrap break-words rounded-md border border-border bg-muted/40 px-2.5 py-2 font-mono text-sm">
        {value === null || value === "" ? "\u2014" : value}
      </pre>
    </div>
  );
}

export function CodingContent({ lesson }: { lesson: LessonDetail }) {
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
  return <CodingWorkspace problem={problem} problemId={problemId} />;
}

function CodingWorkspace({
  problem,
  problemId,
}: {
  problem: ProblemDetail;
  problemId: string;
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
  const loadedForLanguage = useRef<string | null>(null);
  const lastPersisted = useRef<string | null>(null);
  const resultTabRef = useRef<"cases" | "result">("result");
  const openRef = useRef(true);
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

  const languageEntry = languages.find((l) => l.language === language);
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

  function start(kind: "run" | "submit") {
    if (!code.trim()) {
      toast.error("Write some code first");
      return;
    }
    setLastKind(kind);
    setActiveRunId(null);
    setConsoleOpen(true);
    setConsoleTab("result");
    const mutation = kind === "run" ? runCode : judge;
    mutation.mutate(
      { language, sourceCode: code },
      {
        onSuccess: (created: CodeRun) => setActiveRunId(created.runId),
        onError: (error) => toast.error(sanitizeRunError(error)),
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
            onClick={() => setCode(languageEntry?.starterCode ?? "")}
            title="Reset to starter code"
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
                          {entry.language} � {new Date(entry.queuedAt).toLocaleString()}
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
                    {!activeRunId && (
                      <p className="text-sm text-muted-foreground">
                        Press Run to try the sample cases, or Submit to be judged.
                      </p>
                    )}
                    {activeRunId && run?.status !== "COMPLETE" && (
                      <p className="inline-flex items-center gap-2 text-sm text-muted-foreground">
                        <Loader2 className="size-3.5 animate-spin" />
                        {run?.status === "RUNNING" ? "Running your code\u2026" : "Queued\u2026"}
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
                        {run.failureDetail && (
                          <pre className="whitespace-pre-wrap break-words rounded-md border border-border bg-muted/40 px-2.5 py-2 font-mono text-sm">
                            {run.failureDetail}
                          </pre>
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

type AssignmentSubmitType = "TEXT" | "FILE" | "LINK";

interface FileState {
  phase: "idle" | "uploading" | "uploaded" | "error";
  key?: string;
  name?: string;
  errorMsg?: string;
}

export function AssignmentContent({
  lesson,
  nextLesson,
  onSelectLesson,
  onMarkComplete,
  isMarkingComplete,
}: {
  lesson: LessonDetail;
  nextLesson: { lessonId: string; title: string } | null;
  onSelectLesson: (id: string) => void;
  onMarkComplete: () => void;
  isMarkingComplete: boolean;
}) {
  const assignmentId = lesson.assignmentId;
  const [submitType, setSubmitType] = useState<AssignmentSubmitType>("TEXT");
  const [textAnswer, setTextAnswer] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [fileState, setFileState] = useState<FileState>({ phase: "idle" });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      setFileState({ phase: "uploading", name: file.name });
      try {
        const result = await coursePlayerApi.uploadAssignmentFile(file);
        setFileState({ phase: "uploaded", key: result.key, name: file.name });
      } catch (err) {
        setFileState({
          phase: "error",
          name: file.name,
          errorMsg: getApiError(err, "Upload failed").message,
        });
      }
    },
    [],
  );

  const handleSubmit = useCallback(async () => {
    if (!assignmentId) return;
    if (submitType === "TEXT" && !textAnswer.trim()) {
      toast.error("Please enter your answer before submitting.");
      return;
    }
    if (submitType === "LINK" && !linkUrl.trim()) {
      toast.error("Please enter a URL before submitting.");
      return;
    }
    if (submitType === "FILE" && fileState.phase !== "uploaded") {
      toast.error("Please upload a file before submitting.");
      return;
    }
    setIsSubmitting(true);
    try {
      const dto: { fileKey?: string; textAnswer?: string; linkUrl?: string } = {};
      if (submitType === "TEXT") dto.textAnswer = textAnswer.trim();
      if (submitType === "LINK") dto.linkUrl = linkUrl.trim();
      if (submitType === "FILE") dto.fileKey = fileState.key;
      await coursePlayerApi.submitAssignment(assignmentId, dto);
      setSubmitted(true);
      onMarkComplete();
      toast.success("Assignment submitted successfully.");
    } catch (err) {
      toast.error(getApiError(err, "Submission failed").message);
    } finally {
      setIsSubmitting(false);
    }
  }, [assignmentId, submitType, textAnswer, linkUrl, fileState, onMarkComplete]);

  if (!assignmentId) {
    return (
      <PlaceholderStage
        icon={ClipboardList}
        title={lesson.title}
        subtitle="No assignment linked to this lesson."
      />
    );
  }

  if (submitted) {
    return (
      <div className="flex min-h-[12rem] w-full flex-col items-center justify-center gap-4 bg-muted/40 px-4 py-10 text-center">
        <div className="flex size-12 items-center justify-center rounded-md bg-emerald-100 text-emerald-600">
          <CheckCircle2 className="size-6" />
        </div>
        <div className="space-y-1">
          <p className="text-base font-semibold text-foreground">Assignment submitted</p>
          <p className="text-sm text-muted-foreground">
            Your submission has been received. Your instructor will review it.
          </p>
        </div>
        {nextLesson ? (
          <Button
            type="button"
            size="sm"
            onClick={() => onSelectLesson(nextLesson.lessonId)}
            className="gap-1.5"
          >
            Continue to next lesson
          </Button>
        ) : null}
      </div>
    );
  }

  const TABS: { id: AssignmentSubmitType; label: string; icon: LucideIcon }[] = [
    { id: "TEXT", label: "Written answer", icon: FileText },
    { id: "FILE", label: "Upload file", icon: FileUp },
    { id: "LINK", label: "URL submission", icon: Link2 },
  ];

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 md:py-8">
      <h2 className="mb-1 text-xl font-semibold">{lesson.title}</h2>
      {lesson.description ? (
        <p className="mb-6 text-sm leading-relaxed text-muted-foreground">
          {lesson.description}
        </p>
      ) : null}
      <div className="mb-4 flex gap-1 rounded-lg border border-border bg-muted/30 p-1">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setSubmitType(id)}
            className={cn(
              "flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
              submitType === id
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon className="size-3.5" />
            {label}
          </button>
        ))}
      </div>
      {submitType === "TEXT" && (
        <textarea
          value={textAnswer}
          onChange={(e) => setTextAnswer(e.target.value)}
          placeholder="Write your answer here\u2026"
          rows={10}
          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm leading-relaxed placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        />
      )}
      {submitType === "FILE" && (
        <div className="space-y-3">
          <div
            role="button"
            tabIndex={0}
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={(e) => e.key === "Enter" && fileInputRef.current?.click()}
            className="flex min-h-[7rem] cursor-pointer flex-col items-center justify-center gap-2 rounded-md border-2 border-dashed border-border bg-muted/20 px-4 py-6 transition-colors hover:border-primary/40 hover:bg-muted/40"
          >
            <FileUp className="size-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              {fileState.name ?? "Click to choose a file"}
            </p>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            className="sr-only"
            onChange={handleFileChange}
          />
          {fileState.phase === "uploading" && (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" />
              Uploading\u2026
            </p>
          )}
          {fileState.phase === "uploaded" && (
            <p className="flex items-center gap-1.5 text-sm text-emerald-600">
              <CheckCircle2 className="size-3.5" />
              {fileState.name} uploaded
            </p>
          )}
          {fileState.phase === "error" && (
            <p className="text-sm text-destructive">{fileState.errorMsg}</p>
          )}
        </div>
      )}
      {submitType === "LINK" && (
        <input
          type="url"
          value={linkUrl}
          onChange={(e) => setLinkUrl(e.target.value)}
          placeholder="https://\u2026"
          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        />
      )}
      <div className="mt-4 flex items-center justify-end gap-2">
        <Button
          type="button"
          onClick={handleSubmit}
          disabled={isSubmitting || isMarkingComplete}
          className="gap-1.5"
        >
          {isSubmitting ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Send className="size-4" />
          )}
          Submit assignment
        </Button>
      </div>
    </div>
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
