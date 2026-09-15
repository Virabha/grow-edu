import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { normaliseOutput, outputMatches } from "../src/compare";
import { classify } from "../src/execute";
import { languageFor, supportedLanguages } from "../src/languages";
import { execute } from "../src/execute";
import { BadRequest, ExecutionRequest } from "../src/types";
import type { SandboxOutcome } from "../src/sandbox";

function sandbox(over: Partial<SandboxOutcome> = {}): SandboxOutcome {
  return {
    stdout: "",
    stderr: "",
    exitCode: 0,
    signal: null,
    timedOut: false,
    outputTruncated: false,
    wallMs: 10,
    maxRssKb: 5_000,
    ...over,
  };
}

function request(over: Partial<ExecutionRequest> = {}): ExecutionRequest {
  return {
    language: "python",
    sourceCode: "print(input())",
    timeLimitMs: 5_000,
    memoryLimitMb: 256,
    cases: [{ ordinal: 1, input: "hello", expectedOutput: "hello" }],
    ...over,
  };
}

describe("output comparison", () => {
  it("ignores trailing whitespace on each line", () => {
    assert.equal(outputMatches("42   \n", "42"), true);
    assert.equal(outputMatches("a \nb\t\n", "a\nb"), true);
  });

  it("ignores trailing newlines", () => {
    assert.equal(outputMatches("7\n\n\n", "7"), true);
  });

  it("normalises windows line endings", () => {
    assert.equal(outputMatches("1\r\n2\r\n", "1\n2"), true);
  });

  it("does not ignore leading whitespace", () => {
    assert.equal(outputMatches("  42", "42"), false);
  });

  it("does not treat different content as equal", () => {
    assert.equal(outputMatches("42", "43"), false);
    assert.equal(outputMatches("", "0"), false);
  });

  it("collapses nothing in the middle of the output", () => {
    assert.equal(normaliseOutput("a\n\nb"), "a\n\nb");
  });
});

describe("classifying a finished process", () => {
  it("returns null when the program exited cleanly", () => {
    assert.equal(classify(sandbox(), 256), null);
  });

  it("reports a wall-clock kill as a timeout", () => {
    assert.equal(classify(sandbox({ timedOut: true }), 256), "TIMEOUT");
  });

  it("reports a CPU-limit signal as a timeout", () => {
    assert.equal(
      classify(sandbox({ signal: "SIGXCPU", exitCode: null }), 256),
      "TIMEOUT",
    );
  });

  it("reads the 128+SIGXCPU exit code as a timeout, not a crash", () => {
    assert.equal(classify(sandbox({ exitCode: 152 }), 256), "TIMEOUT");
  });

  it("reads the 128+SIGKILL exit code at the memory ceiling as out of memory", () => {
    assert.equal(
      classify(sandbox({ exitCode: 137, maxRssKb: 256 * 1024 }), 256),
      "OUT_OF_MEMORY",
    );
  });

  it("still treats a segfault exit code as a runtime fault", () => {
    assert.equal(classify(sandbox({ exitCode: 139 }), 256), "RUNTIME_FAULT");
  });

  it("reads a kill at the memory ceiling as running out of memory", () => {
    assert.equal(
      classify(
        sandbox({ signal: "SIGKILL", exitCode: null, maxRssKb: 256 * 1024 }),
        256,
      ),
      "OUT_OF_MEMORY",
    );
  });

  it("reads a non-zero exit at the memory ceiling as running out of memory", () => {
    assert.equal(
      classify(sandbox({ exitCode: 1, maxRssKb: 255_000 }), 256),
      "OUT_OF_MEMORY",
    );
  });

  it("recognises a runtime out-of-memory message under the ceiling", () => {
    assert.equal(
      classify(
        sandbox({ exitCode: 1, stderr: "java.lang.OutOfMemoryError: heap" }),
        256,
      ),
      "OUT_OF_MEMORY",
    );
  });

  it("reports an ordinary crash as a runtime fault", () => {
    assert.equal(
      classify(sandbox({ exitCode: 1, stderr: "Traceback..." }), 256),
      "RUNTIME_FAULT",
    );
  });
});

describe("the language registry", () => {
  it("covers the keys the platform advertises by default", () => {
    for (const key of ["python", "javascript", "typescript", "java", "cpp", "go"]) {
      assert.ok(languageFor(key), `${key} should be supported`);
    }
  });

  it("is case insensitive", () => {
    assert.ok(languageFor("Python"));
  });

  it("does not resolve something it cannot run", () => {
    assert.equal(languageFor("brainfuck"), undefined);
  });

  it("gives every compiled language a compile step", () => {
    for (const key of ["java", "cpp", "c", "go", "typescript", "rust", "csharp"]) {
      assert.ok(languageFor(key)?.compile, `${key} should compile`);
    }
  });

  it("never uses ulimit -v for runtimes that reserve address space", () => {
    for (const key of ["java", "go", "javascript", "csharp"]) {
      assert.notEqual(languageFor(key)?.memory, "ULIMIT_AS");
    }
  });

  it("lists itself for the /languages endpoint", () => {
    assert.ok(supportedLanguages().length >= 12);
  });
});

describe("request validation", () => {
  const rejects = async (over: Partial<ExecutionRequest>, match: RegExp) => {
    await assert.rejects(() => execute(request(over)), (error: unknown) => {
      assert.ok(error instanceof BadRequest);
      assert.match((error as Error).message, match);
      return true;
    });
  };

  it("rejects an unsupported language", async () => {
    await rejects({ language: "cobol" }, /Unsupported language/);
  });

  it("rejects a missing language", async () => {
    await rejects({ language: "" }, /language is required/);
  });

  it("rejects an empty case list", async () => {
    await rejects({ cases: [] }, /at least one test case/);
  });

  it("rejects more cases than it will run", async () => {
    const many = Array.from({ length: 201 }, (_, i) => ({
      ordinal: i + 1,
      input: "",
      expectedOutput: "",
    }));
    await rejects({ cases: many }, /at most 200/);
  });

  it("rejects a source file that is too large", async () => {
    await rejects({ sourceCode: "x".repeat(600_000) }, /too large/);
  });

  it("rejects a non-positive time limit", async () => {
    await rejects({ timeLimitMs: 0 }, /timeLimitMs/);
  });

  it("rejects a non-positive memory limit", async () => {
    await rejects({ memoryLimitMb: -1 }, /memoryLimitMb/);
  });
});
