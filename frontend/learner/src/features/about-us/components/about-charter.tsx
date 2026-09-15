"use client";

import { motion } from "framer-motion";
import { MarketingSection } from "@/components/landing/marketing-section";
import type { AboutVisionCard } from "@/lib/cms-content";
import { getLucideIcon } from "@/lib/lucide-icons";
import { cn } from "@/lib/utils";

const CHARTER_IMAGE = "/images/landing/mentor-headline.jpg";

export function AboutCharter({ cards }: { cards: AboutVisionCard[] }) {
  if (cards.length === 0) return null;

  const vision = cards.find((card) => card.key === "vision");
  const mission = cards.find((card) => card.key === "mission");
  const rest = cards.filter(
    (card) => card.key !== "vision" && card.key !== "mission",
  );

  return (
    <MarketingSection id="about-charter" className="scroll-mt-[7.5rem]">
      <div
        className={cn(
          "grid gap-2",
          vision && mission ? "lg:grid-cols-12" : undefined,
        )}
      >
        {vision ? (
          <CharterFeature
            card={vision}
            className={mission ? "lg:col-span-7" : undefined}
          />
        ) : null}
        {mission ? (
          <CharterQuiet
            card={mission}
            className={vision ? "lg:col-span-5" : undefined}
          />
        ) : null}
        {rest.map((card) => (
          <CharterQuiet key={card.key} card={card} />
        ))}
      </div>
    </MarketingSection>
  );
}

function CharterFeature({
  card,
  className,
}: {
  card: AboutVisionCard;
  className?: string;
}) {
  const Icon = card.iconName ? getLucideIcon(card.iconName) : null;

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "relative isolate min-h-[22rem] overflow-hidden rounded-md border border-border lg:min-h-[26rem]",
        className,
      )}
    >
      <img
        src={CHARTER_IMAGE}
        alt=""
        className="absolute inset-0 size-full object-cover object-[center_40%]"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-background from-[16%] via-background/90 via-[52%] to-background/35" />
      <div
        aria-hidden
        className="absolute inset-0 bg-[radial-gradient(circle_at_78%_18%,rgba(29,78,216,0.28),transparent_38%)] mix-blend-overlay"
      />
      <div className="absolute inset-y-0 left-0 w-1 bg-primary" />
      <div className="relative z-[1] flex h-full min-h-[22rem] flex-col justify-end p-5 sm:p-6 lg:min-h-[26rem] lg:p-8">
        <div className="flex items-center gap-2">
          {Icon ? (
            <span className="grid size-8 shrink-0 place-items-center rounded-md border border-border bg-card/80 text-primary backdrop-blur-sm">
              <Icon className="size-3.5" />
            </span>
          ) : null}
          {card.title ? (
            <h2 className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-primary">
              {card.title}
            </h2>
          ) : null}
        </div>
        {card.text ? (
          <p className="mt-3 max-w-xl font-display text-xl font-semibold tracking-tight text-foreground sm:text-2xl lg:text-[1.7rem] lg:leading-[1.2]">
            {card.text}
          </p>
        ) : null}
      </div>
    </motion.article>
  );
}

function CharterQuiet({
  card,
  className,
}: {
  card: AboutVisionCard;
  className?: string;
}) {
  const Icon = card.iconName ? getLucideIcon(card.iconName) : null;

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.45, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "relative flex h-full flex-col justify-center overflow-hidden rounded-md border border-border bg-card p-5 sm:p-6 lg:p-8",
        className,
      )}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-code/20 via-transparent to-transparent"
      />
      <div className="relative z-[1]">
        <div className="flex items-center gap-2">
          {Icon ? (
            <span className="grid size-8 shrink-0 place-items-center rounded-md border border-border bg-muted/50 text-primary">
              <Icon className="size-3.5" />
            </span>
          ) : null}
          {card.title ? (
            <h2 className="font-display text-lg font-semibold tracking-tight text-foreground sm:text-xl">
              {card.title}
            </h2>
          ) : null}
        </div>
        {card.text ? (
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground sm:text-[0.9375rem]">
            {card.text}
          </p>
        ) : null}
      </div>
    </motion.article>
  );
}
