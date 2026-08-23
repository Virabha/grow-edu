#!/usr/bin/env bash
set -euo pipefail

JUDGE0_VERSION="v1.13.1"
INFRA_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$INFRA_DIR/.." && pwd)"
JUDGE0_DIR="$INFRA_DIR/judge0"
BACKEND_ENV="$REPO_ROOT/backend/.env"
PORT="${JUDGE0_PORT:-2358}"

log() { printf '\033[36m==>\033[0m %s\n' "$1"; }
fail() { printf '\033[31mERROR:\033[0m %s\n' "$1" >&2; exit 1; }

command -v docker >/dev/null 2>&1 || fail \
  "docker is not installed. Install Docker Desktop, then re-run this script."
docker info >/dev/null 2>&1 || fail \
  "docker is installed but the daemon is not running. Start Docker Desktop, then re-run."

if docker compose version >/dev/null 2>&1; then
  COMPOSE="docker compose"
elif command -v docker-compose >/dev/null 2>&1; then
  COMPOSE="docker-compose"
else
  fail "Neither 'docker compose' nor 'docker-compose' is available."
fi

if [ ! -d "$JUDGE0_DIR/.git" ]; then
  log "Cloning Judge0 $JUDGE0_VERSION"
  git clone --depth 1 --branch "$JUDGE0_VERSION" \
    https://github.com/judge0/judge0.git "$JUDGE0_DIR" 2>/dev/null ||
    git clone --depth 1 https://github.com/judge0/judge0.git "$JUDGE0_DIR"
else
  log "Judge0 already cloned at infra/judge0"
fi

secret() { LC_ALL=C tr -dc 'A-Za-z0-9' </dev/urandom | head -c 32; }

if [ ! -f "$JUDGE0_DIR/judge0.conf.groedu" ]; then
  log "Generating judge0.conf with fresh secrets"
  REDIS_PASSWORD="$(secret)"
  POSTGRES_PASSWORD="$(secret)"
  AUTHN_TOKEN="$(secret)"

  python - "$JUDGE0_DIR/judge0.conf" "$JUDGE0_DIR/judge0.conf.groedu" <<PY
import sys
src, dst = sys.argv[1], sys.argv[2]
values = {
    "REDIS_PASSWORD": "$REDIS_PASSWORD",
    "POSTGRES_PASSWORD": "$POSTGRES_PASSWORD",
    "AUTHN_TOKEN": "$AUTHN_TOKEN",
    "MAX_SUBMISSION_BATCH_SIZE": "100",
    "MAX_QUEUE_SIZE": "500",
    "ALLOW_ENABLE_NETWORK": "false",
    "ENABLE_NETWORK": "false",
    "MAX_CPU_TIME_LIMIT": "15",
    "MAX_MEMORY_LIMIT": "512000",
    "ENABLE_SUBMISSION_DELETE": "false",
}
seen = set()
out = []
for line in open(src, encoding="utf-8"):
    stripped = line.strip()
    if "=" in stripped and not stripped.startswith("#"):
        key = stripped.split("=", 1)[0]
        if key in values:
            seen.add(key)
            out.append(f"{key}={values[key]}\n")
            continue
    out.append(line)
for key, value in values.items():
    if key not in seen:
        out.append(f"{key}={value}\n")
open(dst, "w", encoding="utf-8").writelines(out)
PY
  cp "$JUDGE0_DIR/judge0.conf.groedu" "$JUDGE0_DIR/judge0.conf"
else
  log "Reusing the existing judge0.conf"
  cp "$JUDGE0_DIR/judge0.conf.groedu" "$JUDGE0_DIR/judge0.conf"
  AUTHN_TOKEN="$(grep -E '^AUTHN_TOKEN=' "$JUDGE0_DIR/judge0.conf" | cut -d= -f2-)"
fi

log "Pinning images to $JUDGE0_VERSION and binding port $PORT"
cat > "$JUDGE0_DIR/docker-compose.override.yml" <<YML
services:
  server:
    image: judge0/judge0:1.13.1
    ports:
      - "$PORT:2358"
  worker:
    image: judge0/judge0:1.13.1
YML

cd "$JUDGE0_DIR"

log "Starting postgres and redis"
$COMPOSE up -d db redis
sleep 12

log "Starting the API server and the judge workers"
$COMPOSE up -d
sleep 8

log "Waiting for Judge0 to answer on http://localhost:$PORT"
ready=""
for _ in $(seq 1 45); do
  if curl -fsS -H "X-Auth-Token: $AUTHN_TOKEN" \
      "http://localhost:$PORT/system_info" >/dev/null 2>&1; then
    ready="yes"
    break
  fi
  sleep 2
done

if [ -z "$ready" ]; then
  printf '\033[31mJudge0 did not become healthy.\033[0m Recent worker logs:\n'
  $COMPOSE logs --tail=40 worker || true
  cat <<'HINT'

The usual cause on Windows is cgroup v2. Judge0 1.13.1 needs cgroup v1.
Create %UserProfile%\.wslconfig containing:

    [wsl2]
    kernelCommandLine = systemd.unified_cgroup_hierarchy=0

then run `wsl --shutdown`, restart Docker Desktop, and re-run this script.
HINT
  exit 1
fi

log "Judge0 is up"

python - "$BACKEND_ENV" "http://localhost:$PORT" "$AUTHN_TOKEN" <<'PY'
import os, sys
path, url, token = sys.argv[1], sys.argv[2], sys.argv[3]
wanted = {
    "CODE_EXECUTION_URL": url,
    "CODE_EXECUTION_TOKEN": token,
    "CODE_EXECUTION_PROVIDER": "judge0",
}
lines = []
if os.path.exists(path):
    with open(path, encoding="utf-8") as handle:
        lines = handle.readlines()
seen = set()
out = []
for line in lines:
    key = line.split("=", 1)[0].strip()
    if key in wanted:
        seen.add(key)
        out.append(f"{key}={wanted[key]}\n")
    else:
        out.append(line)
if out and not out[-1].endswith("\n"):
    out[-1] += "\n"
for key, value in wanted.items():
    if key not in seen:
        out.append(f"{key}={value}\n")
with open(path, "w", encoding="utf-8") as handle:
    handle.writelines(out)
print(f"Wrote CODE_EXECUTION_* into {path}")
PY

cat <<EOF

Judge0 $JUDGE0_VERSION is running on http://localhost:$PORT
backend/.env now points at it. Restart the backend to pick the change up.

  Verify:  bash infra/judge0-smoke.sh
  Stop:    cd infra/judge0 && $COMPOSE down
  Logs:    cd infra/judge0 && $COMPOSE logs -f worker
EOF
