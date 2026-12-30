"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

type SceneMode = "pin" | "pass";

function sceneProgress(node: HTMLElement, mode: SceneMode): number {
  const rect = node.getBoundingClientRect();
  const view = window.innerHeight;
  const raw = mode === "pin" ? -rect.top / Math.max(rect.height - view, 1) : (view - rect.top) / (view + rect.height);
  return Math.min(1, Math.max(0, raw));
}

export function ScrollScene({
  mode = "pass",
  pointer = false,
  className,
  style,
  children,
}: {
  mode?: SceneMode;
  pointer?: boolean;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const current = { p: sceneProgress(node, mode), x: 0, y: 0 };
    const target = { x: 0, y: 0 };
    let frame = 0;

    const write = () => {
      node.style.setProperty("--p", current.p.toFixed(4));
      node.toggleAttribute("data-late", current.p > 0.4);
      if (!pointer) return;
      node.style.setProperty("--px", current.x.toFixed(4));
      node.style.setProperty("--py", current.y.toFixed(4));
    };
    const tick = () => {
      const goal = sceneProgress(node, mode);
      const steps = [goal - current.p, target.x - current.x, target.y - current.y];
      const settled = steps.every((step) => Math.abs(step) < 0.0008);
      current.p = settled ? goal : current.p + (goal - current.p) * 0.16;
      current.x += (target.x - current.x) * 0.08;
      current.y += (target.y - current.y) * 0.08;
      write();
      frame = settled ? 0 : requestAnimationFrame(tick);
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      target.x = (event.clientX / window.innerWidth) * 2 - 1;
      target.y = (event.clientY / window.innerHeight) * 2 - 1;
      wake();
    };
    const listen = () => {
      window.addEventListener("scroll", wake, { passive: true });
      window.addEventListener("resize", wake);
      if (pointer) window.addEventListener("pointermove", move, { passive: true });
      wake();
    };
    const mute = () => {
      window.removeEventListener("scroll", wake);
      window.removeEventListener("resize", wake);
      window.removeEventListener("pointermove", move);
    };

    write();
    const observer = new IntersectionObserver(([entry]) => {
      mute();
      node.toggleAttribute("data-active", Boolean(entry?.isIntersecting));
      if (entry?.isIntersecting) listen();
      else wake();
    });
    observer.observe(node);
    return () => {
      observer.disconnect();
      mute();
      cancelAnimationFrame(frame);
    };
  }, [mode, pointer]);

  return (
    <div ref={ref} className={className} style={style}>
      {children}
    </div>
  );
}
