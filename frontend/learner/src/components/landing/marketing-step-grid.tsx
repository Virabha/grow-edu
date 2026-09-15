"use client";

import { motion } from "framer-motion";
import { MarketingSection } from "@/components/landing/marketing-section";
import { cn } from "@/lib/utils";

const WASHES = [
  "from-blue-500/30 via-indigo-500/8 to-transparent",
  "from-violet-500/30 via-fuchsia-500/8 to-transparent",
  "from-cyan-400/25 via-blue-500/8 to-transparent",
  "from-amber-400/25 via-orange-500/8 to-transparent",
];

export function MarketingStepGrid({
  eyebrow,
  title,
  description,
  steps,
  className,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  steps: string[];
  className?: string;
}) {
  return (
    <MarketingSection
      eyebrow={eyebrow}
      title={title}
      description={description}
      className={className}
    >
      <ol className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((step, index) => (
          <motion.li
            key={step}
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ duration: 0.35, delay: index * 0.05 }}
            className="relative overflow-hidden rounded-md border border-border bg-card px-3 py-2.5"
          >
            <div
              aria-hidden
              className={cn(
                "pointer-events-none absolute inset-0 bg-gradient-to-br",
                WASHES[index % WASHES.length],
              )}
            />
            <div
              aria-hidden
              className="pointer-events-none absolute -right-4 -top-6 size-16 rounded-full bg-primary/25 blur-2xl"
            />
            <div className="relative z-[1] flex min-w-0 items-start gap-2.5">
              <span className="shrink-0 font-mono text-[11px] font-medium text-primary">
                {String(index + 1).padStart(2, "0")}
              </span>
              <span className="text-[13px] leading-snug text-foreground">{step}</span>
            </div>
          </motion.li>
        ))}
      </ol>
    </MarketingSection>
  );
}
