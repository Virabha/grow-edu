import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from "@nestjs/common";

import { AppConfigService } from "../../config";
import {
  ExecutionProvider,
  ExecutionRequest,
  ExecutionResult,
  ExecutionCaseOutcome,
  ExecutorBusyError,
  ProviderOutcome,
} from "./execution-provider";
import { judge0LanguageFor } from "./judge0-languages";

const IN_QUEUE = 1;
const PROCESSING = 2;

const STATUS_TO_OUTCOME: Record<number, ProviderOutcome> = {
  3: "OK",
  4: "WRONG_OUTPUT",
  5: "TIMEOUT",
  6: "COMPILE_FAILURE",
  7: "RUNTIME_FAULT",
  8: "RUNTIME_FAULT",
  9: "RUNTIME_FAULT",
  10: "RUNTIME_FAULT",
  11: "RUNTIME_FAULT",
  12: "RUNTIME_FAULT",
  13: "RUNTIME_FAULT",
  14: "RUNTIME_FAULT",
};

const POLL_INTERVAL_MS = 400;
const POLL_OVERHEAD_MS = 20_000;
const MAX_POLL_WINDOW_MS = 120_000;
const BATCH_SIZE = 20;

export function chunk<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size));
  }
  return chunks;
}

interface Judge0Submission {
  token: string;
  stdout: string | null;
  stderr: string | null;
  compile_output: string | null;
  message: string | null;
  status_id: number;
  time: string | null;
  memory: number | null;
}

export function decodeField(value: string | null): string {
  if (!value) return "";
  return Buffer.from(value, "base64").toString("utf8");
}

export function outcomeFor(
  submission: Judge0Submission,
  memoryLimitKb: number,
): ProviderOutcome {
  const mapped = STATUS_TO_OUTCOME[submission.status_id];
  if (!mapped) return "RUNTIME_FAULT";
  if (mapped !== "RUNTIME_FAULT") return mapped;
  const used = submission.memory ?? 0;
  if (memoryLimitKb > 0 && used >= memoryLimitKb * 0.98) {
    return "OUT_OF_MEMORY";
  }
  return "RUNTIME_FAULT";
}

export function messageFor(submission: Judge0Submission): string {
  const compile = decodeField(submission.compile_output);
  if (compile.trim()) return compile;
  const stderr = decodeField(submission.stderr);
  if (stderr.trim()) return stderr;
  return decodeField(submission.message);
}

@Injectable()
export class Judge0ExecutionProvider implements ExecutionProvider {
  private readonly logger = new Logger(Judge0ExecutionProvider.name);

  constructor(private readonly config: AppConfigService) {}

  async execute(request: ExecutionRequest): Promise<ExecutionResult> {
    const baseUrl = (this.config.codeExecutionUrl ?? "").replace(/\/$/, "");
    if (!baseUrl) {
      throw new ServiceUnavailableException(
        "Running code is not available: no execution service is configured. Front-end problems, which run in the browser, are unaffected.",
      );
    }

    const language = judge0LanguageFor(request.language);
    if (!language) {
      throw new ServiceUnavailableException(
        `The execution service does not support ${request.language}`,
      );
    }

    const memoryLimitKb = request.memoryLimitMb * 1024;
    const ordered = [...request.cases].sort((a, b) => a.ordinal - b.ordinal);

    const tokens = await this.submitBatch(
      baseUrl,
      language.judge0Id,
      request,
      ordered,
      memoryLimitKb,
    );
    const submissions = await this.awaitBatch(baseUrl, tokens, request);

    const cases: ExecutionCaseOutcome[] = ordered.map((testCase, index) => {
      const submission = submissions[index];
      if (!submission) {
        return {
          ordinal: testCase.ordinal,
          outcome: "RUNTIME_FAULT",
          actualOutput: "",
          runtimeMs: 0,
          memoryKb: 0,
          message: "The execution service did not return a result for this case",
        };
      }
      return {
        ordinal: testCase.ordinal,
        outcome: outcomeFor(submission, memoryLimitKb),
        actualOutput: decodeField(submission.stdout),
        runtimeMs: Math.round(Number(submission.time ?? 0) * 1000),
        memoryKb: submission.memory ?? 0,
        message: messageFor(submission),
      };
    });

    return { reference: tokens.join(","), cases };
  }

  private headers(): Record<string, string> {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    const token = this.config.codeExecutionToken;
    if (token) headers["X-Auth-Token"] = token;
    return headers;
  }

  private async submitBatch(
    baseUrl: string,
    languageId: number,
    request: ExecutionRequest,
    ordered: ExecutionRequest["cases"],
    memoryLimitKb: number,
  ): Promise<string[]> {
    const tokens: string[] = [];
    for (const group of chunk([...ordered], BATCH_SIZE)) {
      tokens.push(
        ...(await this.submitChunk(
          baseUrl,
          languageId,
          request,
          group,
          memoryLimitKb,
        )),
      );
    }
    return tokens;
  }

  private async submitChunk(
    baseUrl: string,
    languageId: number,
    request: ExecutionRequest,
    ordered: ExecutionRequest["cases"],
    memoryLimitKb: number,
  ): Promise<string[]> {
    const body = {
      submissions: ordered.map((testCase) => ({
        language_id: languageId,
        source_code: Buffer.from(request.sourceCode, "utf8").toString("base64"),
        stdin: Buffer.from(testCase.input, "utf8").toString("base64"),
        expected_output: Buffer.from(testCase.expectedOutput, "utf8").toString(
          "base64",
        ),
        cpu_time_limit: request.timeLimitMs / 1000,
        wall_time_limit: Math.min((request.timeLimitMs / 1000) * 3 + 5, 20),
        memory_limit: memoryLimitKb,
      })),
    };

    const response = await fetch(
      `${baseUrl}/submissions/batch?base64_encoded=true`,
      { method: "POST", headers: this.headers(), body: JSON.stringify(body) },
    );

    if (response.status === 429 || response.status === 503) {
      const header = Number(response.headers.get("retry-after"));
      throw new ExecutorBusyError(
        "Judge0 is at capacity",
        Number.isFinite(header) && header > 0 ? header : 5,
      );
    }

    if (!response.ok) {
      const text = await response.text();
      throw new Error(
        `Judge0 rejected the batch (${response.status}): ${text.slice(0, 300)}`,
      );
    }

    const created = (await response.json()) as { token?: string; error?: string }[];
    const tokens = created.map((entry) => entry.token ?? "");
    if (tokens.some((token) => !token)) {
      const problem = created.find((entry) => !entry.token);
      throw new Error(
        `Judge0 did not accept every case: ${JSON.stringify(problem).slice(0, 300)}`,
      );
    }
    return tokens;
  }

  private async awaitBatch(
    baseUrl: string,
    tokens: string[],
    request: ExecutionRequest,
  ): Promise<Judge0Submission[]> {
    const budget = Math.min(
      tokens.length * request.timeLimitMs * 4 + POLL_OVERHEAD_MS,
      MAX_POLL_WINDOW_MS,
    );
    const deadline = Date.now() + budget;
    const groups = chunk(tokens, BATCH_SIZE);

    for (;;) {
      const collected: Judge0Submission[] = [];
      for (const group of groups) {
        collected.push(...(await this.pollChunk(baseUrl, group)));
      }
      const settled = collected.every(
        (submission) =>
          submission.status_id !== IN_QUEUE &&
          submission.status_id !== PROCESSING,
      );
      if (settled && collected.length === tokens.length) {
        return collected;
      }
      if (Date.now() > deadline) {
        this.logger.error(
          `Judge0 did not settle ${tokens.length} case(s) within ${budget}ms`,
        );
        throw new Error("The execution service took too long to answer");
      }
      await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
    }
  }

  private async pollChunk(
    baseUrl: string,
    tokens: string[],
  ): Promise<Judge0Submission[]> {
    const query = new URLSearchParams({
      tokens: tokens.join(","),
      base64_encoded: "true",
      fields:
        "token,stdout,stderr,compile_output,message,status_id,time,memory",
    });
    const response = await fetch(
      `${baseUrl}/submissions/batch?${query.toString()}`,
      { headers: this.headers() },
    );
    if (!response.ok) {
      const text = await response.text();
      throw new Error(
        `Judge0 could not be polled (${response.status}): ${text.slice(0, 300)}`,
      );
    }
    const payload = (await response.json()) as {
      submissions: Judge0Submission[];
    };
    return payload.submissions ?? [];
  }
}
