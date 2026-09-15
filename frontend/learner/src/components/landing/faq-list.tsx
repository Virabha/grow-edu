"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import type { PublicFaq } from "@/lib/public-content";

export function FaqList({ faqs }: { faqs: PublicFaq[] }) {
  const defaultValue = faqs[0]?.faqId;

  return (
    <Accordion
      type="single"
      collapsible
      defaultValue={defaultValue}
      className="overflow-hidden rounded-md border border-border bg-card"
    >
      {faqs.map((faq) => (
        <AccordionItem key={faq.faqId} value={faq.faqId} className="px-3">
          <AccordionTrigger className="text-sm font-medium text-foreground hover:text-primary">
            {faq.question}
          </AccordionTrigger>
          <AccordionContent>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
              {faq.answer}
            </p>
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
