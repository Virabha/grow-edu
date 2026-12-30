"use client";

import { Fragment, useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { HomeButton } from "../primitives";

export type HeroPanel = {
  badge: string;
  heading: string;
  rotatingWords: string[];
  sub: string;
  primaryLabel: string;
  primaryHref: string;
  secondaryLabel: string;
  secondaryHref: string;
  image: string;
  video: string;
};

const SLIDE_MS = 7000;
const WORD_MS = 2200;

function headingSize(panel: HeroPanel): string {
  const longest = Math.max(0, ...panel.rotatingWords.map((word) => word.length));
  const length = panel.heading.replace("{rotate}", "").length + longest;
  if (length <= 36) return "text-[clamp(3rem,min(7.2vw,14svh),8.75rem)] max-lg:text-[clamp(2.75rem,13vw,6rem)]";
  if (length <= 64) return "text-[clamp(2.5rem,min(5.4vw,10svh),6.5rem)] max-lg:text-[clamp(2.375rem,10vw,4.75rem)]";
  return "text-[clamp(2.125rem,min(4vw,7.5svh),4.75rem)] max-lg:text-[clamp(2rem,8vw,3.75rem)]";
}

function PanelHeading({ panel, word }: { panel: HeroPanel; word: string }) {
  const parts = panel.heading.split("{rotate}");
  if (parts.length === 1 || !word) return parts.join("");
  return parts.map((part, index) => (
    <Fragment key={index}>
      {index > 0 ? <span key={word} className="h-accent-word">{word}</span> : null}
      {part}
    </Fragment>
  ));
}

export function HeroStage({ panels }: { panels: HeroPanel[] }) {
  const [active, setActive] = useState(0);
  const [word, setWord] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = panels.length;
  const wordCount = panels[active]?.rotatingWords.length ?? 0;

  useEffect(() => {
    if (count < 2 || paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const handle = window.setInterval(() => {
      setActive((index) => (index + 1) % count);
      setWord(0);
    }, SLIDE_MS);
    return () => window.clearInterval(handle);
  }, [count, paused]);

  useEffect(() => {
    if (wordCount < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const handle = window.setInterval(() => setWord((index) => (index + 1) % wordCount), WORD_MS);
    return () => window.clearInterval(handle);
  }, [wordCount, active]);

  const select = (index: number) => {
    setActive(index);
    setWord(0);
  };

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div className="grid">
        {panels.map((panel, index) => {
          const current = index === active;
          const Heading = current ? "h1" : "p";
          const shownWord = panel.rotatingWords[current ? word % Math.max(panel.rotatingWords.length, 1) : 0] ?? "";
          return (
            <div
              key={`${panel.heading}-${index}`}
              inert={!current}
              aria-hidden={!current}
              className={cn(
                "h-fade col-start-1 row-start-1",
                current ? "opacity-100 delay-300" : "pointer-events-none -translate-y-6 opacity-0",
              )}
            >
              {panel.badge ? <p className="mb-4 text-sm font-semibold text-(--h-accent)">{panel.badge}</p> : null}
              <Heading
                id={current ? "hero-heading" : undefined}
                className={cn("h-display h-poster", headingSize(panel))}
              >
                <PanelHeading panel={panel} word={shownWord} />
              </Heading>
              {panel.sub ? (
                <p className="mt-5 max-w-lg text-base leading-relaxed text-white/85 md:text-lg">{panel.sub}</p>
              ) : null}
              {(panel.primaryLabel && panel.primaryHref) || (panel.secondaryLabel && panel.secondaryHref) ? (
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  {panel.primaryLabel && panel.primaryHref ? (
                    <HomeButton href={panel.primaryHref} tone="ink">
                      {panel.primaryLabel}
                    </HomeButton>
                  ) : null}
                  {panel.secondaryLabel && panel.secondaryHref ? (
                    <HomeButton href={panel.secondaryHref} tone="ink" variant="outline">
                      {panel.secondaryLabel}
                    </HomeButton>
                  ) : null}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      {count > 1 ? (
        <div className="mt-6 -ml-2 flex items-center" role="group" aria-label="Hero slides">
          {panels.map((panel, index) => (
            <button
              key={`${panel.heading}-tick-${index}`}
              type="button"
              onClick={() => select(index)}
              aria-label={`Go to slide ${index + 1}`}
              aria-current={index === active}
              className="group grid h-11 min-w-11 place-items-center px-2 outline-none"
            >
              <span
                className={cn(
                  "h-2 rounded-full transition-all group-focus-visible:ring-2 group-focus-visible:ring-white motion-reduce:transition-none",
                  index === active ? "w-9 bg-(--h-accent)" : "w-2 bg-white/45 group-hover:bg-white",
                )}
                aria-hidden
              />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
