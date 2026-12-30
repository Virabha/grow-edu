import { extraStr } from "@/lib/home-copy";
import type { HomeSectionProps } from "../home-data";
import { HomeHeading, HomeSection } from "../primitives";
import { CodingClient } from "./coding-client";

export function HomeCoding({ copy }: HomeSectionProps) {
  return (
    <HomeSection
      tone="ink"
      labelledBy={copy.title ? "coding-heading" : undefined}
      label="Coding practice"
    >
      <HomeHeading id="coding-heading" copy={copy} tone="ink" />
      <CodingClient
        guest={{
          title: extraStr(copy, "guestTitle"),
          body: extraStr(copy, "guestBody"),
          cta: extraStr(copy, "guestCta"),
          href: extraStr(copy, "guestHref"),
        }}
      />
    </HomeSection>
  );
}
