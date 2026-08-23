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
| `MAX_CONCURRENCY` | 2 | Submissions running at once. |
| `MAX_QUEUE` | 64 | Requests queued before returning 400. |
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
