import { getTestimonials, getHomeSections } from "@/lib/public-content";
import { homeCopy } from "@/lib/home-copy";
import { LandingSection } from "./landing-section";
import { TestimonialsGrid } from "./testimonials-grid";
import { CopyHeading } from "./section-heading";

export async function TestimonialsSection() {
  const [testimonials, sections] = await Promise.all([
    getTestimonials(),
    getHomeSections(),
  ]);
  if (testimonials.length === 0) return null;
  const copy = homeCopy(sections, "testimonials");

  return (
    <LandingSection labelledBy={copy.title ? "testimonials-heading" : undefined}>
      <CopyHeading id="testimonials-heading" copy={copy} />
      <TestimonialsGrid items={testimonials} />
    </LandingSection>
  );
}
