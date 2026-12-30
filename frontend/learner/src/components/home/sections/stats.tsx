import type { CSSProperties } from "react";
import type { HomeSectionProps } from "../home-data";
import { HomeSection } from "../primitives";

export function HomeStats({ data, copy }: HomeSectionProps) {
  if (data.stats.length === 0) return null;

  return (
    <HomeSection
      label={copy.title || copy.kicker || undefined}
      className="overflow-clip bg-(--h-accent) text-[#0b1220] md:py-20"
    >
      <dl className="grid gap-x-12 gap-y-6 md:grid-cols-2 md:gap-y-12">
        {data.stats.map(({ value, suffix, label }, index) => (
          <div
            key={`${label}-${index}`}
            style={Object.assign<CSSProperties, Record<string, string>>({}, { "--shift": index % 2 ? "22vw" : "-22vw" })}
            className="h-slide flex flex-col-reverse justify-end gap-5 border-t-4 border-[#0b1220] pt-4"
          >
            <dt className="text-lg font-semibold md:text-2xl">{label}</dt>
            <dd className="h-display h-poster text-[clamp(4.25rem,10vw,9.5rem)]">
              {value}
              {suffix}
            </dd>
          </div>
        ))}
      </dl>
    </HomeSection>
  );
}
