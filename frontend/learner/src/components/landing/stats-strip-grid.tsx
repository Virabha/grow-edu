"use client";

import { motion } from "framer-motion";
import type { StatItem } from "@/lib/public-content";

export function StatsStripGrid({ items }: { items: StatItem[] }) {
  return (
    <div className="grid grid-cols-2 divide-x divide-border/70 sm:grid-cols-4">
      {items.map(({ value, suffix, label }, i) => (
        <motion.div
          key={`${label}-${i}`}
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.35, delay: i * 0.06 }}
          className="flex flex-col items-start gap-0.5 px-3 py-4 first:pl-0 last:pr-0 sm:px-5 sm:py-5"
        >
          <span className="font-display text-[2rem] font-medium leading-none tracking-tight text-foreground sm:text-4xl">
            {value}
            <span className="text-primary">{suffix}</span>
          </span>
          <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground sm:text-[11px]">
            {label}
          </p>
        </motion.div>
      ))}
    </div>
  );
}
