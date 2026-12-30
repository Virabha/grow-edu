import type { HomeSectionProps } from "../home-data";
import { HomeSection } from "../primitives";

export function HomeStats({ data, copy }: HomeSectionProps) {
  if (data.stats.length === 0) return null;

  return (
    <HomeSection
      tone="ink"
      label={copy.title || copy.kicker || undefined}
    >
      <div className="overflow-hidden" data-reveal>
        <dl className="-ml-px grid grid-cols-2 lg:grid-cols-4">
          {data.stats.map(({ value, suffix, label }, index) => (
            <div
              key={`${label}-${index}`}
              className="flex flex-col-reverse justify-end gap-3 border-b border-l border-(--h-ink-line) py-7 pr-3 pl-5 md:py-10"
            >
              <dt className="h-mono text-(--h-on-ink-muted)">{label}</dt>
              <dd className="h-display text-6xl md:text-7xl">
                {value}
                <span className="text-(--h-accent)">{suffix}</span>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </HomeSection>
  );
}
