"use client";

import { MarketingHero } from "@/components/landing/marketing-hero";

export function TeachHero({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
}) {
  return (
    <MarketingHero
      eyebrow={eyebrow}
      title={title}
      subtitle={subtitle}
      tone="lime"
      art={["book", "math", "talk"]}
      headingId="teach-hero-heading"
      primaryAction={{ href: "#apply", label: "Apply to teach" }}
      secondaryAction={{ href: "/instructors", label: "Meet the faculty" }}
    />
  );
}
