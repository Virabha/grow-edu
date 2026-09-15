"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import {
  catalogContainerClass,
  pressClass,
} from "@/components/catalog/catalog-ui";
import { cn } from "@/lib/utils";

export type MarketingHeroAction = {
  href: string;
  label: string;
  external?: boolean;
};

export function MarketingHero({
  eyebrow,
  title,
  subtitle,
  imageSrc,
  imagePosition = "72% center",
  primaryAction,
  secondaryAction,
  headingId = "marketing-hero-heading",
  className,
  search,
}: {
  eyebrow: string;
  title: ReactNode;
  subtitle?: string;
  imageSrc: string;
  imagePosition?: string;
  primaryAction?: MarketingHeroAction;
  secondaryAction?: MarketingHeroAction;
  headingId?: string;
  className?: string;
  search?: ReactNode;
}) {
  return (
    <section
      className={cn(
        "relative isolate overflow-hidden border-b border-border bg-background",
        className,
      )}
      aria-labelledby={headingId}
    >
      <div className="absolute inset-0" aria-hidden>
        <img
          src={imageSrc}
          alt=""
          className="absolute inset-0 size-full object-cover"
          style={{ objectPosition: imagePosition }}
          loading="eager"
          fetchPriority="high"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background from-[16%] via-background/90 via-[55%] to-background/40 lg:bg-gradient-to-r lg:from-background lg:from-[10%] lg:via-background/88 lg:via-[46%] lg:to-transparent" />
        <div
          aria-hidden
          className="absolute inset-0 bg-[radial-gradient(circle_at_82%_18%,rgba(29,78,216,0.28),transparent_36%),radial-gradient(circle_at_12%_88%,rgba(168,85,247,0.18),transparent_32%)] mix-blend-overlay"
        />
        <div className="absolute inset-y-0 left-0 w-1 bg-primary" />
      </div>

      <div
        className={cn(
          catalogContainerClass,
          "relative z-[1] flex min-h-[15rem] items-end py-7 sm:min-h-[16rem] sm:items-center sm:py-8 lg:min-h-0 lg:items-center lg:py-9",
          search
            ? "lg:h-[22rem] lg:max-h-[24rem]"
            : "lg:h-[20rem] lg:max-h-[22.5rem]",
        )}
      >
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="min-w-0 max-w-xl"
        >
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-primary">
            {eyebrow}
          </p>
          <h1
            id={headingId}
            className="mt-1.5 font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl lg:text-[2.15rem] lg:leading-[1.1]"
          >
            {title}
          </h1>
          {subtitle ? (
            <p className="mt-2 max-w-lg text-sm leading-relaxed text-foreground/80 sm:text-[0.9375rem]">
              {subtitle}
            </p>
          ) : null}

          {search ? <div className="mt-4 max-w-md">{search}</div> : null}

          {primaryAction || secondaryAction ? (
            <div className="mt-4 flex flex-wrap gap-2">
              {primaryAction ? (
                <Link
                  href={primaryAction.href}
                  target={primaryAction.external ? "_blank" : undefined}
                  rel={primaryAction.external ? "noopener noreferrer" : undefined}
                  className={cn(
                    "inline-flex h-10 items-center gap-1.5 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90",
                    pressClass,
                  )}
                >
                  {primaryAction.label}
                  <ArrowUpRight className="size-4" />
                </Link>
              ) : null}
              {secondaryAction ? (
                <Link
                  href={secondaryAction.href}
                  target={secondaryAction.external ? "_blank" : undefined}
                  rel={
                    secondaryAction.external ? "noopener noreferrer" : undefined
                  }
                  className={cn(
                    "inline-flex h-10 items-center rounded-md border border-border bg-card/80 px-4 text-sm font-medium text-foreground backdrop-blur-sm hover:bg-muted",
                    pressClass,
                  )}
                >
                  {secondaryAction.label}
                </Link>
              ) : null}
            </div>
          ) : null}
        </motion.div>
      </div>
    </section>
  );
}
