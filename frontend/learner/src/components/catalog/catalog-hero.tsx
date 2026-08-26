"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface CatalogHeroProps {
  eyebrow?: string;
  title: ReactNode;
  subtitle?: string;
  image?: string;
  actions?: ReactNode;
  aside?: ReactNode;
  className?: string;
}

const GRAIN =
  'url("data:image/svg+xml,%3Csvg viewBox=\'0 0 200 200\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'n\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.85\' numOctaves=\'2\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23n)\'/%3E%3C/svg%3E")';

export function CatalogHero({
  eyebrow,
  title,
  subtitle,
  image = "/images/landing/classroom-2.jpg",
  actions,
  aside,
  className,
}: CatalogHeroProps) {
  const remote = image.startsWith("http");

  return (
    <section
      className={cn(
        "relative overflow-hidden bg-foreground py-8 text-background md:py-10",
        className,
      )}
    >
      <Image
        src={image}
        alt=""
        fill
        className="object-cover opacity-30"
        sizes="100vw"
        priority
        unoptimized={remote}
      />
      <div className="absolute inset-0 bg-gradient-to-br from-foreground/88 via-foreground/72 to-foreground/40" />
      <div className="absolute inset-0 bg-primary/15 mix-blend-multiply" />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{ backgroundImage: GRAIN }}
        aria-hidden
      />

      <div className="relative container mx-auto px-4 sm:px-6 lg:px-8">
        <div
          className={cn(
            "w-full",
            aside && "grid items-end gap-4 lg:grid-cols-12",
          )}
        >
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className={cn("w-full", aside && "lg:col-span-7")}
          >
            {eyebrow ? (
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-background/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-background/80 backdrop-blur-md">
                <span className="inline-block h-px w-6 bg-background/30" />
                {eyebrow}
              </div>
            ) : null}
            <h1 className="font-display mt-3 text-3xl font-medium leading-[1.05] tracking-tight sm:text-4xl md:text-5xl">
              {title}
            </h1>
            {subtitle ? (
              <p className="mt-2.5 w-full text-sm leading-relaxed text-background/78 sm:text-base">
                {subtitle}
              </p>
            ) : null}
            {actions ? (
              <div className="mt-4 flex flex-wrap gap-3">{actions}</div>
            ) : null}
          </motion.div>

          {aside ? (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.08 }}
              className="hidden lg:col-span-5 lg:block"
            >
              {aside}
            </motion.div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
