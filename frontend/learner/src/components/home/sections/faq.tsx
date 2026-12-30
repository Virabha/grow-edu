import { Plus } from "lucide-react";
import type { HomeSectionProps } from "../home-data";
import { HomeHeading, HomeSection } from "../primitives";

export function HomeFaq({ data, copy }: HomeSectionProps) {
  if (data.faqs.length === 0) return null;

  return (
    <HomeSection labelledBy={copy.title ? "faq-heading" : undefined} label="Frequently asked questions">
      <div className="lg:grid lg:grid-cols-[1fr_2fr] lg:gap-14">
        <HomeHeading
          id="faq-heading"
          copy={copy}
          className="md:flex-col md:items-start md:justify-start lg:sticky lg:top-24 lg:mb-0 lg:self-start"
        />
        <div data-reveal className="flex flex-col gap-3 lg:col-start-2">
          {data.faqs.map((faq, index) => (
            <details key={faq.faqId} open={index === 0} className="group rounded-[18px] bg-(--h-tint)">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 rounded-[18px] px-5 py-4 text-base font-semibold outline-none focus-visible:ring-2 focus-visible:ring-primary md:px-7 md:py-5 md:text-lg [&::-webkit-details-marker]:hidden">
                {faq.question}
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-(--h-card) text-primary transition-transform duration-300 group-open:rotate-45 motion-reduce:transition-none">
                  <Plus className="size-5" aria-hidden />
                </span>
              </summary>
              <p className="max-w-2xl px-5 pb-6 leading-relaxed whitespace-pre-wrap text-muted-foreground md:px-7">
                {faq.answer}
              </p>
            </details>
          ))}
        </div>
      </div>
    </HomeSection>
  );
}
