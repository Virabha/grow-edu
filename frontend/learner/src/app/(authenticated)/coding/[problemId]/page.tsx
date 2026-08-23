"use client";

import { use, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Loader2,
  ChevronDown,
  BookOpen,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { getApiError } from "@/lib/api/errors";
import {
  useProblem,
  useAssertions,
  useDraft,
  usePastResults,
  useEditorial,
  useSaveDraft,
  useSubmitResult,
  useGiveUp,
} from "@/lib/hooks/use-coding";
import type { LanguageEntry, VisibleAssertion } from "@/lib/api/services/coding";
import { ContentBlockList } from "./_components/content-block";

function difficultyLabel(d: number): string {
  if (d <= 3) return `Easy · ${d}`;
  if (d <= 7) return `Medium · ${d}`;
  return `Hard · ${d}`;
}

function difficultyClass(d: number): string {
  if (d <= 3) return "bg-emerald-100 text-emerald-800 border-emerald-200";
  if (d <= 7) return "bg-amber-100 text-amber-800 border-amber-200";
  return "bg-red-100 text-red-800 border-red-200";
}

interface CheckResult {
  ordinal: number;
  description: string;
  passed: boolean;
}

function safeJsonForScript(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026");
}

function buildPreviewSrcdoc(
  codes: Record<string, string>,
  languages: LanguageEntry[],
): string {
  if (languages.length === 0) return "";

  if (languages.length === 1) {
    const lang = languages[0];
    if (lang === undefined) return "";
    return codes[lang.language] ?? lang.starterCode;
  }

  const htmlEntry = languages.find(
    (l) => l.language.toLowerCase() === "html",
  );
  const cssEntry = languages.find(
    (l) => l.language.toLowerCase() === "css",
  );
  const jsEntry = languages.find((l) =>
    ["js", "javascript"].includes(l.language.toLowerCase()),
  );

  const html = htmlEntry
    ? (codes[htmlEntry.language] ?? htmlEntry.starterCode)
    : "";
  const css = cssEntry
    ? (codes[cssEntry.language] ?? cssEntry.starterCode)
    : "";
  const js = jsEntry
    ? (codes[jsEntry.language] ?? jsEntry.starterCode)
    : "";

  return [
    "<!DOCTYPE html>",
    "<html>",
    "<head>",
    '<meta charset="utf-8">',
    `<style>${css}</style>`,
    "</head>",
    "<body>",
    html,
    `<script>${js}</script>`,
    "</body>",
    "</html>",
  ].join("\n");
}

function buildAssertionSrcdoc(
  codes: Record<string, string>,
  languages: LanguageEntry[],
  assertions: VisibleAssertion[],
): string {
  const base = buildPreviewSrcdoc(codes, languages);
  const payload = assertions.map((a) => ({
    ordinal: a.ordinal,
    script: a.script,
  }));
  const json = safeJsonForScript(payload);
  const injected =
    `<script>` +
    `(function(){` +
    `var _a=${json};` +
    `var _p=[];` +
    `function _run(){` +
    `_a.forEach(function(a){` +
    `var ok=false;` +
    `try{ok=!!(new Function(a.script)());}catch(_e){}` +
    `if(ok)_p.push(a.ordinal);` +
    `});` +
    `window.parent.postMessage({type:"GROTUTOR_ASSERTION_RESULTS",passedOrdinals:_p},"*");` +
    `}` +
    `if(document.readyState==="loading"){` +
    `document.addEventListener("DOMContentLoaded",function(){setTimeout(_run,200);});` +
    `}else{` +
    `setTimeout(_run,200);` +
    `}` +
    `})();` +
    `</script>`;

  const closeBody = base.lastIndexOf("</body>");
  if (closeBody !== -1) {
    return base.slice(0, closeBody) + injected + base.slice(closeBody);
  }
  return base + injected;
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

  const [activeLanguage, setActiveLanguage] = useState<string | null>(null);
  const [codes, setCodes] = useState<Record<string, string>>({});
  const [previewSrcdoc, setPreviewSrcdoc] = useState<string>("");
  const [runKey, setRunKey] = useState(0);
  const [assertionSrcdoc, setAssertionSrcdoc] = useState<string>("");
  const [isRunning, setIsRunning] = useState(false);
  const [checkResults, setCheckResults] = useState<CheckResult[] | null>(null);
  const [rightTab, setRightTab] = useState<"preview" | "results">("preview");
  const [editorialOpen, setEditorialOpen] = useState(false);
  const [gaveUp, setGaveUp] = useState(false);

  const assertionIframeRef = useRef<HTMLIFrameElement>(null);
  const saveDraftTimerRef = useRef<number>(0);
  const previewTimerRef = useRef<number>(0);
  const runTimerRef = useRef<number>(0);
  const initializedLangsRef = useRef<Set<string>>(new Set());

  const { data: draft } = useDraft(problemId, activeLanguage);
  const { data: editorial } = useEditorial(
    problemId,
    editorialOpen || gaveUp,
  );

  const saveDraftMutation = useSaveDraft(problemId);
  const submitMutation = useSubmitResult(problemId);
  const giveUpMutation = useGiveUp(problemId);

  useEffect(() => {
    if (!problem) return;
    setActiveLanguage((prev) => {
      if (prev !== null) return prev;
      const first = problem.languages[0];
      return first !== undefined ? first.language : null;
    });
    setCodes((prev) => {
      const next = { ...prev };
      for (const entry of problem.languages) {
        if (next[entry.language] === undefined) {
          next[entry.language] = entry.starterCode;
        }
      }
      return next;
    });
  }, [problem]);

  useEffect(() => {
    if (
      draft !== undefined &&
      activeLanguage !== null &&
      !initializedLangsRef.current.has(activeLanguage)
    ) {
      initializedLangsRef.current.add(activeLanguage);
      setCodes((prev) => ({ ...prev, [activeLanguage]: draft.sourceCode }));
    }
  }, [draft, activeLanguage]);

  useEffect(() => {
    if (!problem) return;
    if (previewTimerRef.current) {
      clearTimeout(previewTimerRef.current);
    }
    previewTimerRef.current = window.setTimeout(() => {
      setPreviewSrcdoc(buildPreviewSrcdoc(codes, problem.languages));
    }, 500);
    return () => {
      if (previewTimerRef.current) {
        clearTimeout(previewTimerRef.current);
      }
    };
  }, [codes, problem]);

  useEffect(() => {
    if (checkResults !== null) {
      setRightTab("results");
    }
  }, [checkResults]);

  useEffect(() => {
    if (problemError) {
      toast.error(getApiError(problemError).message);
    }
  }, [problemError]);

  const handleMessage = useCallback(
    (event: MessageEvent) => {
      if (event.source !== assertionIframeRef.current?.contentWindow) return;

      const data: unknown = event.data;
      if (typeof data !== "object" || data === null) return;

      const obj = data as Record<string, unknown>;
      if (obj["type"] !== "GROTUTOR_ASSERTION_RESULTS") return;

      const raw = obj["passedOrdinals"];
      const passedOrdinals = Array.isArray(raw)
        ? raw.filter((v): v is number => typeof v === "number")
        : [];

      if (runTimerRef.current) {
        clearTimeout(runTimerRef.current);
        runTimerRef.current = 0;
      }
      setIsRunning(false);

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

      submitMutation.mutate(passedOrdinals);
    },
    [assertionsData, submitMutation],
  );

  useEffect(() => {
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [handleMessage]);

  function handleCodeChange(lang: string, code: string) {
    setCodes((prev) => ({ ...prev, [lang]: code }));
    if (saveDraftTimerRef.current) {
      clearTimeout(saveDraftTimerRef.current);
    }
    saveDraftTimerRef.current = window.setTimeout(() => {
      saveDraftMutation.mutate({ language: lang, sourceCode: code });
    }, 1500);
  }

  function handleRunChecks() {
    if (
      problem === undefined ||
      assertionsData === undefined ||
      isRunning
    )
      return;
    const srcdoc = buildAssertionSrcdoc(
      codes,
      problem.languages,
      assertionsData.assertions,
    );
    setAssertionSrcdoc(srcdoc);
    setRunKey((k) => k + 1);
    setIsRunning(true);
    setCheckResults(null);

    if (runTimerRef.current) {
      clearTimeout(runTimerRef.current);
    }
    runTimerRef.current = window.setTimeout(() => {
      setIsRunning(false);
      toast.error("Checks timed out. Your code may contain an infinite loop.");
    }, 5000);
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
        <Link
          href="/coding"
          className="text-sm font-medium text-primary hover:underline"
        >
          Back to problems
        </Link>
      </div>
    );
  }

  if (problem.kind !== "FRONTEND") {
    return (
      <div className="flex h-[calc(100dvh-3.5rem)] flex-col items-center justify-center gap-4 bg-background lg:h-[calc(100dvh-4rem)]">
        <p className="font-semibold text-foreground">
          This problem type is not yet available.
        </p>
        <p className="max-w-sm text-center text-sm text-muted-foreground">
          Only frontend problems can be run in the browser right now.
          Algorithmic problems are coming soon.
        </p>
        <Link
          href="/coding"
          className="mt-1 text-sm font-medium text-primary hover:underline"
        >
          Back to problems
        </Link>
      </div>
    );
  }

  const isSolved = pastResults.some((r) => r.passed);
  const canGiveUp = !isSolved && !gaveUp;
  const assertionCount = assertionsData?.assertions.length ?? 0;
  const passedCount = checkResults?.filter((r) => r.passed).length ?? 0;

  return (
    <div className="flex h-[calc(100dvh-3.5rem)] flex-col overflow-hidden bg-background lg:h-[calc(100dvh-4rem)]">
      <div className="relative flex min-h-11 shrink-0 items-center justify-between gap-3 border-b border-border/80 bg-card/85 px-3 py-1.5 backdrop-blur-xl">
        <div className="flex min-w-0 items-center gap-2">
          <Link
            href="/coding"
            className="flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            Problems
          </Link>
          <span className="h-4 w-px shrink-0 bg-border/60" aria-hidden />
          <span className="truncate text-sm font-semibold text-foreground">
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
            <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-emerald-600">
              <CheckCircle2 className="size-3.5" />
              Solved
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={handleRunChecks}
          disabled={isRunning || assertionsData === undefined}
          className="flex shrink-0 items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isRunning ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <CheckCircle2 className="size-3.5" />
          )}
          {isRunning ? "Running…" : "Run checks"}
        </button>
      </div>

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <div className="flex w-2/5 min-w-0 flex-col gap-5 overflow-y-auto border-r border-border/60 px-5 py-4">
          <section>
            <h2 className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
              Problem
            </h2>
            <ContentBlockList blocks={problem.statement} />
          </section>

          {problem.constraints.length > 0 && (
            <section>
              <h2 className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
                Constraints
              </h2>
              <ContentBlockList blocks={problem.constraints} />
            </section>
          )}

          {pastResults.length > 0 && (
            <section>
              <h2 className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
                Your submissions
              </h2>
              <div className="space-y-1.5">
                {pastResults.slice(0, 5).map((r) => (
                  <div
                    key={r.resultId}
                    className={cn(
                      "flex items-center gap-2 rounded-lg border px-3 py-2 text-xs",
                      r.passed
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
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
                className="flex w-full items-center justify-between py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary"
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
                  <ContentBlockList blocks={editorial.body} />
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
                className="w-full rounded-lg border border-border px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary disabled:opacity-50"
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
                    onClick={() => setActiveLanguage(lang.language)}
                    className={cn(
                      "rounded px-3 py-1 text-xs font-medium transition-colors",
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
            <textarea
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              className="min-h-0 flex-1 resize-none bg-[#1e1e1e] px-4 py-3 font-mono text-xs leading-relaxed text-[#d4d4d4] outline-none placeholder:text-[#555]"
              value={
                activeLanguage !== null
                  ? (codes[activeLanguage] ?? "")
                  : ""
              }
              onChange={(e) => {
                if (activeLanguage !== null) {
                  handleCodeChange(activeLanguage, e.target.value);
                }
              }}
              placeholder="Write your code here…"
              aria-label={
                activeLanguage !== null
                  ? `${activeLanguage} editor`
                  : "Code editor"
              }
            />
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
                  "rounded px-3 py-1 text-xs font-medium transition-colors",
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
                  "flex items-center gap-1.5 rounded px-3 py-1 text-xs font-medium transition-colors",
                  rightTab === "results"
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                Results
                {assertionCount > 0 && checkResults !== null && (
                  <span
                    className={cn(
                      "inline-flex h-4 min-w-[1rem] items-center justify-center rounded-full px-1 text-[10px] font-bold text-white",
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
              <iframe
                title="Code preview"
                sandbox="allow-scripts"
                srcDoc={previewSrcdoc}
                className="min-h-0 flex-1 w-full border-0 bg-white"
              />
            ) : (
              <div className="min-h-0 flex-1 overflow-y-auto p-3">
                {isRunning ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="size-5 animate-spin text-muted-foreground" />
                  </div>
                ) : checkResults === null ? (
                  <p className="py-8 text-center text-xs text-muted-foreground">
                    Click &ldquo;Run checks&rdquo; to test your solution.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {checkResults.map((r) => (
                      <div
                        key={r.ordinal}
                        className={cn(
                          "flex items-start gap-2.5 rounded-lg border px-3 py-2.5 text-xs",
                          r.passed
                            ? "border-emerald-200 bg-emerald-50"
                            : "border-red-200 bg-red-50",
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
                            r.passed ? "text-emerald-800" : "text-red-800",
                          )}
                        >
                          {r.description}
                        </span>
                      </div>
                    ))}
                    <p className="pt-1 text-center text-[11px] text-muted-foreground">
                      {passedCount} of {checkResults.length} checks passed
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <iframe
        key={runKey}
        ref={assertionIframeRef}
        title="Assertion runner"
        aria-hidden="true"
        sandbox="allow-scripts"
        srcDoc={assertionSrcdoc}
        style={{
          display: "none",
          width: 0,
          height: 0,
          position: "absolute",
        }}
      />
    </div>
  );
}
