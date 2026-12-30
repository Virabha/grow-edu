import type { HomeSectionProps } from "../home-data";
import { HomeHeading, HomeSection } from "../primitives";
import { TestimonialsClient } from "./testimonials-client";

export function HomeTestimonials({ data, copy }: HomeSectionProps) {
  if (data.testimonials.length === 0) return null;

  return (
    <HomeSection
      tone="tint"
      labelledBy={copy.title ? "testimonials-heading" : undefined}
      label="Testimonials"
    >
      <HomeHeading id="testimonials-heading" copy={copy} tone="tint" />
      <TestimonialsClient items={data.testimonials} />
    </HomeSection>
  );
}
