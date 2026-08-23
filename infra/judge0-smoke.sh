#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENV_FILE="$REPO_ROOT/backend/.env"

[ -f "$ENV_FILE" ] || { echo "backend/.env not found. Run infra/judge0-up.sh first." >&2; exit 1; }

read_env() { grep -E "^$1=" "$ENV_FILE" | tail -1 | cut -d= -f2-; }

URL="$(read_env CODE_EXECUTION_URL)"
TOKEN="$(read_env CODE_EXECUTION_TOKEN)"

[ -n "$URL" ] || { echo "CODE_EXECUTION_URL is not set in backend/.env" >&2; exit 1; }

echo "Judge0 at $URL"

b64() { printf '%s' "$1" | base64 | tr -d '\n'; }

run_case() {
  local name="$1" language_id="$2" source="$3" stdin="$4" expected="$5"

  local payload
  payload=$(cat <<JSON
{"submissions":[{"language_id":$language_id,"source_code":"$(b64 "$source")","stdin":"$(b64 "$stdin")","expected_output":"$(b64 "$expected")","cpu_time_limit":5,"memory_limit":262144}]}
JSON
)

  local tokens
  tokens=$(curl -fsS -X POST "$URL/submissions/batch?base64_encoded=true" \
    -H "X-Auth-Token: $TOKEN" -H "Content-Type: application/json" \
    -d "$payload" | python -c 'import json,sys; print(",".join(s["token"] for s in json.load(sys.stdin)))')

  for _ in $(seq 1 40); do
    local body
    body=$(curl -fsS -H "X-Auth-Token: $TOKEN" \
      "$URL/submissions/batch?tokens=$tokens&base64_encoded=true&fields=status_id,stdout,compile_output,time,memory")
    local status
    status=$(printf '%s' "$body" | python -c 'import json,sys; print(json.load(sys.stdin)["submissions"][0]["status_id"])')
    if [ "$status" -gt 2 ]; then
      if [ "$status" -eq 3 ]; then
        printf '  \033[32mPASS\033[0m  %s\n' "$name"
        return 0
      fi
      printf '  \033[31mFAIL\033[0m  %s (Judge0 status %s)\n' "$name" "$status"
      printf '%s' "$body" | python -c 'import base64,json,sys; s=json.load(sys.stdin)["submissions"][0]; print("        ", base64.b64decode(s.get("compile_output") or "").decode() or base64.b64decode(s.get("stdout") or "").decode())'
      return 1
    fi
    sleep 1
  done
  printf '  \033[31mFAIL\033[0m  %s (never settled)\n' "$name"
  return 1
}

failures=0

run_case "python echoes stdin" 92 \
  'print(input())' 'hello' 'hello' || failures=$((failures+1))

run_case "javascript sums two numbers" 93 \
  'const l=require("fs").readFileSync(0,"utf8").trim().split(" ").map(Number);console.log(l[0]+l[1]);' \
  '2 3' '5' || failures=$((failures+1))

run_case "c++ compiles and runs" 54 \
  '#include <iostream>
int main(){int a,b;std::cin>>a>>b;std::cout<<a*b;return 0;}' \
  '6 7' '42' || failures=$((failures+1))

run_case "java compiles and runs" 91 \
  'public class Main{public static void main(String[] a){java.util.Scanner s=new java.util.Scanner(System.in);System.out.print(s.nextInt()+1);}}' \
  '41' '42' || failures=$((failures+1))

echo
if [ "$failures" -eq 0 ]; then
  printf '\033[32mAll Judge0 smoke checks passed.\033[0m\n'
else
  printf '\033[31m%s smoke check(s) failed.\033[0m\n' "$failures"
  exit 1
fi
