import { createServer, IncomingMessage, ServerResponse } from "node:http";
import { timingSafeEqual } from "node:crypto";
import { cpus } from "node:os";

import { execute } from "./execute";
import { supportedLanguages } from "./languages";
import { BadRequest, Busy, ExecutionRequest } from "./types";

const PORT = Number(process.env.PORT ?? 8080);
const TOKEN = process.env.EXECUTOR_TOKEN ?? "";
const DEFAULT_CONCURRENCY = Math.max(2, Math.min(cpus().length, 8));
const MAX_CONCURRENCY = Number(
  process.env.MAX_CONCURRENCY ?? DEFAULT_CONCURRENCY,
);
const MAX_BODY_BYTES = 2 * 1024 * 1024;
const MAX_QUEUE = Number(process.env.MAX_QUEUE ?? 256);
const QUEUE_WAIT_TIMEOUT_MS = Number(
  process.env.QUEUE_WAIT_TIMEOUT_MS ?? 45_000,
);

if (!TOKEN) {
  console.error(
    "EXECUTOR_TOKEN is not set. Refusing to start an executor that would run untrusted code unauthenticated.",
  );
  process.exit(1);
}

interface Waiter {
  admit: () => void;
  reject: (error: Error) => void;
}

let running = 0;
let waiting: Waiter[] = [];

function retryAfterSeconds(): number {
  const perSlot = Math.ceil(waiting.length / Math.max(1, MAX_CONCURRENCY));
  return Math.min(30, Math.max(2, perSlot * 2));
}

async function withSlot<T>(
  work: () => Promise<T>,
  signal?: AbortSignal,
): Promise<T> {
  if (running >= MAX_CONCURRENCY) {
    if (waiting.length >= MAX_QUEUE) {
      throw new Busy(
        "The executor is at capacity. Retry shortly.",
        retryAfterSeconds(),
      );
    }

    if (signal?.aborted) {
      throw new Busy("The client went away.", retryAfterSeconds());
    }

    await new Promise<void>((resolve, reject) => {
      const settle = (finish: () => void) => {
        clearTimeout(timer);
        signal?.removeEventListener("abort", onAbort);
        finish();
      };
      const waiter: Waiter = {
        admit: () => settle(resolve),
        reject: (error) => settle(() => reject(error)),
      };
      const drop = (error: Error) => {
        waiting = waiting.filter((entry) => entry !== waiter);
        settle(() => reject(error));
      };
      const onAbort = () =>
        drop(new Busy("The client went away.", retryAfterSeconds()));
      const timer = setTimeout(
        () =>
          drop(
            new Busy(
              "Timed out waiting for an execution slot.",
              retryAfterSeconds(),
            ),
          ),
        QUEUE_WAIT_TIMEOUT_MS,
      );
      signal?.addEventListener("abort", onAbort, { once: true });
      waiting.push(waiter);
    });
  }

  running += 1;
  try {
    return await work();
  } finally {
    running -= 1;
    const next = waiting.shift();
    if (next) next.admit();
  }
}

function authorised(request: IncomingMessage): boolean {
  const header = request.headers.authorization ?? "";
  const presented = header.startsWith("Bearer ") ? header.slice(7) : "";
  const a = Buffer.from(presented);
  const b = Buffer.from(TOKEN);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

function send(
  response: ServerResponse,
  status: number,
  payload: unknown,
): void {
  const body = JSON.stringify(payload);
  response.writeHead(status, {
    "Content-Type": "application/json",
    "Content-Length": Buffer.byteLength(body),
  });
  response.end(body);
}

function readBody(request: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let body = "";
    let size = 0;
    request.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new BadRequest("Request body is too large"));
        request.destroy();
        return;
      }
      body += chunk.toString("utf8");
    });
    request.on("end", () => resolve(body));
    request.on("error", reject);
  });
}

const server = createServer((request, response) => {
  void (async () => {
    const url = request.url ?? "/";

    if (request.method === "GET" && (url === "/health" || url === "/")) {
      send(response, 200, {
        status: "ok",
        running,
        queued: waiting.length,
        maxConcurrency: MAX_CONCURRENCY,
        maxQueue: MAX_QUEUE,
        saturated: running >= MAX_CONCURRENCY && waiting.length >= MAX_QUEUE,
      });
      return;
    }

    if (request.method === "GET" && url === "/languages") {
      if (!authorised(request)) {
        send(response, 401, { message: "Unauthorised" });
        return;
      }
      send(response, 200, supportedLanguages());
      return;
    }

    if (request.method === "POST" && url === "/executions") {
      if (!authorised(request)) {
        send(response, 401, { message: "Unauthorised" });
        return;
      }

      const gone = new AbortController();
      response.on("close", () => {
        if (!response.writableFinished) gone.abort();
      });

      try {
        const raw = await readBody(request);
        let parsed: ExecutionRequest;
        try {
          parsed = JSON.parse(raw) as ExecutionRequest;
        } catch {
          throw new BadRequest("Body must be valid JSON");
        }

        const result = await withSlot(() => execute(parsed), gone.signal);
        send(response, 200, result);
      } catch (error) {
        if (response.writableFinished || response.destroyed) return;
        if (error instanceof Busy) {
          response.setHeader("Retry-After", String(error.retryAfterSeconds));
          send(response, 429, {
            message: error.message,
            retryAfterSeconds: error.retryAfterSeconds,
          });
          return;
        }
        if (error instanceof BadRequest) {
          send(response, 400, { message: error.message });
          return;
        }
        console.error("Execution failed:", error);
        send(response, 500, { message: "The executor could not run that" });
      }
      return;
    }

    send(response, 404, { message: "Not found" });
  })();
});

server.listen(PORT, "::", () => {
  const address = server.address();
  const bound =
    typeof address === "object" && address !== null
      ? `${address.address}:${address.port} (${address.family})`
      : String(address);
  console.log(
    `groEdu executor listening on ${bound} (concurrency ${MAX_CONCURRENCY})`,
  );
});

const shutdown = () => {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 10_000).unref();
};
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
