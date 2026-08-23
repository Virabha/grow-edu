export function seekBunnyPlayer(seconds: number): void {
  if (typeof window === "undefined") return;
  const iframes = document.querySelectorAll<HTMLIFrameElement>(
    'iframe[src*="mediadelivery.net"]',
  );
  const msg = JSON.stringify({
    context: "player.js",
    version: "0.0.4",
    method: "setCurrentTime",
    value: seconds,
  });
  iframes.forEach((iframe) => {
    iframe.contentWindow?.postMessage(msg, "*");
  });
}
