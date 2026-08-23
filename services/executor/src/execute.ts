import { randomUUID } from "node:crypto";
import { chmod, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { outputMatches } from "./compare";
import { languageFor } from "./languages";
import { runSandboxed, SandboxOutcome } from "./sandbox";
import {
  BadRequest,
  ExecutionCaseOutcome,
  ExecutionRequest,
  ExecutionResult,
  ProviderOutcome,
} from "./types";

const MAX_OUTPUT_BYTES = 256 * 1024;
const COMPILE_TIMEOUT_MS = 20_000;
const COMPILE_MEMORY_MB = 1024;
const MAX_CASES = 200;
const MAX_SOURCE_BYTES = 512 * 1024;

const EXIT_SIGXCPU = 128 + 24;
const EXIT_SIGKILL = 128 + 9;

export function classify(
  outcome: SandboxOutcome,
  memoryLimitMb: number,
): ProviderOutcome | null {
  if (outcome.timedOut) return "TIMEOUT";

  const nearMemoryCeiling = outcome.maxRssKb >= memoryLimitMb * 1024 * 0.95;

  if (outcome.signal === "SIGXCPU" || outcome.exitCode === EXIT_SIGXCPU) {
    return "TIMEOUT";
  }
  if (outcome.signal === "SIGKILL" || outcome.exitCode === EXIT_SIGKILL) {
    return nearMemoryCeiling ? "OUT_OF_MEMORY" : "TIMEOUT";
  }
  if (outcome.exitCode !== 0) {
    if (outcome.maxRssKb >= memoryLimitMb * 1024 * 0.95) return "OUT_OF_MEMORY";
    if (/out of memory|OutOfMemoryError|MemoryError|bad_alloc/i.test(outcome.stderr)) {
      return "OUT_OF_MEMORY";
    }
    return "RUNTIME_FAULT";
  }
  return null;
}

function validate(request: ExecutionRequest): void {
  if (typeof request?.language !== "string" || request.language.length === 0) {
    throw new BadRequest("language is required");
  }
  if (typeof request.sourceCode !== "string") {
    throw new BadRequest("sourceCode is required");
  }
  if (Buffer.byteLength(request.sourceCode, "utf8") > MAX_SOURCE_BYTES) {
    throw new BadRequest("sourceCode is too large");
  }
  if (!Array.isArray(request.cases) || request.cases.length === 0) {
    throw new BadRequest("at least one test case is required");
  }
  if (request.cases.length > MAX_CASES) {
    throw new BadRequest(`at most ${MAX_CASES} test cases are allowed`);
  }
  if (!Number.isFinite(request.timeLimitMs) || request.timeLimitMs <= 0) {
    throw new BadRequest("timeLimitMs must be a positive number");
  }
  if (!Number.isFinite(request.memoryLimitMb) || request.memoryLimitMb <= 0) {
    throw new BadRequest("memoryLimitMb must be a positive number");
  }
}

export async function execute(
  request: ExecutionRequest,
): Promise<ExecutionResult> {
  validate(request);

  const spec = languageFor(request.language);
  if (!spec) {
    throw new BadRequest(`Unsupported language: ${request.language}`);
  }

  const reference = randomUUID();
  const timeLimitMs = Math.min(request.timeLimitMs, 30_000);
  const memoryLimitMb = Math.min(request.memoryLimitMb, 1024);
  const box = await mkdtemp(join(tmpdir(), "groedu-box-"));

  try {
    await chmod(box, 0o777);
    await writeFile(join(box, spec.sourceFile), request.sourceCode, "utf8");
    await chmod(join(box, spec.sourceFile), 0o644);

    if (spec.compile) {
      const compiled = await runSandboxed({
        cwd: box,
        command: spec.compile(COMPILE_MEMORY_MB),
        stdin: "",
        wallTimeoutMs: COMPILE_TIMEOUT_MS,
        cpuTimeoutSec: COMPILE_TIMEOUT_MS / 1000,
        memoryMb: COMPILE_MEMORY_MB,
        memoryStrategy: "MEASURE_ONLY",
        processLimit: 256,
        maxOutputBytes: MAX_OUTPUT_BYTES,
      });

      if (compiled.exitCode !== 0 || compiled.timedOut) {
        const message = compiled.timedOut
          ? "Compilation timed out"
          : (compiled.stderr || compiled.stdout || "Compilation failed").slice(
              0,
              8_000,
            );
        return {
          reference,
          cases: request.cases.map((testCase) => ({
            ordinal: testCase.ordinal,
            outcome: "COMPILE_FAILURE" as const,
            actualOutput: "",
            runtimeMs: 0,
            memoryKb: 0,
            message,
          })),
        };
      }
    }

    const cases: ExecutionCaseOutcome[] = [];

    for (const testCase of request.cases) {
      const result = await runSandboxed({
        cwd: box,
        command: spec.run(memoryLimitMb),
        stdin: testCase.input ?? "",
        wallTimeoutMs: timeLimitMs + 2_000,
        cpuTimeoutSec: timeLimitMs / 1000 + 1,
        memoryMb: memoryLimitMb,
        memoryStrategy: spec.memory,
        processLimit: spec.processLimit,
        maxOutputBytes: MAX_OUTPUT_BYTES,
      });

      const fault = classify(result, memoryLimitMb);
      const outcome: ProviderOutcome = fault
        ? fault
        : outputMatches(result.stdout, testCase.expectedOutput ?? "")
          ? "OK"
          : "WRONG_OUTPUT";

      let message = "";
      if (fault === "RUNTIME_FAULT") message = result.stderr.slice(0, 4_000);
      if (result.outputTruncated) {
        message = `${message}\n[output truncated]`.trim();
      }

      cases.push({
        ordinal: testCase.ordinal,
        outcome,
        actualOutput: result.stdout,
        runtimeMs: result.wallMs,
        memoryKb: result.maxRssKb,
        message,
      });
    }

    return { reference, cases };
  } finally {
    await rm(box, { recursive: true, force: true }).catch(() => undefined);
  }
}
