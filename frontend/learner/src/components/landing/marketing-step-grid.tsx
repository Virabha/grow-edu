"use client";

import { motion } from "framer-motion";
import { MarketingSection } from "@/components/landing/marketing-section";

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
      <ol className="grid gap-2 lg:grid-cols-2">
        {steps.map((step, index) => (
          <motion.li
            key={step}
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ duration: 0.35, delay: index * 0.05 }}
            className="flex gap-3 rounded-md border border-border border-l-[4px] border-l-primary bg-card py-3.5 pr-4 pl-3"
          >
            <span className="w-8 shrink-0 font-mono text-[11px] font-medium text-primary">
              {String(index + 1).padStart(2, "0")}
            </span>
            <span className="text-sm leading-snug text-foreground">{step}</span>
          </motion.li>
        ))}
      </ol>
    </MarketingSection>
  );
}
