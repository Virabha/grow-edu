# Code execution (Judge0)

Algorithmic coding problems are judged by [Judge0](https://github.com/judge0/judge0)
v1.13.1. The backend talks to it through `Judge0ExecutionProvider`
(`backend/src/coding/execution/judge0-provider.ts`), which maps our internal
`ExecutionRequest` onto Judge0's batch submissions API.

Judge0 itself is **not vendored**. `infra/judge0/` is gitignored and created by
the bring-up script.

## Bring it up

Docker Desktop must be installed and running first:

```
winget install -e --id Docker.DockerDesktop
```

Then:

```
bash infra/judge0-up.sh
```

The script clones Judge0, generates `judge0.conf` with fresh secrets, pins the
image to `judge0/judge0:1.13.1`, starts the stack, waits for it to answer, and
writes `CODE_EXECUTION_URL`, `CODE_EXECUTION_TOKEN` and
`CODE_EXECUTION_PROVIDER=judge0` into `backend/.env`.

Restart the API afterwards so it picks up the new environment.

## Check it works

```
bash infra/judge0-smoke.sh
```

That submits a real program in Python, JavaScript, C++ and Java and asserts each
one is accepted.

## cgroup v1 on Windows

Judge0 1.13.1 needs cgroup **v1**; modern WSL2 kernels default to v2, and the
workers fail to start. If `judge0-up.sh` reports that Judge0 never became
healthy, create `%UserProfile%\.wslconfig`:

```
[wsl2]
kernelCommandLine = systemd.unified_cgroup_hierarchy=0
```

then `wsl --shutdown`, restart Docker Desktop, and re-run the script.

## Without Judge0

`CODE_EXECUTION_URL` unset is a supported state. Running or submitting an
algorithmic problem returns a clear "no execution service is configured" error
rather than failing obscurely. Front-end problems are unaffected — they run in
the learner's browser.

## Languages

`backend/src/coding/execution/judge0-languages.ts` is the single source of truth
mapping our language keys to Judge0 language ids. A problem may only offer a
language listed there. The keys the platform advertises by default live in the
`execution` settings group (`supportedLanguages`).
