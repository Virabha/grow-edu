"use client";

import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

const buttonClass =
  "grid size-11 place-items-center rounded-full border border-(--h-line) text-foreground outline-none transition-colors hover:border-foreground focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none";

export function BannersRail({ controls, children }: { controls: boolean; children: React.ReactNode }) {
  const rail = useRef<HTMLDivElement>(null);

  const step = (direction: -1 | 1) => {
    const node = rail.current;
    if (!node) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    node.scrollBy({ left: direction * node.clientWidth * 0.7, behavior: reduce ? "auto" : "smooth" });
  };

  return (
    <div>
      <div ref={rail} className="h-rail">
        {children}
      </div>
      {controls ? (
        <div className="mt-6 flex items-center justify-end gap-2">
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
