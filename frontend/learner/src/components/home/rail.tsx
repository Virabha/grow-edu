"use client";

import { useRef, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

const buttonClass =
  "grid size-12 place-items-center rounded-full bg-(--h-button) text-(--h-on-button) outline-none transition-colors hover:bg-(--h-blue) hover:text-(--h-on-ink) focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none";

export function Rail({ controls, children }: { controls: boolean; children: ReactNode }) {
  const rail = useRef<HTMLDivElement>(null);

  const step = (direction: 1 | -1) => {
    const node = rail.current;
    if (!node) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    node.scrollBy({ left: direction * node.clientWidth * 0.8, behavior: reduce ? "auto" : "smooth" });
  };

  return (
    <div data-reveal>
      <div ref={rail} className="h-rail mr-[calc(50%-50vw)] pr-4">
        {children}
      </div>
      {controls ? (
        <div className="mt-6 flex gap-2">
          <button type="button" aria-label="Previous" className={buttonClass} onClick={() => step(-1)}>
            <ChevronLeft className="size-5" aria-hidden />
          </button>
          <button type="button" aria-label="Next" className={buttonClass} onClick={() => step(1)}>
            <ChevronRight className="size-5" aria-hidden />
          </button>
        </div>
      ) : null}
    </div>
  );
}
