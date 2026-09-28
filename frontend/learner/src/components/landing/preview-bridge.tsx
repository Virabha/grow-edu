"use client";

import { useEffect } from "react";

const SECTION_ID = /^[a-z0-9-]+$/;

/**
 * Lets the admin landing studio scroll this page to the section being edited.
 * Active only inside that preview iframe.
 */
export function PreviewBridge() {
  useEffect(() => {
    if (window.parent === window) return;
    if (!new URLSearchParams(window.location.search).has("preview")) return;

    let section = window.location.hash.replace(/^#/, "");
    let follow = true;
    let stopTimer = 0;

    const scroll = () => {
      if (!follow || !SECTION_ID.test(section)) return;
      const node = document.getElementById(section);
      if (!node) return;
      if (Math.abs(node.getBoundingClientRect().top) > 48) {
        node.scrollIntoView({ block: "start" });
      }
    };

    const observer = new ResizeObserver(() => scroll());

    const stop = () => {
      follow = false;
      observer.disconnect();
      window.clearTimeout(stopTimer);
    };

    const arm = () => {
      follow = true;
      observer.observe(document.body);
      window.clearTimeout(stopTimer);
      stopTimer = window.setTimeout(stop, 4000);
      scroll();
    };

    const onMessage = (event: MessageEvent) => {
      const data = event.data as { type?: string; section?: unknown } | null;
      if (!data || data.type !== "grotutor-preview" || typeof data.section !== "string") return;
      if (!SECTION_ID.test(data.section)) return;
      section = data.section;
      arm();
    };

    const style = document.createElement("style");
    style.dataset.previewScroll = "hidden";
    style.textContent =
      "html,body,html *,body *{scrollbar-width:none !important}" +
      "html::-webkit-scrollbar,body::-webkit-scrollbar,*::-webkit-scrollbar{display:none !important;width:0 !important;height:0 !important}";
    document.documentElement.appendChild(style);

    window.addEventListener("message", onMessage);
    window.addEventListener("wheel", stop, { passive: true });
    window.addEventListener("touchmove", stop, { passive: true });
    arm();

    return () => {
      stop();
      style.remove();
      window.removeEventListener("message", onMessage);
      window.removeEventListener("wheel", stop);
      window.removeEventListener("touchmove", stop);
    };
  }, []);

  return null;
}
