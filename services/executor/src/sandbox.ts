import { spawn } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { MemoryStrategy } from "./languages";

export interface SandboxOptions {
  cwd: string;
  command: string[];
  stdin: string;
  wallTimeoutMs: number;
  cpuTimeoutSec: number;
  memoryMb: number;
  memoryStrategy: MemoryStrategy;
  processLimit: number;
  maxOutputBytes: number;
}

export interface SandboxOutcome {
  stdout: string;
  stderr: string;
  exitCode: number | null;
  signal: NodeJS.Signals | null;
  timedOut: boolean;
  outputTruncated: boolean;
  wallMs: number;
  maxRssKb: number;
}

const MEM_FILE = ".groedu_mem";

function shellQuote(value: string): string {
  return `'${value.replace(/'/g, `'\\''`)}'`;
}

export async function runSandboxed(
  options: SandboxOptions,
): Promise<SandboxOutcome> {
  const memPath = join(options.cwd, MEM_FILE);

  const limits = [
    `ulimit -t ${Math.max(1, Math.ceil(options.cpuTimeoutSec))}`,
    `ulimit -f 32768`,
    `ulimit -c 0`,
  ];

  if (process.env.EXECUTOR_ENFORCE_NPROC === "true") {
    limits.push(`ulimit -u ${options.processLimit}`);
  }

  if (options.memoryStrategy === "ULIMIT_AS") {
    limits.push(`ulimit -v ${Math.ceil(options.memoryMb * 1024 * 1.25)}`);
  }

  const command = options.command.map(shellQuote).join(" ");
  const runAs = process.env.EXECUTOR_RUN_AS ?? "runner";
  const drop =
    process.getuid?.() === 0
      ? `setpriv --reuid=${runAs} --regid=${runAs} --init-groups --no-new-privs `
      : "";

  const script = [
    "#!/bin/bash",
    ...limits,
    `exec ${drop}/usr/bin/time -q -f '%M' -o ${shellQuote(MEM_FILE)} ${command}`,
    "",
  ].join("\n");

  const scriptPath = join(options.cwd, ".groedu_run.sh");
  await writeFile(scriptPath, script, { mode: 0o755 });

  const startedAt = Date.now();

  return new Promise<SandboxOutcome>((resolve) => {
    const child = spawn("/bin/bash", [".groedu_run.sh"], {
      cwd: options.cwd,
      detached: true,
      env: {
        PATH: process.env.PATH ?? "/usr/local/bin:/usr/bin:/bin",
        HOME: options.cwd,
        LANG: "C.UTF-8",
        TMPDIR: options.cwd,
        GOCACHE: join(options.cwd, ".gocache"),
        GOPATH: join(options.cwd, ".gopath"),
      },
      stdio: ["pipe", "pipe", "pipe"],
    });

    let stdout = "";
    let stderr = "";
    let outputTruncated = false;
    let timedOut = false;
    let settled = false;

    const killTree = (signal: NodeJS.Signals) => {
      try {
        if (child.pid !== undefined) process.kill(-child.pid, signal);
      } catch {
        /* already gone */
      }
    };

    const timer = setTimeout(() => {
      timedOut = true;
      killTree("SIGKILL");
    }, options.wallTimeoutMs);

    const capture = (chunk: Buffer, into: "out" | "err") => {
      const current = into === "out" ? stdout : stderr;
      if (current.length >= options.maxOutputBytes) {
        outputTruncated = true;
        return;
      }
      const room = options.maxOutputBytes - current.length;
      const text = chunk.toString("utf8");
      const slice = text.length > room ? text.slice(0, room) : text;
      if (text.length > room) outputTruncated = true;
      if (into === "out") stdout += slice;
      else stderr += slice;
      if (
        outputTruncated &&
        stdout.length + stderr.length >= options.maxOutputBytes * 2
      ) {
        killTree("SIGKILL");
      }
    };

    child.stdout.on("data", (chunk: Buffer) => capture(chunk, "out"));
    child.stderr.on("data", (chunk: Buffer) => capture(chunk, "err"));

    child.stdin.on("error", () => {
      /* the program may exit without reading stdin */
    });
    child.stdin.end(options.stdin);

    const finish = async (
      exitCode: number | null,
      signal: NodeJS.Signals | null,
    ) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);

      let maxRssKb = 0;
      try {
        const raw = await readFile(memPath, "utf8");
        const last = raw.trim().split("\n").pop() ?? "";
        const parsed = Number.parseInt(last.trim(), 10);
        if (Number.isFinite(parsed)) maxRssKb = parsed;
      } catch {
        /* the program may have been killed before time wrote the file */
      }

      resolve({
        stdout,
        stderr,
        exitCode,
        signal,
        timedOut,
        outputTruncated,
        wallMs: Date.now() - startedAt,
        maxRssKb,
      });
    };

    child.on("error", () => void finish(null, null));
    child.on("close", (code, signal) => void finish(code, signal));
  });
}
