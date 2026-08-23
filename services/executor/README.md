# groEdu code executor

Runs untrusted learner submissions for algorithmic coding problems and returns a
verdict per test case. It speaks the same contract the backend's
`HttpExecutionProvider` already expects, so pointing the backend at it needs no
backend code changes — only environment variables.

## Why this exists rather than Judge0

Judge0 sandboxes with `isolate`, which needs `privileged: true` and cgroup
control. Railway does not grant privileged containers, so Judge0 cannot run
there. This service is the Railway-compatible alternative.

The Judge0 adapter is still in the backend
(`backend/src/coding/execution/judge0-provider.ts`) and is selected with
`CODE_EXECUTION_PROVIDER=judge0` if you ever move to a VPS.

## Deployed

Railway project `diligent-surprise`, service `executor`, no public domain. The
backend reaches it privately:

```
CODE_EXECUTION_PROVIDER=http
CODE_EXECUTION_URL=http://executor.railway.internal:8080
CODE_EXECUTION_TOKEN=<matches the executor's EXECUTOR_TOKEN>
```

## API

`POST /executions` — `Authorization: Bearer $EXECUTOR_TOKEN`

```json
{
  "language": "python",
  "sourceCode": "print(input())",
  "timeLimitMs": 2000,
  "memoryLimitMb": 256,
  "cases": [{ "ordinal": 1, "input": "hi", "expectedOutput": "hi" }]
}
```

Returns `{ reference, cases: [{ ordinal, outcome, actualOutput, runtimeMs, memoryKb, message }] }`
where `outcome` is one of `OK`, `WRONG_OUTPUT`, `TIMEOUT`, `OUT_OF_MEMORY`,
`RUNTIME_FAULT`, `COMPILE_FAILURE`.

`GET /health` is unauthenticated. `GET /languages` needs the token.

## Languages

python, javascript, typescript, java, cpp, c, go, ruby, php, bash. Keys match
`backend/src/coding/execution/judge0-languages.ts`, so problems stay portable
between this executor and Judge0.

## Configuration

| Variable | Default | Meaning |
| --- | --- | --- |
| `EXECUTOR_TOKEN` | — | Required. The service refuses to start without it. |
| `PORT` | 8080 | Set by Railway. |
| `MAX_CONCURRENCY` | vCPU count (2–8) | Submissions running at once. Currently set to 6. |
| `MAX_QUEUE` | 256 | Requests queued before shedding with 429. |
| `QUEUE_WAIT_TIMEOUT_MS` | 45000 | How long a queued request waits before being shed with 429. |
| `EXECUTOR_RUN_AS` | runner | Unprivileged user submissions are dropped to. |
| `EXECUTOR_ENFORCE_NPROC` | false | See "process limits" below. |

## How it is contained

- Each submission gets a fresh temp directory, deleted afterwards.
- The server runs as root only so it can `setpriv` **down** to `runner` for every
  submission; submitted code never runs as root and cannot touch server files.
- `ulimit -t` caps CPU seconds, `ulimit -f` caps file writes, `ulimit -c 0`
  disables core dumps.
- Memory is capped per language: `ulimit -v` for C/C++/Python/Ruby/Bash, and
  runtime flags (`-Xmx`, `--max-old-space-size`, `memory_limit`) for JVM/Node/PHP
  because those reserve large virtual address space and break under `ulimit -v`.
- A wall-clock timer SIGKILLs the whole process group, so a fork bomb or a
  process that ignores SIGTERM still dies.
- stdout/stderr are capped at 256KB per run.
- The child process gets a minimal environment — no database URL, no JWT secret,
  nothing inherited from the service.

### Process limits

`ulimit -u` is **off by default**. Railway containers share the host user
namespace, so `RLIMIT_NPROC` counts every process owned by that uid across the
host — the limit is hit immediately and every `fork` fails with EAGAIN. Set
`EXECUTOR_ENFORCE_NPROC=true` only where the container has its own user
namespace.

### What this does not do

There is no kernel-level sandbox and **no network isolation** — that needs
privileged mode. Submitted code can make outbound network calls. This is why the
service holds no secrets and has no database access: an escape reaches nothing
valuable. If you later need hard isolation, move to Judge0 on a VPS and flip
`CODE_EXECUTION_PROVIDER` back to `judge0`.

## Bursts

Submissions arrive in bursts — a class starts a contest and two hundred people
press Submit inside a minute. Both sides are built for that:

**Executor.** Runs `MAX_CONCURRENCY` submissions at once and queues the rest up
to `MAX_QUEUE`. Beyond that, or after `QUEUE_WAIT_TIMEOUT_MS` waiting, it sheds
with **HTTP 429 + `Retry-After`** rather than accepting work it cannot do. 429 is
a deliberate signal, not an error: the backend re-queues those runs.

**Backend.** `RunService.drain()` takes up to 60 pending runs every 5s and works
them `DRAIN_CONCURRENCY` at a time (8) instead of one after another. Every
request carries a timeout scaled to the work, so one slow submission cannot wedge
the loop. A 429, a timeout or a dropped connection sends the run **back to
PENDING** with an exponential backoff (3s → 60s, honouring `Retry-After`) and up
to 5 attempts; only then does it become `INTERNAL_ERROR`. A busy executor
therefore delays a student's verdict — it no longer fails it.

Measured against this deployment at concurrency 6:

| Burst | Result |
| --- | --- |
| 400 concurrent Python | 400 correct, 0 shed, 0 errors, 6.5s |
| 120 concurrent Java (compile + JVM each) | 120 correct, 0 shed, 0 errors, 11.3s |

Both drained back to `running: 0, queued: 0`. To scale further, raise
`MAX_CONCURRENCY` (CPU-bound) or add replicas — the service is stateless, so
`numReplicas` in `railway.json` works, and Railway load-balances the private
hostname.

## Verifying it

```
npm install && npm test          # 29 unit tests, no Linux needed
EXECUTOR_URL=... EXECUTOR_TOKEN=... node smoke.mjs
```

`smoke.mjs` runs real programs in all ten languages and asserts the wrong-answer,
timeout, crash, compile-error and out-of-memory paths each produce the right
verdict. It needs a reachable URL, so to run it against the deployed service:
generate a temporary domain with `railway domain`, run it, then
`railway domain delete <id>`.

## Deploying changes

```
cd services/executor
railway link --project 00e276d5-a3d1-41ff-a004-c66829a5ace5 --environment production --service executor
railway up --detach
railway logs --deployment
```
