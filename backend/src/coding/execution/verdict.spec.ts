import { ExecutionCaseOutcome, ProviderOutcome } from "./execution-provider";
import {
  judge,
  looksLikeCompilationFailure,
  refineOutcome,
  verdictForOutcome,
} from "./verdict";

function outcomeOf(
  overrides: Partial<ExecutionCaseOutcome> = {},
): ExecutionCaseOutcome {
  return {
    ordinal: 1,
    outcome: "RUNTIME_FAULT",
    actualOutput: "",
    runtimeMs: 12,
    memoryKb: 2048,
    message: "",
    ...overrides,
  };
}

describe("looksLikeCompilationFailure", () => {
  it("treats a python SyntaxError with no traceback as a compilation failure", () => {
    const stderr = [
      '  File "main.py", line 3',
      "    print(",
      "         ^",
      "SyntaxError: '(' was never closed",
    ].join("\n");
    expect(looksLikeCompilationFailure(stderr, "")).toBe(true);
  });

  it("treats a python IndentationError as a compilation failure", () => {
    const stderr = [
      '  File "main.py", line 2',
      "    return 1",
      "IndentationError: unexpected indent",
    ].join("\n");
    expect(looksLikeCompilationFailure(stderr, "")).toBe(true);
  });

  it("leaves a python SyntaxError raised at runtime as a runtime fault", () => {
    const stderr = [
      "Traceback (most recent call last):",
      '  File "main.py", line 4, in <module>',
      "    eval(data)",
      '  File "<string>", line 1',
      "    1 +",
      "SyntaxError: invalid syntax",
    ].join("\n");
    expect(looksLikeCompilationFailure(stderr, "")).toBe(false);
  });

  it("leaves a python runtime error alone", () => {
    const stderr = [
      "Traceback (most recent call last):",
      '  File "main.py", line 5, in <module>',
      "    print(values[9])",
      "IndexError: list index out of range",
    ].join("\n");
    expect(looksLikeCompilationFailure(stderr, "")).toBe(false);
  });

  it("treats a node parse failure as a compilation failure", () => {
    const stderr = [
      "/tmp/groedu-box-abc/main.js:1",
      "const =",
      "      ^",
      "",
      "SyntaxError: Unexpected token '='",
      "    at wrapSafe (node:internal/modules/cjs/loader:1281:20)",
      "    at Module._compile (node:internal/modules/cjs/loader:1321:27)",
    ].join("\n");
    expect(looksLikeCompilationFailure(stderr, "")).toBe(true);
  });

  it("leaves a node JSON.parse SyntaxError as a runtime fault", () => {
    const stderr = [
      "SyntaxError: Unexpected token o in JSON at position 1",
      "    at JSON.parse (<anonymous>)",
      "    at Object.<anonymous> (/tmp/groedu-box-abc/main.js:4:18)",
    ].join("\n");
    expect(looksLikeCompilationFailure(stderr, "")).toBe(false);
  });

  it("treats a ruby syntax error as a compilation failure", () => {
    const stderr =
      "main.rb:2: syntax error, unexpected end-of-input, expecting `end'";
    expect(looksLikeCompilationFailure(stderr, "")).toBe(true);
  });

  it("treats a php parse error as a compilation failure", () => {
    const stderr =
      "PHP Parse error:  syntax error, unexpected token \";\" in /box/main.php on line 4";
    expect(looksLikeCompilationFailure(stderr, "")).toBe(true);
  });

  it("treats a bash syntax error as a compilation failure", () => {
    const stderr =
      "main.sh: line 3: syntax error near unexpected token `done'";
    expect(looksLikeCompilationFailure(stderr, "")).toBe(true);
  });

  it("treats an R parse error as a compilation failure", () => {
    const stderr = "Error: unexpected ')' in \"cat()) \"";
    expect(looksLikeCompilationFailure(stderr, "")).toBe(true);
  });

  it("will not reclassify once the program has produced output", () => {
    const stderr = [
      '  File "main.py", line 3',
      "    print(",
      "SyntaxError: invalid syntax",
    ].join("\n");
    expect(looksLikeCompilationFailure(stderr, "")).toBe(true);
    expect(looksLikeCompilationFailure(stderr, "42\n")).toBe(false);
  });

  it("will not reclassify an empty message", () => {
    expect(looksLikeCompilationFailure("", "")).toBe(false);
    expect(looksLikeCompilationFailure("   \n ", "")).toBe(false);
  });
});

describe("refineOutcome", () => {
  const PYTHON_SYNTAX_STDERR = [
    '  File "main.py", line 1',
    "    def f(:",
    "SyntaxError: invalid syntax",
  ].join("\n");

  it("promotes a syntax-error runtime fault to a compile failure", () => {
    const outcome = outcomeOf({ message: PYTHON_SYNTAX_STDERR });
    expect(refineOutcome(outcome)).toBe<ProviderOutcome>("COMPILE_FAILURE");
  });

  it("leaves a genuine runtime fault untouched", () => {
    const outcome = outcomeOf({
      message: [
        "Traceback (most recent call last):",
        "ZeroDivisionError: division by zero",
      ].join("\n"),
    });
    expect(refineOutcome(outcome)).toBe<ProviderOutcome>("RUNTIME_FAULT");
  });

  it("never rewrites a non-runtime outcome", () => {
    for (const outcome of [
      "OK",
      "WRONG_OUTPUT",
      "TIMEOUT",
      "OUT_OF_MEMORY",
      "COMPILE_FAILURE",
    ] as const) {
      expect(
        refineOutcome(outcomeOf({ outcome, message: PYTHON_SYNTAX_STDERR })),
      ).toBe(outcome);
    }
  });
});

describe("judge", () => {
  it("reports COMPILATION_ERROR, not RUNTIME_ERROR, for a python syntax error", () => {
    const judged = judge([
      outcomeOf({
        ordinal: 1,
        message: [
          '  File "main.py", line 1',
          "    def f(:",
          "SyntaxError: invalid syntax",
        ].join("\n"),
      }),
      outcomeOf({ ordinal: 2, message: "same" }),
    ]);
    expect(judged.verdict).toBe("COMPILATION_ERROR");
    expect(judged.failedOrdinal).toBe(1);
  });

  it("still reports RUNTIME_ERROR for a crash mid-run", () => {
    const judged = judge([
      outcomeOf({ ordinal: 1, outcome: "OK" }),
      outcomeOf({
        ordinal: 2,
        message: [
          "Traceback (most recent call last):",
          "KeyError: 'x'",
        ].join("\n"),
      }),
    ]);
    expect(judged.verdict).toBe("RUNTIME_ERROR");
    expect(judged.failedOrdinal).toBe(2);
  });

  it("maps an unknown provider outcome to an internal error", () => {
    expect(verdictForOutcome("SOMETHING_ELSE")).toBe("INTERNAL_ERROR");
  });

  it("accepts a run where every case passes", () => {
    const judged = judge([
      outcomeOf({ ordinal: 1, outcome: "OK", runtimeMs: 4 }),
      outcomeOf({ ordinal: 2, outcome: "OK", runtimeMs: 9 }),
    ]);
    expect(judged.verdict).toBe("ACCEPTED");
    expect(judged.failedOrdinal).toBeNull();
    expect(judged.runtimeMs).toBe(9);
  });
});
