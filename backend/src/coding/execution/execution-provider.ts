import { Injectable, ServiceUnavailableException } from "@nestjs/common";

import { AppConfigService } from "../../config";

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
    const response = await fetch(`${baseUrl.replace(/\/$/, "")}/executions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.config.codeExecutionToken ?? ""}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(request),
    });
    if (!response.ok) {
      const body = await response.text();
      throw new Error(
        `Code execution failed (${response.status}): ${body.slice(0, 200)}`,
      );
    }
    return response.json() as Promise<ExecutionResult>;
  }
}
