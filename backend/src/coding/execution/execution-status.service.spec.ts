import { createServer, Server } from "node:http";

import { CacheService } from "../../cache/cache.service";
import { MemoryCacheStore } from "../../cache/memory-cache.store";
import { AppConfigService } from "../../config";
import { ExecutionStatusService } from "./execution-status.service";

interface ConfigShape {
  codeExecutionProvider: "judge0" | "http";
  codeExecutionUrl?: string;
  codeExecutionToken?: string;
}

function build(config: ConfigShape): {
  service: ExecutionStatusService;
  cache: CacheService;
} {
  const cache = new CacheService(new MemoryCacheStore());
  const service = new ExecutionStatusService(
    config as unknown as AppConfigService,
    cache,
  );
  return { service, cache };
}

function listen(handler: (status: number) => number): Promise<{
  server: Server;
  url: string;
}> {
  return new Promise((resolve) => {
    const server = createServer((_req, res) => {
      res.statusCode = handler(200);
      res.end("ok");
    });
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      const port = typeof address === "object" && address !== null ? address.port : 0;
      resolve({ server, url: `http://127.0.0.1:${port}` });
    });
  });
}

describe("ExecutionStatusService", () => {
  let open: Server | null = null;

  afterEach(async () => {
    const server = open;
    if (server !== null) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
      open = null;
    }
  });

  it("reports not configured when no url is set", async () => {
    const { service } = build({ codeExecutionProvider: "http" });

    await expect(service.read()).resolves.toMatchObject({
      provider: "http",
      configured: false,
      reachable: null,
    });
  });

  it("treats a blank url as not configured", async () => {
    const { service } = build({
      codeExecutionProvider: "http",
      codeExecutionUrl: "   ",
    });

    await expect(service.read()).resolves.toMatchObject({ configured: false });
  });

  it("refuses a url with no token rather than calling it unauthenticated", async () => {
    const { service } = build({
      codeExecutionProvider: "http",
      codeExecutionUrl: "http://executor.internal:8080",
    });

    const status = await service.read();
    expect(status.configured).toBe(false);
    expect(status.message).not.toContain("CODE_EXECUTION_TOKEN");
    expect(status.message).not.toContain("executor.internal");
    expect(status.message).not.toContain("backend/.env");
  });

  it("reports reachable when the executor answers its health check", async () => {
    const started = await listen(() => 200);
    open = started.server;

    const { service } = build({
      codeExecutionProvider: "http",
      codeExecutionUrl: started.url,
      codeExecutionToken: "secret",
    });

    await expect(service.read()).resolves.toMatchObject({
      configured: true,
      reachable: true,
    });
  });

  it("reports unreachable when nothing is listening", async () => {
    const { service } = build({
      codeExecutionProvider: "http",
      codeExecutionUrl: "http://127.0.0.1:1",
      codeExecutionToken: "secret",
    });

    const status = await service.read();
    expect(status.configured).toBe(true);
    expect(status.reachable).toBe(false);
    expect(status.message).not.toContain("/health");
    expect(status.message).not.toContain("127.0.0.1");
  });

  it("reports unreachable when the executor is failing", async () => {
    const started = await listen(() => 500);
    open = started.server;

    const { service } = build({
      codeExecutionProvider: "http",
      codeExecutionUrl: started.url,
      codeExecutionToken: "secret",
    });

    await expect(service.read()).resolves.toMatchObject({ reachable: false });
  });

  it("serves a repeat read from cache rather than probing again", async () => {
    let hits = 0;
    const started = await listen(() => {
      hits += 1;
      return 200;
    });
    open = started.server;

    const { service } = build({
      codeExecutionProvider: "http",
      codeExecutionUrl: started.url,
      codeExecutionToken: "secret",
    });

    await service.read();
    await service.read();

    expect(hits).toBe(1);
  });
});
