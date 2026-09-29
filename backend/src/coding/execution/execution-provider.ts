import { IncomingMessage, request as httpRequest } from "node:http";
import { request as httpsRequest } from "node:https";

import { Injectable, ServiceUnavailableException } from "@nestjs/common";

import { AppConfigService } from "../../config";

interface NodeFetchResponse {
  status: number;
  ok: boolean;
  headers: { get(name: string): string | null };
  text(): Promise<string>;
  json<T = unknown>(): Promise<T>;
}

function httpFetch(
  url: string,
  init: { method: string; headers: Record<string, string>; body: string },
  timeoutMs: number,
): Promise<NodeFetchResponse> {
  return new Promise((resolve, reject) => {
    const parsed = new URL(url);
    const fn = parsed.protocol === "https:" ? httpsRequest : httpRequest;
    const req = fn(url, { method: init.method, headers: init.headers });

    const timer = setTimeout(() => {
      const err = new Error("TimeoutError");
      err.name = "TimeoutError";
      req.destroy(err);
    }, timeoutMs);

    req.on("error", (err: Error) => {
      clearTimeout(timer);
      reject(err);
    });

    req.on("response", (res: IncomingMessage) => {
      clearTimeout(timer);
      const status = res.statusCode ?? 0;
      const rawHeaders = res.headers;

      const readBody = (): Promise<string> =>
        new Promise((bodyResolve, bodyReject) => {
          const chunks: Buffer[] = [];
          res.on("data", (chunk: Buffer) => chunks.push(chunk));
          res.on("end", () => bodyResolve(Buffer.concat(chunks).toString("utf8")));
          res.on("error", bodyReject);
        });

      resolve({
        status,
        ok: status >= 200 && status < 300,
        headers: {
          get: (name: string): string | null => {
            const val = rawHeaders[name.toLowerCase()];
            if (!val) return null;
            return Array.isArray(val) ? val[0] : val;
          },
        },
        text: readBody,
        json: async <T = unknown>(): Promise<T> => JSON.parse(await readBody()) as T,
      });
    });

    req.write(init.body);
    req.end();
  });
}

export function httpProbe(
  url: string,
  timeoutMs: number,
): Promise<{ status: number }> {
  return new Promise((resolve, reject) => {
    const parsed = new URL(url);
    const fn = parsed.protocol === "https:" ? httpsRequest : httpRequest;
    const req = fn(url, { method: "GET" });

    const timer = setTimeout(() => {
      const err = new Error("TimeoutError");
      err.name = "TimeoutError";
      req.destroy(err);
    }, timeoutMs);

    req.on("error", (err: Error) => {
      clearTimeout(timer);
      reject(err);
    });

    req.on("response", (res: IncomingMessage) => {
      clearTimeout(timer);
      res.resume();
      resolve({ status: res.statusCode ?? 0 });
    });

    req.end();
  });
}

export const EXECUTION_PROVIDER = "EXECUTION_PROVIDER";

export interface ExecutionCase {
  ordinal: number;
  input: string;
  expectedOutput: string;
}

export interface ExecutionRequest {
  language: string;
  sourceCode: string;
  timeLimitMs: number;
  memoryLimitMb: number;
  cases: ExecutionCase[];
}

export type ProviderOutcome =
  | "OK"
  | "WRONG_OUTPUT"
  | "TIMEOUT"
  | "OUT_OF_MEMORY"
  | "RUNTIME_FAULT"
  | "COMPILE_FAILURE";

export interface ExecutionCaseOutcome {
  ordinal: number;
  outcome: ProviderOutcome;
  actualOutput: string;
  runtimeMs: number;
  memoryKb: number;
  message: string;
}

export interface ExecutionResult {
  reference: string;
  cases: ExecutionCaseOutcome[];
}

export interface ExecutionProvider {
  execute(request: ExecutionRequest): Promise<ExecutionResult>;
}

export class ExecutorBusyError extends Error {
  constructor(
    message: string,
    readonly retryAfterSeconds: number,
  ) {
    super(message);
    this.name = "ExecutorBusyError";
  }
}

export function isRetryable(error: unknown): boolean {
  if (error instanceof ExecutorBusyError) return true;
  if (error instanceof Error) {
    return (
      error.name === "AbortError" ||
      error.name === "TimeoutError" ||
      /ECONNREFUSED|ECONNRESET|ETIMEDOUT|EAI_AGAIN|socket hang up|fetch failed/i.test(
        error.message,
      )
    );
  }
  return false;
}

export function budgetMsFor(request: ExecutionRequest): number {
  const perCase = request.timeLimitMs + 3_000;
  return Math.min(300_000, 30_000 + perCase * Math.max(1, request.cases.length));
}

@Injectable()
export class HttpExecutionProvider implements ExecutionProvider {
  constructor(private readonly config: AppConfigService) {}

  async execute(request: ExecutionRequest): Promise<ExecutionResult> {
    const baseUrl = this.config.codeExecutionUrl ?? "";
    if (!baseUrl) {
      throw new ServiceUnavailableException(
        "Running code is not available: no execution service is configured. Front-end problems, which run in the browser, are unaffected.",
      );
    }
    const response = await httpFetch(
      `${baseUrl.replace(/\/$/, "")}/executions`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.config.codeExecutionToken ?? ""}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(request),
      },
      budgetMsFor(request),
    );

    if (response.status === 429 || response.status === 503) {
      const header = Number(response.headers.get("retry-after"));
      throw new ExecutorBusyError(
        "The execution service is at capacity",
        Number.isFinite(header) && header > 0 ? header : 5,
      );
    }

    if (!response.ok) {
      const body = await response.text();
      throw new Error(
        `Code execution failed (${response.status}): ${body.slice(0, 200)}`,
      );
    }
    return response.json() as Promise<ExecutionResult>;
  }
}
