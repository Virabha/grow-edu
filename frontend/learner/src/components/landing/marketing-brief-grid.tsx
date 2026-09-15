"use client";

import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { MarketingSection } from "@/components/landing/marketing-section";
import { cn } from "@/lib/utils";

export type MarketingBriefItem = {
  title: string;
  body: string;
  icon?: LucideIcon;
};

export function MarketingBriefGrid({
  eyebrow,
  title,
  description,
  items,
  className,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  items: MarketingBriefItem[];
  className?: string;
}) {
  return (
    <MarketingSection
      eyebrow={eyebrow}
      title={title}
      description={description}
      className={className}
    >
      <ul className="grid gap-2 sm:grid-cols-2">
        {items.map((item, index) => {
          const Icon = item.icon;
          return (
            <motion.li
              key={item.title}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.35, delay: index * 0.04 }}
              className="rounded-md border border-border bg-card p-4"
            >
              <div className={cn("flex items-center gap-2.5", !Icon && "gap-0")}>
                {Icon ? (
                  <span className="grid size-8 shrink-0 place-items-center rounded-md border border-border bg-muted/50 text-primary">
                    <Icon className="size-3.5" />
                  </span>
                ) : null}
                <h3 className="text-sm font-semibold tracking-tight text-foreground">
                  {item.title}
                </h3>
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                {item.body}
              </p>
            </motion.li>
          );
        })}
      </ul>
    </MarketingSection>
  );
}
