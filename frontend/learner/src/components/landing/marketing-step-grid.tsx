import { MarketingSection } from "@/components/landing/marketing-section";
import { tileStyle } from "@/components/home/sections/color-tile";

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
      <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((step, index) => (
          <li
            key={step}
            style={tileStyle(index)}
            className="flex min-h-40 flex-col justify-between gap-6 rounded-[18px] p-5"
          >
            <span className="h-display text-4xl" aria-hidden>
              {index + 1}
            </span>
            <span className="text-base leading-snug font-semibold">{step}</span>
          </li>
        ))}
      </ol>
    </MarketingSection>
  );
}
