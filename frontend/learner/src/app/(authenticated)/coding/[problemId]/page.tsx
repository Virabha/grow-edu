"use client";

import { use, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  CheckCircle2,
  XCircle,
  Loader2,
  ChevronDown,
  BookOpen,
  Send,
} from "lucide-react";
import { toast } from "sonner";
import { BackLink } from "@/components/layout/back-link";
import { cn } from "@/lib/utils";
import { getApiError } from "@/lib/api/errors";
import {
  useProblem,
  useAssertions,
  useDrafts,
  usePastResults,
  useEditorial,
  useSaveDraft,
  useSubmitResult,
  useGiveUp,
} from "@/lib/hooks/use-coding";
import { SandboxFrame } from "@/components/sandbox/sandbox-frame";
import { AssertionRunner } from "@/components/sandbox/assertion-runner";
import { ContentBlockList } from "@/features/coding/components/content-block";
import { AlgorithmicWorkspace } from "@/features/coding/components/algorithmic-workspace";

const LazyCodeEditor = dynamic(
  () => import("@/components/editor/code-editor").then((m) => m.CodeEditor),
  {
    ssr: false,
    loading: () => <div className="min-h-0 flex-1 bg-[#1e1e1e]" />,
  },
);

function difficultyLabel(d: number): string {
  if (d <= 3) return `Easy · ${d}`;
  if (d <= 7) return `Medium · ${d}`;
  return `Hard · ${d}`;
}

function difficultyClass(d: number): string {
  if (d <= 3)
    return "bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-800";
  if (d <= 7)
    return "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-800";
  return "bg-red-100 text-red-800 border-red-200 dark:bg-red-950 dark:text-red-300 dark:border-red-800";
}

interface CheckResult {
  ordinal: number;
  description: string;
  passed: boolean;
}

export default function CodingProblemPage(props: {
  params: Promise<{ problemId: string }>;
}) {
  const { problemId } = use(props.params);

  const {
    data: problem,
    isLoading: problemLoading,
    error: problemError,
  } = useProblem(problemId);
  const { data: assertionsData } = useAssertions(problemId);
  const { data: pastResults = [] } = usePastResults(problemId);

  const problemLanguages = problem?.languages ?? [];
  const draftQueries = useDrafts(
    problemId,
    problemLanguages.map((l) => l.language),
  );

  const [selectedLanguage, setSelectedLanguage] = useState<string | null>(null);
  const [userEdits, setUserEdits] = useState<Record<string, string>>({});
  const [runKey, setRunKey] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [checkResults, setCheckResults] = useState<CheckResult[] | null>(null);
  const [lastPassedOrdinals, setLastPassedOrdinals] = useState<number[] | null>(null);
  const [rightTab, setRightTab] = useState<"preview" | "results">("preview");
  const [editorialOpen, setEditorialOpen] = useState(false);
  const [gaveUp, setGaveUp] = useState(false);

  const saveDraftTimerRef = useRef<number>(0);

  const activeLanguage = selectedLanguage ?? (problemLanguages[0]?.language ?? null);

  const draftMap: Record<string, string> = {};
  problemLanguages.forEach((l, i) => {
    const result = draftQueries[i];
    if (result !== undefined && result.data !== undefined) {
      draftMap[l.language] = result.data.sourceCode;
    }
  });

  const codes: Record<string, string> = {};
  if (problem) {
    for (const entry of problem.languages) {
      codes[entry.language] =
        userEdits[entry.language] ?? draftMap[entry.language] ?? entry.starterCode;
    }
  }

  const { data: editorial } = useEditorial(problemId, editorialOpen || gaveUp);

  const saveDraftMutation = useSaveDraft(problemId);
  const submitMutation = useSubmitResult(problemId);
  const giveUpMutation = useGiveUp(problemId);

  useEffect(() => {
    if (problemError) {
      toast.error(getApiError(problemError).message);
    }
  }, [problemError]);

  function handleAssertionResult(passedOrdinals: number[]) {
    setIsRunning(false);
    setLastPassedOrdinals(passedOrdinals);
    setRightTab("results");
    const visibleAssertions = assertionsData?.assertions;
    if (visibleAssertions !== undefined) {
      setCheckResults(
        visibleAssertions.map((a) => ({
          ordinal: a.ordinal,
          description: a.description,
          passed: passedOrdinals.includes(a.ordinal),
        })),
      );
    }
  }

  function handleAssertionTimeout() {
    setIsRunning(false);
    toast.error("Checks timed out. Your code may contain an infinite loop.");
  }

  function handleCodeChange(lang: string, code: string) {
    setUserEdits((prev) => ({ ...prev, [lang]: code }));
    if (saveDraftTimerRef.current) {
      clearTimeout(saveDraftTimerRef.current);
    }
    saveDraftTimerRef.current = window.setTimeout(() => {
      saveDraftMutation.mutate({ language: lang, sourceCode: code });
    }, 1500);
  }

  function handleRunChecks() {
    if (problem === undefined || assertionsData === undefined || isRunning) return;
    setRunKey((k) => k + 1);
    setIsRunning(true);
    setCheckResults(null);
    setLastPassedOrdinals(null);
  }

  function handleSubmit() {
    if (lastPassedOrdinals === null) return;
    submitMutation.mutate(lastPassedOrdinals, {
      onSuccess: () => toast.success("Solution submitted!"),
      onError: (err) => toast.error(getApiError(err).message),
    });
  }

  async function handleGiveUp() {
    try {
      await giveUpMutation.mutateAsync();
      setGaveUp(true);
      setEditorialOpen(true);
    } catch (err) {
      toast.error(getApiError(err).message);
    }
  }

  if (problemLoading) {
    return (
      <div className="flex h-[calc(100dvh-3.5rem)] items-center justify-center bg-background lg:h-[calc(100dvh-4rem)]">
        <Loader2 className="size-8 animate-spin text-primary/40" />
      </div>
    );
  }

  if (!problem) {
    return (
      <div className="flex h-[calc(100dvh-3.5rem)] flex-col items-center justify-center gap-3 bg-background lg:h-[calc(100dvh-4rem)]">
        <p className="text-sm text-muted-foreground">Problem not found.</p>
        <BackLink href="/coding">Back to problems</BackLink>
      </div>
    );
  }

  if (problem.kind === "ALGORITHMIC") {
    return <AlgorithmicWorkspace problem={problem} problemId={problemId} />;
  }

  const isSolved = pastResults.some((r) => r.passed);
  const canGiveUp = !isSolved && !gaveUp;
  const assertionCount = assertionsData?.assertions.length ?? 0;
  const passedCount = checkResults?.filter((r) => r.passed).length ?? 0;
  const canSubmit = lastPassedOrdinals !== null && !submitMutation.isPending;

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background">
      <div className="relative flex min-h-11 shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border/80 bg-card px-3 py-1.5 pt-[max(0.375rem,env(safe-area-inset-top))]">
        <div className="flex min-w-0 items-center gap-2">
          <BackLink href="/coding" className="text-sm">
            Problems
          </BackLink>
          <span className="h-4 w-px shrink-0 bg-border/60" aria-hidden />
          <span className="truncate text-[15px] font-semibold text-foreground">
            {problem.title}
          </span>
          <span
            className={cn(
              "inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-xs font-medium",
              difficultyClass(problem.difficulty),
            )}
          >
            {difficultyLabel(problem.difficulty)}
          </span>
          {isSolved && (
            <span className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-emerald-600">
              <CheckCircle2 className="size-3.5" />
              Solved
            </span>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={handleRunChecks}
            disabled={isRunning || assertionsData === undefined}
            className="flex items-center gap-1.5 rounded-full border border-border px-3.5 py-1.5 text-sm font-semibold text-foreground shadow-sm transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isRunning ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <CheckCircle2 className="size-3.5" />
            )}
            {isRunning ? "Running…" : "Run checks"}
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!canSubmit}
            className="flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-sm font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {submitMutation.isPending ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Send className="size-3.5" />
            )}
            {submitMutation.isPending ? "Submitting…" : "Submit"}
          </button>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 overflow-hidden max-md:flex-col">
        <div className="flex min-w-0 flex-col gap-5 overflow-y-auto border-border/60 px-4 py-4 max-md:max-h-[38%] max-md:border-b md:w-2/5 md:border-r md:px-5">
          <section>
            <h2 className="mb-2.5 font-mono text-[13px] font-semibold uppercase tracking-[0.14em] text-primary">
              Problem
            </h2>
            <ContentBlockList blocks={problem.statement} rich={problem.statementRich} />
          </section>

          {problem.constraints.length > 0 && (
            <section>
              <h2 className="mb-2.5 font-mono text-[13px] font-semibold uppercase tracking-[0.14em] text-primary">
                Constraints
              </h2>
              <ContentBlockList blocks={problem.constraints} rich={problem.constraintsRich} />
            </section>
          )}

          {pastResults.length > 0 && (
            <section>
              <h2 className="mb-2.5 font-mono text-[13px] font-semibold uppercase tracking-[0.14em] text-primary">
                Your submissions
              </h2>
              <div className="space-y-1.5">
                {pastResults.slice(0, 5).map((r) => (
                  <div
                    key={r.resultId}
                    className={cn(
                      "flex items-center gap-2 rounded-lg border px-3 py-2 text-sm",
                      r.passed
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
                        : "border-border bg-muted/30 text-muted-foreground",
                    )}
                  >
                    {r.passed ? (
                      <CheckCircle2 className="size-3.5 shrink-0 text-emerald-600" />
                    ) : (
                      <XCircle className="size-3.5 shrink-0 text-muted-foreground/60" />
                    )}
                    <span className="font-medium">
                      {r.passed ? "Passed" : "Failed"}
                    </span>
                    <span className="ml-auto tabular-nums">
                      {r.passedOrdinals.length}
                      {assertionCount > 0 ? `/${assertionCount}` : ""} checks
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {(editorialOpen || gaveUp) && (
            <section>
              <button
                type="button"
                onClick={() => setEditorialOpen((v) => !v)}
                className="flex w-full items-center justify-between py-1 font-mono text-[13px] font-semibold uppercase tracking-[0.14em] text-primary"
              >
                <span className="flex items-center gap-1.5">
                  <BookOpen className="size-3.5" />
                  Editorial
                </span>
                <ChevronDown
                  className={cn(
                    "size-3.5 transition-transform",
                    editorialOpen && "rotate-180",
                  )}
                />
              </button>
              {editorialOpen && editorial && (
                <div className="mt-2.5">
                  <ContentBlockList blocks={editorial.body} rich={editorial.bodyRich} />
                </div>
              )}
              {editorialOpen && editorial === undefined && (
                <div className="mt-2.5 flex justify-center py-4">
                  <Loader2 className="size-4 animate-spin text-muted-foreground" />
                </div>
              )}
            </section>
          )}

          {canGiveUp && (
            <div className="mt-auto">
              <button
                type="button"
                onClick={() => void handleGiveUp()}
                disabled={giveUpMutation.isPending}
                className="w-full rounded-lg border border-border px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary disabled:opacity-50"
              >
                {giveUpMutation.isPending
                  ? "Giving up…"
                  : "Give up and see editorial"}
              </button>
            </div>
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <div className="flex flex-col overflow-hidden" style={{ height: "45%" }}>
            {problem.languages.length > 1 && (
              <div className="flex shrink-0 items-center gap-0.5 border-b border-border/60 bg-[#1e1e1e] px-2 py-1">
                {problem.languages.map((lang) => (
                  <button
                    key={lang.language}
                    type="button"
                    onClick={() => setSelectedLanguage(lang.language)}
                    className={cn(
                      "rounded px-3 py-1 text-sm font-medium transition-colors",
                      activeLanguage === lang.language
                        ? "bg-[#2d2d2d] text-[#d4d4d4]"
                        : "text-[#888] hover:text-[#ccc]",
                    )}
                  >
                    {lang.language.toUpperCase()}
                  </button>
                ))}
              </div>
            )}
            <div className="min-h-0 flex-1 overflow-hidden">
              <LazyCodeEditor
                language={activeLanguage ?? ""}
                value={activeLanguage !== null ? (codes[activeLanguage] ?? "") : ""}
                onChange={(val) => {
                  if (activeLanguage !== null) handleCodeChange(activeLanguage, val);
                }}
                className="h-full"
              />
            </div>
          </div>

          <div
            className="flex min-h-0 flex-col border-t border-border/60"
            style={{ height: "55%" }}
          >
            <div className="flex shrink-0 items-center gap-0.5 border-b border-border/60 bg-muted/20 px-2 py-1">
              <button
                type="button"
                onClick={() => setRightTab("preview")}
                className={cn(
                  "rounded px-3 py-1 text-sm font-medium transition-colors",
                  rightTab === "preview"
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                Preview
              </button>
              <button
                type="button"
                onClick={() => setRightTab("results")}
                className={cn(
                  "flex items-center gap-1.5 rounded px-3 py-1 text-sm font-medium transition-colors",
                  rightTab === "results"
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                Results
                {assertionCount > 0 && checkResults !== null && (
                  <span
                    className={cn(
                      "inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full px-1 text-xs font-bold text-white",
                      checkResults.every((r) => r.passed)
                        ? "bg-emerald-600"
                        : "bg-red-500",
                    )}
                  >
                    {passedCount}/{assertionCount}
                  </span>
                )}
              </button>
            </div>

            {rightTab === "preview" ? (
              <SandboxFrame
                codes={codes}
                languages={problem.languages}
                title="Code preview"
                className="min-h-0 flex-1 w-full border-0 bg-white"
              />
            ) : (
              <div className="min-h-0 flex-1 overflow-y-auto p-3">
                {isRunning ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="size-5 animate-spin text-muted-foreground" />
                  </div>
                ) : checkResults === null ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    Click &ldquo;Run checks&rdquo; to test your solution.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {checkResults.map((r) => (
                      <div
                        key={r.ordinal}
                        className={cn(
                          "flex items-start gap-2.5 rounded-lg border px-3 py-2.5 text-sm",
                          r.passed
                            ? "border-emerald-200 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/50"
                            : "border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950/50",
                        )}
                      >
                        {r.passed ? (
                          <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald-600" />
                        ) : (
                          <XCircle className="mt-0.5 size-3.5 shrink-0 text-red-500" />
                        )}
                        <span
                          className={cn(
                            "leading-relaxed",
                            r.passed ? "text-emerald-800 dark:text-emerald-300" : "text-red-800 dark:text-red-300",
                          )}
                        >
                          {r.description}
                        </span>
                      </div>
                    ))}
                    <p className="pt-1 text-center text-xs text-muted-foreground">
                      {passedCount} of {checkResults.length} checks passed
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {assertionsData !== undefined && (
        <AssertionRunner
          codes={codes}
          languages={problem.languages}
          assertions={assertionsData.assertions}
          runKey={runKey}
          onResult={handleAssertionResult}
          onTimeout={handleAssertionTimeout}
        />
      )}
    </div>
  );
}
