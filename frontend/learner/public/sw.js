const VERSION =
  new URL(self.location.href).searchParams.get("v") || "v1";
const SHELL_CACHE = `shell-${VERSION}`;
const CONTENT_CACHE = `content-${VERSION}`;
const OFFLINE_URL = "/offline.html";

const SHELL_ASSETS = [
  OFFLINE_URL,
  "/manifest.json",
  "/icon-192.png",
  "/icon-512.png",
  "/logo.png",
];

const MEDIA_HOST_PATTERN =
  /(^|\.)(mediadelivery\.net|b-cdn\.net|bunny\.net|bunnycdn\.com)$/i;

const MEDIA_PATH_PATTERN = /\.(m3u8|mpd|ts|m4s|mp4|webm|mov|mkv|key)$/i;

function isMediaRequest(request, url) {
  if (request.destination === "video" || request.destination === "audio") {
    return true;
  }
  if (MEDIA_HOST_PATTERN.test(url.hostname)) return true;
  if (MEDIA_PATH_PATTERN.test(url.pathname)) return true;
  if (request.headers.has("range")) return true;
  return false;
}

function isCacheableContent(url) {
  return (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/images/") ||
    SHELL_ASSETS.includes(url.pathname)
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL_ASSETS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== SHELL_CACHE && key !== CONTENT_CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  if (isMediaRequest(request, url)) return;
  if (url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(() =>
        caches
          .match(request)
          .then((cached) => cached ?? caches.match(OFFLINE_URL)),
      ),
    );
    return;
  }

  if (url.origin !== self.location.origin) return;
  if (!isCacheableContent(url)) return;

  // Network-first for Next assets so a new deploy's HTML never hydrates against
  // a cache-first stale chunk (cache-first is safe only when every URL is unique).
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok && response.type !== "opaque") {
          const copy = response.clone();
          caches.open(CONTENT_CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(() => caches.match(request)),
  );
});

self.addEventListener("push", (event) => {
  if (!event.data) return;

  let payload;
  try {
    payload = event.data.json();
  } catch {
    payload = { title: "grotutor", body: event.data.text() };
  }

  const title = payload.title || "grotutor";
  const options = {
    body: payload.body || "",
    icon: "/icon-192.png",
    badge: "/icon-192.png",
    tag: payload.tag || undefined,
    data: { url: payload.url || "/dashboard" },
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = event.notification.data?.url || "/dashboard";

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if (client.url.includes(target) && "focus" in client) {
            return client.focus();
          }
        }
        return self.clients.openWindow(target);
      }),
  );
});
