# Railway deployment

## Groedu services

This repository is an isolated monorepo. Do not deploy its repository root as a
single Node service. Create one Railway service per application and set each
service's **Root Directory**:

| Service | Root Directory | Config file |
| --- | --- | --- |
| API | `/backend` | `/backend/railway.json` |
| Admin/instructor | `/frontend/admin` | none required |
| Learner | `/frontend/learner` | none required |

The API already has a Dockerfile and `railway.json`. If Railpack reports
`No start command detected`, Railway is building the repository root instead of
the selected application directory. Set the API Root Directory to `/backend`
and its config-file path to `/backend/railway.json`, then redeploy.

Use these API service settings in Railway:

| Railway setting | Value |
| --- | --- |
| Root Directory | `/backend` |
| Config-as-code file path | `/backend/railway.json` |
| Custom Build Command | leave blank |
| Custom Start Command | leave blank |

The config selects `backend/Dockerfile`; that image installs from the tracked
`pnpm-lock.yaml`, builds the Nest application, and starts
`node dist/src/main.js`. Railway supplies `PORT` at runtime, and the API listens
on that port on `0.0.0.0`. The Dockerfile's `4000` value is only a local default.
Do not add a root-level `start` script to work around this error, because the
repository root is not a deployable application.

Railway documents this layout as an "isolated monorepo":
<https://docs.railway.com/deployments/monorepo>.

## Jitsi meeting infrastructure

Do not deploy the `jitsi/jitsi-meet` source repository with Railpack. Jitsi's
official production Docker setup is the multi-container
`docker-jitsi-meet` release. A complete installation includes a web server,
Prosody, Jicofo, a videobridge, and Jibri for recording. It also needs public
HTTPS and UDP port `10000` for media:
<https://jitsi.github.io/handbook/docs/devops-guide/devops-guide-docker/>.

Railway's public networking documents HTTP and TCP proxying, while Jitsi's
videobridge requires public UDP; Railway supports outbound UDP only, and inbound
UDP remains an unshipped feature request. JVB's ICE/TCP harvester is disabled
upstream, and its replacement (coturn on 443) relays to the bridge over UDP
anyway, so no configuration puts JVB on Railway. Jibri additionally needs
`shm_size: 2gb`, which Railway does not expose.

Jitsi's `web`, `prosody` and `jicofo` *could* run on Railway, but once a
non-Railway host is needed for JVB it has ample capacity for those three, and
splitting them pushes Prosody's XMPP across the public internet on every
conference start.

Groedu therefore supports these scheduling paths:

1. **Groedu classroom (self-hosted)** — the default. Jitsi on your own host with
   JWT auth for every participant, and an ephemeral Hetzner Jibri per class that
   uploads straight to Bunny Stream. See
   [jitsi-self-hosted-runbook.md](./jitsi-self-hosted-runbook.md).
2. **Groedu classroom (8x8 JaaS)** — dormant fallback, re-enabled with
   `JAAS_ENABLED=true` plus its credentials.
3. **Meeting link** — a secure HTTPS URL from any provider. Groedu controls
   access through the batch session, but recording stays with that provider.
4. **Live stream** — an audience-facing stream URL.

Never commit meeting private keys, webhook secrets, or Bunny API keys. Configure
them in the API service's Railway Variables tab.
