import {
  ExecutionRequest,
  ExecutorBusyError,
  budgetMsFor,
  isRetryable,
} from "./execution-provider";
import { backoffMs } from "../runs/run.service";

function request(over: Partial<ExecutionRequest> = {}): ExecutionRequest {
  return {
    language: "python",
    sourceCode: "print(1)",
    timeLimitMs: 2000,
    memoryLimitMb: 256,
    cases: [{ ordinal: 1, input: "", expectedOutput: "" }],
    ...over,
  };
}

describe("deciding what is worth retrying", () => {
  it("retries a busy executor", () => {
    expect(isRetryable(new ExecutorBusyError("at capacity", 5))).toBe(true);
  });

  it("retries a timed-out or aborted request", () => {
    const aborted = new Error("aborted");
    aborted.name = "AbortError";
    const timedOut = new Error("timed out");
    timedOut.name = "TimeoutError";
    expect(isRetryable(aborted)).toBe(true);
    expect(isRetryable(timedOut)).toBe(true);
  });

  it("retries a transport failure", () => {
    for (const message of [
      "fetch failed",
      "connect ECONNREFUSED 10.0.0.1:8080",
      "socket hang up",
      "read ECONNRESET",
      "getaddrinfo EAI_AGAIN executor.railway.internal",
    ]) {
      expect(isRetryable(new Error(message))).toBe(true);
    }
  });

  it("does not retry a genuine failure", () => {
    expect(isRetryable(new Error("Unsupported language: cobol"))).toBe(false);
    expect(
      isRetryable(new Error("Code execution failed (400): bad payload")),
    ).toBe(false);
    expect(isRetryable("not an error")).toBe(false);
  });
});

describe("backoff between attempts", () => {
  it("grows exponentially", () => {
    expect(backoffMs(1)).toBe(3_000);
    expect(backoffMs(2)).toBe(6_000);
    expect(backoffMs(3)).toBe(12_000);
    expect(backoffMs(4)).toBe(24_000);
  });

  it("is capped so a run never parks for minutes", () => {
    expect(backoffMs(20)).toBe(60_000);
  });

  it("honours the executor's Retry-After when it gives one", () => {
    expect(backoffMs(1, 9)).toBe(9_000);
  });

  it("still caps a hostile Retry-After", () => {
    expect(backoffMs(1, 6_000)).toBe(60_000);
  });
});

describe("the per-request time budget", () => {
  it("scales with the number of cases", () => {
    const one = budgetMsFor(request());
    const twenty = budgetMsFor(request({ cases: Array.from({ length: 20 }, (_, i) => ({ ordinal: i + 1, input: "", expectedOutput: "" })) }));
    expect(twenty).toBeGreaterThan(one);
  });

  it("leaves room for the executor's own per-case overhead", () => {
    expect(budgetMsFor(request())).toBeGreaterThan(2000);
  });

  it("is capped so one run cannot wedge the drain forever", () => {
    const huge = request({
      timeLimitMs: 30_000,
      cases: Array.from({ length: 200 }, (_, i) => ({
        ordinal: i + 1,
        input: "",
        expectedOutput: "",
      })),
    });
    expect(budgetMsFor(huge)).toBe(300_000);
  });
});
