"use client";

import { MarketingHero } from "@/components/landing/marketing-hero";

const HERO_IMAGE = "/images/landing/mentor-headline.jpg";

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
      imageSrc={HERO_IMAGE}
      headingId="teach-hero-heading"
      primaryAction={{ href: "#apply", label: "Apply to teach" }}
      secondaryAction={{ href: "/instructors", label: "Meet the faculty" }}
    />
  );
}
