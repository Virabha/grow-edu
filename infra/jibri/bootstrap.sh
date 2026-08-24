#!/usr/bin/env bash
set -euo pipefail
umask 077

ENV_FILE=/etc/groedu-jibri.env
WORK_DIR=/opt/groedu
GRANT_FILE="${WORK_DIR}/grant.json"
RUNTIME_ENV="${WORK_DIR}/runtime.env"

log() { echo "[groedu-bootstrap] $*" >&2; }

if [[ ! -f "${ENV_FILE}" ]]; then
  log "missing ${ENV_FILE}; cloud-init did not deliver the bootstrap token"
  exit 1
fi

# shellcheck disable=SC1090
source "${ENV_FILE}"

: "${GROEDU_API_URL:?GROEDU_API_URL is required}"
: "${GROEDU_WORKER_ID:?GROEDU_WORKER_ID is required}"
: "${GROEDU_BOOTSTRAP_TOKEN:?GROEDU_BOOTSTRAP_TOKEN is required}"

mkdir -p "${WORK_DIR}" /opt/groedu/recordings
chmod 700 "${WORK_DIR}"

attempt=1
max_attempts=10
until curl --fail --silent --show-error --max-time 30 \
  -X POST "${GROEDU_API_URL}/webhooks/jibri/${GROEDU_WORKER_ID}/bootstrap" \
  -H "X-Groedu-Recorder-Token: ${GROEDU_BOOTSTRAP_TOKEN}" \
  -H "Content-Type: application/json" \
  -o "${GRANT_FILE}"; do
  if (( attempt >= max_attempts )); then
    log "bootstrap exchange failed after ${max_attempts} attempts"
    exit 1
  fi
  log "bootstrap exchange attempt ${attempt} failed; retrying"
  attempt=$(( attempt + 1 ))
  sleep 5
done

chmod 600 "${GRANT_FILE}"
log "bootstrap grant received"

read_grant() {
  local val
  val=$(jq -r ".$1" "${GRANT_FILE}")
  if [[ -z "${val}" || "${val}" == "null" ]]; then
    log "grant field '$1' is missing or null"
    exit 1
  fi
  printf '%s' "${val}"
}

XMPP_DOMAIN_VALUE=$(read_grant domain)
ROOM_NAME=$(read_grant roomName)
MODERATOR_TOKEN=$(read_grant moderatorToken)
BUNNY_UPLOAD_URL=$(read_grant bunnyUploadUrl)
BUNNY_ACCESS_KEY=$(read_grant bunnyAccessKey)
CALLBACK_URL=$(read_grant callbackUrl)
MAX_DURATION=$(read_grant maxDurationSeconds)
XMPP_SERVER_VALUE=$(read_grant xmppServer)
JIBRI_XMPP_USER_VALUE=$(read_grant jibriXmppUser)
JIBRI_XMPP_PASSWORD_VALUE=$(read_grant jibriXmppPassword)
JIBRI_RECORDER_USER_VALUE=$(read_grant jibriRecorderUser)
JIBRI_RECORDER_PASSWORD_VALUE=$(read_grant jibriRecorderPassword)
JIBRI_BREWERY_MUC_VALUE=$(read_grant jibriBreweryMuc)

cat > "${RUNTIME_ENV}" <<EOF
GROEDU_API_URL=${GROEDU_API_URL}
GROEDU_WORKER_ID=${GROEDU_WORKER_ID}
GROEDU_BOOTSTRAP_TOKEN=${GROEDU_BOOTSTRAP_TOKEN}
JITSI_DOMAIN=${XMPP_DOMAIN_VALUE}
ROOM_NAME=${ROOM_NAME}
MODERATOR_TOKEN=${MODERATOR_TOKEN}
BUNNY_UPLOAD_URL=${BUNNY_UPLOAD_URL}
BUNNY_ACCESS_KEY=${BUNNY_ACCESS_KEY}
CALLBACK_URL=${CALLBACK_URL}
MAX_DURATION_SECONDS=${MAX_DURATION}
RECORDINGS_DIR=/opt/groedu/recordings
EOF
chmod 600 "${RUNTIME_ENV}"

rm -f "${ENV_FILE}"

cat > /opt/groedu/jibri/.env <<EOF
CONFIG=/opt/groedu/jibri/config
XMPP_SERVER=${XMPP_SERVER_VALUE}
XMPP_DOMAIN=meet.jitsi
XMPP_AUTH_DOMAIN=auth.meet.jitsi
XMPP_INTERNAL_MUC_DOMAIN=internal-muc.meet.jitsi
XMPP_RECORDER_DOMAIN=recorder.meet.jitsi
PUBLIC_URL=https://${XMPP_DOMAIN_VALUE}
JIBRI_XMPP_USER=${JIBRI_XMPP_USER_VALUE}
JIBRI_XMPP_PASSWORD=${JIBRI_XMPP_PASSWORD_VALUE}
JIBRI_RECORDER_USER=${JIBRI_RECORDER_USER_VALUE}
JIBRI_RECORDER_PASSWORD=${JIBRI_RECORDER_PASSWORD_VALUE}
JIBRI_BREWERY_MUC=${JIBRI_BREWERY_MUC_VALUE}
JIBRI_RECORDING_DIR=/config/recordings
JIBRI_FINALIZE_RECORDING_SCRIPT_PATH=/config/finalize.sh
JIBRI_STRIP_DOMAIN_JID=muc
ENABLE_RECORDING=1
DISPLAY=:0
TZ=UTC
EOF
chmod 600 /opt/groedu/jibri/.env

log "starting jibri"
docker compose --project-directory /opt/groedu/jibri up -d

log "starting recorder bot"
systemctl start groedu-recorder-bot.service

log "bootstrap complete"
