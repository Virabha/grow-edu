"use client";

import { useEffect } from "react";
import { pushApi } from "@/lib/api/services/push";

const BUILD_VERSION = process.env.NEXT_PUBLIC_CACHE_BUSTER ?? "dev";

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
  const buffer = new ArrayBuffer(raw.length);
  const output = new Uint8Array(buffer);
  for (let i = 0; i < raw.length; i += 1) {
    output[i] = raw.charCodeAt(i);
  }
  return output;
}

function toPayload(subscription: PushSubscription) {
  const json = subscription.toJSON();
  const p256dh = json.keys?.p256dh;
  const auth = json.keys?.auth;
  if (!json.endpoint || !p256dh || !auth) return null;
  return { endpoint: json.endpoint, keys: { p256dh, auth } };
}

async function registerPush(
  registration: ServiceWorkerRegistration,
): Promise<void> {
  if (!("PushManager" in window)) return;
  if (Notification.permission !== "granted") return;

  const publicKey = await pushApi.getPublicKey();
  if (!publicKey) return;

  const existing = await registration.pushManager.getSubscription();
  const subscription =
    existing ??
    (await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey),
    }));

  const payload = toPayload(subscription);
  if (!payload) return;

  await pushApi.subscribe(payload);
}

export function ServiceWorkerRegister() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!("serviceWorker" in navigator)) return;

    // Dev: never register. Cache-first `/_next/static/` in sw.js will otherwise
    // serve stale Turbopack chunks against fresh SSR HTML → hydration mismatches.
    if (process.env.NODE_ENV === "development") {
      void navigator.serviceWorker.getRegistrations().then((regs) => {
        for (const reg of regs) void reg.unregister();
      });
      if ("caches" in window) {
        void caches.keys().then((keys) => {
          for (const key of keys) void caches.delete(key);
        });
      }
      return;
    }

    let cancelled = false;

    const register = async () => {
      try {
        const registration = await navigator.serviceWorker.register(
          `/sw.js?v=${BUILD_VERSION}`,
          { scope: "/" },
        );
        if (cancelled) return;
        void registration.update();
        await registerPush(registration);
      } catch {
        return;
      }
    };

    if (document.readyState === "complete") {
      void register();
      return () => {
        cancelled = true;
      };
    }

    window.addEventListener("load", register);
    return () => {
      cancelled = true;
      window.removeEventListener("load", register);
    };
  }, []);

  return null;
}
