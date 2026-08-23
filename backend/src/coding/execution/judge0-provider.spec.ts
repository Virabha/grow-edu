import { ServiceUnavailableException } from "@nestjs/common";

import { AppConfigService } from "../../config";
import { ExecutionRequest } from "./execution-provider";
import {
  Judge0ExecutionProvider,
  decodeField,
  messageFor,
  outcomeFor,
} from "./judge0-provider";
import { judge0LanguageFor } from "./judge0-languages";

const b64 = (value: string) => Buffer.from(value, "utf8").toString("base64");

function configWith(
  url: string | undefined,
  token = "secret-token",
): AppConfigService {
  return {
    codeExecutionUrl: url,
    codeExecutionToken: token,
    codeExecutionProvider: "judge0",
  } as unknown as AppConfigService;
}

function request(overrides: Partial<ExecutionRequest> = {}): ExecutionRequest {
  return {
    language: "python",
    sourceCode: "print(input())",
    timeLimitMs: 2000,
    memoryLimitMb: 256,
    cases: [
      { ordinal: 1, input: "hello", expectedOutput: "hello" },
      { ordinal: 2, input: "world", expectedOutput: "world" },
    ],
    ...overrides,
  };
}

function submission(over: Record<string, unknown> = {}) {
  return {
    token: "t",
    stdout: null,
    stderr: null,
    compile_output: null,
    message: null,
    status_id: 3,
    time: "0.01",
    memory: 3000,
    ...over,
  };
}

describe("judge0 language registry", () => {
  it("maps the languages the settings default advertises", () => {
    for (const key of ["python", "javascript", "typescript", "java", "cpp", "go"]) {
      expect(judge0LanguageFor(key)).toBeDefined();
    }
  });

  it("does not resolve a language it cannot run", () => {
    expect(judge0LanguageFor("brainfuck")).toBeUndefined();
  });
});

describe("outcomeFor", () => {
  it("maps accepted and wrong answer", () => {
    expect(outcomeFor(submission({ status_id: 3 }) as never, 262144)).toBe("OK");
    expect(outcomeFor(submission({ status_id: 4 }) as never, 262144)).toBe(
      "WRONG_OUTPUT",
    );
  });

  it("maps the time limit and compile failure", () => {
    expect(outcomeFor(submission({ status_id: 5 }) as never, 262144)).toBe(
      "TIMEOUT",
    );
    expect(outcomeFor(submission({ status_id: 6 }) as never, 262144)).toBe(
      "COMPILE_FAILURE",
    );
  });

  it("reads a runtime fault at the memory ceiling as running out of memory", () => {
    const atCeiling = submission({ status_id: 11, memory: 262144 });
    expect(outcomeFor(atCeiling as never, 262144)).toBe("OUT_OF_MEMORY");
  });

  it("leaves a runtime fault well under the ceiling as a runtime fault", () => {
    const modest = submission({ status_id: 11, memory: 4000 });
    expect(outcomeFor(modest as never, 262144)).toBe("RUNTIME_FAULT");
  });

  it("treats an unknown status as a runtime fault rather than a pass", () => {
    expect(outcomeFor(submission({ status_id: 99 }) as never, 262144)).toBe(
      "RUNTIME_FAULT",
    );
  });
});

describe("messageFor", () => {
  it("prefers compiler output, then stderr", () => {
    expect(
      messageFor(submission({ compile_output: b64("boom.c:1: error") }) as never),
    ).toContain("error");
    expect(
      messageFor(submission({ stderr: b64("Traceback") }) as never),
    ).toContain("Traceback");
  });

  it("decodes nothing into an empty string", () => {
    expect(decodeField(null)).toBe("");
  });
});

describe("Judge0ExecutionProvider", () => {
  const fetchMock = jest.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    global.fetch = fetchMock as unknown as typeof fetch;
  });

  function ok(body: unknown) {
    return {
      ok: true,
      status: 200,
      json: async () => body,
      text: async () => JSON.stringify(body),
    };
  }

  it("refuses to run when no execution service is configured", async () => {
    const provider = new Judge0ExecutionProvider(configWith(undefined));
    await expect(provider.execute(request())).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });

  it("refuses a language Judge0 cannot run", async () => {
    const provider = new Judge0ExecutionProvider(
      configWith("http://judge0:2358"),
    );
    await expect(
      provider.execute(request({ language: "cobol-99" })),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
  });

  it("submits one Judge0 submission per test case, base64 encoded", async () => {
    fetchMock
      .mockResolvedValueOnce(ok([{ token: "aaa" }, { token: "bbb" }]))
      .mockResolvedValueOnce(
        ok({
          submissions: [
            submission({ token: "aaa", stdout: b64("hello\n") }),
            submission({ token: "bbb", stdout: b64("world\n") }),
          ],
        }),
      );

    const provider = new Judge0ExecutionProvider(
      configWith("http://judge0:2358/"),
    );
    const result = await provider.execute(request());

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("http://judge0:2358/submissions/batch?base64_encoded=true");
    expect(init.headers["X-Auth-Token"]).toBe("secret-token");

    const body = JSON.parse(init.body);
    expect(body.submissions).toHaveLength(2);
    expect(body.submissions[0].language_id).toBe(92);
    expect(body.submissions[0].source_code).toBe(b64("print(input())"));
    expect(body.submissions[0].stdin).toBe(b64("hello"));
    expect(body.submissions[0].expected_output).toBe(b64("hello"));
    expect(body.submissions[0].cpu_time_limit).toBe(2);
    expect(body.submissions[0].memory_limit).toBe(262144);

    expect(result.reference).toBe("aaa,bbb");
    expect(result.cases).toEqual([
      expect.objectContaining({ ordinal: 1, outcome: "OK", actualOutput: "hello\n" }),
      expect.objectContaining({ ordinal: 2, outcome: "OK", actualOutput: "world\n" }),
    ]);
  });

  it("keeps polling while a case is still queued", async () => {
    fetchMock
      .mockResolvedValueOnce(ok([{ token: "aaa" }, { token: "bbb" }]))
      .mockResolvedValueOnce(
        ok({
          submissions: [
            submission({ token: "aaa", status_id: 3, stdout: b64("hello\n") }),
            submission({ token: "bbb", status_id: 2 }),
          ],
        }),
      )
      .mockResolvedValueOnce(
        ok({
          submissions: [
            submission({ token: "aaa", status_id: 3, stdout: b64("hello\n") }),
            submission({ token: "bbb", status_id: 4, stdout: b64("nope\n") }),
          ],
        }),
      );

    const provider = new Judge0ExecutionProvider(
      configWith("http://judge0:2358"),
    );
    const result = await provider.execute(request());

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(result.cases[1].outcome).toBe("WRONG_OUTPUT");
    expect(result.cases[1].actualOutput).toBe("nope\n");
  });

  it("preserves the caller's ordinals rather than Judge0's position", async () => {
    fetchMock
      .mockResolvedValueOnce(ok([{ token: "aaa" }, { token: "bbb" }]))
      .mockResolvedValueOnce(
        ok({
          submissions: [
            submission({ token: "aaa", stdout: b64("a") }),
            submission({ token: "bbb", stdout: b64("b") }),
          ],
        }),
      );

    const provider = new Judge0ExecutionProvider(
      configWith("http://judge0:2358"),
    );
    const result = await provider.execute(
      request({
        cases: [
          { ordinal: 7, input: "a", expectedOutput: "a" },
          { ordinal: 9, input: "b", expectedOutput: "b" },
        ],
      }),
    );

    expect(result.cases.map((c) => c.ordinal)).toEqual([7, 9]);
  });

  it("surfaces compiler output on a compile failure", async () => {
    fetchMock
      .mockResolvedValueOnce(ok([{ token: "aaa" }, { token: "bbb" }]))
      .mockResolvedValueOnce(
        ok({
          submissions: [
            submission({
              token: "aaa",
              status_id: 6,
              compile_output: b64("main.cpp:3:1: error: expected ';'"),
            }),
            submission({
              token: "bbb",
              status_id: 6,
              compile_output: b64("main.cpp:3:1: error: expected ';'"),
            }),
          ],
        }),
      );

    const provider = new Judge0ExecutionProvider(
      configWith("http://judge0:2358"),
    );
    const result = await provider.execute(request({ language: "cpp" }));

    expect(result.cases[0].outcome).toBe("COMPILE_FAILURE");
    expect(result.cases[0].message).toContain("expected ';'");
  });

  it("splits a problem with more cases than Judge0's batch ceiling", async () => {
    const cases = Array.from({ length: 25 }, (_, index) => ({
      ordinal: index + 1,
      input: `${index}`,
      expectedOutput: `${index}`,
    }));
    const tokensFor = (from: number, count: number) =>
      Array.from({ length: count }, (_, i) => ({ token: `t${from + i}` }));
    const settled = (from: number, count: number) =>
      Array.from({ length: count }, (_, i) =>
        submission({ token: `t${from + i}`, stdout: b64(`${from + i}`) }),
      );

    fetchMock
      .mockResolvedValueOnce(ok(tokensFor(0, 20)))
      .mockResolvedValueOnce(ok(tokensFor(20, 5)))
      .mockResolvedValueOnce(ok({ submissions: settled(0, 20) }))
      .mockResolvedValueOnce(ok({ submissions: settled(20, 5) }));

    const provider = new Judge0ExecutionProvider(
      configWith("http://judge0:2358"),
    );
    const result = await provider.execute(request({ cases }));

    const firstBody = JSON.parse(fetchMock.mock.calls[0][1].body);
    const secondBody = JSON.parse(fetchMock.mock.calls[1][1].body);
    expect(firstBody.submissions).toHaveLength(20);
    expect(secondBody.submissions).toHaveLength(5);
    expect(result.cases).toHaveLength(25);
    expect(result.cases.map((c) => c.ordinal)).toEqual(
      cases.map((c) => c.ordinal),
    );
    expect(result.cases.every((c) => c.outcome === "OK")).toBe(true);
  });

  it("raises when Judge0 rejects the batch", async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 401,
      text: async () => "Invalid authentication token",
      json: async () => ({}),
    });

    const provider = new Judge0ExecutionProvider(
      configWith("http://judge0:2358"),
    );
    await expect(provider.execute(request())).rejects.toThrow(
      /Judge0 rejected the batch \(401\)/,
    );
  });

  it("raises when Judge0 accepts only some of the cases", async () => {
    fetchMock.mockResolvedValueOnce(
      ok([{ token: "aaa" }, { error: "queue is full" }]),
    );

    const provider = new Judge0ExecutionProvider(
      configWith("http://judge0:2358"),
    );
    await expect(provider.execute(request())).rejects.toThrow(
      /did not accept every case/,
    );
  });
});
