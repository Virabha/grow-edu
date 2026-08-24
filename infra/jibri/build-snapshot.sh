#!/usr/bin/env bash
set -euo pipefail

# Run this ONCE on a fresh Hetzner x86 server (Ubuntu 24.04, cpx31 or larger).
# When it finishes, shut the server down and create a Hetzner snapshot from it.
# Put the resulting snapshot id in HETZNER_SNAPSHOT_ID on the Groedu API.

log() { echo "[build-snapshot] $*" >&2; }

if [[ $EUID -ne 0 ]]; then
  log "run as root"
  exit 1
fi

log "installing base packages"
export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y ca-certificates curl gnupg jq ffmpeg

log "installing docker"
install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg \
  | gpg --dearmor -o /etc/apt/keyrings/docker.gpg
chmod a+r /etc/apt/keyrings/docker.gpg
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" \
  > /etc/apt/sources.list.d/docker.list
apt-get update
apt-get install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin

log "installing node"
curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
apt-get install -y nodejs

log "laying out /opt/groedu"
mkdir -p /opt/groedu/jibri/config/recordings /opt/groedu/recordings /opt/groedu/recorder-bot
chmod 700 /opt/groedu

install -m 0755 "$(dirname "$0")/bootstrap.sh" /opt/groedu/bootstrap.sh
install -m 0755 "$(dirname "$0")/finalize.sh" /opt/groedu/jibri/config/finalize.sh
install -m 0644 "$(dirname "$0")/docker-compose.yml" /opt/groedu/jibri/docker-compose.yml
install -m 0644 "$(dirname "$0")/recorder-bot/index.js" /opt/groedu/recorder-bot/index.js
install -m 0644 "$(dirname "$0")/recorder-bot/package.json" /opt/groedu/recorder-bot/package.json

log "installing recorder bot dependencies"
cd /opt/groedu/recorder-bot
npm install --omit=dev
npx puppeteer browsers install chrome

log "pre-pulling the jibri image"
docker pull jitsi/jibri:stable

log "installing systemd units"
cat > /etc/systemd/system/groedu-jibri-bootstrap.service <<'UNIT'
[Unit]
Description=Groedu Jibri bootstrap
After=network-online.target docker.service
Wants=network-online.target
Requires=docker.service

[Service]
Type=oneshot
RemainAfterExit=yes
ExecStart=/opt/groedu/bootstrap.sh
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target
UNIT

cat > /etc/systemd/system/groedu-recorder-bot.service <<'UNIT'
[Unit]
Description=Groedu headless moderator that starts the recording
After=groedu-jibri-bootstrap.service
Requires=groedu-jibri-bootstrap.service

[Service]
Type=simple
Environment=GROEDU_RUNTIME_ENV=/opt/groedu/runtime.env
WorkingDirectory=/opt/groedu/recorder-bot
ExecStartPre=/bin/sleep 45
ExecStart=/usr/bin/node /opt/groedu/recorder-bot/index.js
Restart=on-failure
RestartSec=20
StandardOutput=journal
StandardError=journal
UNIT

systemctl daemon-reload
systemctl enable groedu-jibri-bootstrap.service

log "clearing machine identity so the snapshot boots clean"
cloud-init clean --logs || true
truncate -s 0 /etc/machine-id
rm -f /var/lib/dbus/machine-id
rm -f /etc/groedu-jibri.env /opt/groedu/runtime.env /opt/groedu/grant.json

log "done. Shut down now and take a Hetzner snapshot of this server."
