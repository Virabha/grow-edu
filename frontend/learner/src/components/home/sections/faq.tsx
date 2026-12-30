import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import type { HomeSectionProps } from "../home-data";
import { HomeHeading, HomeSection, hasCopyActions } from "../primitives";

export function HomeFaq({ data, copy }: HomeSectionProps) {
  if (data.faqs.length === 0) return null;
  const hasHeading = Boolean(copy.kicker || copy.title || copy.description || hasCopyActions(copy));

  return (
    <HomeSection
      tone="paper"
      labelledBy={copy.title ? "faq-heading" : undefined}
      label="Frequently asked questions"
    >
      <div className="lg:grid lg:grid-cols-12 lg:gap-12">
        {hasHeading ? (
          <div className="lg:col-span-4 lg:self-start lg:sticky lg:top-24">
            <HomeHeading
              id="faq-heading"
              copy={copy}
              tone="paper"
              className="lg:flex lg:flex-col lg:gap-4 lg:mb-0"
            />
          </div>
        ) : null}
        <div
          data-reveal
          className={cn(
            "border-t border-(--h-line)",
            hasHeading ? "lg:col-span-8" : "lg:col-span-8 lg:col-start-3",
          )}
        >
          {data.faqs.map((faq, index) => (
            <details key={faq.faqId} open={index === 0} className="group border-b border-(--h-line)">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 py-5 text-lg font-medium outline-none marker:content-none focus-visible:ring-2 focus-visible:ring-primary [&::-webkit-details-marker]:hidden">
                {faq.question}
                <Plus
                  className="size-5 shrink-0 text-primary transition-transform duration-300 group-open:rotate-45 motion-reduce:transition-none"
                  aria-hidden
                />
              </summary>
              <p className="max-w-2xl pb-6 leading-relaxed whitespace-pre-wrap text-muted-foreground">
                {faq.answer}
              </p>
            </details>
          ))}
        </div>
      </div>
    </HomeSection>
  );
}
