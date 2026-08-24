# PrimeFX

PrimeFX backend API (NestJS) for the Prime Assets Education & Training Platform.

## Repos / folders on this machine

- **Backend (this repo)**: `PrimeFX/`
- **Frontend (separate repo)**: `prime-fx-frontend/`

## Backend (NestJS) — `PrimeFX/`

### Prerequisites

- Node.js 20+
- pnpm
- Postgres (for full functionality)

### Setup

```bash
cd PrimeFX
pnpm install
```

### Run (dev)

```bash
pnpm start:dev
```

Default port is **4000**.

- **Health**: `http://localhost:4000/health`
- **Swagger**: `http://localhost:4000/api-docs`

### Database

Push schema / run migrations (choose what your workflow uses):

```bash
pnpm db:push
# or
pnpm db:migrate
```

Seed demo data:

```bash
pnpm db:seed
```

See `SEED_README.md` for details and demo credentials.

### Hosted live classes

The internal hosted-meeting flow uses 8x8 Jitsi as a Service (JaaS). Configure
these backend environment variables before scheduling a hosted class:

```text
JITSI_DOMAIN=https://8x8.vc
JITSI_APP_ID=vpaas-magic-cookie-...
JITSI_API_KEY_ID=vpaas-magic-cookie-.../...
JITSI_PRIVATE_KEY=-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----
JITSI_JAAS_WEBHOOK_SECRET=...
BUNNY_STREAM_LIBRARY_ID=...
BUNNY_STREAM_API_KEY=...
# Optional; defaults to 5 GiB.
JITSI_JAAS_RECORDING_MAX_BYTES=5368709120
```

Upload the public half of the RSA key to the JaaS console. Configure the JaaS
webhook target as `https://<backend-origin>/webhooks/jaas`, subscribe it to
`RECORDING_UPLOADED`, and copy that endpoint's revealed signing secret into
`JITSI_JAAS_WEBHOOK_SECRET`. Staff join tokens can start recording; learner
tokens cannot. The webhook copies the temporary JaaS MP4 into Bunny Stream.

For a self-hosted Jitsi deployment, set `JITSI_DOMAIN`, `JITSI_APP_ID`, and
`JITSI_APP_SECRET`. The backend uses HS256 and an unprefixed room alias in that
mode. Automatic recording remains off unless a separate Jibri integration is
implemented.

## Frontend (Next.js) — `prime-fx-frontend/`

```bash
cd ../prime-fx-frontend
pnpm install
pnpm dev
```

If port 3000 is busy, Next will pick another port (e.g. **3001**).

## Notes

- Generated build output like `.next/`, `dist/`, `node_modules/`, `*.tsbuildinfo`, and `next-env.d.ts` are ignored via `.gitignore`.
- Do **not** commit `.env` files. Use `.env.example` as the template.

