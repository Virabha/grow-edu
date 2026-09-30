import { ExecutionCaseOutcome, ProviderOutcome } from "./execution-provider";

export type CodingVerdict =
  | "ACCEPTED"
  | "WRONG_ANSWER"
  | "TIME_LIMIT_EXCEEDED"
  | "MEMORY_LIMIT_EXCEEDED"
  | "RUNTIME_ERROR"
  | "COMPILATION_ERROR"
  | "INTERNAL_ERROR";

const OUTCOME_TO_VERDICT: Record<ProviderOutcome, CodingVerdict> = {
  OK: "ACCEPTED",
  WRONG_OUTPUT: "WRONG_ANSWER",
  TIMEOUT: "TIME_LIMIT_EXCEEDED",
  OUT_OF_MEMORY: "MEMORY_LIMIT_EXCEEDED",
  RUNTIME_FAULT: "RUNTIME_ERROR",
  COMPILE_FAILURE: "COMPILATION_ERROR",
};

export function verdictForOutcome(outcome: string): CodingVerdict {
  const known = Object.prototype.hasOwnProperty.call(
    OUTCOME_TO_VERDICT,
    outcome,
  );
  if (!known) return "INTERNAL_ERROR";
  return OUTCOME_TO_VERDICT[outcome as ProviderOutcome];
}

const PYTHON_SYNTAX_NAME = /^\s*(SyntaxError|IndentationError|TabError)\b/m;
const PYTHON_SYNTAX_HEADER = /^\s*File ".*", line \d+\s*$/m;
const PYTHON_TRACEBACK = /Traceback \(most recent call last\)/;
const NODE_SYNTAX = /^\s*SyntaxError\b/m;
const NODE_MODULE_LOAD =
  /wrapSafe|Module\._compile|Module\._extensions|compileFunction|internalCompileFunction|node:internal\/modules/;
const NODE_SOURCE_HEADER = /^\S*\.(?:js|cjs|mjs|ts):\d+\s*$/m;
const RUBY_SYNTAX = /syntax error, unexpected|\.rb:\d+:\s*syntax error/;
const PHP_SYNTAX = /Parse error:\s*syntax error/i;
const SHELL_SYNTAX =
  /syntax error near unexpected token|unexpected EOF while looking for|\.sh: line \d+: syntax error/;
const R_SYNTAX = /^\s*Error:\s+unexpected\s+.+\bin\b/m;

export function looksLikeCompilationFailure(
  message: string,
  actualOutput: string,
): boolean {
  if (actualOutput.trim().length > 0) return false;
  if (message.trim().length === 0) return false;
  if (
    PYTHON_SYNTAX_NAME.test(message) &&
    PYTHON_SYNTAX_HEADER.test(message) &&
    !PYTHON_TRACEBACK.test(message)
  ) {
    return true;
  }
  if (
    NODE_SYNTAX.test(message) &&
    (NODE_MODULE_LOAD.test(message) || NODE_SOURCE_HEADER.test(message))
  ) {
    return true;
  }
  if (RUBY_SYNTAX.test(message)) return true;
  if (PHP_SYNTAX.test(message)) return true;
  if (SHELL_SYNTAX.test(message)) return true;
  if (R_SYNTAX.test(message)) return true;
  return false;
}

export function refineOutcome(outcome: ExecutionCaseOutcome): ProviderOutcome {
  if (outcome.outcome !== "RUNTIME_FAULT") return outcome.outcome;
  return looksLikeCompilationFailure(outcome.message, outcome.actualOutput)
    ? "COMPILE_FAILURE"
    : "RUNTIME_FAULT";
}

export function isStudentFault(verdict: CodingVerdict): boolean {
  return verdict !== "ACCEPTED" && verdict !== "INTERNAL_ERROR";
}

export interface JudgedRun {
  verdict: CodingVerdict;
  failedOrdinal: number | null;
  runtimeMs: number;
  memoryKb: number;
}

export function judge(outcomes: ExecutionCaseOutcome[]): JudgedRun {
  if (outcomes.length === 0) {
    return {
      verdict: "INTERNAL_ERROR",
      failedOrdinal: null,
      runtimeMs: 0,
      memoryKb: 0,
    };
  }

  const ordered = [...outcomes].sort((a, b) => a.ordinal - b.ordinal);
  const runtimeMs = Math.max(...ordered.map((o) => o.runtimeMs || 0));
  const memoryKb = Math.max(...ordered.map((o) => o.memoryKb || 0));

  for (const outcome of ordered) {
    const verdict = verdictForOutcome(refineOutcome(outcome));
    if (verdict === "ACCEPTED") continue;
    return {
      verdict,
      failedOrdinal: outcome.ordinal,
      runtimeMs,
      memoryKb,
    };
  }

  return { verdict: "ACCEPTED", failedOrdinal: null, runtimeMs, memoryKb };
}

const SAFE_FAILURE_DETAIL: Record<CodingVerdict, string> = {
  ACCEPTED: "All tests passed",
  WRONG_ANSWER: "Your output did not match the expected output",
  TIME_LIMIT_EXCEEDED: "Your solution exceeded the time limit",
  MEMORY_LIMIT_EXCEEDED: "Your solution exceeded the memory limit",
  RUNTIME_ERROR: "Your solution failed while running",
  COMPILATION_ERROR: "Your solution did not compile",
  INTERNAL_ERROR: "We could not run your code. This is our fault, not yours.",
};

export function safeDetailFor(verdict: CodingVerdict): string {
  return SAFE_FAILURE_DETAIL[verdict];
}

export function scrubCompilerOutput(
  message: string,
  secrets: string[],
): string {
  let scrubbed = message;
  for (const secret of secrets) {
    const trimmed = secret.trim();
    if (trimmed.length === 0) continue;
    let index = scrubbed.toLowerCase().indexOf(trimmed.toLowerCase());
    while (index !== -1) {
      scrubbed =
        scrubbed.slice(0, index) +
        "[redacted]" +
        scrubbed.slice(index + trimmed.length);
      index = scrubbed.toLowerCase().indexOf(trimmed.toLowerCase());
    }
  }
  return scrubbed;
}
