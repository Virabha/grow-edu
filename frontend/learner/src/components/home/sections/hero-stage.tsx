"use client";

import { Fragment, useEffect, useState } from "react";
import type { HeroCard } from "@/lib/cms-content";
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
  cards: HeroCard[];
  image: string;
  video: string;
};

const SLIDE_MS = 7000;
const WORD_MS = 2200;

function PanelHeading({ panel, word }: { panel: HeroPanel; word: string }) {
  const parts = panel.heading.split("{rotate}");
  if (parts.length === 1 || !word) return parts.join("");
  return parts.map((part, index) => (
    <Fragment key={index}>
      {index > 0 ? <span className="h-accent-word">{word}</span> : null}
      {part}
    </Fragment>
  ));
}

export function HeroStage({ panels, wide }: { panels: HeroPanel[]; wide: boolean }) {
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
          const cards = wide ? panel.cards : [];
          return (
            <div
              key={`${panel.heading}-${index}`}
              inert={!current}
              aria-hidden={!current}
              className={cn(
                "h-fade col-start-1 row-start-1 grid gap-10 lg:grid-cols-12 lg:items-end",
                current ? "opacity-100" : "pointer-events-none translate-y-3 opacity-0",
              )}
            >
              <div className={cn(cards.length > 0 ? "lg:col-span-7" : "lg:col-span-8")}>
                {panel.badge ? (
                  <p className="h-mono mb-5 inline-flex items-center gap-2.5 text-(--h-on-ink-muted)">
                    <span className="size-1.5 rounded-full bg-(--h-accent)" aria-hidden />
                    {panel.badge}
                  </p>
                ) : null}
                <Heading
                  id={current ? "hero-heading" : undefined}
                  className="h-display text-[clamp(2.75rem,8.2vw,6.5rem)]"
                >
                  <PanelHeading panel={panel} word={shownWord} />
                </Heading>
                {panel.sub ? (
                  <p className="mt-6 max-w-xl text-base leading-relaxed text-(--h-on-ink-muted) md:text-lg">
                    {panel.sub}
                  </p>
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
              {cards.length > 0 ? (
                <ul className="hidden border-t border-(--h-ink-line) lg:col-span-5 lg:block">
                  {cards.map((card) => (
                    <li key={card.title} className="border-b border-(--h-ink-line) py-5">
                      <p className="h-display text-2xl">{card.title}</p>
                      {card.tags.length > 0 ? (
                        <p className="mt-2 text-sm leading-relaxed text-(--h-on-ink-muted)">{card.tags.join(" · ")}</p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          );
        })}
      </div>

      {count > 1 ? (
        <div className="mt-10 flex items-center gap-1" role="group" aria-label="Hero slides">
          {panels.map((panel, index) => (
            <button
              key={`${panel.heading}-tick-${index}`}
              type="button"
              onClick={() => select(index)}
              aria-label={`Go to slide ${index + 1}`}
              aria-current={index === active}
              className="group flex h-11 items-center gap-2 pr-3 outline-none"
            >
              <span
                className={cn(
                  "h-mono transition-colors motion-reduce:transition-none",
                  index === active ? "text-(--h-accent)" : "text-(--h-on-ink-muted) group-hover:text-(--h-on-ink)",
                )}
              >
                {String(index + 1).padStart(2, "0")}
              </span>
              <span
                className={cn(
                  "h-px transition-all motion-reduce:transition-none group-focus-visible:bg-(--h-on-ink)",
                  index === active ? "w-12 bg-(--h-accent)" : "w-5 bg-(--h-ink-line)",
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
