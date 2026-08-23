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

export class BadRequest extends Error {}

export class Busy extends Error {
  constructor(
    message: string,
    readonly retryAfterSeconds: number,
  ) {
    super(message);
  }
}
