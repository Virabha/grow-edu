"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { useFaqs } from "@/lib/hooks/use-cms";
import { catalogContainerClass } from "@/components/catalog/catalog-ui";
import { SectionHeading } from "./section-heading";

export function FaqSection() {
  const { data: faqs = [], isLoading } = useFaqs();
  const [open, setOpen] = useState<number | null>(0);

  if (!isLoading && faqs.length === 0) return null;

  return (
    <section className="bg-background py-5" aria-labelledby="faq-heading">
      <div className={catalogContainerClass}>
        <SectionHeading id="faq-heading" kicker="FAQ" title="Questions" />

        <div className="overflow-hidden rounded-md border border-border bg-card">
          {isLoading
            ? [1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="h-11 animate-pulse border-b border-border last:border-0"
                />
              ))
            : faqs.map((faq, i) => (
                <div key={faq.faqId} className="border-b border-border last:border-0">
                  <button
                    type="button"
                    onClick={() => setOpen(open === i ? null : i)}
                    className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left"
                    aria-expanded={open === i}
                  >
                    <span
                      className={cn(
                        "text-sm font-medium",
                        open === i ? "text-primary" : "text-foreground",
                      )}
                    >
                      {faq.question}
                    </span>
                    <Plus
                      className={cn(
                        "size-4 shrink-0 text-muted-foreground",
                        open === i && "rotate-45 text-primary",
                      )}
                    />
                  </button>
                  {open === i ? (
                    <p className="px-3 pb-3 text-sm text-muted-foreground">
                      {faq.answer}
                    </p>
                  ) : null}
                </div>
              ))}
        </div>
      </div>
    </section>
  );
}
