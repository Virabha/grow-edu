#!/usr/bin/env bash
set -uo pipefail

RECORDING_DIR="${1:-}"
RUNTIME_ENV=/opt/groedu/runtime.env

log() { echo "[groedu-finalize] $*" >&2; }

report() {
  local succeeded="$1"
  local duration="$2"
  local error="${3:-}"

  local payload
  payload=$(jq -nc \
    --argjson succeeded "${succeeded}" \
    --argjson durationSeconds "${duration}" \
    --arg error "${error}" \
    '{succeeded: $succeeded, durationSeconds: $durationSeconds} + (if $error == "" then {} else {error: $error} end)')

  if [[ -z "${payload}" ]]; then
    log "failed to build report payload"
    return 1
  fi

  for attempt in 1 2 3 4 5; do
    if curl --fail --silent --show-error --max-time 30 \
      -X POST "${CALLBACK_URL}" \
      -H "X-Groedu-Recorder-Token: ${GROEDU_BOOTSTRAP_TOKEN}" \
      -H "Content-Type: application/json" \
      -d "${payload}" >/dev/null; then
      log "callback delivered (succeeded=${succeeded})"
      return 0
    fi
    log "callback attempt ${attempt} failed; retrying"
    sleep $(( attempt * 5 ))
  done

  log "callback could not be delivered; the reaper will still destroy this host"
  return 1
}

if [[ ! -f "${RUNTIME_ENV}" ]]; then
  log "missing ${RUNTIME_ENV}; cannot finalize"
  exit 1
fi

# shellcheck disable=SC1090
source "${RUNTIME_ENV}"

if [[ -z "${RECORDING_DIR}" || ! -d "${RECORDING_DIR}" ]]; then
  report false 0 "Jibri passed no recording directory"
  exit 1
fi

RECORDING_FILE=$(find "${RECORDING_DIR}" -maxdepth 1 -type f -name '*.mp4' -printf '%s\t%p\n' \
  | sort -rn | head -n1 | cut -f2-)

if [[ -z "${RECORDING_FILE}" ]]; then
  report false 0 "No mp4 was produced in ${RECORDING_DIR}"
  exit 1
fi

BYTES=$(stat -c%s "${RECORDING_FILE}")
if (( BYTES < 1024 )); then
  report false 0 "Recording ${RECORDING_FILE} is only ${BYTES} bytes"
  exit 1
fi

DURATION=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "${RECORDING_FILE}" 2>/dev/null \
  | cut -d. -f1)
if ! [[ "${DURATION}" =~ ^[0-9]+$ ]]; then
  DURATION=0
fi

log "uploading ${RECORDING_FILE} (${BYTES} bytes, ${DURATION}s)"

upload_ok=0
for attempt in 1 2 3; do
  if curl --fail --silent --show-error --max-time 7200 \
    -X PUT "${BUNNY_UPLOAD_URL}" \
    -H "AccessKey: ${BUNNY_ACCESS_KEY}" \
    -H "Content-Type: video/mp4" \
    --data-binary "@${RECORDING_FILE}" >/dev/null; then
    upload_ok=1
    break
  fi
  log "upload attempt ${attempt} failed; retrying"
  sleep $(( attempt * 15 ))
done

if (( upload_ok == 1 )); then
  log "upload complete"
  report true "${DURATION}" ""
  rm -f "${RECORDING_FILE}"
else
  report false "${DURATION}" "Bunny upload failed after 3 attempts"
  exit 1
fi
