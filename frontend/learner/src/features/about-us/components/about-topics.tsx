"use client";

import { motion } from "framer-motion";
import { MarketingSection } from "@/components/landing/marketing-section";
import {
  catalogRailClass,
  type CatalogTone,
} from "@/components/catalog/catalog-ui";
import type { AboutValueItem } from "@/lib/cms-content";
import { getLucideIcon } from "@/lib/lucide-icons";
import { cn } from "@/lib/utils";
import type { PageChrome } from "@/lib/public-content";

const OFFERING_TONES: CatalogTone[] = ["batch", "course", "neutral"];

export function AboutTopics({
  values,
  offerings,
  chrome,
}: {
  values: AboutValueItem[];
  offerings: AboutValueItem[];
  chrome: PageChrome;
}) {
  if (values.length === 0 && offerings.length === 0) return null;

  return (
    <>
      {values.length > 0 ? (
        <MarketingSection
          id="about-values"
          className="scroll-mt-32"
          eyebrow={chrome.aboutValuesKicker || "What we stand for"}
          title={chrome.aboutValuesTitle || "Our core values"}
        >
          <ul className="overflow-hidden rounded-md border border-border bg-card">
            {values.map((item, index) => {
              const Icon = item.iconName ? getLucideIcon(item.iconName) : null;
              return (
                <motion.li
                  key={item.title || `value-${index}`}
                  initial={{ opacity: 0, y: 8 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-32px" }}
                  transition={{ duration: 0.35, delay: index * 0.03 }}
                  className={cn(
                    "flex gap-3 px-4 py-3.5 sm:gap-4 sm:px-5",
                    index > 0 && "border-t border-border",
                  )}
                >
                  {Icon ? (
                    <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-md border border-border bg-muted/50 text-primary">
                      <Icon className="size-3.5" />
                    </span>
                  ) : null}
                  <div className="min-w-0 flex-1 sm:grid sm:grid-cols-[minmax(0,14rem)_1fr] sm:items-baseline sm:gap-6">
                    {item.title ? (
                      <h3 className="text-sm font-semibold tracking-tight text-foreground">
                        {item.title}
                      </h3>
                    ) : null}
                    {item.description ? (
                      <p className="mt-1 text-sm leading-relaxed text-muted-foreground sm:mt-0">
                        {item.description}
                      </p>
                    ) : null}
                  </div>
                </motion.li>
              );
            })}
          </ul>
        </MarketingSection>
      ) : null}

      {offerings.length > 0 ? (
        <MarketingSection
          id="about-offerings"
          className="scroll-mt-32"
          eyebrow={chrome.aboutOfferingsKicker || "Our services"}
          title={chrome.aboutOfferingsTitle || "What we offer"}
        >
          <ul className="grid gap-2 sm:grid-cols-2">
            {offerings.map((item, index) => {
              const Icon = item.iconName ? getLucideIcon(item.iconName) : null;
              const tone = OFFERING_TONES[index % OFFERING_TONES.length]!;
              return (
                <motion.li
                  key={item.title || `offer-${index}`}
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-40px" }}
                  transition={{ duration: 0.35, delay: index * 0.04 }}
                  className={cn(
                    "rounded-md border border-border bg-card p-4",
                    catalogRailClass[tone],
                  )}
                >
                  <div className="flex items-center gap-2.5">
                    {Icon ? (
                      <span className="grid size-8 shrink-0 place-items-center rounded-md border border-border bg-muted/50 text-primary">
                        <Icon className="size-3.5" />
                      </span>
                    ) : null}
                    {item.title ? (
                      <h3 className="text-sm font-semibold tracking-tight text-foreground">
                        {item.title}
                      </h3>
                    ) : null}
                  </div>
                  {item.description ? (
                    <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                      {item.description}
                    </p>
                  ) : null}
                </motion.li>
              );
            })}
          </ul>
        </MarketingSection>
      ) : null}
    </>
  );
}
