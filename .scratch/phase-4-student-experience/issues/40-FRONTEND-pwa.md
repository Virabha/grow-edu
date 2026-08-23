# 40 - [FRONTEND] Installable app and offline shell

**What to build:** The LEARNER application becomes an installable progressive web app with an offline shell. The ADMINISTRATIVE application does not — a student on a phone should never receive the authoring bundle.

The offline shell covers navigation, the continue-learning surface and cached text content. **It does not cover video.** Offline video download was considered and DECLINED: it requires either digital rights management or an encrypted local store and is not securely achievable on the web.

**This ticket is client-side.** Its server-observable consequences (push subscription per device, continue-learning, low-bandwidth mode) are covered by tickets 35, 13 and 36.

**Blocked by:** 13, 35, 36

**Status:** blocked-on-deployment-config

- [x] The learner app is installable and presents on the home screen
- [x] Opening it without a connection shows navigation and the continue-learning surface
- [x] The admin app is not installable and ships no service worker
- [ ] Push notifications arrive on an installed mobile instance
- [x] No video is cached for offline playback by any path

## Implementation

A hand-written service worker was chosen over Serwist/next-pwa. Serwist would have required a `next.config.ts` build plugin, and this repo has a documented history of config changes stopping the dev servers from booting. A hand-written worker also makes the video-exclusion rule explicit and auditable rather than a consequence of a framework default.

- `public/sw.js` — offline shell, push handling
- `public/offline.html` — navigation fallback
- `src/components/providers/service-worker-register.tsx` — registration and push subscription
- `src/lib/api/services/push.ts` — VAPID key fetch, subscribe, unsubscribe
- `src/components/providers/query-provider.tsx` — offline data persistence
- `src/app/layout.tsx` — mounts the registration component

**No video is cached.** `sw.js` returns early from the `fetch` handler for: `request.destination` of `video`/`audio`; the Bunny/CDN hosts (`mediadelivery.net`, `b-cdn.net`, `bunny.net`, `bunnycdn.com`); media extensions (`m3u8`, `mpd`, `ts`, `m4s`, `mp4`, `webm`, `mov`, `mkv`, `key`); and any request carrying a `Range` header. Only `/_next/static/`, `/images/` and the named shell assets are cached.

**Offline data is page-context, not service-worker cache.** Continue-learning and lesson content are persisted via TanStack Query's `PersistQueryClientProvider` into `localStorage` under `learner-offline-cache`, restricted by an allowlist of query-key prefixes and capped at 7 days. Caching those authenticated responses in the service worker's origin-shared cache was rejected: that cache outlives a session, so the next user to sign in on a shared device could be served the previous user's data. The `localStorage` key is cleared in `auth-store.logout()`.

**Admin is not installable.** `frontend/admin/public/manifest.json` was deleted and its `<link rel="manifest">` removed from `frontend/admin/src/app/layout.tsx`. It had a complete installable manifest (`display: standalone`, 192/512 icons), so the admin app was installable in breach of this ticket. Verified: no `serviceWorker`, `sw.js`, `workbox` or `serwist` reference anywhere in the admin app.

## Why push is not ticked

The client is complete: `sw.js` handles `push` and `notificationclick`; `ServiceWorkerRegister` fetches the key from `GET /push/public-key`, subscribes via `PushManager` with `userVisibleOnly`, and registers the subscription with `POST /push/subscribe`. The backend `PushController` and VAPID plumbing already exist.

But **`VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY` are not set in `backend/.env`**, so `GET /push/public-key` returns no key and the client correctly no-ops rather than subscribing. Push cannot deliver until those are generated and configured. That is a deployment task, not a code task.

Note also that the pre-existing `use-browser-notifications.ts` uses the local Notification API only — it fires while a tab is open and is not Web Push. It is unrelated to this criterion and was left alone.

## Not verified in this environment

The two ticked criteria that need a real browser — installability and the offline shell — were verified by inspection of the manifest, icons, registration scope and worker logic, not by installing on a device or toggling the network. Confirm both on a real mobile browser before treating them as closed.
