# Self-hosted Jitsi with ephemeral Jibri recording

Live classes run on your own Jitsi stack. Every live class is recorded by a
Hetzner recorder that is created five minutes before the class and destroyed as
soon as the recording reaches Bunny Stream.

## Why not Railway

Railway keeps the API and both frontends. It cannot host two of Jitsi's five
services:

| Service | Needs | Railway |
| --- | --- | --- |
| `web`, `prosody`, `jicofo` | HTTP/TCP only | possible |
| `jvb` | inbound UDP 10000 | **no** — Railway has no inbound UDP |
| `jibri` | `shm_size: 2gb` | **no** — Railway exposes no shm setting |

The ICE/TCP fallback is disabled upstream in JVB, and its replacement (coturn on
443) relays to the bridge over UDP anyway. There is no configuration that puts
JVB on Railway.

## Costs

| Item | Cost |
| --- | --- |
| Oracle Always Free ARM (web, prosody, jicofo, jvb) | EUR 0 |
| Hetzner recorders, ~3h/day | ~EUR 2-6/month now, ~EUR 20 at 15 concurrent |
| Extra JVB past ~100-150 concurrent participants | ~EUR 14/month each |
| Bunny Stream | ~USD 0.005/GB/month; 500 classes ~ USD 2.50/month |

Recorded playback scales to any number of learners. Live capacity does not, and
is bought in EUR 14 increments.

---

## 1. Oracle: the Jitsi stack

Create an Always Free **Ampere A1** instance (Ubuntu 22.04+, 4 OCPU / 24 GB).
ARM is fine here — every Jitsi service except Jibri is Java or Node.

Open in the Oracle security list **and** in `iptables`, which Oracle images
firewall by default:

```
tcp 80, 443   web
tcp 5222      prosody, for the remote recorders
udp 10000     jvb media
```

```bash
sudo iptables -I INPUT -p tcp -m multiport --dports 80,443,5222 -j ACCEPT
sudo iptables -I INPUT -p udp --dport 10000 -j ACCEPT
sudo netfilter-persistent save
```

DNS: point `meet.grotutor.com` at the instance's public IPv4.

> If `grotutor.com` is on Cloudflare this record **must be grey-cloud / DNS-only**.
> Cloudflare's proxy does not pass WebRTC UDP and will break every class.
> Confirm with `dig +short meet.grotutor.com` — it must return your Oracle IP,
> not a Cloudflare address.

Install and configure:

```bash
sudo apt-get update && sudo apt-get install -y docker.io docker-compose-plugin
sudo mkdir -p /opt/groedu/jitsi-config/prosody/config/conf.d
sudo mkdir -p /opt/groedu/jitsi-config/prosody/prosody-plugins-custom

# from this repo
sudo cp infra/jitsi/docker-compose.yml /opt/groedu/jitsi/
sudo cp infra/jitsi/.env.example /opt/groedu/jitsi/.env
sudo cp infra/jitsi/prosody-plugins-custom/mod_groedu_attendance.lua \
  /opt/groedu/jitsi-config/prosody/prosody-plugins-custom/
sudo cp infra/jitsi/prosody-conf.d/groedu.cfg.lua \
  /opt/groedu/jitsi-config/prosody/config/conf.d/
```

Fill in `/opt/groedu/jitsi/.env`:

```bash
openssl rand -hex 32   # JWT_APP_SECRET      -> also JITSI_APP_SECRET on the API
openssl rand -hex 32   # GROEDU_ATTENDANCE_SECRET -> also JITSI_PROSODY_WEBHOOK_SECRET
openssl rand -hex 16   # each of the JICOFO_*, JVB_*, JIBRI_* passwords
```

Set `DOCKER_HOST_ADDRESS` and `JVB_ADVERTISE_IPS` to the public IPv4.

Start it:

```bash
cd /opt/groedu/jitsi && sudo docker compose up -d
```

Confirm `mod_token_moderation` is present in the image; if it is not, drop it
into `prosody-plugins-custom/` from the Jitsi community repo. Without it,
`ENABLE_AUTO_OWNER=0` leaves nobody able to moderate.

### What this configuration does about the login prompt

`ENABLE_AUTH=1`, `AUTH_TYPE=jwt`, `ENABLE_GUESTS=0`. Every participant arrives
with a token Groedu signed, so nobody ever sees a login screen and nobody
without an enrolment can enter the room. The only shared secret is
`JITSI_APP_SECRET`, which you generated.

---

## 2. Hetzner: build the recorder snapshot

Recorders must be **x86** — Jibri drives Google Chrome, which has no ARM64 Linux
build. This is the only reason recorders are not on the Oracle box.

Create a temporary `cpx31` (Ubuntu 24.04), copy `infra/jibri/` to it, then:

```bash
sudo ./build-snapshot.sh
sudo shutdown -h now
```

Take a snapshot of the stopped server in the Hetzner console, note its id, then
delete the temporary server. Put the id in `HETZNER_SNAPSHOT_ID`.

Raise the per-project server limit with Hetzner support **before** you need more
than 10 concurrent recorders. The default limit fails silently mid-term.

---

## 3. Railway: API variables

```
JITSI_DOMAIN=https://meet.grotutor.com
JITSI_APP_ID=groedu
JITSI_APP_SECRET=<same as Prosody JWT_APP_SECRET>
JITSI_PROSODY_WEBHOOK_SECRET=<same as GROEDU_ATTENDANCE_SECRET>

JAAS_ENABLED=false

JIBRI_ENABLED=true
JIBRI_BOOTSTRAP_SECRET=<openssl rand -hex 32>
JIBRI_XMPP_PASSWORD=<same as the Jitsi stack>
JIBRI_RECORDER_PASSWORD=<same as the Jitsi stack>
JIBRI_MAX_CONCURRENT=3

HETZNER_API_TOKEN=<read+write project token>
HETZNER_SNAPSHOT_ID=<from step 2>
```

`BUNNY_STREAM_LIBRARY_ID` and `BUNNY_STREAM_API_KEY` must already be set. The
API refuses to boot with `JIBRI_ENABLED=true` if any of these are missing.

Apply the schema change (adds `jibri_workers`, `batch_recording_consents`, and
four columns):

```bash
cd backend && node scripts/sync-dev-schema.mjs   # dev
# production: apply drizzle-baseline/0000_baseline.sql through your usual path
```

---

## 4. Pilot one batch

1. Admin → the batch → **Content** tab → **Live delivery** → turn on
   *Groedu-hosted classes with recording*.
2. Schedule a live class with provider **Jitsi**, at least 10 minutes out.
3. Watch it work:

```
T-5m   jibri_workers row PENDING -> BOOTING, a Hetzner server appears
T-4m   BOOTING -> READY   (bootstrap redeemed, Bunny video reserved)
T-3m   READY -> RECORDING (recorder bot joined and started capture)
T+0    learner joins, sees the recording notice once, accepts, joins
T+end  RECORDING -> UPLOADING -> COMPLETED, session gets recordingVideoId
T+2m   reaper destroys the server
```

Check `audit_log` for `session.recorder.booted`, `session.recorder.bootstrapped`,
`session.recorder.uploaded`, `session.recorder.destroyed`.

Only widen to more batches after a real class has produced a playable recording.

---

## 5. Course archive

Recordings are kept forever and are watchable by anyone enrolled in the course,
not only the batch that sat the class. That grouping is `batches.course_family_id`:

- Cloning a batch sets it automatically and backfills the source.
- Otherwise set the same id on each cohort in **Live delivery → Course family**.
- Left empty, a batch's recordings stay private to that batch.

---

## Failure behaviour

| Situation | What happens |
| --- | --- |
| Hetzner API fails at T-5m | one retry, then the class runs unrecorded, `recording_skipped_reason=RECORDER_BOOT_FAILED`. Teaching is never blocked. |
| Slot exceeds `JIBRI_MAX_CONCURRENT` | scheduling is refused with `RECORDING_CAPACITY_EXCEEDED` |
| Nobody joins within 15 min | recorder destroyed, `recording_skipped_reason=NO_SHOW` |
| Upload fails | reserved Bunny video deleted, `RECORDER_UPLOAD_FAILED`, server destroyed |
| Callback never arrives | reaper destroys the server at `scheduled_end + 60m` |
| A server escapes tracking | the reaper deletes any Hetzner server labelled `groedu-role=jibri` with no active worker row |

## Rolling back

Set `JIBRI_ENABLED=false` to stop provisioning; live classes keep working
unrecorded. Turn off *Groedu-hosted classes* per batch to return that batch to
its previous provider. The 8x8 JaaS path is still in the codebase and comes back
with `JAAS_ENABLED=true` plus its credentials.

## Operational notes

- Prosody's 5222 is public so remote recorders can reach it. It requires
  encryption and strong passwords; rotate the `JIBRI_*` passwords on both the
  Oracle box and Railway together.
- Oracle Always Free capacity is often unavailable and instances can be
  reclaimed. If you cannot get an ARM instance, run the whole Jitsi stack on one
  x86 Hetzner box (~EUR 8-14/month) — same compose file, no other change.
- One JVB handles roughly 100-150 concurrent participants. Past that, start a
  second `jvb` pointed at the same Prosody; Jicofo balances across bridges with
  no application change.
