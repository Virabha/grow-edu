"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { useFaqs } from "@/lib/hooks/use-cms";

export function FaqSection() {
  const { data: faqs = [], isLoading } = useFaqs();
  const [open, setOpen] = useState<number | null>(0);

  if (!isLoading && faqs.length === 0) return null;

  if (isLoading) {
    return (
      <section className="bg-muted/30 py-12 md:py-14">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-11 animate-pulse rounded-2xl bg-card" />
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      className="bg-muted/30 py-12 md:py-14"
      aria-labelledby="faq-heading"
    >
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="mx-auto mb-8 max-w-2xl text-center md:mb-9"
        >
          <div className="inline-flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            <span className="font-display text-base italic text-primary">
              07
            </span>
            <span className="inline-block h-px w-8 bg-border" />
            Questions, answered
            <span className="inline-block h-px w-8 bg-border" />
          </div>
          <h2
            id="faq-heading"
            className="font-display mt-3 text-3xl font-medium leading-[1.1] tracking-tight text-foreground sm:text-4xl"
          >
            The honest <em className="text-primary">answers.</em>
          </h2>
        </motion.div>

        <div className="mx-auto max-w-3xl">
          <div className="divide-y divide-border/70 overflow-hidden rounded-2xl border border-border bg-card">
            {faqs.map((faq, i) => (
              <div key={faq.faqId}>
                <button
                  onClick={() => setOpen(open === i ? null : i)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/40 sm:px-5"
                  aria-expanded={open === i}
                >
                  <span
                    className={cn(
                      "font-display text-base font-medium leading-snug transition-colors sm:text-lg",
                      open === i ? "text-primary" : "text-foreground",
                    )}
                  >
                    {faq.question}
                  </span>
                  <span
                    className={cn(
                      "flex size-7 shrink-0 items-center justify-center rounded-full border border-border transition-all sm:size-8",
                      open === i
                        ? "rotate-45 border-primary bg-primary text-primary-foreground"
                        : "text-foreground hover:border-primary/40",
                    )}
                  >
                    <Plus className="size-3.5 sm:size-4" />
                  </span>
                </button>
                <AnimatePresence initial={false}>
                  {open === i && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25, ease: "easeInOut" }}
                      className="overflow-hidden"
                    >
                      <p className="px-4 pb-4 text-sm leading-relaxed text-muted-foreground sm:px-5">
                        {faq.answer}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
