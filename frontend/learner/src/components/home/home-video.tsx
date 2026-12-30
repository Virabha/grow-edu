"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

type SaveDataNavigator = Navigator & { connection?: { saveData?: boolean } };

function allowsMotion(): boolean {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  const nav: SaveDataNavigator = navigator;
  return nav.connection?.saveData !== true;
}

export function HomeVideo({
  src,
  label,
  hasPoster,
  className,
}: {
  src: string;
  label: string;
  hasPoster: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [active, setActive] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node || !allowsMotion()) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        if (entry.isIntersecting) {
          setActive(true);
          void node.play().catch(() => undefined);
        } else {
          node.pause();
        }
      },
      { rootMargin: "200px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (active) void ref.current?.play().catch(() => undefined);
  }, [active]);

  return (
    <video
      ref={ref}
      src={active || !hasPoster ? src : undefined}
      muted
      loop
      playsInline
      preload={hasPoster ? "none" : "metadata"}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
      onPlaying={() => setReady(true)}
      className={cn(
        "h-fade absolute inset-0 size-full object-cover",
        hasPoster && !ready ? "opacity-0" : "opacity-100",
        className,
      )}
    />
  );
}
