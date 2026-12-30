import { extraStr } from "@/lib/home-copy";
import type { HomeSectionProps } from "../home-data";
import { HomeHeading, HomeSection } from "../primitives";
import { CodingClient } from "./coding-client";

export function HomeCoding({ copy }: HomeSectionProps) {
  return (
    <HomeSection
      labelledBy={copy.title ? "coding-heading" : undefined}
      label="Coding practice"
      className="py-6 md:py-8"
    >
      <div className="rounded-[22px] bg-(--h-ink) p-7 text-(--h-on-ink) sm:rounded-[28px] md:p-14">
      <HomeHeading id="coding-heading" copy={copy} tone="ink" />
      <CodingClient
        guest={{
          title: extraStr(copy, "guestTitle"),
          body: extraStr(copy, "guestBody"),
          cta: extraStr(copy, "guestCta"),
          href: extraStr(copy, "guestHref"),
        }}
      />
      </div>
    </HomeSection>
  );
}
