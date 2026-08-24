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
videobridge requires public UDP. Railway's Free plan also currently provides
only $1 of monthly resource credit and up to 0.5 GB RAM per service. It is not a
practical zero-cost host for a reliable Jitsi plus Jibri installation.

Groedu therefore supports these scheduling paths:

1. **Groedu classroom** — embedded authenticated JaaS/Jitsi meeting. With JaaS
   credentials, webhook signing, and Bunny Stream configured, Groedu starts and
   preserves the recording automatically.
2. **Meeting link** — a secure HTTPS URL from any provider. Groedu controls
   access through the batch session, but recording stays with that provider.
3. **Live stream** — an audience-facing stream URL.

Never commit meeting private keys, webhook secrets, or Bunny API keys. Configure
them in the API service's Railway Variables tab.
