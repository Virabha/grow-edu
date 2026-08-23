import { createServer, IncomingMessage, ServerResponse } from "node:http";
import { timingSafeEqual } from "node:crypto";

import { execute } from "./execute";
import { supportedLanguages } from "./languages";
import { BadRequest, ExecutionRequest } from "./types";

const PORT = Number(process.env.PORT ?? 8080);
const TOKEN = process.env.EXECUTOR_TOKEN ?? "";
const MAX_CONCURRENCY = Number(process.env.MAX_CONCURRENCY ?? 2);
const MAX_BODY_BYTES = 2 * 1024 * 1024;
const MAX_QUEUE = Number(process.env.MAX_QUEUE ?? 64);

if (!TOKEN) {
  console.error(
    "EXECUTOR_TOKEN is not set. Refusing to start an executor that would run untrusted code unauthenticated.",
  );
  process.exit(1);
}

let running = 0;
const waiting: (() => void)[] = [];

async function withSlot<T>(work: () => Promise<T>): Promise<T> {
  if (running >= MAX_CONCURRENCY) {
    if (waiting.length >= MAX_QUEUE) {
      throw new BadRequest("The executor is busy. Retry in a moment.");
    }
    await new Promise<void>((resolve) => waiting.push(resolve));
  }
  running += 1;
  try {
    return await work();
  } finally {
    running -= 1;
    const next = waiting.shift();
    if (next) next();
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

      try {
        const raw = await readBody(request);
        let parsed: ExecutionRequest;
        try {
          parsed = JSON.parse(raw) as ExecutionRequest;
        } catch {
          throw new BadRequest("Body must be valid JSON");
        }

        const result = await withSlot(() => execute(parsed));
        send(response, 200, result);
      } catch (error) {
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

server.listen(PORT, () => {
  console.log(
    `groEdu executor listening on ${PORT} (concurrency ${MAX_CONCURRENCY})`,
  );
});

const shutdown = () => {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 10_000).unref();
};
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
